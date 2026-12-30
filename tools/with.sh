#!/bin/bash
# runs the park's server just for as long as one command takes. tools/with.sh node tools/pace.mjs ""
cd "$(dirname "$0")/.."; npx vite --port 5480 --strictPort >/dev/null 2>&1 & S=$!
trap 'pkill -P $S 2>/dev/null; kill $S 2>/dev/null' EXIT
for i in $(seq 60); do curl -s -o /dev/null localhost:5480 && break; sleep .5; done
"$@"
