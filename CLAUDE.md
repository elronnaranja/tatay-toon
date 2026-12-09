# Working in tatay-toon (instructions for Claude)

Read **RULEBOOK.md** first and follow it; tick its checklist before anything ships.

1. **New film:** `python tools/new_film.py <slug> "Title"` (the starter chapter shows the contract: locked shots, one slow eased move, key + fill + rim light).
2. **Preview first:** `bash tools/film/render_ch.sh projects/<slug> <N> --preview` (540x960). Full size only after the preview passes and the owner has seen it.
3. **Gates:** lint 0 errors, `tools/film/frame_check.py` PASS, `tools/qa_motion.py` (calm camera) PASS, brightness in the band.
4. Characters: `characters/tatay.js` only; a new cast per film in `<slug>_cast.js`; rebuild with `python tools/build_toon.py projects/<slug>` after any character edit.
5. Never commit media (renders, voice, sound), `.env` or keys. Never add other channels' frames or footage. `projects/` is not part of this repo.
