#!/bin/bash
# Queue for anything that opens a browser: two at a time over every copy of the park. tools/slot.sh node tools/round.mjs …
# ALONE=1 tools/slot.sh node tools/pace-at.mjs …   waits for both places, so nothing else is drawing while it measures.
# Also brings up this copy's server when nobody has, and the last one out stops it.
D=/Users/joelwong/.t3/worktrees/portfolio/sunpark/tmp/slots; mkdir -p "$D"; MINE=()
ROOT=$(cd "$(dirname "$0")/.." && pwd); case "$ROOT" in *-light) PORT=5481;; *) PORT=5480;; esac; S=$D/../server-$PORT
up() { curl -s -m 5 -o /dev/null "localhost:$PORT"; }
leave() {
  rm -f "$D/../wait-$$"; for s in "${MINE[@]}"; do rm -f "$D/$s/pid" "$D/$s/port"; rmdir "$D/$s" 2>/dev/null; done; MINE=()
  grep -qx "$PORT" "$D"/*/port 2>/dev/null && return
  [ -f "$S/pid" ] && kill "$(cat "$S/pid")" 2>/dev/null; rm -f "$S/pid"; rmdir "$S" 2>/dev/null; }
trap leave EXIT; trap 'exit 130' INT TERM
take() { # a place whose owner has gone is free again
  if mkdir "$D/$1" 2>/dev/null; then echo $$ > "$D/$1/pid"; echo $PORT > "$D/$1/port"; MINE+=("$1"); return 0; fi
  local p; p=$(cat "$D/$1/pid" 2>/dev/null); if [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null; then rm -f "$D/$1/pid" "$D/$1/port"; rmdir "$D/$1" 2>/dev/null; fi; return 1; }
held() { # somebody is waiting to measure alone: ordinary work lets them go first
  local f p; for f in "$D"/../wait-*; do [ -e "$f" ] || continue; p=${f##*-}; if kill -0 "$p" 2>/dev/null; then return 0; fi; rm -f "$f"; done; return 1; }
if [ -n "$ALONE" ]; then : > "$D/../wait-$$"; for s in 1 2; do until take $s; do sleep 1; done; done
rm -f "$D/../wait-$$"
else until ! held && { take 1 || take 2; }; do sleep 1; done; fi
if ! up; then
  p=$(cat "$S/pid" 2>/dev/null); if [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null; then rm -f "$S/pid"; rmdir "$S" 2>/dev/null; fi
  if mkdir "$S" 2>/dev/null; then (cd "$ROOT" && exec node_modules/.bin/vite --port $PORT --strictPort) >/dev/null 2>&1 & echo $! > "$S/pid"; fi
  for i in $(seq 60); do up && break; sleep .5; done
fi
"$@"
