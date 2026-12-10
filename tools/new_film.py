"""Start a new toon film:  python tools/new_film.py <slug> ["Title"]

Creates projects/<slug>/ ready to render:
  web/              the engine page (engine/web) + toon.js built from the Tatay look and the film's cast
  chapters/ch01.js  the STARTER chapter (locked shots, one slow eased move, key + fill + rim light); replace with the real chapters
  sets/common.js    shared props (signs, flip boards, coins, rain, water ...)
  <slug>_cast.js    the film's NEW cast;  <slug>_ext.js  film-only renderer additions (personCard)
  film.json         title, voice-over path, words file, chapter frame ranges (render_ch.sh, join_film.py, make_cues.py read it)
Then, from the kit folder:
  bash tools/film/render_ch.sh projects/<slug> 1 --preview     fast 540x960 check first
  bash tools/film/render_ch.sh projects/<slug> 1               full size once the preview is right
Media (renders, voice, sound) never go in git; keep the voice-over outside the repo and point film.json "vo" at it.
"""
import json, os, shutil, subprocess, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if len(sys.argv) < 2: sys.exit(__doc__)
slug = sys.argv[1]; title = sys.argv[2] if len(sys.argv) > 2 else slug.replace("-", " ").capitalize()
p = os.path.join(root, "projects", slug)
if os.path.exists(p): sys.exit(f"{p} already exists")
st = os.path.join(root, "engine", "starter")
shutil.copytree(os.path.join(root, "engine", "web"), os.path.join(p, "web"), ignore=shutil.ignore_patterns("toonbase.js", "roman.js"))
shutil.copytree(os.path.join(st, "chapters"), os.path.join(p, "chapters"))
shutil.copytree(os.path.join(st, "sets"), os.path.join(p, "sets"))
shutil.copy(os.path.join(st, "STARTER_cast.js"), os.path.join(p, f"{slug}_cast.js"))
shutil.copy(os.path.join(st, "STARTER_ext.js"), os.path.join(p, f"{slug}_ext.js"))
shutil.copy(os.path.join(st, "SHOT-PLAN-TEMPLATE.md"), os.path.join(p, "SHOT-PLAN.md"))   # fill it, plan_check.py, then board.py (RULEBOOK §4, §6)
json.dump({"title": title, "vo": "", "words": "work/words_full.json", "chapters": [{"ch": 1, "f0": 0, "f1": 179}], "hard_joins": []},
          open(os.path.join(p, "film.json"), "w", encoding="utf-8"), indent=1)
subprocess.run([sys.executable, os.path.join(root, "tools", "build_toon.py"), p], check=True)
print("created", p)
