#!/usr/bin/env python3
"""Bridge between the web app and the Obsidian vault.

Answers over a Unix socket only. Reads notes with vault-log's own code and
makes every change by running vault-log, so the app and the assistant follow
the same rules. It never writes a file itself. Standard library only, apart
from PyYAML, which vault-log already needs.

    OBSIDIAN_VAULT_PATH  the vault            (default ~/vault)
    MEAL_PHOTOS_PATH     the meal photos      (default ~/meal-photos)
    BRIDGE_SOCKET        where to listen      (default ~/vault-bridge/run/bridge.sock)
"""
import datetime as dt
import http.server
import importlib.machinery
import importlib.util
import json
import os
import re
import socket
import socketserver
import subprocess
import sys
import threading
from urllib.parse import parse_qs, unquote, urlsplit

sys.dont_write_bytecode = True
HOME = os.path.expanduser("~")
VAULT = os.environ.setdefault("OBSIDIAN_VAULT_PATH", os.path.join(HOME, "vault"))
PHOTOS = os.environ.setdefault("MEAL_PHOTOS_PATH", os.path.join(HOME, "meal-photos"))
SOCKET = os.environ.get("BRIDGE_SOCKET", os.path.join(HOME, "vault-bridge", "run", "bridge.sock"))
SCRIPT = os.path.join(VAULT, ".tools", "vault-log")
MACROS = {"kcal": ("--kcal", 10000), "protein_g": ("--p", 1000), "carbs_g": ("--c", 1000), "fat_g": ("--f", 1000)}
MEAL_KEYS = ["name", "time", *MACROS, "source", "photo"]
PHOTO = re.compile(r"(\d{4})-\d{2}-\d{2}-\d{6}-[0-9a-f]{4}\.(jpg|png|webp)")
# YAML refuses these: one of them in a name would make the whole note unreadable.
UNREADABLE = re.compile("[\x00-\x1f\x7f-\x9f\ud800-\udfff\ufffe\uffff]")
TYPES = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}
MAX_BODY = 16 * 1024
TIMEOUT_S = 90


class Problem(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


# ------------------------------------------------------------- reading ----

_loaded = {"stamp": None, "module": None}
_loading = threading.Lock()


def vault_log():
    """vault-log as a module, loaded again when the vault brings a new version."""
    with _loading:
        stamp = os.stat(SCRIPT).st_mtime_ns
        if stamp != _loaded["stamp"]:
            loader = importlib.machinery.SourceFileLoader("vault_log", SCRIPT)
            module = importlib.util.module_from_spec(importlib.util.spec_from_loader("vault_log", loader))
            loader.exec_module(module)
            _loaded.update(stamp=stamp, module=module)
        return _loaded["module"]


def read_date(raw):
    today = vault_log().default_date()
    if raw == "today":
        return today
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw):
        raise Problem(400, "date must be YYYY-MM-DD")
    try:
        d = dt.date.fromisoformat(raw)
    except ValueError:
        raise Problem(400, "this date does not exist")
    if d > today:
        raise Problem(400, "this day is in the future")
    return d


def load_note(d):
    vl = vault_log()
    try:
        fm, _, exists = vl.load(d)
    except Exception as e:
        raise Problem(500, f"the note of {d} can't be read: {type(e).__name__}")
    return fm, exists


def totals(meals):
    return {k: sum(int(m.get(k) or 0) for m in meals) for k in MACROS}


def numbers(source):
    """The macros that are really numbers: a usual meal can still say TBD."""
    return {k: source[k] if type(source.get(k)) in (int, float) else None for k in MACROS}


def day(d):
    vl = vault_log()
    fm, _ = load_note(d)
    meals = fm.get("meals") or []
    return {
        "date": d.isoformat(),
        "today": vl.default_date().isoformat(),
        "meals": [{"n": i, **{k: m.get(k) for k in MEAL_KEYS}} for i, m in enumerate(meals, 1)],
        "totals": totals(meals),
        "targets": numbers(vl.patterns().get("macro_targets") or {}),
    }


def trend(query):
    d = read_date(query.get("to", ["today"])[0])
    raw = query.get("days", ["7"])[0]
    if not raw.isdigit() or not 1 <= int(raw) <= 31:
        raise Problem(400, "days must be between 1 and 31")
    out = []
    for back in range(int(raw) - 1, -1, -1):
        one = d - dt.timedelta(days=back)
        try:
            meals = load_note(one)[0].get("meals") or []
        except Problem:  # one broken note must not hide the others
            meals = []
        out.append({"date": one.isoformat(), "kcal": totals(meals)["kcal"] if meals else None})
    return out


def patterns():
    usual = vault_log().patterns().get("usual_meals") or []
    rows = [{"name": str(p["name"]), "seen": int(p.get("seen") or 0), **numbers(p)}
            for p in usual if p.get("name")]
    return sorted(rows, key=lambda p: -p["seen"])


# ------------------------------------------------------------- writing ----

def text(body, key):
    v = body.get(key)
    if not isinstance(v, str) or not v.strip():
        raise Problem(422, f"{key} is missing")
    v = " ".join(v.split())
    if len(v) > 200:
        raise Problem(422, f"{key} is too long")
    if UNREADABLE.search(v):
        raise Problem(422, f"{key} contains a character that can't be saved")
    return v


def macro_args(body, required):
    args = []
    for k, (flag, top) in MACROS.items():
        v = body.get(k)
        if v is None and not required:
            continue
        if type(v) is not int or not 0 <= v <= top:
            raise Problem(422, f"{k} must be a whole number between 0 and {top}")
        args.append(f"{flag}={v}")
    return args


def time_arg(v):
    if not isinstance(v, str) or not (v == "now" or re.fullmatch(r"\d{2}:\d{2}", v)):
        raise Problem(422, "time must be HH:MM")
    return f"--time={v}"


def expected(body):
    e = body.get("expected")
    if not isinstance(e, dict) or not isinstance(e.get("name"), str):
        raise Problem(422, "expected is missing")
    return f"--expect={e['name']}|{e.get('time') or ''}|{e.get('kcal')}"


def run(d, *args):
    """One vault-log command. Returns whether GitHub has it too."""
    day_args = [] if d == vault_log().default_date() else [f"--date={d}"]
    try:
        r = subprocess.run([sys.executable, SCRIPT, *day_args, *args], capture_output=True, text=True,
                           timeout=TIMEOUT_S)
    except subprocess.TimeoutExpired:
        raise Problem(504, "the vault did not answer in time; reload the day before trying again")
    if r.returncode == 0:
        return "committed and pushed" in r.stdout or "nothing changed" in r.stdout
    reason = r.stderr.strip()
    if r.returncode == 2 and "REFUSED: " in reason:
        reason = reason.split("REFUSED: ", 1)[1]
        raise Problem(409 if "changed since" in reason else 422, reason)
    print(f"vault-log failed ({r.returncode}): {reason[-500:]}", file=sys.stderr, flush=True)
    raise Problem(500, "the meal could not be saved")


def add_meal(d, body):
    when = [time_arg(body["time"])] if body.get("time") is not None else []
    if body.get("pattern") is not None:
        name = text(body, "pattern")
        synced = run(d, "meal", f"--pattern={name}", *when)
    else:
        name = text(body, "name")
        synced = run(d, "meal", *macro_args(body, True), *when, "--", name)
    result = day(d)
    added = [m["n"] for m in result["meals"] if m["name"].casefold() == name.casefold()]
    return {"day": result, "synced": synced, "n": added[-1] if added else None}


def fix_meal(d, n, body):
    args = macro_args(body, False)
    if "name" in body:
        args.append(f"--name={text(body, 'name')}")
    if "time" in body:
        args.append("--clear-time" if body["time"] is None else time_arg(body["time"]))
    if not args:
        raise Problem(422, "nothing to change")
    synced = run(d, "fix", n, *args, expected(body))
    return {"day": day(d), "synced": synced}


def delete_meal(d, n, body):
    synced = run(d, "delete-meal", n, expected(body))
    return {"day": day(d), "synced": synced}


# -------------------------------------------------------------- server ----

class Handler(http.server.BaseHTTPRequestHandler):
    server_version = "vault-bridge"
    sys_version = ""
    timeout = 120

    def log_message(self, *a):  # meals stay out of the system log
        pass

    def answer(self, status, body, kind="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("content-type", kind)
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def body(self):
        size = self.headers.get("content-length", "")
        if not size.isdigit() or int(size) > MAX_BODY:
            raise Problem(413, "body missing or too large")
        try:
            b = json.loads(self.rfile.read(int(size)))
        except ValueError:
            b = None
        if not isinstance(b, dict):
            raise Problem(400, "body must be a JSON object")
        return b

    def photo(self, name):
        m = PHOTO.fullmatch(name)
        path = m and os.path.join(PHOTOS, m.group(1), name)
        if not m or not os.path.isfile(path):
            raise Problem(404, "no such photo")
        with open(path, "rb") as f:
            self.answer(200, f.read(), TYPES[m.group(2)])

    def route(self):
        url = urlsplit(self.path)
        parts = [unquote(p) for p in url.path.strip("/").split("/")]
        match (self.command, *parts):
            case ("GET", "health"):
                vault_log()
                self.answer(200, {"ok": True})
            case ("GET", "days", raw):
                self.answer(200, day(read_date(raw)))
            case ("GET", "trend"):
                self.answer(200, trend(parse_qs(url.query)))
            case ("GET", "patterns"):
                self.answer(200, patterns())
            case ("GET", "photos", name):
                self.photo(name)
            case ("POST", "days", raw, "meals"):
                self.answer(201, add_meal(read_date(raw), self.body()))
            case ("PATCH", "days", raw, "meals", n) if re.fullmatch(r"[1-9]\d{0,2}", n):
                self.answer(200, fix_meal(read_date(raw), n, self.body()))
            case ("DELETE", "days", raw, "meals", n) if re.fullmatch(r"[1-9]\d{0,2}", n):
                self.answer(200, delete_meal(read_date(raw), n, self.body()))
            case _:
                raise Problem(404, "unknown request")

    def handle_any(self):
        try:
            self.route()
        except Problem as e:
            self.answer(e.status, {"error": str(e)})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:
            print(f"{self.command} failed: {type(e).__name__}: {e}", file=sys.stderr, flush=True)
            self.answer(500, {"error": "internal error"})

    do_GET = do_POST = do_PATCH = do_DELETE = handle_any


class Server(socketserver.ThreadingMixIn, socketserver.UnixStreamServer):
    daemon_threads = True
    request_queue_size = 32


def serve(path=SOCKET):
    os.makedirs(os.path.dirname(path), mode=0o700, exist_ok=True)
    if os.path.exists(path):
        probe = socket.socket(socket.AF_UNIX)
        try:
            probe.connect(path)
        except OSError:
            os.unlink(path)  # left by a previous run
        else:
            sys.exit(f"already running on {path}")
        finally:
            probe.close()
    old = os.umask(0o177)  # the socket is ours alone
    try:
        server = Server(path, Handler)
    finally:
        os.umask(old)
    print(f"listening on {path}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    serve()
