"""Draft the caption cues and word onsets for one chapter from the real voice-over times.
    python ../../tools/film/make_cues.py <ch>   (from the film folder)            -> prints  CUE_DEF  (cue start s, exact script text), and  W  (word onset frames, chapter-local)
Times are CHAPTER-LOCAL (film time minus the chapter's first frame / 30). Cues are 1-3 words, break after , . : ? ! and never leave a lone function word when it can be avoided;
the text is the SCRIPT text (real spellings kept), [tags] dropped. Edit the result by hand; the lint (node chinfo.mjs <ch> --lint) checks the 1-3 word rule.
"""
import json, os, re, sys
here = os.getcwd(); ch = int(sys.argv[1])
def film_info(here):
    """film.json at the film folder's root (tools/new_film.py writes it); older films keep work/chapters.json."""
    p = os.path.join(here, "film.json")
    if os.path.exists(p): return json.load(open(p, encoding="utf-8-sig"))
    return json.load(open(os.path.join(here, "work", "chapters.json"), encoding="utf-8-sig"))
FI = film_info(here); chs = {c["ch"]: c for c in FI["chapters"]}[ch]
t0 = chs["f0"] / 30; t1 = (chs["f1"] + 1) / 30
words = [w for w in json.load(open(os.path.join(here, FI.get("words", "work/words_full.json")), encoding="utf-8"))["words"] if t0 - 0.02 <= w["start"] < t1 and not w["word"].startswith("[")]
cues, cur = [], []
def flush():
    global cur
    if cur: cues.append(cur); cur = []
for w in words:
    cur.append(w)
    if len(cur) == 3 or re.search(r"[,.:?!]$", w["word"]): flush()
flush()
# avoid a one-word cue made of a tiny word glued behind punctuation: merge a lone short word with the next cue when it fits in 3 words
i = 0
while i < len(cues) - 1:
    if len(cues[i]) == 1 and len(cues[i][0]["word"].strip(",.:?!")) <= 3 and len(cues[i + 1]) <= 2 and not re.search(r"[.?!]$", cues[i][0]["word"]): cues[i + 1] = cues[i] + cues[i + 1]; cues.pop(i)
    else: i += 1
print("// chapter", ch, "frames", chs["f0"], "-", chs["f1"], " (frame = round(chapter-local seconds * 30))")
print("const CUE_DEF = [" + ", ".join(f"[{c[0]['start'] - t0:.2f}, {json.dumps(' '.join(w['word'] for w in c), ensure_ascii=False)}]" for c in cues) + "];")
print("// cue ends: next cue start, but not later than the last word's end + 0.35 s:")
print("const CUE_END = [" + ", ".join(f"{min((cues[k + 1][0]['start'] if k + 1 < len(cues) else 1e9), c[-1]['end'] + 0.35) - t0:.2f}" for k, c in enumerate(cues)) + "];")
print("// word onsets, chapter-local frames (use for story actions):")
print("const W = {" + ", ".join(f"{re.sub(r'[^A-Za-z0-9]', '', w['word']).lower() or 'w'}{n}: {round((w['start'] - t0) * 30)}" for n, w in enumerate(words)) + "};")
