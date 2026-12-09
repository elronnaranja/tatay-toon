// Shared 3D helpers for the engine and the set modules (one gradient map, one toon material factory, merged clutter, signs).
import * as THREE from './lib/three.module.js';
import * as P from './paint.js';
export { THREE, P };

export const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
export const texM = (c, rx = 1, ry = 1, color = '#ffffff', extra = {}) => toon({ map: P.tex(c, rx, ry), color, ...extra });
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const rng = P.rng;

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** box with world-scaled UVs per face (1 tile per `t` metres) */
export const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};
export const add = (geo, mat, x = 0, y = 0, z = 0, parent = null, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = opts.receive ?? true;
  if (opts.rot) m.rotation.set(...opts.rot); if (opts.scale) m.scale.set(...(Array.isArray(opts.scale) ? opts.scale : [opts.scale, opts.scale, opts.scale]));
  if (parent) parent.add(m); return m;
};
/** Merge many placed copies of geometries into ONE mesh (clutter, bricks, reeds). items: [{g, p:[x,y,z], r:[rx,ry,rz], s:[sx,sy,sz]|n, c:'#rrggbb'}]. c gives per-item vertex colour. */
export const merged = (items, mat, opts = {}) => {
  const pos = [], nor = [], uvs = [], col = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
  for (const it of items) {
    const g = it.g.index ? it.g.toNonIndexed() : it.g;
    e.set(...(it.r || [0, 0, 0])); q.setFromEuler(e); const s = it.s == null ? [1, 1, 1] : Array.isArray(it.s) ? it.s : [it.s, it.s, it.s];
    m4.compose(v.set(...(it.p || [0, 0, 0])), q, s3.set(...s)); nm.getNormalMatrix(m4);
    const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv; c.set(it.c || '#ffffff');
    for (let i = 0; i < pa.count; i++) {
      v.set(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(m4); pos.push(v.x, v.y, v.z);
      const n = new THREE.Vector3(na.getX(i), na.getY(i), na.getZ(i)).applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z);
      uvs.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0); col.push(c.r, c.g, c.b);
    }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  G.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(G, mat); mesh.castShadow = opts.cast ?? true; mesh.receiveShadow = true; return mesh;
};
/** vertex-colour toon material for merged clutter */
export const vcol = (extra = {}) => toon({ vertexColors: true, ...extra });

// ---------- signs: text drawn on a canvas, fitted to the board (never overflows) ----------
export const FONT = '"Poppins","Segoe UI","Arial Black",sans-serif';
/** lines: ['CH 01 · THE RECEIPT'] ; w,h in metres (sets the aspect). opts: {bg, fg, border, px (texture px per m), weight, carved} */
export const signTex = (lines, w, h, opts = {}) => {
  const ppm = opts.px ?? 900, W = Math.round(w * ppm), H = Math.round(h * ppm), [c, g] = cv(W, H);
  const bg = opts.bg ?? '#d9b987', fg = opts.fg ?? '#3a2412', weight = opts.weight ?? 700;
  if (bg !== 'none') { g.fillStyle = bg; g.fillRect(0, 0, W, H); const r = P.rng(opts.seed ?? 3);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '120,84,48' : '255,236,200'},${0.05 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * W, r() * H, 8 + r() * 40, 5 + r() * 24, r() * 3, 0, 7); g.fill(); }
    if (opts.border !== false) { g.strokeStyle = opts.border ?? '#7a5634'; g.lineWidth = Math.max(4, H * 0.035); g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1); } }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const padX = W * (opts.padX ?? 0.08), padY = H * (opts.padY ?? 0.14);
  let size = Math.min((H - 2 * padY) / lines.length / 1.12, 400);
  const fit = () => { g.font = `${weight} ${size}px ${FONT}`; return Math.max(...lines.map((l) => g.measureText(l).width)); };
  while (fit() > W - 2 * padX && size > 8) size *= 0.96;
  const lh = size * 1.12, y0 = H / 2 - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => {
    if (opts.carved !== false) { g.fillStyle = 'rgba(255,240,210,.55)'; g.fillText(l, W / 2 + size * 0.03, y0 + i * lh + size * 0.04); }
    g.fillStyle = Array.isArray(fg) ? fg[i] ?? fg[0] : fg; g.fillText(l, W / 2, y0 + i * lh);
  });
  const t = P.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; return t;
};
/** clay plaque: slab + printed face. returns a Group; userData.sign = {w,h} */
export const plaque = (w, h, lines, opts = {}) => {
  const grp = new THREE.Group(), d = opts.depth ?? 0.09;
  const slab = add(tbox(w, h, d, 1), toon({ color: opts.clay ?? '#c9a074' }), 0, 0, 0, grp); slab.scale.set(1, 1, 1);
  const face = add(new THREE.PlaneGeometry(w * 0.94, h * 0.9), toon({ map: signTex(lines, w * 0.94, h * 0.9, opts), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0, d / 2 + 0.003, grp, { cast: false });
  const back = add(new THREE.PlaneGeometry(w, h), toon({ color: opts.clay ?? '#c9a074' }), 0, 0, -d / 2 - 0.004, grp, { cast: false }); back.rotation.y = Math.PI;   // blank back: text is on the front only
  grp.userData.sign = { w, h, lines }; return grp;
};
export const lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
/** jar profile */
export const jarGeo = (r = 0.2, h = 0.45) => lathe([[0.001, 0], [r * 0.62, 0.01], [r, h * 0.35], [r * 0.95, h * 0.62], [r * 0.5, h * 0.88], [r * 0.56, h * 0.95], [r * 0.58, h], [r * 0.44, h], [0.001, h * 0.7]], 14);
