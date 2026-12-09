"""Soften the chapter joins of render/film-picture.mp4 with 12-frame dissolves (from "Black and white", 2026-12-04).
Chapters are built apart, so each join is a hard cut; a calm film wants a dissolve there. Frame-exact, keeps the frame count:
over B-6..B+5 the outgoing chapter blends into the incoming one (held first/last frames). Re-encoded like render_ch.sh (libx264 crf 16, yuv420p, 30 fps).
Chapters listed in film.json "hard_joins" keep their cut.
    python ../../tools/film/dissolve_joins.py   (from the film folder) -> render/film-picture-dj.mp4
"""
import json, os, subprocess
import numpy as np
here = os.getcwd(); R = os.path.join(here, os.environ.get("RENDER_DIR", "render"))
def film_info(here):
    """film.json at the film folder's root (tools/new_film.py writes it); older films keep work/chapters.json."""
    p = os.path.join(here, "film.json")
    if os.path.exists(p): return json.load(open(p, encoding="utf-8-sig"))
    return json.load(open(os.path.join(here, "work", "chapters.json"), encoding="utf-8-sig"))
FI = film_info(here); chs = FI["chapters"]; HALF = 6
src, out = os.path.join(R, "film-picture.mp4"), os.path.join(R, "film-picture-dj.mp4")
W, H = map(int, subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip().split(",")[:2])
joins = [c["f0"] for c in chs[1:] if c["ch"] not in FI.get("hard_joins", [])]

def grab(n):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", f"select=eq(n\\,{n})", "-vframes", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(H, W, 3).astype(np.float32)

first = {b: grab(b) for b in joins}; last = {b: grab(b - 1) for b in joins}
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-r", "30", out], stdin=subprocess.PIPE)
n, fs = 0, W * H * 3
while True:
    buf = dec.stdout.read(fs)
    if len(buf) < fs: break
    fr = None
    for b in joins:
        if b - HALF <= n < b + HALF:
            a = (n - (b - HALF) + 0.5) / (2 * HALF); a = a * a * (3 - 2 * a)
            cur = np.frombuffer(buf, np.uint8).reshape(H, W, 3).astype(np.float32)
            A, B = (cur, first[b]) if n < b else (last[b], cur)
            fr = np.clip(A * (1 - a) + B * a + 0.5, 0, 255).astype(np.uint8).tobytes()
    enc.stdin.write(fr if fr is not None else buf); n += 1
enc.stdin.close(); enc.wait(); dec.wait()
print(f"{n} frames -> {out} (dissolves at {joins})")
