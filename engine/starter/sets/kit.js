// Shared set kit (2026-12-11, Elron approved "shared prop and set kit" and a colour script): light presets with a palette per place,
// surface textures, paper documents, screens, clocks, ID cards, tags, doors and lamps. Built once and pre-flighted; films import it instead of
// rebuilding props per chapter. In-world text is drawn BIG so it reads at film size.
//   import * as KIT from './kit.js';   (from a film's sets/ folder; new_film.py copies it with the starter)
import { THREE, P, toon, add, box, tbox, cv, rng, FONT } from '../web/kit3d.js';

// ---------------------------------------------------------------- light presets: key + fill + rim, background darker than the subject
// COLOUR SCRIPT: every place gets its own palette so places read apart at a glance (the shot grammar, RULEBOOK §4). Name the preset per place in the
// shot plan's light column and do not reuse one palette for two places in a film. Night stays saturated and readable, not grey.
const BASE = { az: 215, el: 38, sun: '#ffd9a0', sunI: 2.6, sky: '#7d93b8', ground: '#4a4458', hemi: 1.7, rim: '#9fc4ff', rimI: 1.4, rimAz: 40, rimEl: 24,
  fog: '#1c2a44', fogNear: 14, fogFar: 60, skyTop: '#15233f', skyHor: '#2b4268', sunDisc: '#000000', sunSize: 0, sat: 1.28, gain: '#ffffff', lift: '#000000', vig: 0.42, shadowExt: 9,
  waterDeep: '#1c2a44', waterShal: '#2b4268', glint: '#ffffff' };
export const LIGHTS = {
  // warm interior at night (lobby, kitchen): warm lamp key camera-left high, cool street fill, amber rim. Palette: amber + deep blue shadow
  lamp_night: { ...BASE, az: 205, el: 42, sun: '#ffc888', sunI: 7.6, sky: '#8fa4d0', ground: '#6c6478', hemi: 1.35, rim: '#ffb870', rimI: 1.4, rimAz: 20, rimEl: 26, fog: '#1e2238', fogNear: 18, fogFar: 70, skyTop: '#1c2238', skyHor: '#2f3550', vig: 0.46 },
  // cool utility room (storage, corridor): bare bulb key, green-grey fill, cold rim. Palette: green-grey + pale warm bulb
  cool_room: { ...BASE, az: 190, el: 52, sun: '#f4ecd0', sunI: 5.6, sky: '#9cb8b0', ground: '#6e7a70', hemi: 1.35, rim: '#a8c8ff', rimI: 1.5, rimAz: 150, rimEl: 20, fog: '#243030', fogNear: 14, fogFar: 50, skyTop: '#1c2628', skyHor: '#2c383a', sat: 1.1, vig: 0.46 },
  // sodium / secret room: one low hot bulb, deep shadow, high contrast. Palette: sodium orange + near black
  sodium: { ...BASE, az: 175, el: 46, sun: '#ffb860', sunI: 7.0, sky: '#8a7c64', ground: '#5c4e3c', hemi: 1.1, rim: '#ff9a50', rimI: 1.4, rimAz: 160, rimEl: 22, fog: '#1a140e', fogNear: 8, fogFar: 32, skyTop: '#140f0a', skyHor: '#241c14', vig: 0.5 },
  // exterior night: cool moon key, blue fill, warm street-lamp rim. Palette: blue + one warm accent
  ext_night: { ...BASE, az: 230, el: 34, sun: '#c8dcff', sunI: 7.0, sky: '#a9bde4', ground: '#7c7898', hemi: 3.0, rim: '#ffcf8a', rimI: 1.5, rimAz: 30, rimEl: 20, fog: '#1b2a48', skyTop: '#1c3058', skyHor: '#3d5c9c', vig: 0.44 },
  // emergency lights on a night exterior: cooler key; the red/blue washes come from glow planes (lampGlow), eased, never faster than 1 cycle a second
  police: { ...BASE, az: 220, el: 30, sun: '#a8c0ff', sunI: 5.8, sky: '#a0b4e0', ground: '#7c7898', hemi: 1.5, rim: '#ff9a9a', rimI: 1.5, rimAz: 40, rimEl: 20, fog: '#1b2a48', skyTop: '#101c36', skyHor: '#2a4068', vig: 0.44 },
  // morning exterior: low warm sun, pale blue fill. Palette: cool blue turning warm (release, a new day)
  morning: { ...BASE, az: 140, el: 24, sun: '#ffe2b8', sunI: 3.4, sky: '#cfdcec', ground: '#a8987c', hemi: 2.4, rim: '#ffd9a8', rimI: 1.3, rimAz: 200, rimEl: 20, fog: '#d6dde6', fogNear: 20, fogFar: 90, skyTop: '#7fa6d4', skyHor: '#e8e4dc', sat: 1.12, vig: 0.22 },
  // daylight interior (office, classroom): soft window key, neutral fill
  day_int: { ...BASE, az: 150, el: 35, sun: '#fff1dc', sunI: 4.2, sky: '#d8e2ee', ground: '#b0a490', hemi: 2.2, rim: '#ffffff', rimI: 1.1, rimAz: 200, rimEl: 24, fog: '#c8ccd2', fogNear: 20, fogFar: 80, skyTop: '#9fbcdc', skyHor: '#e6e8ea', sat: 1.08, vig: 0.24 },
};

// ---------------------------------------------------------------- surfaces, paper, clocks
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mixHex = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const lightMix = (a, b, t) => { const o = {}; for (const k in a) o[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : (typeof a[k] === 'string' && a[k][0] === '#') ? mixHex(a[k], b[k], t) : a[k]; return o; };

const tmat = (canvas, rx = 1, ry = 1, color = '#ffffff', extra = {}) => toon({ map: P.tex(canvas, rx, ry), color, ...extra });
export const mat = tmat;
const speck = (g, W, H, r, n, cols, rad) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.beginPath(); g.ellipse(r() * W, r() * H, 1 + r() * rad, 1 + r() * rad * 0.7, r() * 3, 0, 7); g.fill(); } };
export function tileFloor(a = '#4a4048', b = '#7a6a6c', seed = 4) { const [c, g] = cv(512, 512), r = rng(seed);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 64, j * 64, 64, 64); } speck(g, 512, 512, r, 500, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.08)'], 3); return c; }
export function plaster(base = '#8a7e6c', seed = 7, stripe = false) { const [c, g] = cv(512, 512), r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  speck(g, 512, 512, r, 700, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.06)', 'rgba(60,40,20,.05)'], 6);
  if (stripe) { g.fillStyle = 'rgba(0,0,0,.07)'; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 14, 512); } return c; }
export function planks(base = '#6a4c34', seed = 3) { const [c, g] = cv(512, 512), r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '30,18,10' : '255,230,200'},${0.05 + r() * 0.08})`; g.lineWidth = 1 + r() * 2; const y = r() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(150, y + r() * 12 - 6, 330, y + r() * 12 - 6, 512, y + r() * 8 - 4); g.stroke(); }
  g.fillStyle = 'rgba(20,12,8,.3)'; for (let k = 0; k < 4; k++) g.fillRect(0, k * 128, 512, 3); return c; }
export function asphalt(seed = 2) { const [c, g] = cv(512, 512), r = rng(seed); g.fillStyle = '#4a4e5c'; g.fillRect(0, 0, 512, 512); speck(g, 512, 512, r, 900, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.1)'], 3); return c; }

export const paper = (W, H, base, seed = 1) => { const [c, g] = cv(W, H), r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, W, H); speck(g, W, H, r, 260, ['rgba(120,90,50,.07)', 'rgba(255,255,255,.1)'], 4); return [c, g]; };
const font = (g, px, w = 700, fam = FONT) => { g.font = `${w} ${px}px ${fam}`; };
const HAND = '"Segoe Print","Bradley Hand","Comic Sans MS",cursive';

export function clockFace() { const [c, g] = cv(512, 512); g.fillStyle = '#efe6cc'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.fillStyle = '#1c1812'; font(g, 56, 700); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i), 256 + Math.sin(a) * 190, 256 - Math.cos(a) * 190); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, l = i % 5 ? 10 : 22; g.strokeStyle = '#1c1812'; g.lineWidth = i % 5 ? 3 : 6; g.beginPath(); g.moveTo(256 + Math.sin(a) * (236 - l), 256 - Math.cos(a) * (236 - l)); g.lineTo(256 + Math.sin(a) * 236, 256 - Math.cos(a) * 236); g.stroke(); }
  return c; }
export function digitalClockTex(txt = '1:13 AM') { const [c, g] = cv(512, 192); g.fillStyle = '#120b08'; g.fillRect(0, 0, 512, 192); g.fillStyle = '#ff5a2a'; font(g, 120, 700, 'Consolas,monospace'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 100); return c; }

export const wood = (col = '#6a4c34', seed = 3) => tmat(planks(col, seed), 1, 1);
export function lampGlow(parent, x, y, z, col = '#ffc070', size = 2.4, op = 0.5) {
  const [c, g] = cv(256, 256); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, col + 'f0'); gr.addColorStop(0.45, col + '77'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, depthWrite: false, opacity: op, fog: false }));
  m.position.set(x, y, z); m.userData.ndSkip = true; m.renderOrder = 3; parent.add(m); return m; }
export function door(parent, w, h, col = '#5a3c26', x = 0, y = 0, z = 0) {   // hinge on the left edge (x - w/2); returns { g, pivot } ; pivot.rotation.y opens it
  const g = new THREE.Group(); g.position.set(x - w / 2, y, z); parent.add(g); const pivot = new THREE.Group(); g.add(pivot);
  add(tbox(w, h, 0.07, 1), tmat(planks(col, 6), 1, 1), w / 2, h / 2, 0, pivot); add(box(0.08, 0.14, 0.06), toon({ color: '#c9a24a' }), w - 0.12, h * 0.48, 0.07, pivot); return { g, pivot }; }
export function lamp(parent, x, y, z, col = '#ffd08a') { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  add(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 14), toon({ color: '#2a2a2e' }), 0, 0.02, 0, g); add(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 8), toon({ color: '#2a2a2e' }), 0, 0.2, 0, g);
  add(new THREE.CylinderGeometry(0.1, 0.17, 0.2, 16, 1, true), new THREE.MeshToonMaterial({ color: col, side: THREE.DoubleSide, emissive: col, emissiveIntensity: 0.55 }), 0, 0.42, 0, g); return g; }

/** Screen / LCD (phone caller ID, terminal, alarm panel): `lines` = [big, small...]; on=false draws a quiet standby line instead of a blank panel */
export function screenTex({ lines = ['INCOMING CALL', 'UNKNOWN'], on = true, standby = 'LINE 1  READY', bg = '#b7d6a0', off = '#79866c', ink = '#1a2a14' } = {}) {
  const [c, g] = cv(512, 192); g.fillStyle = on ? bg : off; g.fillRect(0, 0, 512, 192); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (on) { g.fillStyle = ink; font(g, 58, 700, 'Consolas,monospace'); g.fillText(lines[0] ?? '', 256, lines.length > 1 ? 56 : 96); if (lines[1]) { font(g, 88, 700, 'Consolas,monospace'); g.fillText(lines[1], 256, 134); } }
  else { g.fillStyle = '#4f5c46'; font(g, 50, 700, 'Consolas,monospace'); g.fillText(standby, 256, 96); }
  return c; }

/** Paper document (form, report, list, letter): title, label/value fields (values in handwriting), ruled lines, an optional stamp. Portrait 640x840. */
export function docTex({ title = 'REPORT', fields = [], lines = 8, stamp = null, stampCol = 'rgba(130,25,18,.85)', base = '#eadfc2', seed = 12, hand = '#1b2f6a' } = {}) {
  const [c, g] = paper(640, 840, base, seed);
  g.fillStyle = '#2a1a10'; font(g, 52); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, 320, 70); g.textAlign = 'left';
  fields.forEach(([k, v], i) => { const y = 170 + i * 70; g.fillStyle = '#2a1a10'; font(g, 34, 600); g.fillText(k, 50, y); g.fillStyle = hand; font(g, 40, 700, HAND); g.fillText(v, 230, y + 2); });
  const y0 = 200 + fields.length * 70; g.strokeStyle = 'rgba(40,25,12,.5)'; g.lineWidth = 4;
  for (let i = 0; i < lines; i++) { g.beginPath(); g.moveTo(50, y0 + i * 48); g.lineTo(590 - (i % 3) * 70, y0 + i * 48); g.stroke(); }
  if (stamp) { g.fillStyle = stampCol; font(g, 42, 700, HAND); g.save(); g.translate(320, 770); g.rotate(-0.08); g.textAlign = 'center'; g.fillText(stamp, 0, 0); g.restore(); }
  return c; }

/** Two-column list on paper (room list, roster, menu): items drawn big so the list reads in a CU */
export function listTex(title, items, { base = '#efe6cc', seed = 9 } = {}) {
  const [c, g] = paper(640, 800, base, seed), half = Math.ceil(items.length / 2), step = Math.min(100, 600 / half);
  g.fillStyle = '#2a1a10'; font(g, 64); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, 320, 70);
  g.strokeStyle = '#2a1a10'; g.lineWidth = 5; g.beginPath(); g.moveTo(40, 120); g.lineTo(600, 120); g.stroke(); font(g, 50, 600); g.textAlign = 'left';
  items.forEach((t, i) => { const x = 60 + (i < half ? 0 : 290), y = 190 + (i % half) * step; g.fillText(t, x, y); g.strokeStyle = 'rgba(40,25,12,.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + 40); g.lineTo(x + 240, y + 40); g.stroke(); });
  return c; }

/** ID card / old photo in a frame: `photo` is a canvas the toon draws into (sepia + grey applied here), name and a second line under it */
export function idCardTex(photo, name = 'NAME', sub = '', { sepia = true } = {}) {
  const [c, g] = cv(480, 640); g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 480, 640); g.strokeStyle = '#2a1a10'; g.lineWidth = 8; g.strokeRect(6, 6, 468, 628);
  if (photo) { g.save(); g.beginPath(); g.rect(30, 30, 420, 420); g.clip(); g.drawImage(photo, 30, 30, 420, 420); g.restore();
    if (sepia) { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(30, 30, 420, 420); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#c8aa7c'; g.fillRect(30, 30, 420, 420); g.globalCompositeOperation = 'source-over'; } }
  g.fillStyle = '#2a1a10'; font(g, 46); g.textAlign = 'center'; g.fillText(name, 240, 520); if (sub) { font(g, 38, 600); g.fillText(sub, 240, 580); } return c; }

/** Round brass tag with a number or short word (key tag, locker tag) */
export function tagTex(txt = '7', { col = '#c9a24a', edge = '#6a4a1a' } = {}) { const [c, g] = cv(256, 256); g.fillStyle = col; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = edge; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke();
  g.fillStyle = '#2a1a08'; font(g, txt.length > 2 ? 90 : 150); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 140); return c; }
