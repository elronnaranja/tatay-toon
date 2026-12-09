// ---------------- Animal cards in the Tatay toon look (2026-12-03) ----------------
// Same ink (#0B0B0C, even line) and flat two-tone cel shading as characters/tatay.js. Cards, like the characters.
// Origin = between the feet on the ground, up is negative y, the animal faces +x (the engine flips the card to face left).
// Units match characters: an adult is about 550 units tall, so a goat is about 220 tall and 300 long.
// Every function: animal(g, o, opts) with o = colours/looks, opts = pose phases. All phases are 0..1 and continuous
// (never quantise them coarser than 0.02, see docs/05).
// Exports: goat, pigeon, dog, duck, ox, and (engine pass 2026-12-03) sheep, horse, donkey, mule, carabao, cat, chicken, rooster, ibis, frog, fish, gecko, bat, croc, ANIMALS.
// (Flies, fireflies, the big jumping fish of a river scene etc. can also be real 3D in the set modules; `fish` here is the 2D card version.)
import { DRAW } from "./tatay.js";
const { INK, mulc, P, fillLine, ell, line, qc, sup, clip } = DRAW;
const LW = 5, D2R = Math.PI / 180;
const sw = (ph, a = 1) => Math.sin(ph * Math.PI * 2) * a;

// two-tone fill with a hard shadow crescent along the belly/back-right (cel look, same recipe as the heads)
const celPoly = (g, pts, base, cx, cy, r) => {
  P(g, pts); g.fillStyle = base; g.fill();
  clip(g, pts, () => { g.beginPath(); g.ellipse(cx - r * 0.2, cy - r * 0.3, r * 1.1, r * 0.95, 0, 0, Math.PI * 2); g.rect(cx - 5 * r, cy - 5 * r, 10 * r, 10 * r); g.fillStyle = mulc(base, 0.8); g.fill("evenodd"); });
  P(g, pts); fillLine(g, null, LW);
};
const leg = (g, hx, hy, kx, ky, fx, fy, w, col, hoof = "#2a2220") => {
  const pts = qc([hx, hy], [kx, ky], [fx, fy], 8);
  line(g, pts, w + 6, INK); line(g, pts, w, col);
  ell(g, fx + 3, fy - 1, w * 0.62, w * 0.45, hoof, 3.5);
};
const eyeSide = (g, x, y, r, pupil = "round", look = 0, blink = 0) => {
  if (blink > 0.5) { line(g, [[x - r, y], [x + r, y]], 4); return; }
  ell(g, x, y, r, r * 0.92, "#fffdf8", 3.5);
  if (pupil === "bar") { P(g, [[x - r * 0.15 + look * 3, y - r * 0.35], [x + r * 0.65 + look * 3, y - r * 0.35], [x + r * 0.65 + look * 3, y + r * 0.25], [x - r * 0.15 + look * 3, y + r * 0.25]]); fillLine(g, "#2a1a12", 0); g.fillStyle = "#2a1a12"; g.fill(); }
  else ell(g, x + r * 0.2 + look * 3, y + 1, r * 0.5, r * 0.55, "#2a1a12", 0);
  ell(g, x + r * 0.35 + look * 3, y - r * 0.25, r * 0.17, r * 0.17, "#ffffff", 0);
};

// ---------- goat ----------
// o: { coat, patch, horn }; opts: { head: -1 (craned up) .. 0 .. 1 (down, eating), mouth 0..1, chew 0..1 phase, walk 0..1 phase|null, blink, look, tail, sit }
export const goat = (g, o = {}, opts = {}) => {
  const coat = o.coat ?? "#efe6d2", patch = o.patch ?? "#9a6a44", horn = o.horn ?? "#d9cfa8";
  const { head = 0, mouth = 0, chew = 0, walk = null, blink = 0, look = 0, tail = 0 } = opts;
  const bob = walk == null ? 0 : Math.abs(sw(walk * 2, 4));
  g.save(); g.translate(0, -bob);
  const lg = (x, ph, far) => { const s = walk == null ? 0 : sw(ph, 22); leg(g, x, -92, x + s * 0.4, -52, x + s, -6, 21, far ? mulc(coat, 0.8) : coat); };
  lg(-72, walk == null ? 0 : walk + 0.5, true); lg(70, walk == null ? 0 : walk, true); // far legs first
  // tail
  line(g, qc([-112, -140], [-136, -170 - tail * 14], [-120, -192 - tail * 10], 6), 12, INK); line(g, qc([-112, -140], [-136, -170 - tail * 14], [-120, -192 - tail * 10], 6), 7, coat);
  // body
  const body = sup(0, -124, 122, 58, 2.4, 2.1, 56); celPoly(g, body, coat, 0, -124, 120);
  clip(g, body, () => { ell(g, -40, -140, 46, 30, patch, 0); ell(g, 70, -108, 26, 18, patch, 0); });
  P(g, body); fillLine(g, null, LW);
  lg(-72, walk == null ? 0 : walk, false); lg(70, walk == null ? 0 : walk + 0.5, false);
  // neck + head: a short thick neck swings from the shoulder (head: -1 craned up .. 0 alert .. 1 down to the ground)
  const th = (head < 0 ? -20 + head * 50 : -20 + head * 90) * Math.PI / 180, NL = 96, hx = 98 + Math.cos(th) * NL, hy = -150 + Math.sin(th) * NL;
  const nk = qc([86, -150], [(86 + hx) / 2 + 6, (-150 + hy) / 2 - 10], [hx - 14 * Math.cos(th), hy - 14 * Math.sin(th)], 8);
  line(g, nk, 58, INK); line(g, nk, 50, coat);
  g.save(); g.translate(hx, hy); g.rotate(th * 0.55 + 0.1); // head follows the neck
  // horns
  line(g, qc([-10, -22], [-34, -62], [-60, -50], 8), 13, INK); line(g, qc([-10, -22], [-34, -62], [-60, -50], 8), 7, horn);
  // ear
  P(g, [[-6, -14], [-44, -8], [-30, 8], [-4, 2]]); fillLine(g, mulc(coat, 0.9), 3.5);
  // head
  const jaw = mouth * 16 + Math.abs(sw(chew, 5));
  P(g, [...qc([-24, -22], [20, -36], [58, -8], 8), ...qc([58, -8], [60, 18], [48, 20 + jaw], 4), ...qc([48, 20 + jaw], [10, 36 + jaw], [-22, 22], 6)]); fillLine(g, coat, LW);
  ell(g, 54, 6, 6, 5, "#c98a7a", 3); // nose
  if (mouth > 0.2) { P(g, [[18, 14], [52, 14], [48, 16 + jaw], [18, 20 + jaw * 0.8]]); fillLine(g, "#5a1e1a", 3); ell(g, 36, 16 + jaw * 0.6, 8, Math.max(2, jaw * 0.28), "#e0646a", 0); } else line(g, [[22, 16], [52, 14]], 3.5);
  eyeSide(g, 14, -8, 9, "bar", look, blink);
  // beard
  P(g, [[26, 28 + jaw], [38, 28 + jaw], [32, 54 + jaw]]); fillLine(g, mulc(coat, 0.85), 3.5);
  g.restore();
  g.restore();
};

// ---------- pigeon ----------
// opts: { fly 0..1 phase|null (wings), peck 0..1, blink, tilt (deg body pitch), carry (hold a thing: the set draws it in 3D) }
export const pigeon = (g, o = {}, opts = {}) => {
  const col = o.col ?? "#9aa3b0", dark = mulc(col, 0.72);
  const { fly = null, peck = 0, blink = 0, tilt = 0 } = opts;
  g.save(); g.rotate(tilt * Math.PI / 180);
  const up = fly == null ? 0 : Math.sin(fly * Math.PI * 2);
  const by = fly == null ? -52 : -60;
  if (fly == null) { for (const x of [-4, 14]) { line(g, [[x, -36], [x + 2, -6]], 5, "#d08a8a"); line(g, [[x - 8, -4], [x + 2, -6], [x + 10, -2]], 4, "#d08a8a"); } }
  // tail
  P(g, [[-30, by + 4], [-82, by + 16 + up * 6], [-80, by + 30 + up * 6], [-26, by + 22]]); fillLine(g, dark, 4);
  // far wing for flight
  if (fly != null) { P(g, qc([-8, by - 6], [-6, by - 70 - up * 30], [-52, by - 56 - up * 52], 8).concat([[-30, by + 4]])); fillLine(g, mulc(col, 0.8), 4); }
  // body
  const body = sup(0, by, 44, 30, 2.2, 2.2, 40); celPoly(g, body, col, 0, by, 44);
  // neck gloss
  clip(g, body, () => { ell(g, 30, by - 10, 18, 14, "#5aa88a", 0); ell(g, 36, by - 4, 10, 8, "#a867c8", 0); });
  P(g, body); fillLine(g, null, 4.5);
  // head
  const hx = 42, hy = by - 24 + peck * 30, hxx = hx + peck * 16;
  ell(g, hxx, hy, 17, 16, col, 4.5);
  P(g, [[hxx + 14, hy - 3], [hxx + 34, hy + 3 + peck * 4], [hxx + 14, hy + 8]]); fillLine(g, "#e8c8a0", 3.5); ell(g, hxx + 20, hy - 1, 3, 3, "#fff", 2);
  if (blink > 0.5) line(g, [[hxx + 2, hy - 4], [hxx + 10, hy - 4]], 3.5); else { ell(g, hxx + 6, hy - 4, 5.5, 5.5, "#f0a030", 2.5); ell(g, hxx + 6.5, hy - 4, 2.4, 2.4, "#1a1210", 0); }
  // near wing
  if (fly != null) P(g, qc([-10, by - 2], [20, by - 80 - up * 34], [-36, by - 70 - up * 58], 8).concat([[-34, by + 6]]));
  else P(g, [[-30, by - 6], [14, by - 10], [18, by + 10], [-24, by + 20]]);
  fillLine(g, mulc(col, 0.88), 4.5);
  if (fly == null) for (let i = 0; i < 3; i++) line(g, [[-20 + i * 10, by - 2], [-12 + i * 10, by + 14]], 2.4, dark);
  g.restore();
};

// ---------- dog (thin street dog) ----------
// opts: { head -1 (looks up) .. 1, tail 0..1 wag phase, walk phase|null, mouth, blink, sit 0..1 }
export const dog = (g, o = {}, opts = {}) => {
  const coat = o.coat ?? "#c9a56a", dark = mulc(coat, 0.75);
  const { head = 0, tail = 0, walk = null, mouth = 0, blink = 0, sit = 0 } = opts;
  const lg = (x, ph, far) => { const s = walk == null ? 0 : sw(ph, 20); leg(g, x, -92 + sit * 20, x + s * 0.4 - sit * 18 * Math.sign(-x), -50, x + s - sit * 24 * Math.sign(-x), -6, 11, far ? mulc(coat, 0.8) : coat, "#2a2220"); };
  lg(-70, walk == null ? 0 : walk + 0.5, true); lg(60, walk == null ? 0 : walk, true);
  // tail wag
  const wag = Math.sin(tail * Math.PI * 2) * 22;
  line(g, qc([-92, -116 + sit * 20], [-130 + wag * 0.4, -140], [-134 + wag, -170], 6), 13, INK); line(g, qc([-92, -116 + sit * 20], [-130 + wag * 0.4, -140], [-134 + wag, -170], 6), 7, coat);
  const body = sup(-6, -118 + sit * 22, 104, 44, 2.6, 2.3, 56); celPoly(g, body, coat, -6, -118, 100);
  // visible ribs (thin dog)
  clip(g, body, () => { for (let i = 0; i < 5; i++) line(g, qc([-40 + i * 20, -128], [-34 + i * 20, -112], [-44 + i * 20, -92], 6), 3, dark); });
  P(g, body); fillLine(g, null, LW);
  lg(-70, walk == null ? 0 : walk, false); lg(60, walk == null ? 0 : walk + 0.5, false);
  // neck + head, head looks up when head < 0
  const hx = 112 + (-head) * 8, hy = -156 + head * 40;
  const nk = qc([70, -136], [100, -150], [hx - 10, hy + 6], 8); line(g, nk, 34, INK); line(g, nk, 27, coat);
  g.save(); g.translate(hx, hy); g.rotate(head * 0.5);
  P(g, [[-14, -20], [-30, 12], [-8, 22], [6, 6]]); fillLine(g, dark, 4); // droopy ear
  const jaw = mouth * 12;
  P(g, [...qc([-22, -10], [0, -34], [30, -22], 6), ...qc([30, -22], [58, -14], [66, 0], 4), ...qc([66, 0], [64, 12 + jaw], [44, 14 + jaw], 4), ...qc([44, 14 + jaw], [16, 26 + jaw], [-18, 14], 6)]); fillLine(g, coat, LW);
  ell(g, 64, -4, 7, 6, "#1a1210", 2.5);
  if (mouth > 0.2) { ell(g, 40, 12 + jaw * 0.5, 14, 4 + jaw * 0.4, "#5a1e1a", 3); ell(g, 42, 14 + jaw * 0.6, 8, 3, "#e0646a", 0); } else line(g, [[22, 8], [58, 6]], 3.5);
  eyeSide(g, 16, -10, 8, "round", 0.4, blink);
  line(g, [[6, -22], [26, -26]], 4.5, INK); // brow
  g.restore();
};

// ---------- duck (floats; origin = the waterline, only the part above water is drawn) ----------
// opts: { bob 0..1 phase, head -1..1 (dabble), blink, quack 0..1 }
export const duck = (g, o = {}, opts = {}) => {
  const body = o.body ?? "#f2ead8", headc = o.head ?? "#2f7a5a", bill = o.bill ?? "#f0a030";
  const { bob = 0, dab = 0, blink = 0, quack = 0 } = opts;
  g.save(); g.translate(0, sw(bob, 3));
  const b = sup(0, -20, 52, 30, 2.1, 2.5, 40);
  P(g, [[-80, -10], [-66, -34], [-52, -20]]); fillLine(g, mulc(body, 0.9), 4); // tail
  celPoly(g, b, body, 0, -20, 50);
  P(g, [[-30, -22], [14, -26], [20, -6], [-26, 0]]); fillLine(g, mulc(body, 0.85), 4); // wing
  const hx = 44, hy = -62 + dab * 36;
  line(g, [[28, -40], [hx, hy]], 22, INK); line(g, [[28, -40], [hx, hy]], 15, headc);
  ell(g, hx, hy, 19, 17, headc, 4.5);
  P(g, [[hx + 12, hy - 2], [hx + 44, hy + 3 + quack * 3], [hx + 40, hy + 10 + quack * 6], [hx + 12, hy + 10]]); fillLine(g, bill, 3.5);
  if (blink > 0.5) line(g, [[hx + 2, hy - 6], [hx + 10, hy - 6]], 3.5); else { ell(g, hx + 5, hy - 6, 5, 5, "#fffdf8", 2.5); ell(g, hx + 6.5, hy - 6, 2.4, 2.4, "#1a1210", 0); }
  g.restore();
};

// ---------- ox (pulls the cart) ----------
// opts: { walk phase|null, head -1..1, blink, tail, mouth }
export const ox = (g, o = {}, opts = {}) => {
  const coat = o.coat ?? "#8a5a3a", horn = o.horn ?? "#e8dcc0", yoke = o.yoke ?? "#7a5434";
  const { walk = null, head = 0, blink = 0, tail = 0 } = opts;
  const bob = walk == null ? 0 : Math.abs(sw(walk * 2, 3));
  g.save(); g.translate(0, -bob);
  const lg = (x, ph, far) => { const s = walk == null ? 0 : sw(ph, 28); leg(g, x, -150, x + s * 0.4, -80, x + s, -8, 24, far ? mulc(coat, 0.8) : coat, "#2a2220"); };
  lg(-110, walk == null ? 0 : walk + 0.5, true); lg(104, walk == null ? 0 : walk, true);
  line(g, qc([-170, -200], [-196, -150 - sw(tail, 14)], [-188, -110], 6), 14, INK); line(g, qc([-170, -200], [-196, -150 - sw(tail, 14)], [-188, -110], 6), 8, coat);
  const body = sup(0, -190, 178, 86, 2.2, 2.3, 60); celPoly(g, body, coat, 0, -190, 170);
  clip(g, body, () => { ell(g, 90, -250, 70, 50, mulc(coat, 1.1), 0); });
  P(g, body); fillLine(g, null, LW);
  lg(-110, walk == null ? 0 : walk, false); lg(104, walk == null ? 0 : walk + 0.5, false);
  // hump + neck + head
  const hx = 214, hy = -178 + head * 30;
  const nk = qc([130, -250], [190, -240], [hx - 20, hy - 10], 8); line(g, nk, 84, INK); line(g, nk, 74, coat);
  // yoke
  P(g, [[120, -274], [186, -270], [186, -256], [120, -258]]); fillLine(g, yoke, 4);
  g.save(); g.translate(hx, hy);
  line(g, qc([-10, -34], [14, -76], [48, -70], 8), 16, INK); line(g, qc([-10, -34], [14, -76], [48, -70], 8), 9, horn);
  P(g, [[-14, -22], [-58, -18], [-40, 6], [-12, -2]]); fillLine(g, mulc(coat, 0.9), 4);
  P(g, [...qc([-26, -36], [20, -50], [58, -18], 8), ...qc([58, -18], [70, 22], [52, 42], 6), ...qc([52, 42], [10, 54], [-20, 30], 6)]); fillLine(g, coat, LW);
  ell(g, 56, 30, 20, 14, "#e8b8a0", 4); ell(g, 52, 26, 3.5, 4, INK, 0); ell(g, 62, 30, 3.5, 4, INK, 0);
  eyeSide(g, 18, -8, 9, "round", 0.3, blink);
  g.restore(); g.restore();
};


// =====================================================================================================
// Engine pass 2026-12-03: more animals for "The story of tax", same ink and same two-tone cel recipe.
// Every phase is 0..1 and continuous. Cards face +x; the engine flips with `flip`. Scale: sheep 160 tall, horse 330, donkey 260, carabao 250, cat 110, hen 120, rooster 170, ibis 230, frog 70, gecko 40.
// =====================================================================================================

// ---------- sheep ----------
// o: { wool, face }   opts: { head -1 (up) .. 0 .. 1 (grazing), walk phase|null, blink, tail, chew phase }
export const sheep = (g, o = {}, opts = {}) => {
  const wool = o.wool ?? "#f4efe4", face = o.face ?? "#4a3a34";
  const { head = 0, walk = null, blink = 0, tail = 0, chew = 0 } = opts;
  const bob = walk == null ? 0 : Math.abs(sw(walk * 2, 3));
  g.save(); g.translate(0, -bob);
  const lg = (x, ph, far) => { const s = walk == null ? 0 : sw(ph, 14); leg(g, x, -66, x + s * 0.4, -38, x + s, -4, 13, far ? mulc(face, 0.8) : face); };
  lg(-52, walk == null ? 0 : walk + 0.5, true); lg(52, walk == null ? 0 : walk, true);
  ell(g, -100, -126 - tail * 8, 15, 13, wool, 4.5);
  const bumps = [[-72, -118, 38], [-38, -150, 40], [8, -160, 42], [54, -150, 38], [86, -116, 32], [58, -84, 36], [8, -78, 40], [-42, -82, 38], [0, -120, 58], [44, -116, 48], [-42, -118, 50]];
  for (const [x, y, r] of bumps) ell(g, x, y, r, r * 0.94, wool, 4.5);
  for (const [x, y, r] of bumps) ell(g, x, y, r - 2.5, r * 0.94 - 2.5, wool, 0);
  for (const [x, y] of [[-30, -130], [20, -146], [50, -112], [-6, -98]]) line(g, qc([x - 12, y], [x, y - 10], [x + 12, y], 6), 2.6, mulc(wool, 0.78));
  lg(-52, walk == null ? 0 : walk, false); lg(52, walk == null ? 0 : walk + 0.5, false);
  const hx = 108 + head * 8, hy = -120 + head * 56 + (chew ? Math.abs(sw(chew, 2)) : 0);
  line(g, [[84, -118], [hx - 12, hy + 6]], 34, INK); line(g, [[84, -118], [hx - 12, hy + 6]], 27, face);
  g.save(); g.translate(hx, hy); g.rotate(head * 0.5);
  ell(g, -18, -14, 24, 9, mulc(face, 0.9), 3.5, -0.4);
  P(g, sup(10, 0, 34, 42, 2.2, 2.4, 40)); fillLine(g, face, 4.5);
  ell(g, 40, 14, 6, 5, "#2a2220", 2.5); line(g, [[18, 24], [40, 22]], 3, INK);
  eyeSide(g, 16, -8, 8, "bar", 0.3, blink);
  ell(g, -2, -38, 26, 18, wool, 4.5);
  g.restore(); g.restore();
};

// ---------- horse / donkey / mule (one build, different proportions) ----------
const equid = (g, o, opts, cfg) => {
  const coat = o.coat, mane = o.mane, muzzle = o.muzzle ?? mulc(coat, 1.25), k = cfg.k;
  const { walk = null, head = 0, blink = 0, tail = 0, mouth = 0 } = opts;
  g.save(); g.scale(k, k);
  const bob = walk == null ? 0 : Math.abs(sw(walk * 2, 3));
  g.translate(0, -bob);
  const lg = (x, ph, far) => { const s = walk == null ? 0 : sw(ph, 26); leg(g, x, -196, x + s * 0.4 + 4, -108, x + s, -8, cfg.legW, far ? mulc(coat, 0.8) : coat, "#2a2220"); };
  lg(-112, walk == null ? 0 : walk + 0.5, true); lg(112, walk == null ? 0 : walk, true);
  // tail
  const tw = sw(tail, 14); const tl = qc([-166, -262], [-206 + tw, -240], [-198 + tw * 1.6, cfg.tailLen], 8);
  line(g, tl, cfg.tuft ? 12 : 22, INK); line(g, tl, cfg.tuft ? 7 : 16, mane); if (cfg.tuft) ell(g, -198 + tw * 1.6, cfg.tailLen + 8, 14, 26, mane, 4, 0.1);
  const body = sup(0, -240, 170, 62, 2.3, 2.2, 60); celPoly(g, body, coat, 0, -240, 160);
  clip(g, body, () => { ell(g, 20, -196, 120, 26, mulc(coat, cfg.belly ?? 1.12), 0); });
  P(g, body); fillLine(g, null, LW);
  lg(-112, walk == null ? 0 : walk, false); lg(112, walk == null ? 0 : walk + 0.5, false);
  // neck and head
  const hr = head * 0.55, hx = 214, hy = -352 + head * 96;
  const nk = qc([118, -272], [170, -320 + head * 30], [hx - 16, hy + 8], 8);
  line(g, nk, 84, INK); line(g, nk, 76, coat);
  line(g, qc([120, -300], [162, -340 + head * 30], [hx - 24, hy - 10], 8), cfg.upright ? 16 : 22, mane);   // mane along the crest
  g.save(); g.translate(hx, hy); g.rotate(hr);
  const e = cfg.ears; P(g, [[-14, -34], [-4, -34 - 40 * e], [16, -34]]); fillLine(g, coat, 4); P(g, [[-6, -36], [0, -34 - 26 * e], [8, -36]]); fillLine(g, mulc(coat, 0.7), 0);
  const jaw = mouth * 12;
  P(g, [...qc([-30, -26], [20, -44], [74, -6], 8), ...qc([74, -6], [96, 20], [92, 44 + jaw], 6), ...qc([92, 44 + jaw], [60, 58 + jaw], [14, 22], 8), ...qc([14, 22], [-20, 18], [-30, -26], 6)]); fillLine(g, coat, LW);
  clip(g, [...qc([74, -6], [96, 20], [92, 44 + jaw], 6), [50, 60], [50, -10]], () => { g.fillStyle = muzzle; g.fillRect(40, -20, 80, 100); });
  P(g, [...qc([74, -6], [96, 20], [92, 44 + jaw], 6)]); fillLine(g, null, 4.5);
  ell(g, 84, 14, 3.4, 5, INK, 0); line(g, [[40, 38 + jaw * 0.6], [88, 40 + jaw]], 3.5, INK);
  eyeSide(g, 22, -8, 9, "round", 0.3, blink);
  g.restore(); g.restore();
};
// o: { coat, mane, muzzle }   opts: { walk phase|null, head -1 (up) .. 1 (grazing), blink, tail, mouth }
export const horse = (g, o = {}, opts = {}) => equid(g, { coat: "#8a5a3a", mane: "#2a1d16", ...o }, opts, { k: 1, legW: 20, ears: 1, tailLen: -150, tuft: false });
// donkey: smaller, grey, very long ears, stiff short mane, tufted tail. mule: between horse and donkey (longer ears than a horse, horse build)
export const donkey = (g, o = {}, opts = {}) => equid(g, { coat: "#9a9088", mane: "#4a4440", muzzle: "#e0d8c8", ...o }, opts, { k: 0.8, legW: 21, ears: 1.9, tailLen: -130, tuft: true, upright: true, belly: 1.2 });
export const mule = (g, o = {}, opts = {}) => equid(g, { coat: "#7a6048", mane: "#2e2620", muzzle: "#c8b8a0", ...o }, opts, { k: 0.88, legW: 20, ears: 1.5, tailLen: -140, tuft: true, upright: true });

// ---------- carabao (water buffalo) ----------
// o: { coat, horn }   opts: { walk phase|null, head -1..1, blink, tail }
export const carabao = (g, o = {}, opts = {}) => {
  const coat = o.coat ?? "#66605c", horn = o.horn ?? "#d8d0b8";
  const { walk = null, head = 0, blink = 0, tail = 0 } = opts;
  const bob = walk == null ? 0 : Math.abs(sw(walk * 2, 3));
  g.save(); g.translate(0, -bob);
  const lg = (x, ph, far) => { const s = walk == null ? 0 : sw(ph, 22); leg(g, x, -130, x + s * 0.4, -72, x + s, -8, 28, far ? mulc(coat, 0.8) : coat, "#2a2220"); };
  lg(-108, walk == null ? 0 : walk + 0.5, true); lg(100, walk == null ? 0 : walk, true);
  const tl = qc([-168, -196], [-196, -150 - sw(tail, 14)], [-184, -96], 8); line(g, tl, 14, INK); line(g, tl, 8, coat); ell(g, -184, -92, 12, 20, mulc(coat, 0.7), 3.5);
  const body = sup(0, -176, 176, 84, 2.1, 2.3, 60); celPoly(g, body, coat, 0, -176, 168);
  clip(g, body, () => { for (let i = 0; i < 4; i++) line(g, qc([-100 + i * 50, -226], [-92 + i * 50, -180], [-104 + i * 50, -130], 6), 3, mulc(coat, 0.7)); });
  P(g, body); fillLine(g, null, LW);
  lg(-108, walk == null ? 0 : walk, false); lg(100, walk == null ? 0 : walk + 0.5, false);
  const hx = 214, hy = -128 + head * 40;
  const nk = qc([120, -210], [190, -184], [hx - 24, hy - 6], 8); line(g, nk, 92, INK); line(g, nk, 82, coat);
  g.save(); g.translate(hx, hy);
  const hornPts = qc([-6, -34], [-34, -78], [-96, -62], 10); line(g, hornPts, 20, INK); line(g, hornPts, 12, horn); line(g, qc([-96, -62], [-118, -48], [-120, -22], 6), 12, INK); line(g, qc([-96, -62], [-118, -48], [-120, -22], 6), 6, horn);
  P(g, [[-18, -24], [-62, -20], [-44, 6], [-14, -2]]); fillLine(g, mulc(coat, 0.9), 4);
  P(g, [...qc([-30, -32], [24, -52], [62, -20], 8), ...qc([62, -20], [76, 24], [58, 50], 6), ...qc([58, 50], [10, 62], [-24, 32], 6)]); fillLine(g, coat, LW);
  ell(g, 56, 34, 24, 17, mulc(coat, 1.35), 4); ell(g, 52, 28, 3.6, 4.4, INK, 0); ell(g, 64, 32, 3.6, 4.4, INK, 0);
  eyeSide(g, 16, -10, 9, "round", 0.3, blink);
  g.restore(); g.restore();
};

// ---------- cat ----------
// o: { coat, stripe }   opts: { sit 0..1, walk phase|null, tail 0..1, head, blink, mouth }
export const cat = (g, o = {}, opts = {}) => {
  const coat = o.coat ?? "#e8a85a", stripe = o.stripe ?? mulc(coat, 0.7);
  const { sit = 0, walk = null, tail = 0, head = 0, blink = 0, mouth = 0 } = opts;
  const tw = sw(tail, 12);
  if (sit > 0.5) {
    const tl = qc([-30, -8], [-92, -6], [-84 + tw, -66], 10); line(g, tl, 20, INK); line(g, tl, 14, coat);
    const body = sup(-6, -54, 36, 54, 2.3, 2.1, 40); celPoly(g, body, coat, -6, -54, 56);
    clip(g, body, () => { for (let i = 0; i < 3; i++) line(g, [[-40, -74 + i * 18], [-10, -66 + i * 18]], 4, stripe); });
    P(g, body); fillLine(g, null, 4.5);
    ell(g, -22, -16, 26, 16, mulc(coat, 0.92), 4); for (const x of [14, 34]) { ell(g, x, -10, 11, 9, coat, 3.5); line(g, [[x, -30], [x, -12]], 12, INK); line(g, [[x, -30], [x, -12]], 7, coat); ell(g, x, -10, 11, 9, coat, 3.5); }
    g.save(); g.translate(8, -118 + head * 6);
    P(g, [[-30, -22], [-26, -62], [-8, -34]]); fillLine(g, coat, 4); P(g, [[30, -22], [26, -62], [8, -34]]); fillLine(g, coat, 4);
    ell(g, 0, 0, 40, 34, coat, 4.5); clip(g, sup(0, 0, 40, 34, 2, 2, 30), () => { for (const x of [-12, 0, 12]) line(g, [[x, -34], [x, -20]], 3.5, stripe); });
    eyeSide(g, -16, -2, 8, "bar", 0, blink); eyeSide(g, 18, -2, 8, "bar", 0, blink); ell(g, 2, 10, 4, 3, "#e0646a", 2); line(g, qc([-10, 18], [2, 14 + mouth * 6], [14, 18], 4), 3, INK);
    for (const s of [-1, 1]) for (const dy of [0, 7]) line(g, [[s * 22, 12 + dy], [s * 52, 8 + dy * 1.4]], 1.8, INK);
    g.restore();
  } else {
    const bob = walk == null ? 0 : Math.abs(sw(walk * 2, 2));
    g.save(); g.translate(0, -bob);
    const lg = (x, ph, far) => { const s = walk == null ? 0 : sw(ph, 12); leg(g, x, -42, x + s * 0.3, -22, x + s, -3, 9, far ? mulc(coat, 0.8) : coat); };
    lg(-38, walk == null ? 0 : walk + 0.5, true); lg(36, walk == null ? 0 : walk, true);
    const tl = qc([-62, -60], [-96, -70 - tail * 10], [-90 + tw, -112], 10); line(g, tl, 16, INK); line(g, tl, 10, coat);
    const body = sup(0, -58, 66, 26, 2.2, 2.2, 44); celPoly(g, body, coat, 0, -58, 64);
    clip(g, body, () => { for (let i = 0; i < 4; i++) line(g, [[-40 + i * 22, -84], [-36 + i * 22, -62]], 4, stripe); });
    P(g, body); fillLine(g, null, 4.5);
    lg(-38, walk == null ? 0 : walk, false); lg(36, walk == null ? 0 : walk + 0.5, false);
    g.save(); g.translate(68, -74 + head * 8);
    P(g, [[-18, -16], [-14, -50], [2, -26]]); fillLine(g, coat, 4); P(g, [[18, -16], [14, -50], [2, -26]]); fillLine(g, coat, 4);
    ell(g, 0, 0, 30, 26, coat, 4.5); eyeSide(g, 8, -2, 7, "bar", 0.5, blink); ell(g, 26, 8, 3.4, 2.8, "#e0646a", 2); line(g, [[14, 14], [26, 12 + mouth * 5]], 2.6, INK);
    g.restore(); g.restore();
  }
};

// ---------- hen and rooster ----------
// o: { coat, comb, tailCol }   opts: { peck 0..1 (head down), walk phase|null, blink, crow 0..1 (rooster: head up, beak open) }
const fowl = (g, o, opts, big) => {
  const coat = o.coat, comb = o.comb ?? "#c62a2a", k = big ? 1.35 : 1;
  const { peck = 0, walk = null, blink = 0, crow = 0 } = opts;
  g.save(); g.scale(k, k);
  const bob = walk == null ? 0 : Math.abs(sw(walk * 2, 3));
  g.translate(0, -bob);
  for (const [x, ph] of [[-6, 0.5], [14, 0]]) { const s = walk == null ? 0 : sw(walk + ph, 9); line(g, [[x, -34], [x + s, -4]], 5, "#d9a030"); line(g, [[x + s - 10, -3], [x + s, -4], [x + s + 12, -2]], 4, "#d9a030"); }
  // tail feathers
  const tc = o.tailCol ?? mulc(coat, 0.8);
  if (big) for (let i = 0; i < 4; i++) { const a = (-130 + i * 16) * D2R; const pts = qc([-34, -70], [-34 + Math.cos(a) * 70, -70 + Math.sin(a) * 70], [-34 + Math.cos(a + 0.4) * 90, -70 + Math.sin(a + 0.4) * 96], 8); line(g, pts, 16, INK); line(g, pts, 10, ["#2f8f7a", "#f26b1f", "#2f5aa8", "#2f8f7a"][i]); }
  else { P(g, [[-36, -64], [-70, -96], [-58, -52]]); fillLine(g, tc, 4); }
  const body = sup(0, -62, 42, 34, 2.2, 2.1, 40); celPoly(g, body, coat, 0, -62, 42);
  P(g, body); fillLine(g, null, 4.5);
  P(g, [[-24, -66], [10, -70], [14, -48], [-20, -40]]); fillLine(g, mulc(coat, 0.86), 3.5);   // wing
  const hx = 40 + crow * 4 + peck * 18, hy = -102 - crow * 22 + peck * 56;
  line(g, [[26, -84], [hx - 2, hy + 10]], 20, INK); line(g, [[26, -84], [hx - 2, hy + 10]], 13, coat);
  for (let i = 0; i < (big ? 3 : 2); i++) ell(g, hx - 6 + i * 9, hy - 18 - (i === 1 ? 4 : 0), 7, 9, comb, 3);   // comb
  ell(g, hx, hy, 16, 15, coat, 4.5);
  const bo = crow * 7; P(g, [[hx + 12, hy - 6 - bo * 0.3], [hx + 34, hy + 1 - bo], [hx + 12, hy + 3]]); fillLine(g, "#f0b030", 3); if (crow > 0.2) { P(g, [[hx + 12, hy + 4], [hx + 30, hy + 8 + bo], [hx + 12, hy + 9]]); fillLine(g, "#f0b030", 3); }
  ell(g, hx + 8, hy + 14, 5, 8, comb, 3);   // wattle
  if (blink > 0.5) line(g, [[hx + 2, hy - 4], [hx + 10, hy - 4]], 3); else { ell(g, hx + 5, hy - 4, 4.2, 4.2, "#1a1210", 1.5); ell(g, hx + 6, hy - 5, 1.4, 1.4, "#fff", 0); }
  g.restore();
};
export const chicken = (g, o = {}, opts = {}) => fowl(g, { coat: "#c98a4a", ...o }, opts, false);
export const rooster = (g, o = {}, opts = {}) => fowl(g, { coat: "#a8482a", ...o }, opts, true);

// ---------- ibis (sacred ibis: white body, black head, neck, long curved bill) ----------
// o: { body, dark }   opts: { walk phase|null (wading), head -1..1, peck 0..1, blink }
export const ibis = (g, o = {}, opts = {}) => {
  const white = o.body ?? "#f4f1ea", dark = o.dark ?? "#2a2a30";
  const { walk = null, head = 0, peck = 0, blink = 0 } = opts;
  const bob = walk == null ? 0 : Math.abs(sw(walk * 2, 3));
  g.save(); g.translate(0, -bob);
  for (const [x, ph] of [[-4, 0.5], [14, 0]]) { const s = walk == null ? 0 : sw(walk + ph, 14), up = walk == null ? 0 : Math.max(0, sw(walk + ph, 1)) * 14; line(g, qc([x, -108], [x + s * 0.5, -60], [x + s, -6 - up], 6), 5, dark); line(g, [[x + s - 10, -5 - up], [x + s, -6 - up], [x + s + 12, -3 - up]], 4, dark); }
  P(g, [[-30, -140], [-84, -128], [-78, -110], [-26, -122]]); fillLine(g, dark, 4);   // black tail plumes
  const body = sup(0, -138, 50, 28, 2.2, 2.2, 40); celPoly(g, body, white, 0, -138, 50); P(g, body); fillLine(g, null, 4.5);
  P(g, [[-28, -140], [16, -146], [20, -126], [-24, -120]]); fillLine(g, mulc(white, 0.9), 3.5);
  const hx = 62 + peck * 40, hy = -210 + peck * 86 + head * 20;
  const nk = qc([36, -150], [48, -190 + peck * 30], [hx - 4, hy + 6], 8); line(g, nk, 14, INK); line(g, nk, 8, dark);
  ell(g, hx, hy, 12, 11, dark, 4);
  const bill = qc([hx + 8, hy - 2], [hx + 52, hy - 6 + peck * 10], [hx + 64, hy + 36], 8); line(g, bill, 11, INK); line(g, bill, 6, "#3a3a40");
  if (blink > 0.5) line(g, [[hx - 2, hy - 3], [hx + 6, hy - 3]], 3, "#fff"); else { ell(g, hx + 2, hy - 3, 3.2, 3.2, "#f4d8a0", 1.5); ell(g, hx + 2.6, hy - 3, 1.4, 1.4, INK, 0); }
  g.restore();
};

// ---------- frog ----------
// o: { skin, belly }   opts: { puff 0..1 (throat), hop 0..1 (0 sitting, 0.5 mid-air stretched), blink }
export const frog = (g, o = {}, opts = {}) => {
  const skin = o.skin ?? "#5fa043", belly = o.belly ?? "#cfe0a0", { puff = 0, hop = 0, blink = 0 } = opts;
  const air = Math.sin(Math.min(1, hop) * Math.PI), lift = air * 60, st = air;
  g.save(); g.translate(0, -lift); g.rotate(-air * 0.35);
  line(g, qc([-30, -26], [-62 - st * 20, -18], [-52 - st * 56, -4 + st * 6], 6), 17, INK); line(g, qc([-30, -26], [-62 - st * 20, -18], [-52 - st * 56, -4 + st * 6], 6), 11, mulc(skin, 0.85)); P(g, [[-50 - st * 56, -8], [-80 - st * 62, -2 + st * 8], [-50 - st * 56, 2]]); fillLine(g, mulc(skin, 0.85), 3);
  const body = sup(0, -34, 46, 30, 2.2, 2.1, 40); celPoly(g, body, skin, 0, -34, 44);
  clip(g, body, () => { ell(g, 6, -14, 38, 18 + puff * 5, belly, 0); ell(g, -8, -50, 8, 5, mulc(skin, 0.7), 0); ell(g, 14, -52, 6, 4, mulc(skin, 0.7), 0); });
  P(g, body); fillLine(g, null, 4.5);
  line(g, qc([20, -22], [30 + st * 14, -10], [34 + st * 30, -4], 6), 11, INK); line(g, qc([20, -22], [30 + st * 14, -10], [34 + st * 30, -4], 6), 6, skin);
  ell(g, 24, -22 + puff * 6, 9 + puff * 5, 8 + puff * 7, belly, 3.5);   // throat sac
  for (const [x, y] of [[14, -60], [36, -58]]) { ell(g, x, y, 11, 11, skin, 4); if (blink > 0.5) line(g, [[x - 7, y], [x + 7, y]], 3.5); else { ell(g, x + 1, y, 6.5, 6.5, "#f0d848", 2); ell(g, x + 2, y, 2.2, 5, INK, 0); } }
  g.restore();
};

// ---------- fish (card; origin = the middle of the body) ----------
// o: { col, belly, fin }   opts: { flop 0..1 (body bend phase), lean (deg tilt, e.g. -40 leaping) }
export const fish = (g, o = {}, opts = {}) => {
  const col = o.col ?? "#8fb4c8", belly = o.belly ?? "#e8f0f0", fin = o.fin ?? mulc(col, 0.8), { flop = 0, lean = 0 } = opts;
  g.save(); g.rotate(lean * D2R);
  const bend = (x) => Math.sin(flop * Math.PI * 2 - x * 0.025) * (9 + (x < 0 ? -x * 0.14 : 0)), top = [], bot = [];
  for (let i = 0; i <= 14; i++) { const x = 70 - i * 10, ry = 22 * Math.sin(Math.PI * Math.min(1, (i + 1) / 15) ** 0.8) + 2; top.push([x, bend(x) - ry]); bot.unshift([x, bend(x) + ry * 0.9]); }
  const tx = -72, ty = bend(tx);
  P(g, [[tx + 6, ty], [tx - 34, ty - 28 + bend(-80) * 0.4], [tx - 24, ty], [tx - 34, ty + 28 + bend(-80) * 0.4]]); fillLine(g, fin, 4);
  P(g, [[-10, bend(-10) - 22], [20, bend(20) - 44], [34, bend(34) - 20]]); fillLine(g, fin, 4);
  const pts = [...top, ...bot]; celPoly(g, pts, col, 0, 0, 40);
  clip(g, pts, () => { ell(g, 8, bend(8) + 14, 62, 10, belly, 0); for (let i = 0; i < 5; i++) line(g, qc([-40 + i * 16, bend(-40 + i * 16) - 8], [-34 + i * 16, bend(-34 + i * 16) - 2], [-40 + i * 16, bend(-40 + i * 16) + 6], 4), 2, mulc(col, 0.75)); });
  P(g, pts); fillLine(g, null, 4.5);
  line(g, qc([40, bend(40) - 10], [34, bend(34)], [40, bend(40) + 12], 4), 3, INK);
  ell(g, 54, bend(54) - 5, 6, 6, "#fffdf8", 2.5); ell(g, 55.5, bend(54) - 5, 2.8, 2.8, INK, 0);
  g.restore();
};

// ---------- gecko (on a wall or beam; origin = the middle of its belly line) ----------
// o: { col, spot }   opts: { walk phase|null, tail 0..1 sway, head, blink }
export const gecko = (g, o = {}, opts = {}) => {
  const col = o.col ?? "#c8b080", spot = o.spot ?? mulc(col, 0.7), { walk = null, tail = 0, head = 0, blink = 0 } = opts;
  const ts = sw(tail, 8), ph = walk == null ? 0 : walk;
  const lg = (x, y, dirx, p, far) => { const s = walk == null ? 0 : sw(p, 5); const pts = qc([x, y], [x + dirx * 12 + s, y + (y < 0 ? -10 : 10)], [x + dirx * 24 + s * 2, y + (y < 0 ? -14 : 14)], 4); line(g, pts, 8, INK); line(g, pts, 4, far ? mulc(col, 0.85) : col); for (let i = -1; i <= 1; i++) ell(g, x + dirx * 28 + s * 2 + i * 3, y + (y < 0 ? -16 : 16) + Math.abs(i) * (y < 0 ? -2 : 2), 3, 3, col, 2); };
  lg(-20, -8, -1, ph + 0.5, true); lg(26, -8, 1, ph, true);
  const tl = qc([-48, 0], [-84, 6 + ts], [-110 + ts, -10 + ts * 0.6], 10); line(g, tl, 14, INK); line(g, tl, 8, col);
  P(g, sup(0, 0, 54, 12, 2.2, 2.2, 36)); fillLine(g, col, 4);
  for (const x of [-30, -10, 14, 34]) ell(g, x, -3, 4, 3, spot, 0);
  lg(-20, 8, -1, ph, false); lg(26, 8, 1, ph + 0.5, false);
  g.save(); g.translate(56, head * 3);
  P(g, [[-10, -9], [30, -5], [40, 0], [30, 5], [-10, 9]]); fillLine(g, col, 4);
  if (blink > 0.5) line(g, [[6, -3], [14, -3]], 2.5); else { ell(g, 10, -3, 4.5, 4.5, "#f0c040", 2); ell(g, 10.5, -3, 1.2, 3.4, INK, 0); }
  g.restore();
};

// ---------- bat (flying; origin = the middle of the body) ----------
// o: { fur, wing }   opts: { fly 0..1 flap phase, blink }
export const bat = (g, o = {}, opts = {}) => {
  const fur = o.fur ?? "#5a5470", wing = o.wing ?? "#6a6482", { fly = 0, blink = 0 } = opts, up = Math.sin(fly * Math.PI * 2);
  for (const s of [-1, 1]) {
    const tip = [s * (96 - Math.abs(up) * 14), -30 - up * 52], mid = [s * 62, -14 - up * 24];
    P(g, [[s * 8, -12], [s * 24, -34 - up * 14], tip, [s * 82, 4 - up * 14], [s * 66, 14], [s * 50, 4], [s * 34, 16], [s * 14, 8]]); fillLine(g, wing, 4);
    line(g, [[s * 12, -14], tip], 3, mulc(wing, 0.6)); line(g, [[s * 14, -10], [s * 82, 4 - up * 14]], 3, mulc(wing, 0.6)); line(g, [[s * 14, -8], mid, [s * 66, 14]], 2.5, mulc(wing, 0.6));
  }
  ell(g, 0, 0, 16, 22, fur, 4.5);
  P(g, [[-12, -16], [-14, -42], [-2, -24]]); fillLine(g, fur, 3.5); P(g, [[12, -16], [14, -42], [2, -24]]); fillLine(g, fur, 3.5);
  if (blink > 0.5) { line(g, [[-9, -8], [-3, -8]], 3, "#fff"); line(g, [[3, -8], [9, -8]], 3, "#fff"); } else for (const s of [-1, 1]) { ell(g, s * 6, -8, 4, 4, "#fffdf8", 2); ell(g, s * 6, -7, 1.8, 1.8, INK, 0); }
  P(g, [[-4, 2], [4, 2], [0, 9]]); fillLine(g, "#e8a0a0", 2); line(g, [[-3, 12], [-1, 14]], 2, "#fff"); line(g, [[3, 12], [1, 14]], 2, "#fff");
};

// ---------- crocodile eyes (origin = the waterline; only what shows above water is drawn) ----------
// o: { skin, eye }   opts: { blink 0..1, bob 0..1 phase, snout 0..1 (how much of the snout ridge shows) }
export const croc = (g, o = {}, opts = {}) => {
  const skin = o.skin ?? "#5a7a3a", eye = o.eye ?? "#e8d44a", { blink = 0, bob = 0, snout = 0.6 } = opts;
  g.save(); g.translate(0, sw(bob, 2));
  for (const r of [1, 1.5, 2.1]) { g.beginPath(); g.ellipse(34, 4, 70 * r, 9 * r, 0, 0, Math.PI * 2); g.lineWidth = 2.5; g.strokeStyle = "rgba(255,255,255," + (0.5 - r * 0.15) + ")"; g.stroke(); }
  if (snout > 0.05) { P(g, [...qc([-6, 2], [60, -14 * snout - 2], [130, -6 * snout], 10), [130, 4], [-6, 4]]); fillLine(g, skin, 4.5); for (const x of [112, 122]) ell(g, x, -6 * snout - 4, 3.5, 3, mulc(skin, 0.6), 2.5); }
  for (const x of [-18, 30]) {
    P(g, [...qc([x - 22, 2], [x - 18, -26], [x, -26], 6), ...qc([x, -26], [x + 18, -26], [x + 22, 2], 6)]); fillLine(g, skin, 4.5);
    if (blink > 0.5) line(g, [[x - 12, -12], [x + 12, -12]], 3.5); else { ell(g, x, -14, 12, 9, eye, 3.5); ell(g, x, -14, 2.6, 8, INK, 0); ell(g, x + 4, -17, 2, 2, "#fff", 0); }
    line(g, qc([x - 14, -22], [x, -29], [x + 14, -22], 6), 3.5, mulc(skin, 0.55));
  }
  g.restore();
};

export const ANIMALS = { goat, pigeon, dog, duck, ox, sheep, horse, donkey, mule, carabao, cat, chicken, rooster, ibis, frog, fish, gecko, bat, croc };
