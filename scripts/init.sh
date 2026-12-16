#!/bin/bash
# usage: init.sh <studio_dir> — creates the tv-reel studio (Remotion project) once
set -e
DIR="$1"; HERE="$(cd "$(dirname "$0")/.." && pwd)"
[ -n "$DIR" ] || { echo "usage: init.sh <studio_dir>"; exit 1; }
mkdir -p "$DIR"
(cd "$HERE/template" && find . -type f) | while read -r f; do
  case "$f" in ./src/reels/*) [ -e "$DIR/$f" ] && continue;; esac
  mkdir -p "$DIR/$(dirname "$f")"; cp "$HERE/template/$f" "$DIR/$f"
done
cd "$DIR"
export npm_config_cache="${npm_config_cache:-${TMPDIR:-/tmp}/tv-reel-npm-cache}"
if [ ! -d node_modules/@remotion/three ]; then
  npm install --silent --no-audit --no-fund
fi
echo "studio ready: $PWD"
