// Camera presets solved by framing (2026-12-11, Elron approved "camera presets solved by framing" and the shot grammar).
// A preset places the camera from "this face lands here on screen", so builders name a shot instead of hand-tuning numbers.
// Returns a camera key {pos, look, fov} for camFromKeys (add f), so a planned move is two presets: K = [{f: a, ...shot(...)}, {f: b, ...shot(...)}].
//
//   import { shot, subj, LENS } from '../web/shots.js';
//   const ana = subj([-2.1, 0, -3.0], { eye: 1.55, yaw: 0 });          // feet position, eye height, facing (radians, 0 = facing +z, toward a default camera)
//   shot('MS', ana, { angle: 'eye', side: 'three-quarter-left' })       // waist up, eyes on the upper third, 35 mm, camera 35 degrees to her left
//   shot('CU', ben, { angle: 'low' })                                   // power: camera below his eyes, 85 mm
//   ots(ana, ben)                                                       // over Ana's right shoulder onto Ben (mark Ana fg: true in actorsAt)
//   pov(ana, [2.6, 1.9, -4.92])                                         // what Ana sees, from her eye
//   insert([0, 0.92, -3.15], { top: true })                             // top-down insert of a page on a table
//
// Sizes are the frame height in units of the subject's height (feet to head top). Lens per size from the cinematography bible.
// Angles: eye (camera at eye height), high (looks down ~18 degrees: watched, small), low (looks up ~14 degrees: power; only when the subject holds it),
// bird (straight-ish down), worm (very low). Sides: front, three-quarter-left/right (35 degrees), profile-left/right (80 degrees), rear.
// Screen anchor: eyes at sy (from the top; default MS 0.33, MCU 0.38, CU 0.42) and sx (default 0.5; 0.36 / 0.64 for thirds). Wides anchor mid-body instead.

export const LENS = { EWS: 18, WS: 24, MWS: 28, MS: 35, MCU: 50, CU: 85, ECU: 100, INSERT: 50 };
export const fovFor = (mm) => 2 * Math.atan(18 / mm) * 180 / Math.PI;   // vertical FOV, 36 mm-high sensor held upright (bible §4)
const SIZE = { EWS: 3.5, WS: 1.7, MWS: 1.25, MS: 0.95, MCU: 0.7, CU: 0.5, ECU: 0.22 };   // measured on the toon body (big head: chin to head top is about 0.35 of the height)
const EYE_SY = { MS: 0.33, MCU: 0.38, CU: 0.42, ECU: 0.5 };
const SIDE = { front: 0, 'three-quarter-left': 35, 'three-quarter-right': -35, 'profile-left': 80, 'profile-right': -80, rear: 180 };
const PITCH = { eye: 0, high: 18, low: -14, bird: 70, worm: -35 };
const rad = (d) => d * Math.PI / 180;

/** a subject: feet [x, y, z], eye height above the feet, facing yaw (radians; 0 = facing +z), optional height (feet to head top, default eye * 1.12) */
export const subj = (p, { eye = 1.55, yaw = 0, h } = {}) => ({ p, eye, yaw, h: h ?? eye * 1.19, eyeAt: [p[0], p[1] + eye, p[2]] });   // toon head is big: head top = eye x 1.19
/** subject from an actor spec as actorsAt returns it ({x, y, z, s, face: {y, r}}) */
export const subjOf = (a, yaw = 0) => subj([a.x, a.y, a.z], { eye: (a.face?.y ?? 1.55) * (a.s || 1), yaw });

/** camera key for a named shot size on one subject */
export const shot = (size, S, { angle = 'eye', side = 'front', mm, sx = 0.5, sy, dist } = {}) => {
  const lens = mm ?? LENS[size] ?? 35, fov = fovFor(lens), fh = (SIZE[size] ?? 0.95) * S.h;
  const d = dist ?? fh / (2 * Math.tan(rad(fov / 2)));
  const wide = size === 'WS' || size === 'EWS' || size === 'MWS';
  const anchor = wide ? [S.p[0], S.p[1] + S.h * (size === 'MWS' ? 0.7 : 0.5), S.p[2]] : S.eyeAt;
  const ay = sy ?? (wide ? (size === 'MWS' ? 0.38 : 0.52) : (EYE_SY[size] ?? 0.36));
  const yaw = S.yaw + rad(SIDE[side] ?? side), pitch = rad(PITCH[angle] ?? angle);
  const dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];   // from the anchor toward the camera
  const pos = anchor.map((v, i) => v + dir[i] * d);
  // put the anchor at (sx, ay) on screen: aim the look point off the anchor by the frame offsets (small-angle, good to a few px)
  const fw = fh * 9 / 16, right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const up = [-Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.cos(yaw)];
  const dy = -(0.5 - ay) * fh, dx = (0.5 - sx) * fw;
  const look = anchor.map((v, i) => v + up[i] * dy + right[i] * dx);
  return { pos, look, fov };
};

/** over the shoulder: past A's shoulder onto B. A is the foreground (set fg: true on A's actor so the framing lint allows the cut shoulder). */
export const ots = (A, B, { shoulder = 'right', mm = 50, back = 0.9, sx, wide = 0.12 } = {}) => {
  sx = sx ?? (shoulder === 'right' ? 0.62 : 0.38);   // B on the open side, A's head about 0.2 from the other edge
  const dx = B.p[0] - A.p[0], dz = B.p[2] - A.p[2], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const rs = shoulder === 'right' ? 1 : -1, side = [-uz * rs, 0, ux * rs];   // A's right, facing B
  const pos = [A.p[0] - ux * back + side[0] * wide * A.h, A.p[1] + A.eye + 0.04 * A.h, A.p[2] - uz * back + side[2] * wide * A.h];
  const fov = fovFor(mm), fh = 2 * Math.tan(rad(fov / 2)) * (L + back);
  const k = (0.5 - sx) * fh * 9 / 16 * rs, look = [B.eyeAt[0] + side[0] * k, B.eyeAt[1] - (0.5 - 0.38) * fh, B.eyeAt[2] + side[2] * k];
  return { pos, look, fov };
};

/** point of view: from A's eye to a world point (a clue). Keep A's hand or prop in frame when the plan says so. */
export const pov = (A, target, { mm = 28 } = {}) => ({ pos: [...A.eyeAt], look: [...target], fov: fovFor(mm) });

/** insert on an object: a 3/4 high angle by default, or top-down (top: true). `span` = world height the frame shows. */
export const insert = (at, { span = 0.45, top = false, yaw = 0, mm = LENS.INSERT, pitch = 40 } = {}) => {
  const fov = fovFor(mm), d = span / (2 * Math.tan(rad(fov / 2))), p = rad(top ? 88 : pitch);
  return { pos: [at[0] + Math.sin(yaw) * Math.cos(p) * d, at[1] + Math.sin(p) * d, at[2] + Math.cos(yaw) * Math.cos(p) * d], look: [...at], fov };
};

/** two people in depth for 9:16 (stack them, don't line them up): frames A near and B behind, from A's side */
export const twoShot = (A, B, { mm = 35, angle = 'eye', side = 'three-quarter-left' } = {}) => {
  const mid = subj([(A.p[0] + B.p[0]) / 2, (A.p[1] + B.p[1]) / 2, (A.p[2] + B.p[2]) / 2], { eye: (A.eye + B.eye) / 2, yaw: A.yaw, h: Math.max(A.h, B.h) });
  return shot('MWS', mid, { mm, angle, side });
};
