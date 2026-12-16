#!/bin/bash
# usage: render.sh <studio> <slug> [--draft] [--clean]
#   voices (optional) → music bed → timeline → render out/<slug>.mp4 + out/<slug>_thumb.jpg
#   --draft  half size, no bloom/grain (about 3x faster)    --clean  hide the handle badge
#   env: TVREEL_GL (default angle), TVREEL_BROWSER (path to a Chrome binary, optional)
set -e
STUDIO="$(cd "$1" && pwd)"; SLUG="$2"; shift 2
HERE="$(cd "$(dirname "$0")" && pwd)"
DRAFT=false; SCALE=1; CLEAN=()
for a in "$@"; do case "$a" in --draft) DRAFT=true; SCALE=0.5;; --clean) CLEAN=(--clean);; esac; done
export npm_config_cache="${npm_config_cache:-${TMPDIR:-/tmp}/tv-reel-npm-cache}"
cd "$STUDIO"; mkdir -p out public/sfx public/music
[ -f public/sfx/static.wav ] || python3 -I "$HERE/make_audio.py" sfx public/sfx >/dev/null
python3 -I "$HERE/voice.py" "$STUDIO" "$SLUG"
python3 -I "$HERE/build_timeline.py" "$STUDIO" "$SLUG" "${CLEAN[@]}"
TL="public/reels/$SLUG/timeline.json"
IFS=$'\t' read -r THUMB_F MUSIC < <(python3 -I -c "
import json,sys;t=json.load(open(sys.argv[1]));s=t['shots'][min(1,len(t['shots'])-1)]
print(int((s['start']+s['dur']*0.55)*t['fps']), t['music']['src'], sep='\t')" "$TL")
case "$MUSIC" in
  music/bed_*) if [ ! -f "public/$MUSIC" ]; then
      IFS=_ read -r _ STYLE BPM SECS <<<"$(basename "$MUSIC" .wav)"
      python3 -I "$HERE/make_audio.py" bed "$STYLE" "$BPM" "$SECS" "public/$MUSIC" >/dev/null; fi;;
esac
python3 -I "$HERE/build_registry.py" "$STUDIO" >/dev/null
BROWSER=(); [ -n "$TVREEL_BROWSER" ] && BROWSER=(--browser-executable="$TVREEL_BROWSER")
GL=(--gl="${TVREEL_GL:-angle}" --chrome-mode=chrome-for-testing "${BROWSER[@]}")
PROPS="{\"slug\":\"$SLUG\",\"draft\":$DRAFT}"
rm -f "out/${SLUG}_thumb.jpg"
LOG="out/${SLUG}_render.log"
if ! npx remotion still src/index.ts Reel "out/${SLUG}_thumb.jpg" --props="$PROPS" --frame="$THUMB_F" --scale=$SCALE "${GL[@]}" --timeout=120000 --log=error >"$LOG" 2>&1; then
  if grep -qi "webgl" "$LOG"; then python3 -I "$HERE/check_frame.py" /nonexistent >/dev/null; fi
  echo "render failed (full log: $STUDIO/$LOG):" >&2; tail -25 "$LOG" >&2; exit 1
fi
python3 -I "$HERE/check_frame.py" "out/${SLUG}_thumb.jpg" >/dev/null
npx remotion render src/index.ts Reel "out/$SLUG.mp4" --props="$PROPS" --scale=$SCALE --crf=19 "${GL[@]}" --timeout=120000 --log=error
echo "done: $STUDIO/out/$SLUG.mp4"
