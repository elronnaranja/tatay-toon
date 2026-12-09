# tatay-toon

Tatay of 5's own toon film engine: 2D drawn character cards in an inked 3D world (three.js), rendered on the PC's GPU,
9:16 at 1080x1920 with a fast 540x960 preview. By Elron Mathew Naranja / TheOrange.Design.

Films made with it: *The story of tax* (2026-12-03) and *Black and white* (2026-12-04). Films live in `projects/`, which is not part of this repo.

## Use
```bash
python tools/new_film.py my-film "My film"                     # scaffold a film from engine/ + the starter chapter
bash tools/film/render_ch.sh projects/my-film 1 --preview      # fast small version first (540x960)
bash tools/film/render_ch.sh projects/my-film 1                # full size once the preview is right
python ../../tools/film/join_film.py                           # (from the film folder) join chapters, then dissolve_joins.py
```
Rules: **RULEBOOK.md**. Instructions for Claude: **CLAUDE.md**.

## Layout
```
characters/    tatay.js (the Tatay toon look), animals.js
engine/web/    the engine page: ink, grade and depth-of-field passes, key/fill/rim light, overlays, captions (copied into each film)
engine/starter the starter chapter, cast, ext and shared props for a new film
tools/         render_pc.mjs (GPU frames), build_toon.py, qa_motion.py (calm-camera gate) + motion.py, new_film.py, tts.py, timing.py, tighten_voice.py, sheet.py
tools/film/    render_ch.sh (--preview), frame_check.py (QA gate), chinfo.mjs, make_cues.py, join_film.py, dissolve_joins.py, sheet_frames.py, brightness.py
projects/      one folder per film (media stay out of git)
```
Needs: node, ffmpeg, python with numpy, Pillow and opencv-python, and Microsoft Edge or Chrome. Run `npm install` in `tools/` once (Playwright),
or point `PW` at an existing Playwright `index.mjs`. Voice tools need your own ElevenLabs key in `.env`.

Licence: MIT (LICENSE). Free to use for your own videos; keep the notices. THIRD_PARTY_NOTICES.md lists the MIT code this started from.
