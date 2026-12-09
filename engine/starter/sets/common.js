// Shared props and FX for tatay-toon films (from "The story of tax", 2026-12-03). Import from a set or chapter file:
//     import * as C from '../sets/common.js';
// Everything is real inked 3D (the engine's ink pass outlines every mesh) except the FX helpers, which return entries for the engine's FX pool (chapter fxAt).
// Units: metres, y up. Every builder returns a THREE.Group (origin documented per function) unless it says otherwise.
//
//  SIGNS      balanceLines(text, maxLines, maxChars) -> lines      stakeSign(lines, {w,h,drop,...}) -> group      flipTag(front, back, w, h) -> group (.userData.flip(t))
//             makeSignList(signs, extras) -> signList()            (the caption planner needs it: signs = [{id, obj, w, h, dyn?}])
//  FLIP       flipBoard({cells, ...}) -> { group, set(from, to, t) }   split-flap digits, stateless: pass the old text, the new text and the flip progress 0..1
//  COINS      coinMesh(r, col) -> group      FX (return engine FX entries, pure functions of the frame): coinSpin, coinTumble, coinCascade, coinDrip, coinSink
//  SACKS      sackMesh({col, label}) -> group
//  RAIN       rainFx(f, camPos, opts) -> FX streaks (3D, never a 2D overlay)      rainRings(f, rect, opts) -> FX rings on water
//  WATER      waterPlane(ctx, opts) -> mesh (the kit water shader; the chapter set sets waterU.t each frame with updateWater)    updateWater(waterU, f, W)
//  JAR / PIPE taxJar({r,h}) -> { group, update(st,f), dripPoint }      pipe(points, opts) -> { group, update(st,f), pointAt(u) }   (whole, then leaking, then clear glass)
//  RECEIPT    longReceipt3D() -> reg entry { obj, update(st,f), size }   st = { len, n, chars, torn, taped, curl }   ERA_LINES (the printed era lines, in order)
// Props that only one chapter uses stay in that chapter's set file; register hand props (2D cards) from the chapter file with T.PROPS.name = (g, x, y) => ...
import { THREE, P, toon, add, box, tbox, cv, rng, signTex, lathe, FONT } from '../web/kit3d.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const hash = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

// =============================================== SIGNS ===============================================
/** Split a sign text into at most maxLines balanced lines; never leaves one word alone on a line when there are 2+ lines (SHOT-PLAN rule). */
export function balanceLines(text, maxLines = 3, maxChars = 18) {
  const words = text.trim().split(/\s+/); if (words.length < 4) return [words.join(' ')];
  let best = null;
  for (let n = 1; n <= maxLines; n++) {
    let pick = null;
    const rec = (start, left, acc) => {
      if (left === 1) { const rest = words.slice(start); if (n > 1 && rest.length < 2) return; const L = [...acc, rest.join(' ')]; const score = Math.max(...L.map((l) => l.length)) * 100 + L.reduce((a, l) => a + Math.abs(l.length - text.length / n), 0); if (!pick || score < pick.score) pick = { L, score }; return; }
      for (let k = (n > 1 ? 2 : 1); start + k <= words.length - 2 * (left - 1); k++) rec(start + k, left - 1, [...acc, words.slice(start, start + k).join(' ')]);
    };
    rec(0, n, []);
    if (pick) { best = pick.L; if (Math.max(...pick.L.map((l) => l.length)) <= maxChars) return pick.L; }
  }
  return best || [words.join(' ')];
}
/** Logs "WARN ..." (visible in the render log) when a multi-line sign has a line with one word alone. */
export function checkOrphans(lines, id = '') { if (lines.length > 1 && lines.some((l) => l.trim().split(/\s+/).length === 1)) console.log(`WARN sign ${id} "${lines.join(' / ')}" has one word alone on a line`); }

/** Board with Poppins text on a post. Origin = the CENTRE of the board face (so signList corners work); the post goes down `drop` metres from the board's bottom edge (0 = no post).
 *  opts: { w, h, drop, bg, fg, border, wood, px, id, depth, tilt } ; lines = array of strings (use balanceLines). userData.sign = {w,h,lines}. Blank back. */
export function stakeSign(lines, opts = {}) {
  const w = opts.w ?? 1.6, h = opts.h ?? 0.7, d = opts.depth ?? 0.06, drop = opts.drop ?? 0, wood = opts.wood ?? '#a8793f';
  checkOrphans(lines, opts.id);
  const g = new THREE.Group();
  add(tbox(w, h, d, 1), toon({ color: wood }), 0, 0, 0, g);
  add(new THREE.PlaneGeometry(w * 0.94, h * 0.9), toon({ map: signTex(lines, w * 0.94, h * 0.9, { bg: opts.bg ?? '#f1e6c8', fg: opts.fg ?? '#2a1a10', border: opts.border ?? '#7a5634', px: opts.px ?? 700, carved: false, seed: opts.seed ?? 3, padX: opts.padX ?? 0.06, padY: opts.padY ?? 0.12 }), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0, d / 2 + 0.003, g, { cast: false });
  const back = add(new THREE.PlaneGeometry(w, h), toon({ color: wood }), 0, 0, -d / 2 - 0.004, g, { cast: false }); back.rotation.y = Math.PI;   // blank back
  if (drop > 0) { add(new THREE.CylinderGeometry(0.045, 0.055, drop + h / 2, 7), toon({ color: wood }), 0, -h / 2 - drop / 2 + h / 4, -d / 2 - 0.05, g); }
  if (opts.tilt) g.rotation.z = opts.tilt;
  g.userData.sign = { w, h, lines }; return g;
}

/** Hanging tag with a front and a back text; g.userData.flip(t) turns it about its top edge (t 0..1). Origin = centre of the tag. */
export function flipTag(front, back, w = 0.5, h = 0.3, opts = {}) {
  checkOrphans(front, opts.id); checkOrphans(back, opts.id);
  const g = new THREE.Group(), pivot = new THREE.Group(); pivot.position.y = h / 2; g.add(pivot);
  const plate = new THREE.Group(); plate.position.y = -h / 2; pivot.add(plate);
  add(tbox(w, h, 0.04, 1), toon({ color: opts.col ?? '#e9e2cf' }), 0, 0, 0, plate);
  add(new THREE.PlaneGeometry(w * 0.94, h * 0.88), toon({ map: signTex(front, w * 0.94, h * 0.88, { bg: opts.bg ?? '#fffdf4', fg: opts.fg ?? '#16171a', border: opts.border ?? '#c62a2a', px: opts.px ?? 600, carved: false, padY: 0.1 }), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0, 0.023, plate, { cast: false });
  const b = add(new THREE.PlaneGeometry(w * 0.94, h * 0.88), toon({ map: signTex(back, w * 0.94, h * 0.88, { bg: opts.bgBack ?? '#f26b1f', fg: opts.fgBack ?? '#ffffff', border: opts.borderBack ?? '#16171a', px: opts.px ?? 600, carved: false, padY: 0.1 }), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0, -0.023, plate, { cast: false });
  b.rotation.y = Math.PI;
  for (const dx of [-w * 0.35, w * 0.35]) add(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 4), toon({ color: '#6a6a72' }), dx, h / 2 + 0.04, 0, g);
  g.userData.flip = (t) => { pivot.rotation.x = -ease(t) * Math.PI + 0.0; };   // hangs from the top edge, swings toward the lens
  g.userData.sign = { w, h, lines: front }; return g;
}

/** signList() factory: pass the signs array [{id, obj, w, h, dyn?}]; extras() may add more rects (e.g. a hand-held receipt). Same output as sets/s1_uruk.js signList. */
export function makeSignList(signs, extras = null) {
  return function signList() {
    const out = [];
    for (const s of signs) {
      let vis = true, o = s.obj; while (o) { if (!o.visible) vis = false; o = o.parent; }
      const hw = s.w / 2, hh = s.h / 2, corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => new THREE.Vector3(x, y, 0).applyMatrix4(s.obj.matrixWorld));
      out.push({ id: s.id, visible: vis, corners, w: s.w, h: s.h, dyn: !!s.dyn });
    }
    if (extras) out.push(...extras());
    return out;
  };
}

// =============================================== FLIP DIGITS ===============================================
const glyphCache = new Map();
const glyphTex = (ch, cw, chh, bg, fg, rot) => {
  const key = [ch, cw, chh, bg, fg, rot].join('|'); if (glyphCache.has(key)) return glyphCache.get(key);
  const W = Math.round(cw * 600), H = Math.round(chh * 600), [c, g] = cv(W, H);
  g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();   // the split line
  g.fillStyle = fg; g.font = `700 ${Math.round(H * 0.74)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (rot) { g.translate(W / 2, H / 2); g.rotate(Math.PI); g.translate(-W / 2, -H / 2); }
  g.fillText(ch, W / 2, H / 2 + H * 0.04);
  const t = P.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; glyphCache.set(key, t); return t;
};
/** Split-flap board. opts: { cells, cw, ch, gap, bg, fg, frame }. Origin = centre of the board. .set(from, to, t): cells show `from`, flip (staggered) to `to` as t goes 0..1.
 *  Width of the board = cells*(cw+gap)+gap; height = ch+2*gap. Pass the glyph strings padded to `cells` (right-aligned numbers are the caller's job). */
export function flipBoard(opts = {}) {
  const N = opts.cells ?? 4, cw = opts.cw ?? 0.26, chh = opts.ch ?? 0.38, gap = opts.gap ?? 0.035, bg = opts.bg ?? '#1d1d22', fg = opts.fg ?? '#f4f1e6';
  const g = new THREE.Group(), W = N * (cw + gap) + gap, H = chh + 2 * gap;
  add(tbox(W, H, 0.05, 1), toon({ color: opts.frame ?? '#3a3a40' }), 0, 0, -0.04, g);
  const cells = [];
  for (let i = 0; i < N; i++) {
    const pv = new THREE.Group(); pv.position.set(-W / 2 + gap + cw / 2 + i * (cw + gap), 0, 0); g.add(pv);
    const mf = toon({ color: '#fff', map: glyphTex(' ', cw, chh, bg, fg, false), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), mb = toon({ color: '#fff', map: glyphTex(' ', cw, chh, bg, fg, true), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });   // faces sit 1.5 mm clear of the core slab AND get a depth offset (they used to be coplanar with it: z-fight, flicker/black digits)
    const f = add(new THREE.PlaneGeometry(cw, chh), mf, 0, 0, 0.0135, pv, { cast: false }), b = add(new THREE.PlaneGeometry(cw, chh), mb, 0, 0, -0.0055, pv, { cast: false }); b.rotation.y = Math.PI;
    add(tbox(cw, chh, 0.016, 1), toon({ color: '#101014' }), 0, 0, 0.004, pv, { cast: false });
    cells.push({ pv, mf, mb });
  }
  const set = (from, to, t = 0) => {
    for (let i = 0; i < N; i++) {
      const a = from[i] ?? ' ', b = to[i] ?? ' ', c = cells[i], ti = a === b ? 0 : ease((t - i * 0.07) / 0.55);
      c.mf.map = glyphTex(a, cw, chh, bg, fg, false); c.mb.map = glyphTex(b, cw, chh, bg, fg, true); c.pv.rotation.x = ti * Math.PI;
    }
  };
  set(' '.repeat(N), ' '.repeat(N), 0); g.userData.sign = { w: W, h: H };
  return { group: g, set, w: W, h: H };
}

// =============================================== COINS, SACKS ===============================================
const coinGeo = new THREE.CylinderGeometry(1, 1, 0.16, 18);
/** One coin (gold, rimmed), face toward +z, radius r. Origin = its centre. Plain Republic-style: no portrait, a ring only. */
export function coinMesh(r = 0.06, col = '#f2c14e') {
  const g = new THREE.Group(), body = add(coinGeo, toon({ color: col }), 0, 0, 0, g); body.scale.set(r, r, r); body.rotation.x = Math.PI / 2;
  const inner = add(coinGeo, toon({ color: '#d9a830' }), 0, 0, 0.0125 * r * 10, g); inner.scale.set(r * 0.68, r * 0.5, r * 0.68); inner.rotation.x = Math.PI / 2; inner.position.z = r * 0.085; return g;
}
const rotCoin = (a, tilt = 0.9) => [a * 0.7 + tilt, a * 0.3, a];
/** FX: a coin spinning on its edge on the spot. p = [x,y,z]; returns [] before f0. */
export function coinSpin(f, f0, p, o = {}) { if (f < f0) return []; const a = (f - f0) * (o.rate ?? 0.5); return [{ k: 'coin', p: [p[0], p[1] + (o.lift ?? 0), p[2]], r: o.r ?? 0.07, rot: [Math.PI / 2, a, 0], c: o.c ?? '#f2c14e' }]; }
/** FX: a coin thrown from p0 with velocity v0 (m/s), under gravity, bouncing on y = floor. */
export function coinTumble(f, f0, p0, v0, o = {}) {
  if (f < f0) return []; const g = o.g ?? 9.8, fl = o.floor ?? 0.04, e = o.bounce ?? 0.45; let t = (f - f0) / 30, y = p0[1], vy = v0[1], x = p0[0], z = p0[2], tt = 0; const dt = 1 / 120;
  for (let s = 0; s < t / dt; s++) { vy -= g * dt; y += vy * dt; x += v0[0] * dt; z += v0[2] * dt; if (y < fl) { y = fl; vy = Math.abs(vy) * e; if (vy < 0.3) vy = 0; } tt += dt; }
  const air = y > fl + 0.005; return [{ k: 'coin', p: [x, y, z], r: o.r ?? 0.07, rot: air ? rotCoin(t * 14) : [Math.PI / 2 - 0.1, t * 3, 0], c: o.c ?? '#f2c14e' }];
}
/** FX: n coins pouring from src and piling up on the floor (a bag emptying, a cascade). o: { n, spread, dur (s of pouring), floor, r, seed, pile (radius of the pile) } */
export function coinCascade(f, f0, src, o = {}) {
  const n = o.n ?? 24, out = []; if (f < f0) return out;
  for (let i = 0; i < n; i++) {
    const t0 = f0 + (i / n) * (o.dur ?? 1.0) * 30, t = (f - t0) / 30; if (t < 0) continue;
    const vx = (hash(i, 1) - 0.5) * (o.spread ?? 0.8), vz = (hash(i, 2) - 0.5) * (o.spread ?? 0.8) * 0.6, fl = (o.floor ?? 0.04) + 0.012 * Math.floor(hash(i, 5) * 3), pr = o.pile ?? 0.4;
    const fall = Math.sqrt(Math.max(0.0001, 2 * (src[1] - fl) / 9.8)), tl = Math.min(t, fall);
    let x = src[0] + vx * tl, z = src[2] + vz * tl, y = src[1] - 4.9 * tl * tl;
    if (t > fall) { const u = Math.min(1, (t - fall) * 3); x += (hash(i, 3) - 0.5) * pr * u; z += (hash(i, 4) - 0.5) * pr * u * 0.6; y = fl + 0.06 * Math.max(0, Math.sin(Math.min(1, (t - fall) * 4) * Math.PI)) * (1 - u); }
    out.push({ k: 'coin', p: [x, y, z], r: o.r ?? 0.06, rot: t > fall + 0.3 ? [Math.PI / 2 - 0.12 + hash(i, 6) * 0.2, hash(i, 7) * 6, 0] : rotCoin(t * 12 + i), c: ['#f2c14e', '#e6b23c', '#f7d070'][i % 3] });
  }
  return out;
}
/** FX: drops/coins dripping from a point (a leaking pipe). period in frames; kind 'coin' or 'drop'. Falls to y = floor then vanishes. */
export function coinDrip(f, f0, src, o = {}) {
  if (f < f0) return []; const per = o.period ?? 22, fall = o.fall ?? 0.7, out = [], n = o.count ?? 3, kind = o.kind ?? 'coin';
  for (let k = 0; k < n; k++) { const t = (((f - f0) - k * per / n) % per) / 30; if (t < 0) continue; const fl = o.floor ?? 0; let y = src[1] - 4.9 * t * t; if (y < fl) continue; const s = o.r ?? 0.04;
    out.push(kind === 'drop' ? { k: 'drop', p: [src[0], y, src[2]], r: s, sy: 1.5, c: o.c ?? '#f2c14e' } : { k: 'coin', p: [src[0] + 0.01 * k, y, src[2]], r: s, rot: rotCoin(t * 9 + k), c: o.c ?? '#f2c14e' }); }
  return out;
}
/** FX: a coin sinking into water or a jar: falls `depth` metres wobbling and shrinking over dur frames. */
export function coinSink(f, f0, p, o = {}) { if (f < f0) return []; const u = clamp((f - f0) / (o.dur ?? 30)); if (u >= 1) return []; return [{ k: 'coin', p: [p[0] + 0.03 * Math.sin(u * 9), p[1] - (o.depth ?? 0.6) * ease(u), p[2]], r: (o.r ?? 0.06) * (1 - 0.5 * u), rot: [Math.PI / 2 + 0.5 * Math.sin(u * 7), u * 8, 0.3 * Math.cos(u * 6)], c: o.c ?? '#f2c14e', a: 1 - u * 0.6 }]; }

/** A tied sack. opts: { col, label, labelCol } ; label (e.g. 'SCUTAGE', 'AID') is printed on the belly. Origin = centre of the belly (about 0.3 m radius). */
export function sackMesh(opts = {}) {
  const g = new THREE.Group(), col = opts.col ?? '#cbb386', m = toon({ color: col }), body = add(new THREE.SphereGeometry(0.3, 12, 9), m, 0, 0, 0, g); body.scale.set(1, 1.05, 0.78);
  add(new THREE.CylinderGeometry(0.06, 0.1, 0.12, 8), toon({ color: '#b39a6a' }), 0, 0.3, 0, g); add(new THREE.TorusGeometry(0.075, 0.016, 5, 10), toon({ color: '#9a7a44' }), 0, 0.27, 0, g).rotation.x = Math.PI / 2;
  if (opts.label) { checkOrphans([opts.label], 'sack'); const t = signTex([opts.label], 0.34, 0.16, { bg: opts.labelBg ?? '#f1e6c8', fg: opts.labelCol ?? '#8a2f3a', border: false, px: 600, carved: false, padY: 0.1 }); const l = add(new THREE.PlaneGeometry(0.34, 0.16), toon({ map: t }), 0, 0.02, 0.235, g, { cast: false }); l.rotation.x = -0.06; g.userData.sign = { w: 0.34, h: 0.16, lines: [opts.label] }; }
  return g;
}

// =============================================== RAIN, WATER ===============================================
/** FX: 3D rain streaks around the camera. o: { n, radius, top, height, speed (m/s), len, tilt (rad), c, a, seed } ; streaks nearer than 0.7 m to the lens are skipped (no blobs). */
export function rainFx(f, cam, o = {}) {
  const n = o.n ?? 140, R = o.radius ?? 9, top = o.top ?? 10, H = o.height ?? 11, sp = o.speed ?? 14, len = o.len ?? 0.55, out = [];
  for (let i = 0; i < n; i++) {
    const a = hash(i, 1 + (o.seed ?? 0)) * 6.283, d = Math.sqrt(hash(i, 2)) * R, x = cam[0] + Math.cos(a) * d * 1.1, z = cam[2] - Math.abs(Math.sin(a)) * d * 1.2 - 0.8, y = top - ((f / 30 * sp + hash(i, 3) * H) % H);
    if (y < 0) continue; if (Math.hypot(x - cam[0], y - cam[1], z - cam[2]) < 0.9) continue;
    out.push({ k: 'streak', p: [x, y, z], r: 1, sy: len * (0.7 + 0.6 * hash(i, 4)), rot: [0, 0, o.tilt ?? 0.12], c: o.c ?? '#d6e6f2', a: o.a ?? 0.55 });
  }
  return out;
}
/** FX: expanding rain rings on a water surface. rect = {x0,x1,z0,z1,y}. o: { n, maxR, c } */
export function rainRings(f, rect, o = {}) {
  const n = o.n ?? 26, out = [];
  for (let i = 0; i < n; i++) { const per = 1 + hash(i, 9) * 0.8, ph = ((f / 30 * 0.9 + hash(i, 8)) % per) / per; out.push({ k: 'ring', p: [rect.x0 + hash(i, 5) * (rect.x1 - rect.x0), rect.y + 0.012, rect.z0 + hash(i, 6) * (rect.z1 - rect.z0)], r: 0.04 + ph * (o.maxR ?? 0.3), rot: [Math.PI / 2, 0, 0], c: o.c ?? '#eef7fc', a: (1 - ph) * 0.8 }); }
  return out;
}
/** The kit water shader as a plane. ctx = { waterU, waterNd } from the engine (buildSet ctx). opts: { w, d, x, y, z, centreZ (canal centre line for the shallow edge; omit for open water), flow (1 = left/right) }.
 *  The chapter set must call updateWater(waterU, f, W) in its update(). Fog works (uses the scene fog). */
export function waterPlane(ctx, opts = {}) {
  const { waterU, waterNd } = ctx, cz = opts.centreZ, w = opts.w ?? 260, d = opts.d ?? 2.6;
  const mat = new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waterU }, fog: true,
    vertexShader: `#include <fog_pars_vertex>
      varying vec3 vW; void main(){ vec4 wp = modelMatrix*vec4(position,1.); vW = wp.xyz; vec4 mvPosition = viewMatrix*wp; gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `#include <fog_pars_fragment>
      uniform float t; uniform vec3 deep, shal, glint; varying vec3 vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 p = vec2(vW.x*.55 - t*.5, vW.z*1.6);
        float n = noise(p) * .6 + noise(p*2.3 + 7.) * .4; float edge = ${cz === undefined ? '0.5' : `smoothstep(.55, 1.4, abs(vW.z - (${cz.toFixed(3)})))`};
        vec3 c = mix(deep, shal, .3 + .45*n + .35*edge);
        float streak = smoothstep(.70, .76, noise(vec2(vW.x*1.6 - t*1.1, vW.z*5.))); c = mix(c, glint, streak*.7);
        float ring = smoothstep(.8,.86, noise(vec2(vW.x*3.2 - t*.4, vW.z*7.+3.))); c = mix(c, glint, ring*.35);
        gl_FragColor = vec4(c,1.);
        #include <fog_fragment>
      }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(opts.x ?? 0, opts.y ?? -0.05, opts.z ?? 0); m.userData.nd = waterNd; m.receiveShadow = false; return m;
}
export const updateWater = (waterU, f, W = {}) => { waterU.t.value = f / 30 * (W.waterSpeed ?? 1); };

// =============================================== TAX JAR AND PIPE ===============================================
/** The public tax jar: glass body, orange lid with a slot, coins inside. Origin = centre of the base. update(st, f): st = { fill 0..1 (coin level), crack 0..1 (how many crack lines show), clear (true: pure clear glass, no lid, coins visible), lid (0..1 lifted) }.
 *  dripPoint = where a leak starts (local); use coinDrip with it. The glass body is skipped by the ink pass (see-through); rim, lid and base are inked. */
export function taxJar(o = {}) {
  const r = o.r ?? 0.28, h = o.h ?? 0.6, g = new THREE.Group();
  add(new THREE.CylinderGeometry(r * 1.12, r * 1.18, 0.06, 18), toon({ color: '#6a6a72' }), 0, 0.03, 0, g);
  const glass = toon({ color: '#bfe6f2', transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
  const body = add(lathe([[0.001, 0.06], [r * 0.96, 0.08], [r, h * 0.3], [r * 0.96, h * 0.8], [r * 0.66, h * 0.97], [r * 0.64, h]], 18), glass, 0, 0, 0, g, { cast: false }); body.userData.ndSkip = true;
  const rim = add(new THREE.TorusGeometry(r * 0.65, 0.018, 6, 18), toon({ color: '#cfd6da' }), 0, h, 0, g); rim.rotation.x = Math.PI / 2;
  const lid = new THREE.Group(); lid.position.y = h; g.add(lid); add(new THREE.CylinderGeometry(r * 0.7, r * 0.7, 0.07, 18), toon({ color: '#f26b1f' }), 0, 0.035, 0, lid); add(box(r * 0.5, 0.012, 0.03), toon({ color: '#16171a' }), 0, 0.074, 0, lid);
  const coins = [], N = 44; for (let i = 0; i < N; i++) { const c = add(coinGeo, toon({ color: i % 3 ? '#f2c14e' : '#e6b23c' }), (hash(i, 1) - 0.5) * r * 1.2, 0.08 + 0.016 * Math.floor(i / 5) * 1.2, (hash(i, 2) - 0.5) * r * 1.0, g, { cast: false }); c.scale.set(0.07, 0.07, 0.07); c.rotation.set(hash(i, 3) * 0.5, hash(i, 4) * 6, hash(i, 5) * 0.5); coins.push(c); }
  const cracks = [[[0.2, 0.55], [0.1, 0.45], [0.18, 0.36]], [[0.05, 0.6], [0.12, 0.5], [0.04, 0.4]], [[-0.2, 0.5], [-0.12, 0.42], [-0.22, 0.32]]].map((pts) => { const m = new THREE.Group(); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) * h; const s = add(box(0.012, len, 0.012), toon({ color: '#16171a' }), (a[0] + b[0]) / 2 * r * 2, (a[1] + b[1]) / 2 * h, r * 0.99, m, { cast: false }); s.rotation.z = Math.atan2(b[0] - a[0], b[1] - a[1]) * -1; } g.add(m); m.visible = false; return m; });
  const update = (st) => { st = st || {}; const clear = !!st.clear; glass.opacity = clear ? 0.16 : 0.32; lid.visible = !clear; lid.position.y = h + (st.lid ?? 0) * 0.4; const k = Math.round(clamp(st.fill ?? 0.5) * N); coins.forEach((c, i) => { c.visible = i < k; }); cracks.forEach((c, i) => { c.visible = (st.crack ?? 0) * cracks.length > i + 0.01; }); };
  update({}); g.userData.sign = null; return { group: g, update, dripPoint: [r * 0.2, h * 0.35, r], h, r };
}
/** A pipe along a polyline. points = [[x,y,z],...]; opts: { r, glass (true: see-through with coins moving inside), col, n (moving coins), speed }. update(st,f): st = { flow 0..1, speed } ; pointAt(u) -> [x,y,z] along the pipe (for leak FX). */
export function pipe(points, o = {}) {
  const r = o.r ?? 0.05, curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.15), g = new THREE.Group(), glass = o.glass !== false;
  const geo = new THREE.TubeGeometry(curve, Math.max(24, points.length * 12), r, 10, false);
  const mat = glass ? toon({ color: '#bfe6f2', transparent: true, opacity: 0.3, depthWrite: false }) : toon({ color: o.col ?? '#8a8a92' });
  const tube = new THREE.Mesh(geo, mat); tube.castShadow = !glass; g.add(tube); if (glass) tube.userData.ndSkip = true;
  const nj = Math.max(2, points.length); for (let i = 0; i <= nj; i++) { const u = i / nj, p = curve.getPointAt(u), tg = curve.getTangentAt(u), j = add(new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.05, 10), toon({ color: '#6a6a72' }), p.x, p.y, p.z, g); j.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg); }
  const N = o.n ?? 12, moving = []; for (let i = 0; i < N; i++) { const c = add(coinGeo, toon({ color: '#f2c14e' }), 0, 0, 0, g, { cast: false }); c.scale.set(r * 0.62, r * 0.62, r * 0.62); c.rotation.x = Math.PI / 2; moving.push(c); }
  const update = (st, f = 0) => { const flow = st?.flow ?? 0, sp = st?.speed ?? 0.0035; moving.forEach((c, i) => { c.visible = glass && flow > 0 && i < Math.ceil(N * flow); if (c.visible) { const u = (f * sp + i / N) % 1, p = curve.getPointAt(u); c.position.copy(p); c.rotation.set(Math.PI / 2, 0, f * 0.2 + i); } }); };
  update({}); return { group: g, update, pointAt: (u) => curve.getPointAt(clamp(u)).toArray(), curve };
}

// =============================================== THE LONG RECEIPT ===============================================
/** The era lines in print order (SHOT-PLAN "The long receipt"). Every line is 28 characters or fewer. One or two text rows each. */
export const ERA_LINES = [['c. 3200 BC · URUK', 'GRAIN, FISH, ANIMALS'], ['196 BC · EGYPT', 'TAX BREAKS FOR TEMPLES'], ['ROME · PUBLICANI', 'RIGHT TO COLLECT: BIDS'], ['1215 · ENGLAND', 'NO AID WITHOUT CONSENT'], ['1884 · CEDULA PERSONAL', 'CARRY IT. PAY IT.'], ['AUGUST 1896 · TORN UP'], ['VAT 12%'], ['2022-25 · FLOOD CONTROL', 'P545B (DPWH REPORT)'], ['TOTAL ......... ?']];
const TEAR_AFTER = 6;   // the tear sits below era line index 5 (AUGUST 1896 · TORN UP): lines 0..5 above it
const RW = 720, RH = 2400, RSW = 0.7, RSH = RH / RW * RSW, RROW0 = 400, RROW = 130;
function receiptTex(n, chars) {
  const [c, g] = cv(RW, RH), r = rng(9); g.fillStyle = '#fffdf2'; g.fillRect(0, 0, RW, RH);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(150,130,90,${0.04 + r() * 0.05})`; g.fillRect(r() * RW, r() * RH, 2 + r() * 6, 1 + r() * 3); }
  g.fillStyle = 'rgba(80,60,40,.1)'; g.fillRect(0, 0, 26, RH); g.fillRect(RW - 26, 0, 26, RH);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#16171a'; g.font = '700 74px Poppins'; g.fillText('TAX: FROM CLAY', RW / 2, 150); g.fillStyle = '#f26b1f'; g.fillText('TO YOUR POCKET', RW / 2, 240);
  g.strokeStyle = '#8a8a9a'; g.lineWidth = 5; g.setLineDash([22, 14]); g.beginPath(); g.moveTo(54, 316); g.lineTo(RW - 54, 316); g.stroke(); g.setLineDash([]);
  let left = chars;
  ERA_LINES.forEach((ln, k) => {
    if (k > n) return; const y = RROW0 + k * RROW; g.fillStyle = k === ERA_LINES.length - 1 ? '#f26b1f' : '#16171a'; g.textAlign = 'left';
    ln.forEach((txt, j) => { const shown = k < n ? txt : txt.slice(0, Math.max(0, left)); if (k === n) left -= txt.length; if (!shown) return; g.font = `700 ${j ? 46 : 54}px Poppins`; let sz = j ? 46 : 54; while (g.measureText(txt).width > RW - 110 && sz > 24) { sz -= 2; g.font = `700 ${sz}px Poppins`; } g.fillText(shown, (RW - g.measureText(txt).width) / 2, y + j * 58); });
  });
  return c;
}
/** The 3D long receipt (orange dispenser + a curling strip, like the preview's). Returns a registry entry { obj, update, size, signLines } for the set's reg; the story drives it with
 *  W.props.receipt = { p, r, len (metres shown from the top, up to ~2.3), n (era lines fully printed), chars (typed characters of line n), torn 0..1, taped (bool), curl }.
 *  Make it follow the hand: p = handW(person, +1, cam) + [0, .05, .05]. The tear happens below era line 5 (AUGUST 1896). */
export function longReceipt3D() {
  const g = new THREE.Group(), SEG = 30;
  add(tbox(0.2, 0.1, 0.1, 0.3), toon({ color: '#f26b1f' }), 0, 0.0, 0, g); add(box(0.2, 0.012, 0.11), toon({ color: '#16171a' }), 0, -0.052, 0, g); add(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 10), toon({ color: '#16171a' }), 0, 0.08, 0, g).rotation.z = Math.PI / 2;
  let key = '', tex = P.tex(receiptTex(0, 0)); tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.anisotropy = 8;
  const mkStrip = () => { const geo = new THREE.PlaneGeometry(RSW, 1, 1, SEG), grp = new THREE.Group(); const m = new THREE.Mesh(geo, toon({ map: tex })); m.castShadow = true; m.receiveShadow = true; const b = new THREE.Mesh(geo, toon({ color: '#e9dcb8', side: THREE.BackSide })); grp.add(m, b); g.add(grp); return { geo, grp, base: geo.attributes.position.array.slice() }; };
  const A = mkStrip(), B = mkStrip();
  const tape = add(box(0.62, 0.07, 0.012), toon({ color: '#ecd696', transparent: true, opacity: 0.9 }), 0, 0, 0.03, g); tape.visible = false;
  const shape = (S, vA, vB, f, curl, seedF) => {
    const pa = S.geo.attributes.position, ua = S.geo.attributes.uv, len = vB - vA;
    for (let i = 0; i <= SEG; i++) { const t = i / SEG, y = -len * t, z = Math.sin((vA + len * t) * 1.2 * 2.2 / 1.0) * 0.06 * curl * Math.min(1, len / 0.4) + Math.sin(f * 0.15 + t * 5 + seedF) * 0.012 * t, xo = Math.sin(f * 0.11 + t * 3 + seedF) * 0.02 * t;
      for (let j = 0; j < 2; j++) { const k = i * 2 + j; pa.setXYZ(k, S.base[k * 3] + xo, y, z); ua.setXY(k, j, 1 - (vA + len * t) / RSH); } }
    pa.needsUpdate = true; ua.needsUpdate = true; S.geo.computeVertexNormals();
  };
  const tearV = (RROW0 + (TEAR_AFTER - 1) * RROW + 96) / RW * RSW;
  const update = (st, f = 0) => {
    const n = st?.n ?? 0, ch = st?.chars ?? 0, k = n + ':' + ch; if (k !== key) { key = k; tex.image = receiptTex(n, ch); tex.needsUpdate = true; }
    const len = clamp(st?.len ?? 0.01, 0.02, RSH - 0.02), curl = st?.curl ?? 0.5, torn = st?.torn ?? 0, taped = !!st?.taped, split = (torn > 0 || taped) && len > tearV + 0.05;
    if (!split) { A.grp.visible = true; B.grp.visible = false; A.grp.position.set(0, -0.056, 0); A.grp.rotation.set(0, 0, 0); shape(A, 0, len, f, curl, 0); tape.visible = false; g.userData.signH = len; return; }
    const gap = taped ? 0.12 : torn;
    A.grp.visible = B.grp.visible = true; A.grp.position.set(0, -0.056, 0); A.grp.rotation.set(0, 0, 0); shape(A, 0, tearV, f, curl, 0);
    B.grp.position.set(0.02 + gap * 0.22, -0.056 - tearV - gap * 0.06, 0.01 * gap); B.grp.rotation.set(0, 0, -(taped ? 0.05 : 0.38 * gap)); shape(B, tearV, len, f, curl, 1.7);
    tape.visible = taped; tape.position.set(0.02, -0.056 - tearV - 0.01, 0.03); tape.rotation.z = -0.09; g.userData.signH = len;
  };
  return { obj: g, signLines: true, update, size: { w: RSW, h: RSH }, tearV };
}
