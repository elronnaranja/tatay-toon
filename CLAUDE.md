# Working in tatay-toon (instructions for Claude)

Read **RULEBOOK.md** first and follow it; tick its checklist before anything ships.

1. **New film:** `python tools/new_film.py <slug> "Title"` (the starter chapter shows the contract: locked shots, one slow eased move, key + fill + rim light).
2. **Plan and board before building:** shot plan on `engine/starter/SHOT-PLAN-TEMPLATE.md`, `python tools/film/plan_check.py projects/<slug>/SHOT-PLAN.md` PASS, then `python tools/film/board.py projects/<slug>` (one still per shot + repeat and framing checks) and get the board approved. Cameras from `web/shots.js` presets; props, documents, screens and light presets from `sets/kit.js`; faces and poses on `tools/sheets/expressions.html` (`node tools/sheets/sheet.mjs expressions.html out.png`).
3. **Preview first:** `bash tools/film/render_ch.sh projects/<slug> <N> --preview` (540x960). Full size only after the preview passes and the owner has seen it.
4. **Gates (same at preview and full size):** lint 0 errors (framing lint included), `tools/film/frame_check.py` PASS, `tools/qa_motion.py` (calm camera) PASS, brightness in the band.
5. Characters: `characters/tatay.js` only; a new cast per film in `<slug>_cast.js`; rebuild with `python tools/build_toon.py projects/<slug>` after any character edit.
6. Never commit media (renders, voice, sound), `.env` or keys. Never add other channels' frames or footage. `projects/` is not part of this repo.
