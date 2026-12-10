"""plan_check.py: checks a shot plan against the shot grammar before anything is built (2026-12-11, Elron approved the shot-plan template).

    python tools/film/plan_check.py projects/<film>/SHOT-PLAN.md

The plan uses the template in engine/starter/SHOT-PLAN-TEMPLATE.md: a markdown table whose header names these columns (any order, extra columns are fine):
    ID | Dur | Function | Size | Angle | Side | Lens | Blocking | Expression | Move | Set . light
Exit 1 when a FAIL is found. WARNs are for the board review.
FAIL  missing Function / Size / Angle; unknown size or angle; a camera move without a reason ("push: <reason>");
      two cuts in a row with the same size, angle and side on the same set (a jump cut; a DISSOLVE or a change of set is fine);
      a character with the same expression in 3 shots in a row.
WARN  average shot under 2.5 s; more than 45 % of shots eye-level frontal; a scene (set . light run) of 4+ shots with one size only or one angle only;
      a scene with two or more people and no OTS, two-shot or reverse; more than 25 % of shots with a move; the same set light used for two places.
"""
import re, sys
from collections import Counter

SIZES = {"EWS", "WS", "MWS", "MS", "MCU", "CU", "ECU", "INSERT", "OTS", "POV", "TWO", "TWO-SHOT"}
ANGLES = {"eye", "high", "low", "bird", "worm", "dutch", "top"}
MOVES = {"locked", "push", "pull", "follow", "tilt", "pan", "truck", "pedestal", "crane"}

path = sys.argv[1] if len(sys.argv) > 1 else "SHOT-PLAN.md"
lines = [l.rstrip("\n") for l in open(path, encoding="utf-8")]
# the shot table: the table whose header has ID and Size columns (a file may hold other tables, e.g. the template's column guide)
starts = [i for i in range(len(lines) - 1) if lines[i].startswith("|") and re.match(r"\|\s*-{3}", lines[i + 1]) and not (i and lines[i - 1].startswith("|"))]
pick = next((i for i in starts if {"id", "size"} <= {h.strip().lower() for h in lines[i].strip("|").split("|")}), starts[0] if starts else None)
if pick is None: print("plan_check: no table in", path); sys.exit(2)
rows = [lines[pick], lines[pick + 1]]
for l in lines[pick + 2:]:
    if not l.startswith("|"): break
    rows.append(l)
head = [h.strip().lower() for h in rows[0].strip("|").split("|")]
def col(name):
    for i, h in enumerate(head):
        if h == name or h.startswith(name): return i
    return None
need = {k: col(k) for k in ("id", "dur", "function", "size", "angle", "side", "lens", "blocking", "expression", "move", "set")}
missing = [k for k in ("id", "function", "size", "angle", "move") if need[k] is None]
if missing:
    print(f"plan_check: {path} is not on the template (missing columns: {', '.join(missing)}). Template: engine/starter/SHOT-PLAN-TEMPLATE.md"); sys.exit(2)

shots = []
for l in rows[2:]:
    c = [x.strip() for x in l.strip("|").split("|")]
    if len(c) < len(head): c += [""] * (len(head) - len(c))
    g = lambda k: c[need[k]] if need[k] is not None else ""
    shots.append({k: g(k) for k in need})

fails, warns = [], []
F = lambda s, m: fails.append(f"{s['id']}: {m}")
for s in shots:
    for k in ("function", "size", "angle"):
        if not s[k] or s[k] == "-": F(s, f"no {k}")
    size = s["size"].upper().split()[0] if s["size"] else ""
    if size and size not in SIZES: F(s, f"size '{s['size']}' (use {', '.join(sorted(SIZES))})")
    ang = s["angle"].lower().split()[0] if s["angle"] else ""
    if ang and ang not in ANGLES: F(s, f"angle '{s['angle']}' (use {', '.join(sorted(ANGLES))})")
    mv = s["move"].lower()
    kind = re.split(r"[\s:;,(]", mv, 1)[0] if mv else "locked"
    if kind not in MOVES and not mv.startswith("dissolve"): F(s, f"move '{s['move']}' (use locked, or push/pull/follow/tilt/pan/truck: <reason>)")
    if kind in MOVES - {"locked"} and not re.search(r"[:(]\s*\S{3,}", mv): F(s, f"camera {kind} has no reason (write '{kind}: <what changes>')")
    s["_size"], s["_ang"], s["_move"] = size, ang, kind

# jump cuts
for a, b in zip(shots, shots[1:]):
    if "dissolve" in b["move"].lower() or a["set"] != b["set"]: continue
    if (a["_size"], a["_ang"], a["side"].lower()) == (b["_size"], b["_ang"], b["side"].lower()) and a["_size"] not in ("INSERT",):
        F(b, f"same size, angle and side as {a['id']} on the same set: change size two steps or angle 30 degrees, or merge")

# expressions: "ana: worried; ben: menace"
def exprs(s): return dict((k.strip().lower(), v.strip().lower()) for k, v in re.findall(r"([\w .]+?)\s*:\s*([\w-]+)", s["expression"]))
run = {}
for s in shots:
    e = exprs(s)
    for who, x in e.items():
        n = run.get(who, (None, 0)); run[who] = (x, n[1] + 1 if n[0] == x else 1)
        if run[who][1] == 3: F(s, f"{who} has '{x}' 3 shots in a row: change it, or let the shot carry a change (e.g. worried -> realize on the word)")
    for who in list(run):
        if who not in e: run.pop(who)

# film-level
durs = [float(re.sub(r"[^\d.]", "", s["dur"]) or 0) for s in shots if s["dur"]]
if durs and sum(durs) / len(durs) < 2.5: warns.append(f"average shot {sum(durs) / len(durs):.1f} s (target 3-4 s: fewer, stronger shots; planned holds)")
fe = sum(1 for s in shots if s["_ang"] == "eye" and s["side"].lower() in ("", "front", "frontal"))
if shots and fe / len(shots) > 0.45: warns.append(f"{fe}/{len(shots)} shots eye-level frontal ({100 * fe // len(shots)} %): use three-quarter, profile, high, low, OTS, POV")
mvn = sum(1 for s in shots if s["_move"] in MOVES - {"locked"})
if shots and mvn / len(shots) > 0.25: warns.append(f"{mvn}/{len(shots)} shots move ({100 * mvn // len(shots)} %): locked is the default, moves stay rare")
# scenes = runs of the same set . light
scenes, cur = [], []
for s in shots:
    if cur and s["set"] != cur[-1]["set"]: scenes.append(cur); cur = []
    cur.append(s)
if cur: scenes.append(cur)
for sc in scenes:
    if len(sc) >= 4:
        if len({s["_size"] for s in sc}) == 1: warns.append(f"scene {sc[0]['id']}-{sc[-1]['id']} ({sc[0]['set']}): one shot size only")
        if len({(s["_ang"], s["side"].lower()) for s in sc}) == 1: warns.append(f"scene {sc[0]['id']}-{sc[-1]['id']} ({sc[0]['set']}): one angle only")
    people = set().union(*[set(exprs(s)) for s in sc]) if sc else set()
    if len(people) >= 2 and not any(s["_size"] in ("OTS", "TWO", "TWO-SHOT") or "reverse" in s["side"].lower() for s in sc):
        warns.append(f"scene {sc[0]['id']}-{sc[-1]['id']}: {', '.join(sorted(people))} together but no OTS, two-shot or reverse")
lights = {}
for s in shots:
    m = re.match(r"\s*(\S+)\s*\.\s*(\S+)", s["set"])
    if m: lights.setdefault(m.group(2), set()).add(m.group(1))
for L, sets in lights.items():
    if len(sets) > 1: warns.append(f"light '{L}' used for {len(sets)} places ({', '.join(sorted(sets))}): give each place its own palette (colour script)")

c = Counter(s["_size"] for s in shots); a = Counter((s["_ang"] or "-") for s in shots)
print(f"plan_check {path}: {len(shots)} shots, {sum(durs):.1f} s" + (f", average {sum(durs) / len(durs):.1f} s" if durs else ""))
print("  sizes  " + "  ".join(f"{k} {v}" for k, v in c.most_common())); print("  angles " + "  ".join(f"{k} {v}" for k, v in a.most_common()))
for w in warns: print("  WARN", w)
for f in fails[:60]: print("  FAIL", f)
if len(fails) > 60: print(f"  ... {len(fails) - 60} more")
print("plan_check: " + ("FAIL" if fails else "PASS")); sys.exit(1 if fails else 0)
