// STARTER chapter: the chapter contract in one small file, set up the way Elron approved (Tatay toon process;
// Black and white round 2026-12-04). Replace it with the film's real chapters.
//   - Camera: each shot is a LOCKED composition; at most one slow eased move (1-1.5 s) where the plan asks. No drift, sway, roll or creep.
//   - People stand still unless the story moves them: blinks, glances, expression changes and mouth on their lines only.
//   - Light: motivated key (the sun preset, with a direction), soft fill (hemi), a rim from behind, darker background, every light casts shadows.
//   - Dissolves (12 frames) between big jumps; hard cuts only where the plan says.
import * as T from '../web/toon.js';
import { camFromKeys } from '../web/motion.js';
import { THREE, toon, add, box } from '../web/kit3d.js';
import * as C from '../sets/common.js';

export const CHAPTER = { ch: 1, f0: 0 };
export const FPS = 30, TOTAL = 180;
export const SHOTS = [{ id: 's01', a: 0, b: 89, light: 'morning' }, { id: 's02', a: 90, b: 179, light: 'morning' }];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
export const CUES = [{ a: 0.3, b: 1.6, text: 'Kumusta, mga anak.' }, { a: 3.2, b: 5.2, text: 'Ito ang simula.' }];
export const DISSOLVES = [[90, 101]];
export const HARD_CUTS = [];
export const BOUNDS = { x0: -6, x1: 6, y0: 0.3, y1: 5, z0: -1, z1: 9 };

// key = sun (warm, low, from camera-left), fill = hemi (cool, soft), rim = warm back light; darker background via fog and vignette.
export const LIGHTS = {
  morning: { az: 215, el: 28, sun: '#ffe6c4', sunI: 3.0, sky: '#e8edf2', ground: '#b3a184', hemi: 2.1,
    rim: '#ffd9a8', rimI: 1.2, rimEl: 22, fog: '#c9ced4', fogNear: 14, fogFar: 60, skyTop: '#6f8fb8', skyHor: '#d9dde0',
    sat: 1.1, vig: 0.26, gain: '#ffffff', shadowExt: 8 },
};
export const lightFor = (S) => LIGHTS[S.light];

// s01 holds a locked medium shot; s02 holds a closer frame, then ONE slow eased push (1.3 s) on the line.
const K = [
  { f: 0, pos: [0.0, 1.55, 4.8], look: [-0.45, 1.05, 0], fov: 40 }, { f: 89, pos: [0.0, 1.55, 4.8], look: [-0.45, 1.05, 0], fov: 40 },
  { f: 90, pos: [-0.9, 1.5, 3.6], look: [0.1, 1.2, 0], fov: 36 }, { f: 120, pos: [-0.9, 1.5, 3.6], look: [0.1, 1.2, 0], fov: 36 },
  { f: 159, pos: [-0.8, 1.5, 3.2], look: [0.1, 1.22, 0], fov: 36, ease: 'smooth' }, { f: 179, pos: [-0.8, 1.5, 3.2], look: [0.1, 1.22, 0], fov: 36 },
];
const TRACK = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('cam')) || 'main';
export const camAt = (f0) => { let f = f0; if (TRACK === 'A') for (const [s, e] of DISSOLVES) if (f0 >= s && f0 <= e) f = s - 1; const c = camFromKeys(K, f, { creep: 0 }); c.roll = 0; c.flash = 0; c.shadowAt = c.look; return c; };
export const dofAt = (f) => { const c = camAt(f); return { focus: Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]), cinf: 5, near: 1 }; };

const talking = (f) => CUES.some((c) => f / 30 >= c.a && f / 30 < c.b);
const blink = (f) => [40, 41, 42, 130, 131, 132].includes(f);
export const actorsAt = (f) => {
  const opts = { expr: f > 100 ? 'grin' : 'smile', R: f > 96 ? 'wave' : 'hang', L: 'hang', talk: talking(f) ? Math.abs(Math.sin(f * 0.9)) : 0, blink: blink(f) ? 1 : 0 };
  return [{ id: 'tatay', key: 'tatay' + JSON.stringify(opts), draw: T.personCard(T.CAST.tatay, opts), x: 0, y: 0, z: 0, s: 1, res: 1, face: { y: 1.39, r: 0.3 } }];
};
export const worldAt = () => ({ props: {} });
export const fxAt = () => [];

export function buildSet(ctx) {
  const { scene } = ctx, world = new THREE.Group(); scene.add(world); const signs = [];
  const floor = add(new THREE.PlaneGeometry(30, 30), toon({ color: '#a8977a' }), 0, 0, 0, world, { cast: false }); floor.rotation.x = -Math.PI / 2;
  add(box(12, 4, 0.2), toon({ color: '#8f877b' }), 0, 2, -2.5, world);          // darker back wall: the subject reads brighter than the background
  add(box(0.9, 0.8, 0.6), toon({ color: '#6b4a32' }), 1.6, 0.4, -0.8, world);   // a crate: something to ground the frame
  const sign = C.stakeSign(C.balanceLines('TATAY OF 5', 2, 14), { w: 1.2, h: 0.5, drop: 0.6, id: 'title' }); sign.position.set(-1.15, 0.95, -0.9); world.add(sign);
  signs.push({ id: 'title', obj: sign, w: 1.2, h: 0.5 });
  return { update() { world.updateMatrixWorld(true); }, signList: C.makeSignList(signs), group: world };
}
