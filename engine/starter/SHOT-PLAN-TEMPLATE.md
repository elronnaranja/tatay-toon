# Shot plan template (tatay-toon)

Copy this table into the film's `SHOT-PLAN.md`. Every row is one shot; a second framing inside a shot is its own row (`s08c`).
Check it with `python tools/film/plan_check.py projects/<film>/SHOT-PLAN.md`, then make the board (`tools/film/board.py`) before building any chapter.
The grammar behind the columns is RULEBOOK.md §4 (shot grammar).

| Column | What to write | Values |
|---|---|---|
| ID | shot id, film order | s01, s02, s02c ... |
| Line | VO line(s) | l01 |
| Start / Dur | film time, seconds | 0:12.1 / 3.4 |
| Narration | the exact VO words under the shot | |
| Function | what the shot does | establish, relate, reveal, react, clue, time, absorb, release |
| Size | shot size | EWS, WS, MWS, MS, MCU, CU, ECU, INSERT, OTS, POV, TWO |
| Angle | camera height vs the eyes | eye, high, low, bird, worm, top (top-down insert), dutch (once or twice a film) |
| Side | where the camera stands vs the face | front, three-quarter-left/right, profile-left/right, rear, reverse |
| Lens | mm (bible §4) | 24 rooms, 35 people in place, 50 inserts/OTS, 85 faces |
| Blocking | who stands where, facing, path, distance | "Ana at the counter end, 3/4 to camera; Ben steps in from right to 1 m" |
| Expression | per person: face (+ pose), and the change on a word | "ana: worried -> realize@never (R: mouth)" |
| Move | `locked`, or `push/pull/follow/tilt/pan/truck: <what changes during it>` | "push: she understands the name", "DISSOLVE 12f; locked" |
| Set . light | place and its light preset (one palette per place) | "S2 . lamp_night" |
| Action ON the word | story action and its word | |
| SFX | sounds | |

| ID | Line | Start | Dur | Narration | Function | Size | Angle | Side | Lens | Blocking | Expression | Move | Set . light | Action ON the word | SFX |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| s01 | l01 | 0:00.0 | 3.5 | ... | establish | WS | high | front | 24 | empty lobby, Ana small at the counter end | ana: bored | locked | S2 . lamp_night | | clock tick |
| s02 | l01 | 0:03.5 | 2.8 | ... | react | MCU | eye | three-quarter-left | 85 | Ana turns toward the phone | ana: worried -> realize@rang | locked | S2 . lamp_night | | phone ring |
| s03 | l02 | 0:06.3 | 3.2 | ... | relate | OTS | eye | reverse | 50 | over Ana's right shoulder onto Ben, 2 m apart | ben: menace; ana: dread (R: mouth) | push: Ben's threat lands | S2 . lamp_night | | |
| s04 | l02 | 0:09.5 | 2.4 | ... | clue | POV | eye | front | 28 | Ana's eye to the guest list, her finger in frame | ana: suspicious | tilt: down the list to the last name | S2 . lamp_night | | paper |
