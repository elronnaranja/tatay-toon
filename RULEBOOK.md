# Tatay toon rulebook

Every Tatay toon film follows this. Each rule names who decided it and when; when two rules disagree, the newer dated decision wins.

## 1. Camera: still, directed, no busy moves
- **Each shot holds a locked composition.** At most one slow eased move per shot (push, pull or tilt, about 1-1.5 s), and only where the plan asks for it. No drift, sway, arc, creep or roll layers. (Elron, 2026-12-04, Black and white: "Avoid too much camera movements".)
- No whips, snap-ins, slams or fast push-ins. Big jumps between shots are 12-frame dissolves; hard cuts only where the plan says.
- Camera keys stay inside the set (`BOUNDS`; the lint errors otherwise).
- Gate: `tools/qa_motion.py` must PASS (camera moving on 25 % of frames or less, speed p99 2 px/frame or less, no fast move, no roll, nothing frozen over 2 s). The limits come from Black and white, the film Elron approved after this rule.

## 2. People: still unless the story moves them
- No idle sway, bob, fidget or card bobbing. Blinks, glances, expression changes and mouths on their own lines keep a held shot alive. (Elron, 2026-12-04: "Why ... all people swaying non stop?")
- A frozen stretch over 2 s gets a blink, glance or small story gesture, never camera motion.
- Motion must be relevant: animate only what the line at that moment is about.
- Story actions land on their word's onset frame (`make_cues.py`).
- Nothing floats: feet on the ground with a contact shadow, no limb ending in mid-air. No body cut by the frame edge or hidden by furniture.

## 3. Light: cinematic, motivated
- Every preset has a key with a direction (`az`, `el`, `sun`, `sunI`), a soft fill (`hemi`, `sky`, `ground`) and, for people, a rim from behind (`rim`, `rimI`, `rimAz`, `rimEl`). The background sits darker than the subject. Never the flat default.
- Light follows the scene's time of day and mood; sound beds follow it too.
- Brightness after the grade: mean about 0.55-0.66 per frame. Nothing under 0.45 for 15+ frames, nothing over 0.8 (frame_check). Night is saturated and readable, not grey.
- A light change happens on a shot boundary or inside a dissolve, never as a one-frame pop.

## 4. Cinematography: directed like film
- Each shot has one focal point and a reason, and reads at phone size in 9:16. Work in order: shot plan, storyboard/board, Elron's review, then build.
- Vary shot sizes on purpose; never two near-identical frames in a row (jump cut).
- Signs and cards appear only at a shot boundary, inside a dissolve, or as a planned pop on a word. Sign backs are blank. No line holding one word alone.
- In-world 3D for props and FX; screen overlays for cards, stamps and bubbles.

### Shot grammar (Elron approved 2026-12-11, "Approve all of A + B")
Fill one row per shot in the template (`engine/starter/SHOT-PLAN-TEMPLATE.md`); `tools/film/plan_check.py` checks it.
- **Function first.** Every shot names its job: establish, relate, reveal, react, clue, time, absorb, release.
- **Coverage per scene:** establish (wide, slightly high), then relate (OTS or two people in depth), react (three-quarter CU), clue (insert or POV), release (pull-out or wide). Between two shots of the same subject change the size by two steps or the angle by 30 degrees or more.
- **Angles mean something.** Eye-level three-quarter is the default. High = watched, small, vulnerable. Low = power, and only when the subject holds it. Frontal only for a reveal or a direct look. POV for clues (lists, pages, screens), with the viewer's hand in frame when it helps. OTS for every two-person exchange. Dutch at most once or twice a film.
- **Lenses:** 24-28 mm for rooms, 35 mm for people in place, 50 mm for inserts and OTS, 85 mm for faces, longer to stack people in depth. Place the camera with `engine/web/shots.js` presets (`shot`, `ots`, `pov`, `insert`, `twoShot`): they solve the camera from where the eyes land on screen.
- **Movement:** locked by default. A push only when a realisation happens inside the shot, landing on its word; a pull-out after a reveal; a follow when someone walks; a tilt to link two things. Never a move added to pass a gate: a held shot gets a blink, a glance, an expression change or a cut. §1 limits still apply.
- **Expressions:** use the full face set (`tools/sheets/expressions.html`: worried, dread, realize, suspicious, determined, guilty, menace, relief and the older faces) with posture (hand to chin, hand to face, arms crossed, hands on hips, head tilt, look down). Each character has an emotion arc per chapter; a reaction changes on its word; never the same face three shots in a row.
- **Blocking:** three-quarter facing, people in depth rather than side by side (9:16 is narrow), power by distance and height, entrances from the frame edge, eye lines matched across cuts, the 180-degree line kept within a scene.
- **Colour script:** every place has its own palette and light preset (`engine/starter/sets/kit.js` LIGHTS: lamp_night, cool_room, sodium, ext_night, police, morning, day_int). Never one palette for two places.
- **Rhythm:** about 3-4 s per shot on average (a 4-5 min film is about 70-90 shots), most shots under the average, one long anchor per scene, silences held on purpose.

## 5. Look
- Our own Tatay toon look (`characters/tatay.js`), never another channel's look. A new cast every film, shown to Elron on a cast sheet before the build. Tatay keeps his look and one orange accent (#F26B1F).
- Brand colours over any reference's colours.
- Captions: the exact VO text, 1-3 words, Poppins Bold 62 px, inside x 40-1040, clear of the top 200 px and bottom 320 px, never on a head (hair, beard and hats count).

## 6. Rendering: small version first
- **Plan, then board, then build** (Elron approved 2026-12-11): `plan_check.py` PASS on the shot plan; then `python tools/film/board.py projects/<film>` renders one 540 px still per shot (about a minute for a whole film) and checks repeats, repeated compositions and framing lint. The board is approved (Elron, or Boss and Sherlock) before any chapter is animated.
- **Render the 540x960 preview first** (`render_ch.sh <film> <N> --preview`) for every look, camera, light and timing check. Render full size only after the preview passes its gates and Elron has seen it. (Elron, 2026-12-09: "rendering faster with small version initially")
- Gates: lint 0 errors (it includes the framing lint: no face cut by the left or right edge; `FRAMING_OK` or an actor's `fg: true` for a planned OTS shoulder), `frame_check.py` PASS, `qa_motion.py` PASS, brightness inside the band. Since 2026-12-11 the preview runs the same gates as full size, with a stricter dark floor (0.465), so the full-size render is a confirm, not a fix round. Fix until they pass before anyone reports.
- Render on the PC. Media never go in git: renders, voice and sound stay in the film's folders and `D:\Claude\Videos\<Project>\`.

## 7. Voice, sound, approvals
- Script, voice and characters are Elron's; change them only when he says so. ElevenLabs: state the character cost first; one take per line.
- Animated films keep their narration pauses. Beds stay low under the voice; real or licence-cleared sounds only.
- No video goes out, and no revision round starts, before Elron has seen the draft. Toon films post to FB, TikTok and IG only.

## Pre-delivery checklist
- [ ] Shot plan on the template, `plan_check.py` PASS; board approved before the build
- [ ] Preview rendered and passed first; full size only after
- [ ] Every shot: locked frame, at most one slow eased move, nobody swaying (look at a full-size still per shot)
- [ ] Key + fill + rim on every preset; background darker than the subject; brightness in the band
- [ ] One focal point per shot; no cut bodies; nothing floating; no caption on a head
- [ ] Gates: lint 0, frame_check PASS, qa_motion PASS
- [ ] New cast approved; script and voice exactly as approved
