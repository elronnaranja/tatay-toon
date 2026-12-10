// ---------------- Tatay toon: Tatay of 5's own character look (2026-12-03, Elron: "Yes, our own look") ----------------
// NOT the Ricks Clips look. Differences on purpose: warm brown skin tones (not white), head taller than wide (soft egg),
// real eyes (white almond + pupil + shine), small nose, ears, cheeks; even near-black ink line (brand #0B0B0C), not a
// heavy brown brush; skin-coloured arms with mitten hands; short torso + separate pants; one orange #F26B1F accent per character.
// Same call signature as the kit renderer so the engine works unchanged: tatay(ctx, outfit, opts). Exported also as `rick`.
// Units: head height ~ 200. Origin = between the feet on the ground (0, 0). Up is negative y.

const INK = "#0b0b0c", LW = 5, ORANGE = "#f26b1f";
const D2R = Math.PI / 180;
const mulc = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.max(0, Math.min(255, Math.round(v * (Array.isArray(k) ? k[i] : k))))); return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); };
const P = (g, pts, close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const fillLine = (g, fill, lw = LW, col = INK) => { if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = col; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); } };
const ell = (g, x, y, rx, ry, fill, lw = LW, rot = 0) => { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); fillLine(g, fill, lw); };
const line = (g, pts, lw = LW, col = INK) => { P(g, pts, false); g.lineWidth = lw; g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); };
const qc = (a, c, b, n = 14) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; o.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]); } return o; };
const sup = (cx, cy, rx, ry, nT = 2.6, nB = 2.6, n = 64) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? nT : nB); o.push([cx + rx * Math.sign(c) * Math.abs(c) ** e, cy + ry * Math.sign(s) * Math.abs(s) ** e]); } return o; };
const clip = (g, pts, fn) => { g.save(); P(g, pts); g.clip(); fn(); g.restore(); };
// flat two-tone shading: base + a hard-edged shadow crescent on the right (cel look, not a soft airbrush)
const cel = (g, pts, cx, cy, r, base) => { P(g, pts); g.fillStyle = base; g.fill(); clip(g, pts, () => { g.beginPath(); g.ellipse(cx - r * 0.28, cy - r * 0.18, r * 1.05, r * 1.15, 0, 0, Math.PI * 2); g.rect(cx - 4 * r, cy - 4 * r, 8 * r, 8 * r); g.fillStyle = mulc(base, 0.82); g.fill("evenodd"); }); };

export const SKIN = { light: "#e8b98f", warm: "#d39a6a", morena: "#b77a4c", deep: "#8a5634" };

// ---------- faces: real eyes, so mood comes from lids, pupils, brows and mouth ----------
// eye kinds: open, wide, lid (half-closed), happy (^), shut (-), squint (><)
const eye = (g, x, y, kind, s, look) => {
  const px = x + look * 6;
  if (kind === "happy") return line(g, qc([x - 13, y + 4], [x, y - 10], [x + 13, y + 4]), 5);
  if (kind === "shut") return line(g, qc([x - 13, y], [x, y + 5], [x + 13, y]), 5);
  if (kind === "squint") return line(g, [[x + 12 * s, y - 8], [x - 10 * s, y], [x + 12 * s, y + 8]], 5);
  const rx = kind === "wide" ? 17 : 14, ry = kind === "wide" ? 19 : 15;
  ell(g, x, y, rx, ry, "#fffdf8", 4);
  const pr = kind === "wide" ? 6 : 8.5;
  ell(g, px, y + 2, pr, pr + 1, "#2a1a12", 0);
  ell(g, px + 3, y - 2, 2.6, 2.6, "#ffffff", 0);
  if (kind === "lid") { clip(g, sup(x, y, rx, ry, 2, 2), () => { g.fillStyle = g._skin; g.fillRect(x - 20, y - 22, 40, 20); }); line(g, [[x - rx, y - 2], [x + rx, y - 2]], 4.5); }
};
const FACES = {
  neutral:   { e: ["open", "open"],     b: [[0, 0], [0, 0]],       m: "line" },
  grin:      { e: ["open", "open"],     b: [[-4, -4], [-4, -4]],   m: "grin" },
  beam:      { e: ["happy", "happy"],   b: [[-6, -6], [-6, -6]],   m: "grin" },
  smile:     { e: ["open", "open"],     b: [[-3, -3], [-3, -3]],   m: "smile" },
  smugsmile: { e: ["lid", "lid"],       b: [[-2, -4], [-2, -4]],   m: "smile" },
  smirk:     { e: ["lid", "open"],      b: [[4, 0], [-6, -10]],    m: "smirk" },
  sly:       { e: ["lid", "lid"],       b: [[6, -2], [-6, -10]],   m: "smirk" },
  bored:     { e: ["lid", "lid"],       b: [[0, 0], [0, 0]],       m: "flat" },
  sleepy:    { e: ["shut", "shut"],     b: [[2, 3], [2, 3]],       m: "tiny" },
  stern:     { e: ["lid", "lid"],       b: [[8, -2], [8, -2]],     m: "flat" },
  angry:     { e: ["open", "open"],     b: [[12, -6], [12, -6]],   m: "growl" },
  shock:     { e: ["wide", "wide"],     b: [[-12, -10], [-12, -10]], m: "o" },
  nervous:   { e: ["wide", "wide"],     b: [[-10, 4], [-10, 4]],   m: "wobble", sweat: true },
  think:     { e: ["open", "open"],     b: [[-8, 0], [4, -6]],     m: "side" },
  laugh:     { e: ["squint", "squint"], b: [[-6, -6], [-6, -6]],   m: "open" },
  wink:      { e: ["shut", "open"],     b: [[0, -2], [-6, -8]],    m: "grin" },
  sad:       { e: ["open", "open"],     b: [[-10, 6], [-10, 6]],   m: "frown" },
  // suspense and drama range (2026-12-11, Elron approved the shot grammar: "expression range"); pair them with look, headTilt and arm poses
  worried:   { e: ["open", "open"],     b: [[-9, 5], [-9, 5]],     m: "tight" },
  dread:     { e: ["wide", "wide"],     b: [[-8, 3], [-8, 3]],     m: "tight" },
  realize:   { e: ["wide", "wide"],     b: [[-12, -12], [-12, -12]], m: "tiny" },
  suspicious:{ e: ["lid", "open"],      b: [[9, 0], [-4, -10]],    m: "flat" },
  determined:{ e: ["lid", "lid"],       b: [[7, -2], [7, -2]],     m: "tight" },
  guilty:    { e: ["lid", "lid"],       b: [[-8, 6], [-8, 6]],     m: "tight" },
  menace:    { e: ["lid", "lid"],       b: [[13, -5], [13, -5]],   m: "smirk" },
  relief:    { e: ["lid", "lid"],       b: [[-6, 3], [-6, 3]],     m: "smile" },
};
const MOUTH = {
  line: (g, x, y) => line(g, qc([x - 12, y], [x, y + 3], [x + 12, y]), 4.5),
  tiny: (g, x, y) => ell(g, x, y + 2, 4, 3, "#6b2a22", 3),
  flat: (g, x, y) => line(g, [[x - 14, y + 2], [x + 14, y + 2]], 4.5),
  tight: (g, x, y) => line(g, qc([x - 11, y + 5], [x, y + 1], [x + 11, y + 5]), 5),   // pressed lips, corners a little down
  smile: (g, x, y) => line(g, qc([x - 20, y - 4], [x, y + 12], [x + 20, y - 4]), 5),
  smirk: (g, x, y) => line(g, qc([x - 14, y + 4], [x + 6, y + 8], [x + 20, y - 6]), 5),
  side: (g, x, y) => line(g, [[x - 4, y + 4], [x + 14, y + 1]], 4.5),
  frown: (g, x, y) => line(g, qc([x - 18, y + 10], [x, y - 6], [x + 18, y + 10]), 5),
  // open shapes with a tongue, no tooth row
  grin: (g, x, y) => { const pts = [...qc([x - 26, y - 4], [x, y + 2], [x + 26, y - 4]), ...qc([x + 26, y - 4], [x, y + 36], [x - 26, y - 4])]; P(g, pts); fillLine(g, "#5a1e1a", 4.5); clip(g, pts, () => ell(g, x, y + 22, 14, 9, "#e0646a", 0)); },
  open: (g, x, y) => { const pts = sup(x, y + 10, 20, 20, 2.2, 2); P(g, pts); fillLine(g, "#5a1e1a", 4.5); clip(g, pts, () => ell(g, x, y + 24, 13, 9, "#e0646a", 0)); },
  o: (g, x, y) => ell(g, x, y + 8, 9, 12, "#5a1e1a", 4.5),
  growl: (g, x, y) => { P(g, [[x - 18, y + 6], [x + 18, y + 6], [x + 14, y + 16], [x - 14, y + 16]]); fillLine(g, "#5a1e1a", 4.5); },
  // mouth flap while talking: o.talk = 0..1 how far the jaw is open (drive it with a smooth |sin| per frame, never quantised coarser than 0.02); the expression's eyes and brows stay
  talk: (g, x, y, t) => { const k = Math.max(0.05, Math.min(1, t)), h = 3 + 22 * k, w = 12 + 8 * k; const pts = sup(x, y + 4 + h / 2, w, h / 2 + 2, 2, 2.2, 36); P(g, pts); fillLine(g, "#5a1e1a", 4.5); if (k > 0.45) clip(g, pts, () => ell(g, x, y + 4 + h - 2, w * 0.7, 7, "#e0646a", 0)); },
  wobble: (g, x, y) => { const p = []; for (let i = 0; i <= 10; i++) p.push([x - 14 + i * 2.8, y + 4 + 3 * Math.sin(i * 1.5)]); line(g, p, 4); },
};
const face = (g, cx, cy, expr, look, skin, o) => {
  const F = FACES[expr] ?? FACES.neutral, ey = cy - 6, ex = 30;
  g._skin = skin;
  [-1, 1].forEach((s, i) => {
    const k = o.blink && ["open", "wide", "lid"].includes(F.e[i]) ? "shut" : F.e[i];
    eye(g, cx + s * ex, ey, k, s, look);
    const [di, dout] = F.b[i], by = ey - 30;
    line(g, qc([cx + s * 16, by + di], [cx + s * 30, by - 6 + (di + dout) / 2], [cx + s * 44, by + dout]), 6, o.browCol ?? INK);
  });
  // nose: small rounded hook, cheeks: soft blush
  line(g, qc([cx + look * 4 - 2, cy + 6], [cx + look * 4 + 10, cy + 18], [cx + look * 4 - 4, cy + 22]), 4.2, mulc(skin, 0.55));
  for (const s of [-1, 1]) ell(g, cx + s * 42, cy + 22, 11, 6, "rgba(230,110,90,0.28)", 0);
  if (F.sweat) { P(g, [[cx + 58, cy - 44], [cx + 51, cy - 28], [cx + 58, cy - 21], [cx + 65, cy - 28]]); fillLine(g, "#8fd0f5", 3); }
  if (o.specs) { // round spectacles (o.specs = rim colour or true): lens tint, rims, bridge, arms to the ears
    const sc = typeof o.specs === "string" ? o.specs : "#2a1a12";
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * ex, ey, 21, 20, 0, 0, Math.PI * 2); g.fillStyle = "rgba(200,230,255,0.2)"; g.fill(); g.lineWidth = 4.5; g.strokeStyle = sc; g.stroke(); line(g, [[cx + s * (ex + 21), ey - 4], [cx + s * 80, ey - 8]], 3.5, sc); }
    line(g, qc([cx - 9, ey - 2], [cx, ey - 9], [cx + 9, ey - 2], 6), 4, sc);
  }
  const mx = cx + look * 3, my = cy + 38;
  if (o.moustache) { P(g, [...qc([mx - 26, my - 4], [mx, my - 18], [mx + 26, my - 4]), ...qc([mx + 26, my - 4], [mx, my - 8], [mx - 26, my - 4])]); fillLine(g, o.moustache, 3); }
  if (o.talk) MOUTH.talk(g, mx, my + (o.moustache ? 4 : 0), o.talk); else MOUTH[F.m](g, mx, my + (o.moustache ? 4 : 0));
  if (o.beard) { P(g, [...qc([cx - 62, cy + 20], [cx - 58, cy + 96], [cx, cy + 102]), ...qc([cx, cy + 102], [cx + 58, cy + 96], [cx + 62, cy + 20]), ...qc([cx + 62, cy + 20], [cx, cy + 74], [cx - 62, cy + 20])]); fillLine(g, o.beard, 4); }
};

// ---------- hair and hats (sit on the crown; brows always show) ----------
const HATS = {
  short: (g, cx, cy, o) => { const c = o.hair ?? "#1c1410"; P(g, [...qc([cx - 84, cy - 30], [cx - 92, cy - 118], [cx, cy - 122]), ...qc([cx, cy - 122], [cx + 92, cy - 118], [cx + 84, cy - 30]), ...qc([cx + 84, cy - 30], [cx + 64, cy - 74], [cx + 10, cy - 70]), ...qc([cx + 10, cy - 70], [cx - 50, cy - 66], [cx - 84, cy - 30])]); fillLine(g, c, 4.5); },
  bun: (g, cx, cy, o) => { ell(g, cx, cy - 122, 30, 24, o.hair ?? "#1c1410", 4.5); HATS.short(g, cx, cy, o); },
  bald: (g, cx, cy, o) => { for (const s of [-1, 1]) line(g, qc([cx + s * 78, cy - 4], [cx + s * 84, cy - 30], [cx + s * 74, cy - 46]), 9, o.hair ?? "#5a4a40"); },
  bandana: (g, cx, cy, o) => { HATS.short(g, cx, cy, o); const c = o.hatCol ?? "#c62a2a"; P(g, [[cx - 88, cy - 54], ...qc([cx - 88, cy - 54], [cx, cy - 84], [cx + 88, cy - 54]), [cx + 86, cy - 36], ...qc([cx + 86, cy - 36], [cx, cy - 62], [cx - 86, cy - 36])]); fillLine(g, c, 4.5); P(g, [[cx + 84, cy - 48], [cx + 118, cy - 30], [cx + 110, cy - 14], [cx + 86, cy - 36]]); fillLine(g, c, 4); },
  headcloth: (g, cx, cy, o) => { const c = o.hatCol ?? "#f1e6c8", pts = [[cx - 92, cy + 10], ...qc([cx - 92, cy + 10], [cx - 100, cy - 130], [cx, cy - 128]), ...qc([cx, cy - 128], [cx + 100, cy - 130], [cx + 92, cy + 10]), [cx + 104, cy + 70], [cx + 80, cy + 72], ...qc([cx + 80, cy + 72], [cx + 70, cy - 52], [cx, cy - 66]), ...qc([cx, cy - 66], [cx - 70, cy - 52], [cx - 80, cy + 72]), [cx - 104, cy + 70]]; P(g, pts); fillLine(g, c, 4.5);
    clip(g, pts, () => { for (let i = 0; i < 3; i++) line(g, [[cx - 100, cy - 112 + i * 12], [cx + 100, cy - 112 + i * 12]], 3, ORANGE); }); P(g, pts); fillLine(g, null, 4.5); },   // 2026-12-03 stripefix: the orange bands were drawn at cy-60..-36 across the forehead; now they sit on the cloth (above the front edge) and are clipped to it
  nemes: (g, cx, cy, o) => { const pts = [[cx - 80, cy - 60], ...qc([cx - 80, cy - 60], [cx, cy - 140], [cx + 80, cy - 60]), [cx + 112, cy + 70], [cx + 78, cy + 70], [cx + 70, cy - 40], [cx - 70, cy - 40], [cx - 78, cy + 70], [cx - 112, cy + 70]]; clip(g, pts, () => { g.fillStyle = "#f0d36a"; g.fillRect(cx - 130, cy - 150, 260, 230); for (let i = 0; i < 10; i++) { g.fillStyle = "#2f5aa8"; g.fillRect(cx - 130, cy - 140 + i * 22, 260, 10); } }); P(g, pts); fillLine(g, null, 4.5); },
  laurel: (g, cx, cy, o) => { HATS.short(g, cx, cy, o); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = (205 + i * 22) * D2R; ell(g, cx + s * -Math.cos(a) * 88, cy - 30 + Math.sin(a) * 80, 13, 6, i % 2 ? "#79a53e" : "#5f8a30", 2.5, s * (0.7 + i * 0.3)); } },
  crown: (g, cx, cy) => { HATS.short(g, cx, cy, { hair: "#6b4a2e" }); P(g, [[cx - 60, cy - 96], [cx - 60, cy - 150], [cx - 30, cy - 120], [cx, cy - 160], [cx + 30, cy - 120], [cx + 60, cy - 150], [cx + 60, cy - 96]]); fillLine(g, "#f2c14e", 4.5); for (const dx of [-30, 0, 30]) ell(g, cx + dx, cy - 108, 6, 6, dx ? "#2f5aa8" : "#c62a2a", 2.5); },
  helmet: (g, cx, cy) => { P(g, [[cx - 92, cy - 30], ...qc([cx - 92, cy - 30], [cx - 96, cy - 140], [cx, cy - 138]), ...qc([cx, cy - 138], [cx + 96, cy - 140], [cx + 92, cy - 30])]); fillLine(g, "#9aa1a8", 4.5); },
  hardhat: (g, cx, cy, o) => { HATS.short(g, cx, cy, o); P(g, [[cx - 92, cy - 64], ...qc([cx - 92, cy - 64], [cx - 90, cy - 150], [cx, cy - 148]), ...qc([cx, cy - 148], [cx + 90, cy - 150], [cx + 92, cy - 64])]); fillLine(g, o.hatCol ?? "#f5c02e", 4.5); P(g, [[cx - 112, cy - 66], [cx + 112, cy - 66], [cx + 106, cy - 52], [cx - 106, cy - 52]]); fillLine(g, mulc(o.hatCol ?? "#f5c02e", 0.9), 4); },
  salakot: (g, cx, cy) => { HATS.short(g, cx, cy, {}); P(g, [[cx, cy - 170], [cx + 150, cy - 70], [cx - 150, cy - 70]]); fillLine(g, "#d9b26a", 4.5); for (let i = -3; i <= 3; i++) line(g, [[cx, cy - 168], [cx + i * 42, cy - 72]], 2.5, "#a8823f"); },
  cap: (g, cx, cy, o) => { HATS.short(g, cx, cy, o); P(g, [[cx - 86, cy - 60], ...qc([cx - 86, cy - 60], [cx - 80, cy - 140], [cx, cy - 138]), ...qc([cx, cy - 138], [cx + 80, cy - 140], [cx + 86, cy - 60])]); fillLine(g, o.hatCol ?? "#2b2f3a", 4.5); P(g, [[cx - 86, cy - 60], [cx - 150, cy - 52], [cx - 140, cy - 42], [cx - 80, cy - 48]]); fillLine(g, o.hatCol ?? "#2b2f3a", 4); },
};

// ---------- clothes painted on the torso (b = torso box); pants drawn on the legs ----------
const OUTFIT = {
  tee: (g, b, o) => { g.fillStyle = o.top ?? "#4f7fb8"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); line(g, qc([b.cx - 22, b.y0 - 2], [b.cx, b.y0 + 18], [b.cx + 22, b.y0 - 2]), 3.5); },
  polo: (g, b, o) => { OUTFIT.tee(g, b, o); for (const s of [-1, 1]) { P(g, [[b.cx, b.y0 + 4], [b.cx + s * 26, b.y0 - 4], [b.cx + s * 18, b.y0 + 18]]); fillLine(g, mulc(o.top ?? "#4f7fb8", 1.15), 3); } for (const y of [b.y0 + 22, b.y0 + 40]) ell(g, b.cx, y, 3.5, 3.5, INK, 0); },
  tunic: (g, b, o) => { g.fillStyle = o.top ?? "#e8dcc0"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); g.fillStyle = o.trim ?? ORANGE; g.fillRect(b.x0 - 20, b.y1 - 26, b.w + 40, 12); line(g, [[b.x0 - 20, b.y0 + 60], [b.x1 + 20, b.y0 + 60]], 3, mulc(o.top ?? "#e8dcc0", 0.7)); },
  priest: (g, b, o) => { g.fillStyle = "#f6f1e4"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); P(g, sup(b.cx, b.y0 + 10, b.w * 0.62, 26, 2, 2)); fillLine(g, "#2f5aa8", 3.5); P(g, [[b.x0 - 20, b.y0 + 20], [b.x1 + 20, b.y1 - 10], [b.x1 + 20, b.y1 + 20], [b.x0 - 20, b.y0 + 54]]); fillLine(g, ORANGE, 3); },
  toga: (g, b, o) => { g.fillStyle = "#f3eee2"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); P(g, [[b.x0 - 20, b.y0 + 6], [b.x0 + 14, b.y0 - 20], [b.x1 + 20, b.y1 - 30], [b.x1 + 20, b.y1 + 10]]); fillLine(g, o.sash ?? "#8a2f3a", 3); },
  robe: (g, b, o) => { const c = o.top ?? "#3b4f8a"; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); g.fillStyle = o.trim ?? "#f2c14e"; g.fillRect(b.cx - 8, b.y0 - 20, 16, b.h + 40); line(g, [[b.cx - 8, b.y0], [b.cx - 8, b.y1]], 3); line(g, [[b.cx + 8, b.y0], [b.cx + 8, b.y1]], 3); g.fillStyle = "#f4f1ea"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, 18); },
  camisa: (g, b, o) => { g.fillStyle = o.top ?? "#f1ead8"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); line(g, [[b.cx, b.y0], [b.cx, b.y0 + 40]], 3); for (let i = 0; i < 3; i++) ell(g, b.cx + 6, b.y0 + 10 + i * 14, 3, 3, INK, 0); if (o.sash) { P(g, [[b.x0 - 20, b.y1 - 40], [b.x1 + 20, b.y1 - 44], [b.x1 + 20, b.y1 - 24], [b.x0 - 20, b.y1 - 20]]); fillLine(g, o.sash, 3); } },
  barong: (g, b, o) => { g.fillStyle = "#f6f0dc"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); for (let i = 0; i < 5; i++) line(g, qc([b.cx - 24 + i * 12, b.y0 + 6], [b.cx - 20 + i * 10, b.y0 + 40], [b.cx - 24 + i * 12, b.y0 + 70]), 2, "#c9b98a"); },
  uniform: (g, b, o) => { const c = o.top ?? "#d9cfa8"; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); for (const s of [-1, 1]) { P(g, [[b.cx + s * 14, b.y0 + 24], [b.cx + s * 40, b.y0 + 24], [b.cx + s * 40, b.y0 + 50], [b.cx + s * 14, b.y0 + 50]]); fillLine(g, mulc(c, 0.92), 3); } ell(g, b.cx - 28, b.y0 + 14, 7, 7, "#f2c14e", 2.5); },
  vest: (g, b, o) => { OUTFIT.tee(g, b, { top: o.top ?? "#5c6b7a" }); for (const s of [-1, 1]) { P(g, [[b.cx + s * 10, b.y0 - 20], [b.cx + s * 90, b.y0 - 20], [b.cx + s * 90, b.y1 + 20], [b.cx + s * 8, b.y1 + 20]]); fillLine(g, ORANGE, 3); } g.fillStyle = "#eef3f5"; g.fillRect(b.x0 - 20, b.y0 + 50, b.w + 40, 10); },
  apron: (g, b, o) => { OUTFIT.tee(g, b, o); P(g, [[b.cx - 36, b.y0 + 20], [b.cx + 36, b.y0 + 20], [b.cx + 40, b.y1 + 20], [b.cx - 40, b.y1 + 20]]); fillLine(g, o.apron ?? ORANGE, 3); },
  suit: (g, b, o) => { const c = o.top ?? "#2b2f3d"; g.fillStyle = c; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); P(g, [[b.cx - 24, b.y0 - 8], [b.cx + 24, b.y0 - 8], [b.cx, b.y0 + 70]]); fillLine(g, "#f6f3ee", 3); P(g, [[b.cx - 6, b.y0 + 4], [b.cx + 6, b.y0 + 4], [b.cx + 9, b.y0 + 52], [b.cx, b.y0 + 62], [b.cx - 9, b.y0 + 52]]); fillLine(g, o.tie ?? ORANGE, 3); },
};

// ---------- props ----------
const PROPS = {
  tablet: (g, x, y) => { P(g, sup(x, y - 6, 26, 32, 3, 3)); fillLine(g, "#c79a6a", 4); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) line(g, [[x - 14 + j * 12, y - 26 + i * 12], [x - 8 + j * 12, y - 22 + i * 12]], 2.5, "#7a5634"); },
  stylus: (g, x, y) => line(g, [[x, y + 8], [x + 10, y - 40]], 5, "#a8823f"),
  coinbag: (g, x, y) => { P(g, [...qc([x - 14, y - 26], [x - 40, y + 30], [x, y + 32]), ...qc([x, y + 32], [x + 40, y + 30], [x + 14, y - 26])]); fillLine(g, "#b08a4a", 4); line(g, [[x - 14, y - 24], [x + 14, y - 24]], 5, ORANGE); },
  coin: (g, x, y) => { ell(g, x, y, 18, 18, "#f2c14e", 4); ell(g, x, y, 11, 11, null, 2); },
  scroll: (g, x, y) => { P(g, sup(x, y, 10, 34, 4, 4)); fillLine(g, "#f2e2b8", 3.5); for (const s of [-1, 1]) ell(g, x, y + s * 34, 14, 6, "#d9c08a", 3); },
  receipt: (g, x, y) => { const pts = [[x - 18, y - 46], [x + 18, y - 46], [x + 18, y + 30], [x + 12, y + 36], [x + 6, y + 30], [x, y + 36], [x - 6, y + 30], [x - 12, y + 36], [x - 18, y + 30]]; P(g, pts); fillLine(g, "#ffffff", 3.5); for (let i = 0; i < 5; i++) line(g, [[x - 11, y - 34 + i * 12], [x + (i % 2 ? 4 : 11), y - 34 + i * 12]], 2.4, "#8a8a9a"); },
  cedula: (g, x, y) => { P(g, [[x - 30, y - 22], [x + 30, y - 22], [x + 30, y + 22], [x - 30, y + 22]]); fillLine(g, "#efe2bf", 3.5); line(g, [[x - 20, y - 10], [x + 20, y - 10]], 2.5, "#a35a3a"); line(g, [[x - 20, y + 2], [x + 12, y + 2]], 2, "#8a7a5a"); ell(g, x + 18, y + 12, 6, 6, "#c62a2a", 2); },
  clipboard: (g, x, y) => { P(g, [[x - 26, y - 38], [x + 26, y - 38], [x + 26, y + 32], [x - 26, y + 32]]); fillLine(g, "#b07a45", 3.5); P(g, [[x - 19, y - 28], [x + 19, y - 28], [x + 19, y + 25], [x - 19, y + 25]]); fillLine(g, "#fff", 2); },
  phone: (g, x, y) => { P(g, sup(x, y, 12, 22, 4, 4)); fillLine(g, "#22232b", 3); P(g, sup(x, y - 1, 9, 17, 4, 4)); fillLine(g, "#7cc4ff", 0); },
  basket: (g, x, y) => { P(g, [[x - 34, y - 10], [x + 34, y - 10], [x + 26, y + 30], [x - 26, y + 30]]); fillLine(g, "#c99b5a", 4); ell(g, x - 12, y - 16, 12, 10, "#e3c35a", 3); ell(g, x + 12, y - 16, 12, 10, "#e3c35a", 3); },
  grocery: (g, x, y) => { P(g, [[x - 28, y - 30], [x + 28, y - 30], [x + 32, y + 32], [x - 32, y + 32]]); fillLine(g, "#d8b88a", 3.5); ell(g, x - 8, y - 36, 10, 10, "#e04a3a", 3); line(g, [[x + 10, y - 30], [x + 16, y - 56]], 6, "#4f9a4a"); },
};

// Arm poses: name -> (side) => [shoulder, elbow, hand] in character units (up is negative y). side -1 = screen left, +1 = screen right.
// v3 additions (2026-12-03, "The story of tax"): shake / shakeUp (handshake, pump between the two), carry (two-arm sack carry, both hands under the load),
// rip / ripOut (both hands tearing at chest height: blend rip -> ripOut), lift (heavy block, hands low in front), offer (both hands out, palms up).
// body() and handAt() both read this one table, so a prop pinned to a hand in 3D always matches the drawn hand.
const armSet = (TW, top, hcy) => {
  const sh = (s) => [s * (TW - 6), top + 34];
  return {
    hang: (s) => [sh(s), [s * (TW + 18), top + 90], [s * (TW + 14), top + 150]],
    hip: (s) => [sh(s), [s * (TW + 48), top + 84], [s * (TW - 2), top + 120]],
    wave: (s) => [sh(s), [s * (TW + 50), top + 10], [s * (TW + 58), top - 70]],
    up: (s) => [sh(s), [s * (TW + 36), top - 20], [s * (TW + 30), top - 100]],
    point: (s) => [sh(s), [s * (TW + 56), top + 36], [s * (TW + 112), top + 22]],
    hold: (s) => [sh(s), [s * (TW + 26), top + 100], [s * (TW - 26), top + 90]],
    holdUp: (s) => [sh(s), [s * (TW + 38), top + 92], [s * (TW + 32), top + 30]],
    staff: (s) => [sh(s), [s * (TW + 28), top + 92], [s * (TW + 32), top + 76]],
    chin: (s) => [sh(s), [s * (TW + 18), top + 86], [s * 18, hcy + 84]],
    mouth: (s) => [sh(s), [s * (TW + 30), top + 70], [s * 40, hcy + 48]],
    cross: (s) => [sh(s), [s * (TW + 10), top + 86], [-s * 24, top + 74]],
    thumb: (s) => [sh(s), [s * (TW + 42), top + 60], [s * (TW + 66), top + 22]],
    shake: (s) => [sh(s), [s * (TW + 40), top + 80], [s * (TW + 98), top + 60]],
    shakeUp: (s) => [sh(s), [s * (TW + 42), top + 70], [s * (TW + 98), top + 40]],
    carry: (s) => [sh(s), [s * (TW + 12), top + 112], [s * 20, top + 118]],
    rip: (s) => [sh(s), [s * (TW + 16), top + 78], [s * 12, top + 66]],
    ripOut: (s) => [sh(s), [s * (TW + 50), top + 66], [s * (TW + 78), top + 46]],
    lift: (s) => [sh(s), [s * (TW + 36), top + 112], [s * 26, top + 152]],
    offer: (s) => [sh(s), [s * (TW + 30), top + 84], [s * (TW + 76), top + 92]],
  };
};

// ---------- the character ----------
// o: { skin, top, pants, shoes, outfit, hat, hatCol, hair, beard, moustache, trim, sash, apron, tie, kid, accent }
// opts: { pose: "stand"|"sit", expr, look, L, R, propL, propR, headTilt, weight, blink, talk, walk, squash }
const body = (g, o, opts = {}) => {
  const { pose = "stand", expr = "neutral", look = 0, L = "hang", R = "hang", propL = null, propR = null, headTilt = 0, weight = 1 } = opts;
  g._ps = opts.ps || {}; // prop state (crumple, n printed lines ...), read by PROPS
  const skin = o.skin ?? SKIN.warm, kid = !!o.kid;
  const TW = kid ? 52 : 60, TH = kid ? 120 : 160, LL = kid ? 140 : 200, HR = kid ? 90 : 92;
  const hip = pose === "sit" ? 0 : -LL, top = hip - TH, hcy = top - HR - 6, hcx = 0;
  const b = { cx: 0, x0: -TW, x1: TW, y0: top, y1: hip, w: 2 * TW, h: TH };
  const pants = o.pants ?? "#3b3f52", limb = 13 * weight;
  // legs: pant-coloured with ink edge, rounded shoes
  for (const s of [-1, 1]) {
    const ph = opts.walk == null ? 0 : Math.sin(2 * Math.PI * (opts.walk + (s > 0 ? 0.5 : 0))), up = Math.max(0, ph) * 30, sw = ph * 10;
    const hx = s * 26, fx = pose === "sit" ? s * 40 : hx + sw, fy = pose === "sit" ? LL * 0.62 : -4 - up;
    const pts = pose === "sit" ? [[hx, hip - 8], [s * 44, hip + 14], [fx, fy]] : [[hx, hip - 8], [hx + s * 4 + sw * 0.5, hip + LL * 0.5 - up * 0.3], [fx, fy]];
    line(g, qc(...pts, 10), limb * 2 + 6, INK); line(g, qc(...pts, 10), limb * 2, pants);
    P(g, sup(fx + s * 10, fy + 2, 24 * weight, 11 * weight, 2.4, 2)); fillLine(g, o.shoes ?? "#3a2a22", 4);
  }
  // arms: skin limbs with ink edge, mitten hands with a thumb
  const ARM = armSet(TW, top, hcy);
  const front = new Set(["hold", "chin", "mouth", "cross", "carry", "rip", "lift"]);
  const armPts = (s, p) => { if (p && typeof p === "object") { const A = (ARM[p.a] ?? ARM.hang)(s), B = (ARM[p.b] ?? ARM.hang)(s); return A.map((q, i) => [q[0] + (B[i][0] - q[0]) * p.t, q[1] + (B[i][1] - q[1]) * p.t]); } return (ARM[p] ?? ARM.hang)(s); };
  const pname = (p) => (p && typeof p === "object" ? (p.t < 0.5 ? p.a : p.b) : p);
  const drawArm = (s, p0, prop) => {
    const [a, k, h] = armPts(s, p0), p = pname(p0), pts = qc(a, k, h, 10);
    line(g, pts, limb + 6, INK); line(g, pts.slice(0, 5), limb, mulc(o.top ?? "#4f7fb8", 1)); line(g, pts.slice(4), limb, skin);
    if (prop && PROPS[prop]) PROPS[prop](g, h[0], h[1]);
    ell(g, h[0], h[1], 13 * weight, 13 * weight, skin, 4);
    if (p === "point") { line(g, [[h[0], h[1]], [h[0] + s * 24, h[1] - 3]], 12, INK); line(g, [[h[0], h[1]], [h[0] + s * 24, h[1] - 3]], 7, skin); }
    if (p === "thumb") { line(g, [[h[0], h[1]], [h[0] + s * 3, h[1] - 24]], 12, INK); line(g, [[h[0], h[1]], [h[0] + s * 3, h[1] - 24]], 7, skin); }
    if (p === "offer") { line(g, [[h[0] - s * 6, h[1] + 12], [h[0] + s * 22, h[1] + 12]], 11, INK); line(g, [[h[0] - s * 6, h[1] + 12], [h[0] + s * 22, h[1] + 12]], 6, skin); }   // open palm, thumb side up
    if (p === "shake" || p === "shakeUp") { line(g, [[h[0], h[1]], [h[0] + s * 22, h[1] - 4]], 12, INK); line(g, [[h[0], h[1]], [h[0] + s * 22, h[1] - 4]], 7, skin); }   // hand reaches out flat
  };
  [[-1, L, propL], [1, R, propR]].forEach(([s, p, pr]) => { if (!front.has(pname(p))) drawArm(s, p, pr); });
  // torso: short rounded trapezoid, wider at the hips; neck
  ell(g, 0, top - 4, 18, 16, skin, 4);
  const torso = [[-TW * 0.82, top], [TW * 0.82, top], ...qc([TW * 0.82, top], [TW * 1.12, top + TH * 0.6], [TW, hip]), [-TW, hip], ...qc([-TW, hip], [-TW * 1.12, top + TH * 0.6], [-TW * 0.82, top])];
  clip(g, torso, () => { (OUTFIT[o.outfit ?? "tee"])(g, b, o); g.fillStyle = "rgba(20,10,30,0.14)"; g.fillRect(TW * 0.35, top - 10, TW, TH + 20); });
  P(g, torso); fillLine(g, null, 5.5);
  [[-1, L, propL], [1, R, propR]].forEach(([s, p, pr]) => { if (front.has(pname(p))) drawArm(s, p, pr); });
  // head: soft egg, taller than wide; ears
  g.save(); if (headTilt) { g.translate(hcx, hcy + 80); g.rotate(headTilt * D2R); g.translate(-hcx, -(hcy + 80)); }
  for (const s of [-1, 1]) { ell(g, hcx + s * 80, hcy + 8, 14, 20, skin, 4); ell(g, hcx + s * 80, hcy + 8, 5, 9, mulc(skin, 0.8), 0); }
  const hp = sup(hcx, hcy, 80, HR, 2.1, 2.6, 80);
  cel(g, hp, hcx, hcy, 90, skin); P(g, hp); fillLine(g, null, 5.5);
  face(g, hcx, hcy, expr, look, skin, { blink: opts.blink, talk: opts.talk, moustache: o.moustache, beard: o.beard, browCol: o.browCol, specs: o.specs });
  const hk = o.hat ?? (o.hair === "none" ? null : "short");
  if (hk && HATS[hk]) HATS[hk](g, hcx, hcy, o);
  g.restore();
  // one orange accent per character (brand), unless the outfit already carries it
  if (o.accent) { ell(g, -TW * 0.45, top + 30, 8, 8, ORANGE, 3); }
};

// ---------- added 2026-12-03 for "The story of tax" (additive; the kit look is unchanged) ----------
// Hand position of one arm in character units (origin between the feet, up is negative y), same arithmetic as body().
// side: -1 left (screen left), +1 right. Pose may be a name or {a,b,t}. Used to pin real 3D props to a hand.
export const handAt = (o, opts, side) => {
  const kid = !!o.kid, TW = kid ? 52 : 60, TH = kid ? 120 : 160, LL = kid ? 140 : 200, HR = kid ? 90 : 92;
  const top = -LL - TH, hcy = top - HR - 6, s = side, ARM = armSet(TW, top, hcy);
  const p = s < 0 ? (opts.L ?? "hang") : (opts.R ?? "hang"), end = (n) => (ARM[n] ?? ARM.hang)(s)[2];
  if (p && typeof p === "object") { const A = end(p.a), B = end(p.b); return [A[0] + (B[0] - A[0]) * p.t, A[1] + (B[1] - A[1]) * p.t]; }
  return end(p);
};
export const headOf = (o) => { const kid = !!o.kid, TH = kid ? 120 : 160, LL = kid ? 140 : 200, HR = kid ? 90 : 92; return { cy: -LL - TH - HR - 6, rx: 80, ry: HR }; };
// drawing helpers for characters/animals.js and the project's extras
export const DRAW = { INK, ORANGE, mulc, P, fillLine, ell, line, qc, sup, clip, cel };

// new hand props. g._ps carries state: poem {crumple 0..1}, longReceipt {n lines, len}
const wob = (k, i) => Math.sin(i * 12.9898 + k * 78.233) * 0.5;
PROPS.poem = (g, x, y) => {
  const c = (g._ps && g._ps.crumple) || 0;
  if (c < 0.5) {
    const w = 30 - c * 20, h = 42 - c * 40, sk = c * 14;
    P(g, [[x - w, y - 30 - h], [x + w - sk, y - 30 - h + sk * 0.4], [x + w, y - 26], [x - w + sk, y - 22]]); fillLine(g, "#f6efd8", 3.5);
    for (let i = 0; i < 5; i++) { const yy = y - 30 - h + 10 + i * (h / 5.4); line(g, [[x - w * 0.7, yy], [x - w * 0.1 + wob(2, i) * 8, yy + 2], [x + w * 0.6 - (i % 2) * 14, yy - 1]], 2.2, "#7a5a3a"); }
  } else {
    const r = 20 + (1 - c) * 12, pts = []; for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, rr = r * (0.82 + 0.3 * Math.abs(wob(5, i))); pts.push([x + Math.cos(a) * rr, y - 24 + Math.sin(a) * rr]); }
    P(g, pts); fillLine(g, "#efe6c8", 3.5); line(g, [[x - 10, y - 30], [x + 2, y - 22], [x + 12, y - 30]], 2, "#9a8a6a"); line(g, [[x - 6, y - 14], [x + 8, y - 20]], 2, "#9a8a6a");
  }
};
PROPS.loveLetter = (g, x, y) => {
  P(g, [[x - 30, y - 56], [x + 30, y - 56], [x + 30, y - 18], [x - 30, y - 18]]); fillLine(g, "#f4a6c0", 3.5);
  P(g, [[x - 30, y - 56], [x, y - 32], [x + 30, y - 56]]); fillLine(g, "#ee86a8", 3.5);
  ell(g, x, y - 34, 7, 7, "#c62a4a", 2.5);
};
// (PROPS.longReceipt, with its torn and taped states, is defined further down)

// ---------- added 2026-12-03 (engine pass): hats, outfit and hand props shared by several chapters ----------
// hat with a face opening: outer path + an oval hole (evenodd) so the face stays visible under cloth hoods and scarves
const clothWithHole = (g, outer, hole, fill, lw = 4.5) => { g.beginPath(); outer.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.moveTo(hole[0] + hole[2], hole[1]); g.ellipse(hole[0], hole[1], hole[2], hole[3], 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill("evenodd"); g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); };
// hood (medieval townsfolk): cloth cowl round the head down to the shoulders, a short point at the crown. o.hatCol = cloth colour
HATS.hood = (g, cx, cy, o) => {
  const c = o.hatCol ?? "#7a5a8a";
  const outer = [...qc([cx - 96, cy + 72], [cx - 114, cy - 80], [cx - 30, cy - 128], 10), ...qc([cx - 30, cy - 128], [cx + 10, cy - 140], [cx + 62, cy - 172], 8), ...qc([cx + 62, cy - 172], [cx + 106, cy - 120], [cx + 102, cy - 20], 8), ...qc([cx + 102, cy - 20], [cx + 106, cy + 40], [cx + 94, cy + 72], 6), ...qc([cx + 94, cy + 72], [cx, cy + 90], [cx - 96, cy + 72], 8)];
  clothWithHole(g, outer, [cx, cy + 8, 70, 80], c);
  line(g, qc([cx - 96, cy + 60], [cx, cy + 82], [cx + 94, cy + 60], 8), 3, mulc(c, 0.72));   // hem fold
};
// morion (Spanish-era guard): steel dome, tall comb along the top, boat brim lifted at front and back. o.hatCol = steel
HATS.morion = (g, cx, cy, o) => {
  const c = o.hatCol ?? "#9aa1a8";
  P(g, [...qc([cx - 88, cy - 62], [cx - 98, cy - 150], [cx, cy - 148], 8), ...qc([cx, cy - 148], [cx + 98, cy - 150], [cx + 88, cy - 62], 8)]); fillLine(g, c, 4.5);
  P(g, [[cx - 16, cy - 142], ...qc([cx - 16, cy - 142], [cx - 14, cy - 188], [cx + 4, cy - 200], 6), ...qc([cx + 4, cy - 200], [cx + 18, cy - 186], [cx + 16, cy - 142], 6)]); fillLine(g, mulc(c, 1.2), 4);   // the comb (a fin along the crown)
  P(g, [...qc([cx - 112, cy - 92], [cx - 80, cy - 48], [cx, cy - 52], 8), ...qc([cx, cy - 52], [cx + 80, cy - 48], [cx + 112, cy - 92], 8), ...qc([cx + 112, cy - 92], [cx + 80, cy - 70], [cx, cy - 72], 8), ...qc([cx, cy - 72], [cx - 80, cy - 70], [cx - 112, cy - 92], 8)]); fillLine(g, mulc(c, 0.9), 4.5);
  for (const dx of [-52, 0, 52]) ell(g, cx + dx, cy - 63, 4.5, 4.5, "#e0c060", 2.5);   // studs
};
// kerchief (women at windows, market women): a scarf over the hair, knot at the side. o.hatCol = cloth colour
HATS.kerchief = (g, cx, cy, o) => {
  const c = o.hatCol ?? "#c98a5a";
  const outer = [...qc([cx - 90, cy + 34], [cx - 108, cy - 126], [cx, cy - 130], 10), ...qc([cx, cy - 130], [cx + 108, cy - 126], [cx + 90, cy + 34], 10), ...qc([cx + 90, cy + 34], [cx, cy + 62], [cx - 90, cy + 34], 8)];
  clothWithHole(g, outer, [cx, cy + 6, 66, 78], c);
  for (let i = 0; i < 9; i++) { const a = (200 + i * 17) * D2R; ell(g, cx + Math.cos(a) * 86, cy - 26 + Math.sin(a) * 100, 4, 4, mulc(c, 1.25), 0); }
  P(g, [[cx + 74, cy + 52], [cx + 118, cy + 40], [cx + 112, cy + 72]]); fillLine(g, c, 3.5); P(g, [[cx + 74, cy + 52], [cx + 104, cy + 84], [cx + 84, cy + 88]]); fillLine(g, mulc(c, 0.88), 3.5); ell(g, cx + 76, cy + 52, 8, 8, mulc(c, 0.8), 3);   // knot and tails
};
// veil (mantilla over short hair, falls to the shoulders): o.hatCol = veil colour (default white lace), hair from o.hair
HATS.veil = (g, cx, cy, o) => {
  HATS.short(g, cx, cy, o); const c = o.hatCol ?? "#f2efe8";
  const outer = [...qc([cx - 108, cy + 106], [cx - 118, cy - 100], [cx, cy - 130], 10), ...qc([cx, cy - 130], [cx + 118, cy - 100], [cx + 108, cy + 106], 10)];
  for (let i = 0; i <= 8; i++) { const x = cx + 108 - i * 27; outer.push([x, cy + 106 + (i % 2 ? 12 : 0)]); }   // scalloped lace edge
  g.beginPath(); outer.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.moveTo(cx + 70, cy + 8); g.ellipse(cx, cy + 8, 70, 80, 0, 0, Math.PI * 2); g.fillStyle = "rgba(246,243,236,0.72)"; g.fill("evenodd"); g.lineWidth = 3.5; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke();
  for (let i = 0; i < 6; i++) ell(g, cx - 96 + i * 4, cy + 20 + i * 14, 5, 5, c, 0), ell(g, cx + 96 - i * 4, cy + 20 + i * 14, 5, 5, c, 0);
};
// nurse cap: small white folded cap on the hair, one coloured band (o.hatCol, default teal)
HATS.nurseCap = (g, cx, cy, o) => {
  HATS.short(g, cx, cy, o);
  P(g, [[cx - 66, cy - 90], ...qc([cx - 66, cy - 90], [cx - 62, cy - 140], [cx - 40, cy - 138], 6), ...qc([cx - 40, cy - 138], [cx, cy - 146], [cx + 40, cy - 138], 6), ...qc([cx + 40, cy - 138], [cx + 62, cy - 140], [cx + 66, cy - 90], 6), ...qc([cx + 66, cy - 90], [cx, cy - 76], [cx - 66, cy - 90], 8)]); fillLine(g, "#fbfbf8", 4.5);
  line(g, qc([cx - 66, cy - 92], [cx, cy - 78], [cx + 66, cy - 92], 8), 9, o.hatCol ?? "#2f8f7a"); line(g, [[cx - 26, cy - 136], [cx - 20, cy - 98]], 2.5, "#c9c9c4"); line(g, [[cx + 26, cy - 136], [cx + 20, cy - 98]], 2.5, "#c9c9c4");
};
// nurse tunic: white, V neck, coloured hem band and a chest pocket
OUTFIT.nurse = (g, b, o) => {
  g.fillStyle = o.top ?? "#f6f8f8"; g.fillRect(b.x0 - 20, b.y0 - 20, b.w + 40, b.h + 40); g.fillStyle = o.trim ?? "#2f8f7a"; g.fillRect(b.x0 - 20, b.y1 - 26, b.w + 40, 12);
  P(g, [[b.cx - 22, b.y0 - 8], [b.cx + 22, b.y0 - 8], [b.cx, b.y0 + 38]]); fillLine(g, mulc(o.skin ?? "#d39a6a", 1), 3);
  P(g, [[b.x0 + 14, b.y0 + 52], [b.x0 + 44, b.y0 + 52], [b.x0 + 44, b.y0 + 80], [b.x0 + 14, b.y0 + 80]]); fillLine(g, "#eef2f2", 3);
};

// hand props shared by chapters
PROPS.block = (g, x, y) => { P(g, [[x - 56, y - 36], [x + 56, y - 36], [x + 60, y + 34], [x - 60, y + 34]]); fillLine(g, "#a8a190", 4.5); P(g, [[x - 56, y - 36], [x - 38, y - 52], [x + 76, y - 52], [x + 56, y - 36]]); fillLine(g, "#c4bda8", 4); line(g, [[x - 30, y - 6], [x + 12, y - 10]], 3, "#7a7464"); line(g, [[x + 14, y + 14], [x + 44, y + 8]], 3, "#7a7464"); };   // heavy stone block (pair with arm pose "lift")
PROPS.carrySack = (g, x, y) => { const cx = x - 20, cy = y - 34; P(g, [...qc([cx - 30, cy - 52], [cx - 84, cy - 4], [cx - 52, cy + 44], 8), ...qc([cx - 52, cy + 44], [cx, cy + 62], [cx + 52, cy + 44], 8), ...qc([cx + 52, cy + 44], [cx + 84, cy - 4], [cx + 30, cy - 52], 8)]); fillLine(g, "#cdb48a", 4.5); line(g, [[cx - 30, cy - 52], [cx + 30, cy - 52]], 7, "#7a5a34"); line(g, [[cx - 40, cy - 6], [cx + 20, cy + 20]], 2.5, "#a8905e"); };   // two-hand sack, centred between the hands (put it on the R hand; arm pose "carry" on both)
// the long receipt: g._ps = { n: printed lines, len: 0..1 unrolled, torn: 0..1 tear opening, taped: true once taped back together }
PROPS.longReceipt = (g, x, y) => {
  const n = (g._ps && g._ps.n) ?? 1, len = (g._ps && g._ps.len) ?? 1, torn = (g._ps && g._ps.torn) ?? 0, taped = !!(g._ps && g._ps.taped), H = 36 + len * 150;
  const strip = (y0, y1, ox = 0, oy = 0, rot = 0, jag = null) => {
    g.save(); g.translate(x + ox, y + oy); g.rotate(rot); g.translate(-x, -y);
    const L = [[x - 26, y0], [x + 26, y0]], R = jag ? [] : [[x + 26, y1], [x + 18, y1 + 6], [x + 9, y1], [x, y1 + 6], [x - 9, y1], [x - 18, y1 + 6], [x - 26, y1]];
    P(g, [...L, ...(jag ? jag : R)]); fillLine(g, "#ffffff", 3.5); g.restore();
  };
  if (!torn && !taped) {
    strip(y - 40, y - 40 + H);
    for (let i = 0; i < 2 + n * 2; i++) line(g, [[x - 17, y - 28 + i * 10], [x + (i % 3 ? 4 : 17), y - 28 + i * 10]], 2.2, i < 2 ? ORANGE : "#6a6a7a");
    return;
  }
  const ty = y - 40 + Math.max(60, H * 0.55), gap = taped ? 0.2 : torn;
  const jagTop = [], jagBot = []; for (let i = 0; i <= 6; i++) { const xx = x + 26 - i * (52 / 6), yy = ty + (i % 2 ? 7 : -5); jagTop.push([xx, yy]); jagBot.push([x - 26 + i * (52 / 6), yy]); }
  strip(y - 40, ty, 0, 0, taped ? -0.03 : -0.05 * gap, jagTop);
  for (let i = 0; i < 2 + n * 2; i++) { const yy = y - 28 + i * 10; if (yy < ty - 8) line(g, [[x - 17, yy], [x + (i % 3 ? 4 : 17), yy]], 2.2, i < 2 ? ORANGE : "#6a6a7a"); }
  g.save(); g.translate(x + gap * 16, y + ty - y + 2 + gap * 14); g.rotate(taped ? 0.09 : 0.2 * gap); g.translate(-x, -(ty + 2));
  P(g, [...jagBot.map(([a, b]) => [a, b]), [x + 26, ty + 34 + len * 70], [x - 26, ty + 34 + len * 70]]); fillLine(g, "#ffffff", 3.5);
  for (let i = 0; i < 4; i++) line(g, [[x - 17, ty + 14 + i * 10], [x + (i % 2 ? 6 : 17), ty + 14 + i * 10]], 2.2, "#6a6a7a"); g.restore();
  if (taped) { g.save(); g.translate(x + 2, ty + 6); g.rotate(-0.12); P(g, [[-34, -9], [34, -9], [34, 9], [-34, 9]]); fillLine(g, "rgba(236,214,150,0.92)", 3); g.restore(); }
};
export const SIT_LIFT = () => 0;
export const tatay = (g, o, opts = {}) => { const q = opts.squash || 0; if (!q) return body(g, o, opts); g.save(); g.scale(1 + q, 1 - q); body(g, o, opts); g.restore(); };
export const rick = tatay; // engine compatibility only; the look is ours
export { OUTFIT, PROPS, HATS, FACES };
