#!/bin/bash
# usage: init.sh <studio_dir> — creates the tv-reel studio (Remotion project) once; safe to re-run (repairs)
set -e
DIR="$1"; HERE="$(cd "$(dirname "$0")/.." && pwd)"
[ -n "$DIR" ] || { echo "usage: init.sh <studio_dir>"; exit 1; }
for b in node npm python3 ffmpeg; do command -v $b >/dev/null || { echo "missing: $b (see README: Install)"; exit 1; }; done
mkdir -p "$DIR"
(cd "$HERE/template" && find . -type f) | while read -r f; do
  case "$f" in ./src/reels/*) [ -e "$DIR/$f" ] && continue;; esac
  mkdir -p "$DIR/$(dirname "$f")"; cp "$HERE/template/$f" "$DIR/$f"
done
cd "$DIR"
export npm_config_cache="${npm_config_cache:-${TMPDIR:-/tmp}/tv-reel-npm-cache}"
if [ ! -d node_modules/@remotion/three ]; then
  echo "installing Remotion + three.js (a few minutes the first time)…"
  npm install --silent --no-audit --no-fund
fi
mkdir -p public/sfx public/music src/reels
[ -f public/sfx/static.wav ] || python3 -I "$HERE/scripts/make_audio.py" sfx public/sfx >/dev/null
for ex in "$HERE"/examples/*/; do n=$(basename "$ex"); [ -d "src/reels/$n" ] || cp -R "${ex%/}" src/reels/; done
python3 -I "$HERE/scripts/build_registry.py" "$PWD" >/dev/null
echo "studio ready: $PWD"
