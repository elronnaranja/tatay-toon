"""board.py: the storyboard gate (Elron approved 2026-12-11, "board before build").

One still per shot at 540x960, on numbered sheets, BEFORE any chapter is animated or fully rendered. Elron (or Boss and Sherlock)
approve the board; angle, framing and repetition problems are fixed here, where a fix costs one still, not a chapter render.

    python tools/film/board.py projects/<film> [chapters, e.g. 1-9 or 2,4] [--frame mid|first|last] [--cols 6]

Run it as soon as the chapters hold their cameras and blocking (actors placed, poses set; animation can still be rough).
Writes <film>/board/: sNN.jpg stills, board-chN.jpg sheets (shot id, time and the plan's size/angle under each still),
board.txt (the checks below). Exit 1 when a check fails.
Checks:
  repeat   two shots in a row that look almost the same (mean grey difference under --same, 0.06): a jump cut or a wasted shot
  family   a composition that comes back 3+ times in the film (difference under --family, 0.05 against each other), e.g. the same wide
  lint     each chapter's lint errors (cut faces, camera outside the set, ...), from chinfo.mjs --lint
"""
import argparse, json, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

TOOLS = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(TOOLS))
ap = argparse.ArgumentParser()
ap.add_argument("film"); ap.add_argument("chapters", nargs="?", default="")
ap.add_argument("--frame", default="mid", choices=["mid", "first", "last"])
ap.add_argument("--cols", type=int, default=6); ap.add_argument("--same", type=float, default=0.06); ap.add_argument("--family", type=float, default=0.05)
a = ap.parse_args()
os.chdir(a.film); FILM = os.getcwd()
env = dict(os.environ, PW=os.environ.get("PW", os.path.join(ROOT, "tools", "node_modules", "playwright", "index.mjs")))

def chapters():
    if a.chapters:
        out = []
        for p in a.chapters.split(","):
            if "-" in p: x, y = map(int, p.split("-")); out += list(range(x, y + 1))
            else: out.append(int(p))
        return out
    fj = os.path.join(FILM, "film.json")
    if os.path.exists(fj): return [c["ch"] for c in json.load(open(fj, encoding="utf-8-sig"))["chapters"]]
    return sorted(int(m.group(1)) for f in os.listdir("chapters") for m in [re.match(r"ch(\d+)\.js$", f)] if m)

# the plan's camera column, for the labels (works with the old and the new SHOT-PLAN template)
plan = {}
if os.path.exists("SHOT-PLAN.md"):
    rows = [l for l in open("SHOT-PLAN.md", encoding="utf-8") if l.startswith("|")]
    head = [h.strip().lower() for h in rows[0].strip("|\n").split("|")] if rows else []
    for l in rows[2:]:
        c = [x.strip() for x in l.strip("|\n").split("|")]
        if len(c) != len(head): continue
        d = dict(zip(head, c)); sid = c[0]
        lab = " ".join(d.get(k, "") for k in ("size", "angle", "lens") if d.get(k))
        if not lab:   # old template: the first words of the camera column
            cam = next((v for k, v in d.items() if k.startswith("camera")), "")
            lab = re.sub(r"^(MOVE|DISSOLVE 12f)[:;]?\s*", "", cam)[:34]
        plan[sid] = lab

os.makedirs("board", exist_ok=True)
stills, report, fails = [], [], 0
for ch in chapters():
    r = subprocess.run(["node", os.path.join(TOOLS, "chinfo.mjs"), str(ch), "--lint"], capture_output=True, text=True, encoding="utf-8", env=env)
    if r.returncode: print(f"ch{ch}: did not load\n{r.stderr[-1500:]}"); sys.exit(2)
    info = json.loads(r.stdout); dis = info.get("dissolves") or []
    for e in (info.get("lint") or {}).get("errors") or []: report.append(f"FAIL lint ch{ch}: {e}"); fails += 1
    for w in (info.get("lint") or {}).get("warnings") or []:
        if "near-jump" in w or "body cut" in w or "sign only" in w: report.append(f"warn lint ch{ch}: {w}")
    picks = []
    for s in info["shots"]:
        lo = s["a"]
        while any(x <= lo <= y for x, y in dis) and lo < s["b"]: lo += 1   # never a dissolve blend
        f = {"first": lo, "last": s["b"], "mid": (lo + s["b"]) // 2}[a.frame]
        picks.append((s["id"], f, info["f0"]))
    out = os.path.join("board", f"ch{ch:02d}")
    e2 = dict(env, WEBROOT=".", PAGE=f"web/index.html?w=540&h=960&ch={ch}", QUALITY="0.85")
    r = subprocess.run(["node", os.path.join(ROOT, "tools", "render_pc.mjs"), out, ",".join(str(f) for _, f, _ in picks)], capture_output=True, text=True, encoding="utf-8", env=e2)
    if r.returncode: print(f"ch{ch}: render failed\n{(r.stdout + r.stderr)[-1500:]}"); sys.exit(2)
    for sid, f, f0 in picks: stills.append((ch, sid, f, f0, os.path.join(out, f"f{f:04d}.jpg")))
    print(f"ch{ch}: {len(picks)} stills")

# checks on small grey copies
G = [np.asarray(Image.open(p).convert("L").resize((27, 48), Image.BILINEAR), np.float32) / 255 for *_, p in stills]
diff = lambda i, j: float(np.abs(G[i] - G[j]).mean())
for i in range(1, len(stills)):
    d = diff(i - 1, i)
    if d < a.same: report.append(f"FAIL repeat {stills[i-1][1]} > {stills[i][1]}: almost the same picture (diff {d:.3f}); change size two steps or angle 30 degrees, or merge"); fails += 1
seen = set()
for i in range(len(stills)):
    if i in seen: continue
    fam = [j for j in range(len(stills)) if j != i and diff(i, j) < a.family]
    if len(fam) >= 2:
        seen.update(fam); report.append(f"warn family {stills[i][1]} comes back {len(fam)} more times: {' '.join(stills[j][1] for j in fam)}")

# sheets, one per chapter
try: font = ImageFont.truetype("arial.ttf", 15)
except Exception: font = ImageFont.load_default()
TW, TH = 180, 320
for ch in sorted({s[0] for s in stills}):
    rows = [s for s in stills if s[0] == ch]; n = len(rows); R = (n + a.cols - 1) // a.cols
    im = Image.new("RGB", (a.cols * TW, R * (TH + 40)), "#0B0B0C"); dr = ImageDraw.Draw(im)
    for k, (_, sid, f, f0, p) in enumerate(rows):
        x, y = (k % a.cols) * TW, (k // a.cols) * (TH + 40)
        if os.path.exists(p): im.paste(Image.open(p).convert("RGB").resize((TW, TH), Image.LANCZOS), (x, y))
        dr.text((x + 4, y + TH + 2), f"{sid}  {(f0 + f) / 30:.1f}s", fill="white", font=font)
        dr.text((x + 4, y + TH + 20), plan.get(sid, "")[:26], fill="#F26B1F", font=font)
    im.save(os.path.join("board", f"board-ch{ch:02d}.jpg"), quality=88)

txt = "\n".join(report) or "all checks clear"
open(os.path.join("board", "board.txt"), "w", encoding="utf-8").write(txt + "\n")
print(txt); print(f"board: {len(stills)} stills, sheets in {os.path.join(a.film, 'board')}; {'FAIL' if fails else 'PASS'} ({fails} failing checks)")
sys.exit(1 if fails else 0)
