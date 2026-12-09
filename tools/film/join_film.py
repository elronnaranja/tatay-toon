"""Join the graded chapter pictures render/chNN-picture.mp4 in order into ONE picture file, frame-exact (stream copy, no re-encode).
    python ../../tools/film/join_film.py            (from the film folder) -> render/film-picture.mp4 (needs every chapter; checks the film's total frames)
    python ../../tools/film/join_film.py --partial  -> joins the chapters that exist, in order, to render/film-picture-partial.mp4
Every chapter file must have exactly (f1-f0+1) frames from film.json, or the join stops and says which one is off.
"""
import json, os, subprocess, sys
here = os.getcwd(); R = os.path.join(here, os.environ.get("RENDER_DIR", "render"))
def film_info(here):
    """film.json at the film folder's root (tools/new_film.py writes it); older films keep work/chapters.json."""
    p = os.path.join(here, "film.json")
    if os.path.exists(p): return json.load(open(p, encoding="utf-8-sig"))
    return json.load(open(os.path.join(here, "work", "chapters.json"), encoding="utf-8-sig"))
chs = film_info(here)["chapters"]; partial = "--partial" in sys.argv
def nframes(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", p], capture_output=True, text=True)
    return int(r.stdout.strip().strip(",").split(",")[0])
use, missing, bad = [], [], []
for c in chs:
    p = os.path.join(R, f"ch{c['ch']:02d}-picture.mp4"); want = c["f1"] - c["f0"] + 1
    if not os.path.exists(p): missing.append(c["ch"]); continue
    n = nframes(p)
    if n != want: bad.append(f"ch{c['ch']:02d}: {n} frames, film.json wants {want}")
    use.append(p)
if bad: sys.exit("frame count mismatch:\n  " + "\n  ".join(bad))
if missing and not partial: sys.exit(f"missing chapter pictures: {missing} (use --partial to join what exists)")
if not use: sys.exit("nothing to join")
lst = os.path.join(R, "film-concat.txt"); open(lst, "w").write("".join(f"file '{p.replace(os.sep, '/')}'\n" for p in use))
out = os.path.join(R, "film-picture-partial.mp4" if missing else "film-picture.mp4")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", out], check=True)
n = nframes(out); print(f"joined {len(use)} chapters -> {out}: {n} frames" + (f" (missing {missing})" if missing else ""))
total = sum(c["f1"] - c["f0"] + 1 for c in chs)
if not missing and n != total: sys.exit(f"WRONG TOTAL: {n}, expected {total}")
