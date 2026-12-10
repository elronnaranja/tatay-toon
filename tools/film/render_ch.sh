#!/usr/bin/env bash
# Render one chapter of a tatay-toon film: frames -> dissolve blends -> graded picture mp4 -> gates -> contact sheet -> brightness.
#
#   bash tools/film/render_ch.sh <film folder> <N> [first-last] [--preview]
#     e.g.  bash tools/film/render_ch.sh projects/my-film 3
#           bash tools/film/render_ch.sh projects/my-film 1 0-300 --preview
#
# --preview (or PREVIEW=1): FAST SMALL VERSION FIRST. 540x960, half-size shadow map, lighter jpeg and encode, into render/preview/.
#   Measured on Black and white ch01 (2026-12-09): about 25 % faster per frame and a file about 7x smaller (phone review pages load fast, fewer 32 MiB parts). Use it for every look, camera and timing check; render full size only after the preview passes and Elron has seen it.
#   The preview runs the SAME gates as full size (2026-12-11, Elron approved "same gates at preview and full size"): frame_check, qa_motion, brightness.
#   Its dark floor is stricter (PREVIEW_DARK, default 0.465): a 2026-12-11 film measured 0.457 at preview and 0.448 at full size on the same chapter.
# Exit status is frame_check's (non-zero = the chapter is NOT done; RD/chNN-check.txt lists the frames). qa_motion must PASS too.
# Needs: node, python+PIL+numpy+opencv, ffmpeg, playwright (`npm install` in tools/, or PW=<playwright index.mjs>).
# Several chapters may render at once (each has its own log and folders). Frame numbers are CHAPTER-LOCAL (0 = the chapter's first frame).
# The grade: eq gamma 1.25 + screen glow (blurred highlights, 0.4), as approved on the tax story and Black and white.
# Live board: the render log prints "frame N/M s/frame" (do not silence it).
set -u
TOOLS="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$TOOLS/../.." && pwd)"
FILM="${1:?film folder, e.g. projects/my-film}"; shift
PREVIEW="${PREVIEW:-}"; ARGS=()
for a in "$@"; do if [ "$a" = "--preview" ]; then PREVIEW=1; else ARGS+=("$a"); fi; done
CH="${ARGS[0]:?chapter number}"; RANGE="${ARGS[1]:-}"; NN=$(printf '%02d' "$CH")
cd "$FILM" || exit 1; FILMDIR="$(pwd)"
PW="${PW:-$ROOT/tools/node_modules/playwright/index.mjs}"
if [ -n "$PREVIEW" ]; then VW=540; VH=960; Q=0.85; CRF=23; PRESET=veryfast; RD="${RENDER_DIR:-render/preview}"; else VW=1080; VH=1920; Q=0.92; CRF=16; PRESET=medium; RD="${RENDER_DIR:-render}"; fi
export PW WEBROOT=. VIEW_W=$VW VIEW_H=$VH CANVAS=out QUALITY=$Q RD
export CHPRE="${CHPRE:-}"   # CHPRE=ph renders placeholder chapters phNN.js (pipeline dry run)
mkdir -p "$RD"; LOG="$RD/ch${NN}-render.log"; : > "$LOG"
INFO=$(node "$TOOLS/chinfo.mjs" "$CH" --lint --captions) || { echo "chapter $CH did not load (see above)"; exit 1; }
echo "$INFO" > "$RD/ch${NN}-info.json"   # frame_check.py reads the cuts, dissolves and caption boxes from it
VO="${VO:-$(python -c "import json,os; p='film.json'; print(json.load(open(p,encoding='utf-8-sig')).get('vo','') if os.path.exists(p) else '')")}"   # full-film voice-over, for the cue-end check
TOTAL=$(echo "$INFO" | python -c "import json,sys; print(json.load(sys.stdin)['total'])")
DIS=$(echo "$INFO" | python -c "import json,sys; d=json.load(sys.stdin); print(','.join(f'{a}-{b}' for a,b in d['dissolves']))")
echo "$INFO" | python -c "
import json,sys; d=json.load(sys.stdin); l=d.get('lint') or {}
print('LINT errors:', l.get('errors')); print('LINT warnings:', l.get('warnings'))
sys.exit(1 if l.get('errors') else 0)" || { echo "lint errors: fix them first"; exit 1; }
if [ -n "$RANGE" ]; then FIRST=${RANGE%-*}; LAST=${RANGE#*-}; PART="-part"; else FIRST=0; LAST=$((TOTAL-1)); PART=""; fi
echo "chapter $CH: frames $FIRST-$LAST of $TOTAL at ${VW}x${VH}${PREVIEW:+ (preview)}, dissolves: ${DIS:-none}"
T0=$(date +%s)
rm -rf "$RD/ch$NN" "$RD/ch${NN}A"
PAGE="web/index.html?w=$VW&h=$VH&ch=$CH${CHPRE:+&pre=$CHPRE}" node "$ROOT/tools/render_pc.mjs" "$RD/ch$NN" "$FIRST-$LAST" > "$LOG" 2>&1
tail -1 "$LOG"
if [ -n "$DIS" ]; then
  # only the dissolve frames that lie inside the rendered range
  SPEC=$(python - "$DIS" "$FIRST" "$LAST" <<'PY'
import sys
out=[]
for part in sys.argv[1].split(','):
    a,b=map(int,part.split('-')); a=max(a,int(sys.argv[2])); b=min(b,int(sys.argv[3]))
    if a<=b: out.append(f'{a}-{b}')
print(','.join(out))
PY
)
  if [ -n "$SPEC" ]; then
    PAGE="web/index.html?w=$VW&h=$VH&ch=$CH&cam=A${CHPRE:+&pre=$CHPRE}" node "$ROOT/tools/render_pc.mjs" "$RD/ch${NN}A" "$SPEC" > "$RD/ch${NN}A-render.log" 2>&1
    python - "$NN" "$DIS" "$FIRST" "$LAST" <<'PY'
import sys, os
from PIL import Image
RD=os.environ['RD']
nn=sys.argv[1]; first=int(sys.argv[3]); last=int(sys.argv[4])
for part in sys.argv[2].split(','):
    s,e=map(int,part.split('-')); n=e-s+2   # 12-frame blend: smoothstep from the old camera (A) to the new shot
    for f in range(s,e+1):
        if f<first or f>last: continue
        a=(f-s+1)/n; a=a*a*(3-2*a)
        A=Image.open(f'{RD}/ch{nn}A/f{f:04d}.jpg').convert('RGB'); B=Image.open(f'{RD}/ch{nn}/f{f:04d}.jpg').convert('RGB')
        Image.blend(A,B,a).save(f'{RD}/ch{nn}/f{f:04d}.jpg',quality=93)
PY
  fi
fi
O="$RD/ch${NN}-picture${PART}.mp4"; rm -f "$O"
GLOW=$(( 20 * VH / 1920 ))
# per-film grade (film.json "grade": {"gamma": 1.25, "glow": 0.4}); the default is the approved tax-story / Black and white grade
GAMMA=$(python -c "import json,os; p='film.json'; print((json.load(open(p,encoding='utf-8-sig')).get('grade') or {}).get('gamma',1.25) if os.path.exists(p) else 1.25)")
GLOWOP=$(python -c "import json,os; p='film.json'; print((json.load(open(p,encoding='utf-8-sig')).get('grade') or {}).get('glow',0.4) if os.path.exists(p) else 0.4)")
ffmpeg -y -loglevel error -framerate 30 -start_number "$FIRST" -i "$RD/ch$NN/f%04d.jpg" -vf "eq=gamma=$GAMMA,format=gbrp,split[a][b];[b]curves=all='0/0 0.5/0 1/1',gblur=sigma=$GLOW[g];[a][g]blend=all_mode=screen:all_opacity=$GLOWOP,format=yuv420p" -c:v libx264 -preset $PRESET -crf $CRF -r 30 -an "$O"
echo "encoded $O ($(( LAST-FIRST+1 )) frames in $(( $(date +%s) - T0 )) s)"
# QA gate on preview AND full size: spikes, caption safe area, cue ends, brightness. Its status is the script's exit status.
VOARG=(); [ -n "$VO" ] && [ -f "$VO" ] && VOARG=(--vo "$VO")
DARKARG=(); [ -n "$PREVIEW" ] && DARKARG=(--dark "${PREVIEW_DARK:-0.465}")
python "$TOOLS/frame_check.py" "$CH" --video "$O" --info "$RD/ch${NN}-info.json" --first "$FIRST" "${VOARG[@]}" "${DARKARG[@]}" | tee "$RD/ch${NN}-check.txt"; CHECK=${PIPESTATUS[0]}
# Calm camera gate (Elron 2026-12-04 "Avoid too much camera movements"): must PASS on the preview and the full render.
python "$ROOT/tools/qa_motion.py" "$FILMDIR/$O" 2>&1 | tee "$RD/ch${NN}-qa.txt"; QA=${PIPESTATUS[0]}
python "$TOOLS/sheet_frames.py" "$RD/ch$NN" "$RD/ch${NN}-contact.jpg" "$(python -c "
a,b=$FIRST,$LAST; n=12; print(','.join(str(a+round((b-a)*(i+0.5)/n)) for i in range(n)))")" 6 360
python "$TOOLS/brightness.py" "$O" | tee "$RD/ch${NN}-bright.txt"
echo "contact sheet: $RD/ch${NN}-contact.jpg"
if [ "$CHECK" -ne 0 ]; then echo "FRAME CHECK FAILED: see $RD/ch${NN}-check.txt (chapter-local frame numbers)"; fi
if [ "$QA" -ne 0 ]; then echo "CALM CAMERA GATE FAILED: see $RD/ch${NN}-qa.txt"; [ "$CHECK" -eq 0 ] && CHECK=3; fi
exit "$CHECK"
