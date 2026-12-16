#!/bin/bash
# usage: still.sh <studio> <slug> <seconds> [scale]  → out/<slug>_<seconds>.png (run render.sh or build_timeline.py first)
set -e
STUDIO="$(cd "$1" && pwd)"; SLUG="$2"; SEC="$3"; SCALE="${4:-0.5}"
export npm_config_cache="${npm_config_cache:-${TMPDIR:-/tmp}/tv-reel-npm-cache}"
cd "$STUDIO"
F=$(python3 -I -c "import sys;print(int(float(sys.argv[1])*30))" "$SEC")
BROWSER=(); [ -n "$TVREEL_BROWSER" ] && BROWSER=(--browser-executable="$TVREEL_BROWSER")
npx remotion still src/index.ts Reel "out/${SLUG}_${SEC}.png" --props="{\"slug\":\"$SLUG\",\"draft\":false}" --frame="$F" --scale="$SCALE" --gl="${TVREEL_GL:-angle}" --chrome-mode=chrome-for-testing "${BROWSER[@]}" --timeout=120000 --log=error
echo "$STUDIO/out/${SLUG}_${SEC}.png"
