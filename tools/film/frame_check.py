"""frame_check.py: the automatic QA gate for chapter-built toon films (Elron 2026-12-03).
render_ch.sh runs it after the grade; builders fix until it prints PASS, before anyone reviews the chapter.

    python frame_check.py <ch> [--video render/chNN-picture.mp4] [--info chNN.json] [--plan SHOT-PLAN.md] [--words film.json "words"] [--first N]
Runs on the 540x960 preview too (render_ch.sh, 2026-12-11), with a stricter dark floor there, so the full-size render needs no fix round.

Exit 0 = PASS, 1 = FAIL (a short list of chapter-local frame numbers per check), 2 = could not run.
Checks (all on the GRADED picture, frame numbers chapter-local, 0 = the chapter's first frame):
  1. spike    one-frame jump: mean |luma diff| to the previous frame on a 135x240 grey copy is > --spike (0.07) AND > --ratio (3) x the median of its
              calm neighbours (5 frames each side). Allowed: planned hard cuts (chapter HARD_CUTS export, else the shot-plan rows that say "HARD CUT")
              every DISSOLVES window (first frame .. last frame + 1) and every planned impact KICK (kick frame - 1 .. + 3). Also a one-frame POP inside a fast move: the frame differs from both
              neighbours by > --spike while the two neighbours differ from each other by less than half of that.
  2. caption  every cue's caption ink box (window.captionBoxes() in web/main.js: same plan, font and anchor the renderer draws with) must lie inside
              x 40..W-40 and below the top 200 px and above the bottom 320 px.
  3. cue      a cue may not end before its last word's end (words_full.json, film seconds; cue tokens aligned to the voice words in order). The word end is
              Whisper's end cut at the next word's start and, with --vo, at the first 80 ms under the speech floor; 0.1 s tolerance.
  4. bright   frame mean luma (raw Y / 255, as work/brightness.py) under 0.45 for 15+ frames in a row, or any frame over 0.8.
Inputs come from the chapter itself through `node chinfo.mjs <ch> --captions` (or a saved copy of that JSON with --info), so a new film only needs
the same chapter contract (SHOTS, CUES, DISSOLVES, optional HARD_CUTS, CHAPTER.f0) and its own words file.
"""
import argparse, json, os, re, subprocess, sys
import numpy as np

HERE = os.getcwd()   # run from the film folder (render_ch.sh does)
TOOLS = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument("ch", type=int)
ap.add_argument("--video", help="graded chapter picture (default render/chNN-picture.mp4)")
ap.add_argument("--info", help="saved `node chinfo.mjs N --captions` JSON instead of loading the page")
ap.add_argument("--plan", default=os.path.join(HERE, "SHOT-PLAN.md"), help="shot plan; table rows that say HARD CUT name the allowed cuts")
def _film_words():   # the film's own timing: film.json "words" (film time, holds included), else work/words_full.json
    try: w = json.load(open(os.path.join(HERE, "film.json"), encoding="utf-8-sig")).get("words")
    except Exception: w = None
    return os.path.join(HERE, w) if w else os.path.join(HERE, "work", "words_full.json")
ap.add_argument("--words", default=_film_words())
ap.add_argument("--vo", help="full-film voice-over audio; when given, a word's end is where its sound actually stops (Whisper stretches line-end words into the pause)")
ap.add_argument("--silence-db", type=float, default=-32.0, help="speech floor for --vo, dB under the voice's 95th-percentile level")
ap.add_argument("--first", type=int, default=0, help="chapter-local frame number of the video's first frame (range renders)")
ap.add_argument("--spike", type=float, default=0.07); ap.add_argument("--ratio", type=float, default=3.0)
ap.add_argument("--dark", type=float, default=0.45); ap.add_argument("--dark-run", type=int, default=15); ap.add_argument("--bright", type=float, default=0.8)
ap.add_argument("--safe", default="40,200,320", help="caption safe area in 1080x1920 px: side margin, top band, bottom band (scaled to the render size)")
ap.add_argument("--cue-tol", type=float, default=0.1, help="seconds a cue end may fall short of the word's sound end (3 frames: the decay tail)")
a = ap.parse_args()
NN = f"{a.ch:02d}"
video = a.video or os.path.join(HERE, "render", f"ch{NN}-picture.mp4")

# ---------- the chapter export ----------
if a.info:
    info = json.load(open(a.info, encoding="utf-8-sig"))
else:
    r = subprocess.run(["node", os.path.join(TOOLS, "chinfo.mjs"), str(a.ch), "--captions"], cwd=HERE, capture_output=True, text=True, encoding="utf-8")
    if r.returncode: print("frame_check: chapter did not load:\n" + r.stderr[-2000:]); sys.exit(2)
    info = json.loads(r.stdout)
W, H, F0, TOTAL = info.get("W", 1080), info.get("H", 1920), info["f0"], info["total"]
shots = info.get("shots") or []

# planned hard cuts: chapter export first, else the plan's HARD CUT rows (shot id in the first table column)
cuts = set(info.get("cuts") or [])
cut_src = "chapter HARD_CUTS" if cuts else ""
if not cuts and os.path.exists(a.plan):
    ids = {m.group(1) for line in open(a.plan, encoding="utf-8") for m in [re.match(r"\|\s*([\w-]+)\s*\|.*HARD CUT", line)] if m}
    cuts = {s["a"] for s in shots if s["id"] in ids}
    cut_src = "plan " + os.path.basename(a.plan) + (f" ({', '.join(sorted(i for i in ids if any(s['id'] == i for s in shots)))})" if cuts else "")
# planned impact nudges (camFromKeys KICKS: a 2-3 frame camera kick on a real impact): exported KICKS first, else `const KICKS = [...]` in the chapter source
kicks = [k["f"] if isinstance(k, dict) else k for k in (info.get("kicks") or [])]
src = os.path.join(HERE, "chapters", f"ch{NN}.js")
if not kicks and os.path.exists(src):
    for blk in re.findall(r"KICKS\s*=\s*\[(.*?)\]\s*;", open(src, encoding="utf-8").read(), re.S): kicks += [int(x) for x in re.findall(r"(?<![\w$])f\s*:\s*(\d+)", blk)]
allowed = set()
for c in cuts: allowed |= {c, c + 1}
for k in kicks: allowed |= set(range(k - 1, k + 4))
for s, e in info.get("dissolves") or []: allowed |= set(range(s, e + 2))

fails = {}
def fail(k, items): fails.setdefault(k, []).extend(items)

# ---------- decode the graded picture: raw Y plane, 135x240 ----------
if not os.path.exists(video): print(f"frame_check: no video {video}"); sys.exit(2)
SW, SH = 135, 240
r = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", f"scale={SW}:{SH}:flags=area,format=yuv420p,extractplanes=y", "-f", "rawvideo", "-"], capture_output=True)
raw = r.stdout
if not raw or len(raw) % (SW * SH): print("frame_check: could not decode " + video + "\n" + r.stderr.decode(errors="replace")[-800:]); sys.exit(2)
Y = np.frombuffer(raw, np.uint8).reshape(-1, SH, SW).astype(np.float32) / 255.0
n = len(Y)
fr = lambda i: i + a.first   # video index -> chapter-local frame

# 1. spikes
d = np.r_[0.0, np.abs(np.diff(Y, axis=0)).mean(axis=(1, 2))]
spikes = []
for i in range(1, n):
    if d[i] <= a.spike or fr(i) in allowed: continue
    nb = np.r_[d[max(1, i - 5):i], d[i + 1:i + 6]]
    calm = float(np.median(nb)) if len(nb) else 0.0
    if d[i] > a.ratio * max(calm, 1e-3): spikes.append(f"{fr(i)} ({d[i]:.3f} vs {calm:.3f})"); continue
    # a one-frame pop inside a fast move: frame i differs from both neighbours, but the neighbours match each other
    if 0 < i < n - 1 and d[i + 1] > a.spike and fr(i + 1) not in allowed:
        skip = float(np.abs(Y[i + 1] - Y[i - 1]).mean())
        if skip < 0.5 * min(d[i], d[i + 1]): spikes.append(f"{fr(i)} pop ({d[i]:.3f}/{d[i + 1]:.3f}, neighbours {skip:.3f})")
if spikes: fail("spike", spikes)

# 4. brightness
m = Y.mean(axis=(1, 2))
over = [fr(i) for i in np.where(m > a.bright)[0]]
if over: fail("bright", [f"over {a.bright}: " + ", ".join(map(str, over[:20])) + (" ..." if len(over) > 20 else "")])
runs, start = [], None
for i, v in enumerate(list(m) + [1.0]):
    if v < a.dark and start is None: start = i
    elif v >= a.dark and start is not None:
        if i - start >= a.dark_run: runs.append(f"dark {fr(start)}-{fr(i - 1)} ({i - start} frames, min {m[start:i].min():.3f})")
        start = None
if runs: fail("bright", runs)

# 2. caption boxes
mx, top, bot = (v * W / 1080 for v in map(int, a.safe.split(",")))   # same safe area at the 540x960 preview
caps = info.get("captions")
if caps is None: fail("caption", ["no caption boxes in the chapter export (run chinfo.mjs with --captions)"])
else:
    for c in caps:
        bad = [k for k, ok in (("left", c["x0"] >= mx), ("right", c["x1"] <= W - mx), ("top", c["y0"] >= top), ("bottom", c["y1"] <= H - bot)) if not ok]
        if bad:
            fa, fb = round(c["a"] * 30), round(c["b"] * 30) - 1
            fail("caption", [f"{fa}-{fb} \"{c['text']}\" {c['band']} x{c['x0']}-{c['x1']} y{c['y0']}-{c['y1']} off {'/'.join(bad)}"])

# 3. cue ends vs the voice words
warn = []
if caps and not os.path.exists(a.words): print(f"cue check skipped: no words file {a.words} (no voice-over yet)")
if caps and os.path.exists(a.words):
    norm = lambda s: re.sub(r"[^0-9a-z]", "", s.lower().replace("ñ", "n"))
    t0, t1 = F0 / 30, (F0 + TOTAL) / 30
    words = [w for w in json.load(open(a.words, encoding="utf-8"))["words"] if t0 - 0.05 <= w["start"] < t1 + 0.05 and not w["word"].startswith("[")]
    # a word's real end: Whisper's end, cut at the next word's start, and (with --vo) at the first 80 ms of silence after the word starts
    env = None
    if a.vo:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", a.vo, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True)
        x = np.frombuffer(r.stdout, np.float32)
        if len(x):
            k = 160; x = x[:len(x) // k * k].reshape(-1, k)                 # 10 ms windows
            env = 20 * np.log10(np.sqrt((x ** 2).mean(axis=1)) + 1e-9); env = env < (np.percentile(env, 95) + a.silence_db)   # True = silent
        else: warn.append("could not read --vo " + a.vo)
    def speech_end(j):
        w = words[j]; cap = w["end"]
        if j + 1 < len(words) and words[j + 1]["start"] > w["start"]: cap = min(cap, words[j + 1]["start"])
        if env is None: return cap
        i0, i1 = int((w["start"] + 0.08) * 100), int(cap * 100)
        for i in range(i0, max(i0, i1)):
            if i + 8 <= len(env) and env[i:i + 8].all(): return i / 100
        return cap
    wi = 0
    for c in sorted(caps, key=lambda c: c["a"]):
        toks = [norm(t) for t in c["text"].split() if norm(t)]
        last = None
        for t in toks:
            j = next((k for k in range(wi, min(wi + 8, len(words))) if norm(words[k]["word"]) == t), None)
            if j is None: warn.append(f"cue \"{c['text']}\" word '{t}' not found in the voice words near {c['a']:.2f}s"); continue
            wi, last = j + 1, words[j]
        if last is None: continue
        end_local = speech_end(words.index(last)) - t0
        if c["b"] + a.cue_tol < end_local:
            fail("cue", [f"{round(c['b'] * 30)} \"{c['text']}\" ends {c['b']:.2f}s, last word '{last['word']}' still sounds until {end_local:.2f}s (frame {round(end_local * 30)})"])

# ---------- report ----------
print(f"frame_check ch{NN}: {n} frames of {TOTAL} (from {a.first}), {len(caps or [])} cues, cuts allowed {sorted(cuts) or 'none'}"
      + (f" [{cut_src}]" if cut_src else "") + f", {len(info.get('dissolves') or [])} dissolves, kicks {sorted(kicks) or 'none'}")
print(f"  luma mean {m.mean():.3f} min {m.min():.3f} max {m.max():.3f}; largest unallowed diff {max([d[i] for i in range(1, n) if fr(i) not in allowed] or [0]):.3f}")
for w in warn[:10]: print("  WARN", w)
if n != TOTAL - a.first and not a.first: fail("frames", [f"video has {n} frames, chapter TOTAL is {TOTAL}"])
if fails:
    for k, v in fails.items(): print(f"  FAIL {k}: " + "; ".join(v[:12]) + (f"; ... {len(v) - 12} more" if len(v) > 12 else ""))
    print(f"frame_check ch{NN}: FAIL"); sys.exit(1)
print(f"frame_check ch{NN}: PASS"); sys.exit(0)
