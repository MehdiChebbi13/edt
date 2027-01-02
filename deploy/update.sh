#!/usr/bin/env bash
# Installs or updates the bridge, then the app. Run it on the server as your normal user:
#
#   bash update.sh                 latest version
#   bash update.sh 1a2b3c4         one exact version (the commit, as shown on GitHub)
#
# The previous image and files are kept; "bash update.sh --undo" goes back to them.
set -euo pipefail

REPO=MehdiChebbi13/edt
IMAGE=ghcr.io/mehdichebbi13/edt
APP="$HOME/edt"
BRIDGE="$HOME/vault-bridge"
BACKUP="$HOME/edt-previous"
UNIT=/etc/systemd/system/vault-bridge.service
SUDO=${SUDO-sudo}

say() { printf '\n== %s\n' "$*"; }
stop() { printf '\nSTOPPED: %s\n' "$*" >&2; exit 1; }
compose() { (cd "$APP" && $SUDO docker compose "$@"); }

wait_for_app() {
  for _ in $(seq 40); do
    if compose exec -T edt node -e "fetch('http://127.0.0.1:3000/manifest.webmanifest').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" 2>/dev/null; then return 0; fi
    sleep 2
  done
  return 1
}

# Puts back the files kept in a folder, and the image kept under a tag.
restore() {
  local from=$1 tag=$2
  $SUDO docker tag "$IMAGE:$tag" "$IMAGE:latest"
  cp "$from/compose.yml" "$APP/compose.yml"
  if [ -f "$from/vault_bridge.py" ]; then
    cp "$from/vault_bridge.py" "$BRIDGE/vault_bridge.py"
    $SUDO tee "$UNIT" <"$from/vault-bridge.service" >/dev/null
    $SUDO systemctl daemon-reload
    $SUDO systemctl restart vault-bridge
  else
    $SUDO systemctl disable -q --now vault-bridge || true
  fi
}

go_back() {
  say "Going back to the previous version"
  restore "$@"
  compose up -d --pull never
  wait_for_app || stop "the app does not answer: cd ~/edt && sudo docker compose logs --tail 50 edt"
}

[ "$(id -u)" != 0 ] || stop "run it as your normal user, without sudo"
if [ "${1-}" = --undo ]; then
  [ -f "$BACKUP/compose.yml" ] || stop "no previous version to go back to"
  go_back "$BACKUP" previous
  say "Done, the previous version is running"
  exit 0
fi
# The exact commit, so that the files and the image always belong together.
REF=${1:-$(git ls-remote "https://github.com/$REPO" refs/heads/main | cut -f1)}
[ -n "$REF" ] || stop "could not reach GitHub"
TAG="sha-${REF:0:7}"

say "Checking this server"
[ -f "$APP/.env" ] || stop "$APP/.env is missing, the app was never installed here"
VAULT="$HOME/vault"
grep -q -- '--expect' "$VAULT/.tools/vault-log" 2>/dev/null || git -C "$VAULT" pull -q --ff-only || true
grep -q -- '--expect' "$VAULT/.tools/vault-log" || stop "vault-log is too old in $VAULT: update the vault first"
/usr/bin/python3 -c 'import yaml' || stop "PyYAML is missing for /usr/bin/python3: sudo apt install python3-yaml"
[ "$(id -u)" = 1000 ] || stop "the app in its container is user 1000, you are $(id -u): it could not open the bridge"

say "Downloading version $REF"
NEW=$(mktemp -d)
mkdir "$NEW/current"
trap 'rm -rf "$NEW"' EXIT
for f in bridge/vault_bridge.py deploy/vault-bridge.service deploy/compose.yml; do
  curl -fsSL "${SOURCE:-https://raw.githubusercontent.com/$REPO}/$REF/$f" -o "$NEW/${f##*/}" || stop "could not download $f"
done
/usr/bin/python3 -c 'import ast,sys; ast.parse(open(sys.argv[1]).read())' "$NEW/vault_bridge.py"
$SUDO docker pull -q "$IMAGE:$TAG" || stop "the image of version $REF is not on GitHub yet, try again in a few minutes"

say "Keeping the current version aside"
CURRENT=$(compose images -q edt | head -1)
[ -n "$CURRENT" ] || stop "the app is not running: cd ~/edt && sudo docker compose up -d"
cp "$APP/compose.yml" "$NEW/current/"
if [ -f "$BRIDGE/vault_bridge.py" ] && [ -f "$UNIT" ]; then cp "$BRIDGE/vault_bridge.py" "$UNIT" "$NEW/current/"; fi
$SUDO docker tag "$CURRENT" "$IMAGE:current"

say "Starting the bridge"
mkdir -p "$BRIDGE/run"
chmod 700 "$BRIDGE/run"
cp "$NEW/vault_bridge.py" "$BRIDGE/vault_bridge.py"
sed -e "s#@USER@#$(id -un)#" -e "s#@HOME@#$HOME#g" "$NEW/vault-bridge.service" | $SUDO tee "$UNIT" >/dev/null
$SUDO systemctl daemon-reload
$SUDO systemctl enable -q vault-bridge
$SUDO systemctl restart vault-bridge
ok=
for _ in $(seq 20); do
  if curl -fsS --unix-socket "$BRIDGE/run/bridge.sock" http://bridge/days/today >/dev/null 2>&1; then ok=1; break; fi
  sleep 1
done
if [ -z "$ok" ]; then
  $SUDO journalctl -u vault-bridge -n 20 --no-pager || true
  restore "$NEW/current" current
  stop "the new bridge does not answer. The old files are back, the app was not touched"
fi

if ! $SUDO systemd-run --quiet --wait --pipe -p User="$(id -un)" -p ProtectSystem=strict -p ReadWritePaths="$HOME" \
  -p PrivateTmp=yes -p NoNewPrivileges=yes git -C "$VAULT" push --dry-run -q; then
  echo "WARNING: the bridge can't push to GitHub. Meals will be saved here, and sent at the next push."
fi

say "Updating the app"
$SUDO docker tag "$IMAGE:$TAG" "$IMAGE:latest"
cp "$NEW/compose.yml" "$APP/compose.yml"
compose up -d --pull never || { go_back "$NEW/current" current; stop "the new version did not start, the previous one is back"; }
wait_for_app || { go_back "$NEW/current" current; stop "the new version did not answer, the previous one is back"; }
compose exec -T edt node -e "require('http').get({socketPath:'/pont/bridge.sock',path:'/health'},r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))" ||
  { go_back "$NEW/current" current; stop "the app can't reach the bridge, the previous version is back"; }

# Only a version that works, and is a different one, replaces what --undo goes back to.
if [ "$($SUDO docker image inspect -f '{{.Id}}' "$IMAGE:current")" != "$($SUDO docker image inspect -f '{{.Id}}' "$IMAGE:latest")" ]; then
  rm -rf "$BACKUP"
  cp -r "$NEW/current" "$BACKUP"
  $SUDO docker tag "$IMAGE:current" "$IMAGE:previous"
fi
$SUDO docker rmi "$IMAGE:current" "$IMAGE:$TAG" >/dev/null || true
$SUDO docker image prune -f >/dev/null || true

say "Done"
free -h | sed -n 1,3p
