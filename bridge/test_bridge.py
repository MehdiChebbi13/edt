#!/usr/bin/env python3
"""Tests for the bridge, on a throwaway vault with invented meals.

    VAULT_LOG=~/vault/.tools/vault-log python3 bridge/test_bridge.py

vault-log lives in the private vault, so these tests only run where it is.
"""
import http.client
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.expanduser(os.environ.get("VAULT_LOG", "~/vault/.tools/vault-log"))
JPEG = b"\xff\xd8\xff\xe0test"
PHOTO = "2027-01-05-193000-a41c.jpg"
NOTE = f"""---
date: 2027-01-05
day_type: school
meals:
  - name: "Soupe"
    time: "12:40"
    kcal: 300
    protein_g: 10
    carbs_g: 40
    fat_g: 8
    source: photo
    photo: "{PHOTO}"
  - name: "Pomme | poire"
    kcal: 80
    protein_g: 0
    carbs_g: 20
    fat_g: 0
    source: text
totals: {{kcal: 380, protein_g: 10, carbs_g: 60, fat_g: 8}}
---
"""
PATTERNS = """---
macro_targets: {kcal: 2000, protein_g: 120, carbs_g: 250, fat_g: 70}
usual_meals:
  - name: "omelette"
    kcal: TBD
    protein_g: null
    carbs_g: null
    fat_g: null
    seen: 0
  - name: "yaourt"
    kcal: 100
    protein_g: 8
    carbs_g: 10
    fat_g: 2
    seen: 4   # counted by the validator
---
"""
CALENDAR = "## Exceptions\n\n## Table\n\n| 2027-01-04 → 2027-01-08 | x | school |\n"


def write(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(content if isinstance(content, bytes) else content.encode())


class Unix(http.client.HTTPConnection):
    def __init__(self, path):
        super().__init__("bridge", timeout=60)
        self.path = path

    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX)
        self.sock.connect(self.path)


@unittest.skipUnless(os.path.exists(SCRIPT), "vault-log not found, set VAULT_LOG")
class Bridge(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        t = self.tmp.name
        self.vault, self.sock = f"{t}/vault", f"{t}/run/b.sock"
        git = lambda *a: subprocess.run(["git", *a], check=True, capture_output=True)
        git("init", "-q", "--bare", "-b", "main", f"{t}/remote.git")
        git("clone", "-q", f"{t}/remote.git", self.vault)
        for k, v in (("user.name", "t"), ("user.email", "t@t")):
            git("-C", self.vault, "config", k, v)
        for rel, text in {"Daily/2027-01-05.md": NOTE, "Daily/2027-01-03.md": "no frontmatter",
                          "Assistant/Patterns.md": PATTERNS, "Assistant/Calendar.md": CALENDAR,
                          "secret.md": "secret"}.items():
            write(f"{self.vault}/{rel}", text)
        os.makedirs(f"{self.vault}/.tools")
        shutil.copy(SCRIPT, f"{self.vault}/.tools/vault-log")
        git("-C", self.vault, "checkout", "-qb", "main")
        git("-C", self.vault, "add", "-A")
        git("-C", self.vault, "commit", "-qm", "init")
        git("-C", self.vault, "push", "-qu", "origin", "main")
        write(f"{t}/photos/2027/{PHOTO}", JPEG)
        self.start()

    def start(self, now="2027-01-06T13:05"):
        env = {**os.environ, "OBSIDIAN_VAULT_PATH": self.vault, "MEAL_PHOTOS_PATH": f"{self.tmp.name}/photos",
               "BRIDGE_SOCKET": self.sock, "VAULT_LOG_NOW": now}
        self.proc = subprocess.Popen([sys.executable, f"{HERE}/vault_bridge.py"], env=env, stdout=subprocess.PIPE)
        self.proc.stdout.readline()

    def stop(self):
        self.proc.kill()
        self.proc.wait()
        self.proc.stdout.close()

    def tearDown(self):
        self.stop()
        self.tmp.cleanup()

    def ask(self, method, path, body=None, raw=None):
        c = Unix(self.sock)
        data = raw if raw is not None else None if body is None else json.dumps(body)
        c.request(method, path, data, {"content-type": "application/json"} if data is not None else {})
        r = c.getresponse()
        content = r.read()
        c.close()
        return r.status, json.loads(content) if r.getheader("content-type") == "application/json" else content

    def note(self, day):
        p = f"{self.vault}/Daily/{day}.md"
        return open(p).read() if os.path.exists(p) else ""

    def test_a_day(self):
        status, d = self.ask("GET", "/days/2027-01-05")
        self.assertEqual((status, d["today"], d["totals"]["kcal"], d["targets"]["kcal"]), (200, "2027-01-06", 380, 2000))
        self.assertEqual(d["meals"][0], {"n": 1, "name": "Soupe", "time": "12:40", "kcal": 300, "protein_g": 10,
                                         "carbs_g": 40, "fat_g": 8, "source": "photo", "photo": PHOTO})
        self.assertIsNone(d["meals"][1]["time"])

    def test_an_empty_day_and_today(self):
        d = self.ask("GET", "/days/today")[1]
        self.assertEqual((d["date"], d["meals"], d["totals"]["kcal"]), ("2027-01-06", [], 0))

    def test_before_four_it_is_still_yesterday(self):
        self.stop()
        self.start("2027-01-06T02:00")
        self.assertEqual(self.ask("GET", "/days/today")[1]["date"], "2027-01-05")

    def test_bad_days(self):
        for raw in ("2027-02-30", "2027-01-07", "hier", "..%2f..%2fsecret", "2027-1-5"):
            self.assertEqual(self.ask("GET", f"/days/{raw}")[0], 400, raw)
        self.assertEqual(self.ask("GET", "/days/2027-01-03")[0], 500)

    def test_trend_leaves_gaps(self):
        t = self.ask("GET", "/trend?days=4")[1]
        self.assertEqual([x["kcal"] for x in t], [None, None, 380, None])
        for q in ("0", "32", "x", "-1"):
            self.assertEqual(self.ask("GET", f"/trend?days={q}")[0], 400)

    def test_patterns_most_used_first(self):
        p = self.ask("GET", "/patterns")[1]
        self.assertEqual([x["name"] for x in p], ["yaourt", "omelette"])
        self.assertIsNone(p[1]["kcal"])

    def test_add_a_usual_meal(self):
        status, r = self.ask("POST", "/days/today/meals", {"pattern": "yaourt", "time": "now"})
        self.assertEqual((status, r["synced"], r["n"], r["day"]["totals"]["kcal"]), (201, True, 1, 100))
        self.assertIn('time: "13:05"', self.note("2027-01-06"))
        self.assertIn("source: pattern", self.note("2027-01-06"))

    def test_add_a_typed_meal_on_a_past_day(self):
        meal = {"name": '--kcal "x"\n riz 👨\u200d🍳', "kcal": 500, "protein_g": 20, "carbs_g": 80, "fat_g": 10}
        status, r = self.ask("POST", "/days/2027-01-05/meals", meal)
        self.assertEqual((status, r["n"], r["day"]["meals"][2]["name"]), (201, 3, '--kcal "x" riz 👨\u200d🍳'))
        self.assertIsNone(r["day"]["meals"][2]["time"])
        self.assertEqual(self.note("2027-01-06"), "")

    def test_refused_input_changes_nothing(self):
        good = {"name": "riz", "kcal": 500, "protein_g": 20, "carbs_g": 80, "fat_g": 10}
        before = self.note("2027-01-05")
        for bad in ({}, {**good, "name": " "}, {**good, "name": "x" * 201}, {**good, "kcal": -1}, {**good, "kcal": "500"},
                    {**good, "kcal": True}, {**good, "kcal": 1.5}, {**good, "fat_g": None}, {**good, "time": "25:00"},
                    {**good, "time": "--set"}, {**good, "time": "now"}, {**good, "name": "caf\u007f"}, {**good, "name": "\ud800"}, {"pattern": "inconnu"}, {"pattern": "omelette"}):
            self.assertEqual(self.ask("POST", "/days/2027-01-05/meals", bad)[0], 422, bad)
        for raw, code in (("[]", 400), ("{", 400), ("x" * 20000, 413)):
            self.assertEqual(self.ask("POST", "/days/2027-01-05/meals", raw=raw)[0], code)
        self.assertEqual(self.note("2027-01-05"), before)

    def test_correct_a_meal(self):
        e = {"name": "Soupe", "time": "12:40", "kcal": 300}
        status, r = self.ask("PATCH", "/days/2027-01-05/meals/1", {"kcal": 350, "time": None, "expected": e})
        m = r["day"]["meals"][0]
        self.assertEqual((status, m["kcal"], m["time"], m["photo"], r["day"]["totals"]["kcal"]), (200, 350, None, PHOTO, 430))

    def test_an_old_version_is_refused(self):
        before = self.note("2027-01-05")
        e = {"name": "Soupe", "time": "12:40", "kcal": 999}
        self.assertEqual(self.ask("PATCH", "/days/2027-01-05/meals/1", {"kcal": 1, "expected": e})[0], 409)
        self.assertEqual(self.ask("DELETE", "/days/2027-01-05/meals/1", {"expected": e})[0], 409)
        self.assertEqual(self.ask("DELETE", "/days/2027-01-05/meals/1", {})[0], 422)
        self.assertEqual(self.ask("DELETE", "/days/2027-01-05/meals/9", {"expected": e})[0], 422)
        self.assertEqual(self.ask("DELETE", "/days/2027-01-05/meals/last", {"expected": e})[0], 404)
        self.assertEqual(self.note("2027-01-05"), before)

    def test_remove_a_meal_without_a_time(self):
        e = {"name": "Pomme | poire", "time": None, "kcal": 80}
        status, r = self.ask("DELETE", "/days/2027-01-05/meals/2", {"expected": e})
        self.assertEqual((status, r["day"]["totals"]["kcal"]), (200, 300))

    def test_several_at_once(self):
        ts = [threading.Thread(target=self.ask, args=("POST", "/days/today/meals", {"pattern": "yaourt"})) for _ in range(4)]
        [t.start() for t in ts]
        [t.join() for t in ts]
        self.assertEqual(self.ask("GET", "/days/today")[1]["totals"]["kcal"], 400)

    def test_saved_even_when_github_is_away(self):
        shutil.move(f"{self.tmp.name}/remote.git", f"{self.tmp.name}/away.git")
        status, r = self.ask("POST", "/days/today/meals", {"pattern": "yaourt"})
        self.assertEqual((status, r["synced"], r["day"]["totals"]["kcal"]), (201, False, 100))

    def test_photos(self):
        self.assertEqual(self.ask("GET", f"/photos/{PHOTO}"), (200, JPEG))
        for bad in ("..%2f..%2fvault%2fsecret.md", "2027-01-05-193000-ffff.jpg", ".env", f"{PHOTO}%00", ""):
            self.assertEqual(self.ask("GET", f"/photos/{bad}")[0], 404, bad)

    def test_socket_is_private_and_reused_after_a_crash(self):
        self.assertEqual(os.stat(self.sock).st_mode & 0o777, 0o600)
        self.stop()
        self.start()
        self.assertEqual(self.ask("GET", "/health")[0], 200)

    def test_a_new_vault_log_is_picked_up(self):
        p = f"{self.vault}/.tools/vault-log"
        self.ask("GET", "/health")
        s = open(p).read().replace("def default_date():", "def default_date():\n    return dt.date(2027, 1, 4)\n")
        time.sleep(0.01)
        open(p, "w").write(s)
        self.assertEqual(self.ask("GET", "/days/today")[1]["date"], "2027-01-04")
        self.assertFalse(os.path.exists(f"{self.vault}/.tools/__pycache__"))


if __name__ == "__main__":
    unittest.main()
