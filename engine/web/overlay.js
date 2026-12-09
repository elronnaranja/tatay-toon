// Screen-space overlay layer for "Black and white": every card, stamp, bubble, tag and the fairness line is drawn at FIXED PIXELS on the
// 1080x1920 frame (anchored over a world point when it belongs to a tile or prop), so text sizes hold in wide shots.
// Used by web/main.js (drawn after the 3D picture and the depth of field) and by preflight/preflight.html (1:1 asset sheet).
//
// item = { id, kind, ...params, at:[x,y] (screen px centre)  |  world:[x,y,z], off:[dx,dy]  (projected through proj(world)->[x,y]),
//          rot (deg), p (0..1 pop-in progress, default 1), a (alpha, default 1), z (draw order) }
// kinds: text card fair stamp bubble tag eq dot5 strike heart magnifier chalk split
// Every text is Poppins Bold (the only weight the page loads). Colours: off-white, greys, grey-browns, dark grey; no hue anywhere.
export const PAPER = '#EDEDEA', INK = '#2A2A2C', MID = '#8C8A86', LIGHT = '#D8D5CF', EDGE = '#1c1c1e';
export const FONT = '"Poppins","Segoe UI",sans-serif';
export const MIN_PX = 40, W_ = 1080, H_ = 1920;

const mc = document.createElement('canvas').getContext('2d');
const setFont = (g, px) => { g.font = `700 ${px}px ${FONT}`; };
const mw = (g, t, px) => { setFont(g, px); return g.measureText(t).width; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const back = (t) => { t = Math.max(0, Math.min(1, t)) - 1; return t * t * (2.2 * t + 1.2) + 1; };

/** a line that holds exactly one word while other lines hold more (the "lone word" rule). A 1-line or all-single-word text is fine. */
export const loneWord = (lines) => lines.length > 1 && lines.some((l) => !/\s/.test(l.trim())) && lines.some((l) => /\s/.test(l.trim()));

/** fit text: largest px <= size (not below MIN_PX unless allowed) such that the widest line is <= maxW. returns px */
function fitPx(lines, size, maxW, min = MIN_PX) { let px = size; while (px > min && Math.max(...lines.map((l) => mw(mc, l, px))) > maxW) px -= 1; return px; }

/** one line if it fits maxW at px, else two balanced lines (split at the space that makes the widths closest; never a lone first/last word when 3+ words) */
export function autoLines(text, px, maxW) {
  if (mw(mc, text, px) <= maxW) return [text];
  const w = text.split(' '); let best = null;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '); if (w.length >= 3 && (i === 1 || i === w.length - 1) && w.length > 3) continue; const d = Math.abs(mw(mc, a, px) - mw(mc, b, px)); if (!best || d < best.d) best = { d, l: [a, b] }; }
  return best.l;
}
// ------------------------------------------------------------------ icons (hand drawn, ink + paper only)
const ICON = {
  x(g, x, y, s) {        // 2026-12-04 Elron: CRITICIZE WHAT IS WRONG gets an X (ink on paper)
    g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.lineCap = 'round'; g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 5;
    g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fill(); g.stroke(); g.lineWidth = 12; g.beginPath(); g.moveTo(-20, -20); g.lineTo(20, 20); g.moveTo(20, -20); g.lineTo(-20, 20); g.stroke(); g.restore(); },
  check(g, x, y, s) {    // 2026-12-04 Elron: APPLAUD WHAT IS RIGHT gets a check
    g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = PAPER; g.lineWidth = 5;
    g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fill(); g.stroke(); g.lineWidth = 12; g.beginPath(); g.moveTo(-22, 2); g.lineTo(-6, 18); g.lineTo(24, -18); g.stroke(); g.restore(); },
  hand(g, x, y, s) {     // pointing hand, finger to the right
    g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = PAPER;
    rr(g, -42, -14, 58, 44, 14); g.fill(); g.stroke();                       // palm
    rr(g, 8, -26, 52, 16, 8); g.fill(); g.stroke();                          // index finger
    for (let i = 0; i < 3; i++) { rr(g, -30 + i * 14, -30 + i * 2 + 4, 14, 24, 7); g.fill(); g.stroke(); }
    rr(g, -48, 8, 22, 30, 10); g.fill(); g.stroke();                         // thumb
    g.restore();
  },
  clap(g, x, y, s) {     // two hands meeting, motion lines at the sides
    g.save(); g.translate(x, y + 6); g.scale(s / 100, s / 100); g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.fillStyle = PAPER;
    for (const k of [-1, 1]) { g.save(); g.translate(k * 13, 4); g.rotate(k * 0.35); rr(g, -17, -38, 34, 66, 15); g.fill(); g.stroke(); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-9 + i * 9, -32); g.lineTo(-9 + i * 9, -14); g.stroke(); } g.restore(); }
    for (const k of [-1, 1]) for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(k * 42, -22 + i * 22); g.lineTo(k * 56, -30 + i * 30); g.stroke(); }
    g.restore();
  },
  magnifier(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.lineWidth = 8; g.lineCap = 'round'; g.strokeStyle = INK;
    g.beginPath(); g.moveTo(22, 22); g.lineTo(54, 54); g.lineWidth = 13; g.stroke();
    g.beginPath(); g.arc(-6, -6, 34, 0, 7); g.fillStyle = 'rgba(237,237,234,.55)'; g.fill(); g.lineWidth = 8; g.stroke();
    g.beginPath(); g.arc(-6, -6, 22, 3.6, 4.7); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke();
    g.restore();
  },
  heart(g, x, y, s, col = INK) {   // hand-drawn line heart (two passes, slightly off)
    g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col;
    for (let k = 0; k < 2; k++) { g.lineWidth = k ? 4 : 7; g.beginPath(); const o = k * 2.2; g.moveTo(o, 40 + o);
      g.bezierCurveTo(-60 + o, 8, -48 + o, -42, -14 + o, -34); g.bezierCurveTo(-4 + o, -30, 2 + o, -22, 0 + o, -16);
      g.bezierCurveTo(4 + o, -24, 14 + o, -34, 28 + o, -34); g.bezierCurveTo(60 + o, -38, 62 + o, 8, 2 + o, 40 + o); g.stroke(); }
    g.restore();
  },
};

// ------------------------------------------------------------------ chalk (text twice, slightly off, plus paper-coloured speckles: chalk dust gaps)
function chalkText(g, t, x, y, px, seed, col = INK, paper = PAPER) {
  setFont(g, px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col;
  g.globalAlpha = 0.5; g.fillText(t, x + 1.4, y + 1.2); g.globalAlpha = 0.95; g.fillText(t, x, y); g.globalAlpha = 1;
  const w = mw(g, t, px), r = rng(seed + hash(t)); g.fillStyle = paper;
  for (let i = 0; i < Math.round(w * px / 420); i++) { g.globalAlpha = 0.45 + r() * 0.45; g.fillRect(x - w / 2 + r() * w, y - px * 0.36 + r() * px * 0.72, 1 + r() * 1.4, 1 + r() * 1.2); }
  g.globalAlpha = 1;
}

// ------------------------------------------------------------------ builders: each returns {w, h, px, paint(g)} with the item's top-left at (0,0)
function textBlock(g, lines, px, o = {}) {
  const lh = Math.round(px * (o.lh ?? 1.22)), iconW = o.icon ? (o.iconW ?? Math.round(px * 2.2)) : 0, gap = o.icon ? 28 : 0, pad = o.pad ?? Math.round(px * 0.45);
  const tw = Math.max(...lines.map((l) => mw(g, l, px))), w = Math.ceil(tw + iconW + gap + pad * 2), h = Math.max(Math.ceil(lines.length * lh + pad * 1.6), o.icon ? Math.ceil(iconW * 0.95) : 0);
  return { w, h, px, lh, pad, iconW, gap, tw, paint(g2, ox = 0, oy = 0, col = o.ink ?? INK) {
    g2.fillStyle = col; setFont(g2, px); g2.textAlign = 'center'; g2.textBaseline = 'middle';
    const cx = ox + pad + iconW + gap + tw / 2, y0 = oy + h / 2 - (lines.length - 1) * lh / 2 + px * 0.04;
    lines.forEach((l, i) => g2.fillText(l, cx, y0 + i * lh));
    if (o.icon) ICON[o.icon](g2, ox + pad + iconW / 2, oy + h / 2, iconW * 0.9);
  } };
}
const cardBack = (g, w, h, o = {}) => {
  const fill = o.fill ?? PAPER, ink = o.border ?? INK, r = o.r ?? 16;
  g.save(); g.shadowColor = 'rgba(20,20,22,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 6; rr(g, 0, 0, w, h, r); g.fillStyle = fill; g.fill(); g.restore();
  rr(g, 0, 0, w, h, r); g.lineWidth = o.bw ?? 6; g.strokeStyle = ink; g.stroke();
};

const BUILD = {
  /** plain text (wall text, board title): no card */
  text(g, it) {
    const lines = it.lines, px = it.fit === false ? it.px : fitPx(lines, it.px, it.maxW ?? 1000), b = textBlock(g, lines, px, { pad: 8, ink: it.ink ?? INK });
    return { ...b, paint(g2) { if (it.shadow) { g2.save(); g2.shadowColor = it.shadow; g2.shadowBlur = 10; b.paint(g2); g2.restore(); } else b.paint(g2); } };
  },
  card(g, it) {
    const inner = (it.maxW ?? 1000) - Math.round(it.px * 0.9) - (it.icon ? Math.round(it.px * 2.2) + 28 : 0);
    const lines = it.lines || (it.lines = autoLines(it.text, it.px, inner)), px = fitPx(lines, it.px, (it.maxW ?? 1000) - Math.round(it.px * 0.9) - (it.icon ? Math.round(it.px * 2.2) + 28 : 0)), b = textBlock(g, lines, px, { icon: it.icon, ink: it.ink });
    const dark = it.dark;
    return { ...b, paint(g2) { cardBack(g2, b.w, b.h, { fill: dark ? INK : PAPER, border: dark ? PAPER : INK }); b.paint(g2, 0, 0, dark ? PAPER : INK); } };
  },
  /** the fairness line: two lines at 40+ px on a soft off-white plate, top band y 220-330 */
  fair(g, it) {
    const lines = it.lines ?? ['Labels people throw.', 'Not a verdict on any leader or policy.'], px = fitPx(lines, it.px ?? 40, 980), b = textBlock(g, lines, px, { pad: 9, lh: 1.15 });
    return { ...b, paint(g2) { g2.save(); rr(g2, 0, 0, b.w, b.h, 14); g2.fillStyle = 'rgba(237,237,234,.9)'; g2.fill(); g2.restore(); b.paint(g2); } };
  },
  /** stamp, style 1 (every stamp in the film): thick-edged paper plate, ink text, a few degrees off level. params: lines, quoted */
  stamp(g, it) {
    const lines = it.lines, px = it.px ?? 96, b = textBlock(g, lines, px, { pad: 30, lh: 1.12 }), tagH = it.quoted ? 56 : 0;
    return { ...b, h: b.h + tagH, tagH, paint(g2) {
      g2.save(); g2.shadowColor = 'rgba(20,20,22,.4)'; g2.shadowBlur = 12; g2.shadowOffsetY = 6; rr(g2, 0, 0, b.w, b.h, 10); g2.fillStyle = '#D9D6D0'; g2.fill(); g2.restore();
      rr(g2, 0, 0, b.w, b.h, 10); g2.lineWidth = 9; g2.strokeStyle = INK; g2.stroke(); rr(g2, 11, 11, b.w - 22, b.h - 22, 5); g2.lineWidth = 3; g2.stroke();
      b.paint(g2);
      if (it.quoted) { const t = tagPaint(g2, 'QUOTED', 40, b.w - 12, b.h - 6, 'right'); }
    } };
  },
  /** speech bubble with a tail toward (tail:[dx,dy] from the bubble centre, px). lines may be [] (empty bubble: size w,h) */
  bubble(g, it) {
    const lines = it.lines || [], px = it.px ?? 80, b = lines.length ? textBlock(g, lines, px, { pad: 26, lh: 1.1 }) : { w: it.w ?? 250, h: it.h ?? 170, px, lh: 0, paint() {} };
    const tail = it.tail ?? [-b.w * 0.2, b.h * 0.8], tipExtra = Math.max(0, b.h / 2 + tail[1] - b.h), tagH = Math.max(tipExtra, it.quoted ? 52 : 0);
    return { ...b, h: b.h + tagH, tagH, tailY: tail[1], paint(g2) {
      g2.save(); g2.shadowColor = 'rgba(20,20,22,.35)'; g2.shadowBlur = 12; g2.shadowOffsetY = 5;
      g2.beginPath(); const tx = b.w / 2 + tail[0], ty = b.h / 2 + tail[1]; const bx = Math.max(40, Math.min(b.w - 40, tx));
      rr(g2, 0, 0, b.w, b.h, Math.min(46, b.h / 2)); g2.fillStyle = '#F6F5F2'; g2.fill();
      g2.beginPath(); g2.moveTo(bx - 28, b.h - 6); g2.lineTo(tx, ty); g2.lineTo(bx + 24, b.h - 6); g2.closePath(); g2.fill(); g2.restore();
      // 2026-12-04 (Elron: "Chat bubble ... weird cut on the triangle"): one clean outline for bubble + tail. Stroke both shapes
      // at double width, then fill both with paper on top: only the outer half of the line shows, so no seam where the tail meets the body.
      const R = Math.min(46, b.h / 2), tri = () => { g2.beginPath(); g2.moveTo(bx - 30, b.h - 24); g2.lineTo(tx, ty); g2.lineTo(bx + 26, b.h - 24); g2.closePath(); };
      g2.lineWidth = 12; g2.strokeStyle = INK; g2.lineJoin = 'round'; rr(g2, 0, 0, b.w, b.h, R); g2.stroke(); tri(); g2.stroke();
      g2.fillStyle = '#F6F5F2'; rr(g2, 0, 0, b.w, b.h, R); g2.fill(); tri(); g2.fill();
      b.paint(g2);
      if (it.quoted) tagPaint(g2, 'QUOTED', 40, b.w - 12, b.h - 6 + (tail[1] > b.h / 2 ? -0 : 0), 'right', true);
      if (it.strike) { const n = it.strike, r = rng(7), N = 24, pts = []; for (let k = 0; k <= N * n; k++) { const u = k / N; pts.push([14 + (b.w - 28) * u, b.h * (0.6 - 0.2 * u) + (r() - 0.5) * 7]); }
        g2.save(); g2.lineCap = 'round'; g2.lineJoin = 'round'; for (const [w, col] of [[30, '#F6F5F2'], [15, '#3A3A3D']]) { g2.strokeStyle = col; g2.lineWidth = w; g2.beginPath(); pts.forEach((q, k) => (k ? g2.lineTo(q[0], q[1]) : g2.moveTo(q[0], q[1]))); g2.stroke(); } g2.restore(); }
    } };
  },
  /** small label chip (folder tags, QUOTED, FROM GREEK) */
  tag(g, it) {
    const px = Math.max(it.px ?? 44, MIN_PX), b = textBlock(g, it.lines ?? [it.text], px, { pad: Math.round(px * 0.35) });
    return { ...b, paint(g2) { cardBack(g2, b.w, b.h, { fill: it.dark ? INK : '#F0EEEA', border: it.dark ? PAPER : INK, bw: 5, r: 12 }); b.paint(g2, 0, 0, it.dark ? PAPER : INK); } };
  },
  /** chalkboard equation card */
  eq(g, it) {
    const px = it.px ?? 120, t = it.text, w = Math.ceil(mw(g, t, px) + px * 0.9), h = Math.ceil(px * 1.55);
    return { w, h, px, paint(g2) { cardBack(g2, w, h, { r: 12, bw: 7 }); chalkText(g2, t, w / 2, h / 2 + px * 0.03, px, it.seed ?? 3); } };
  },
  /** chalk title straight on the board / wall (no card) */
  chalk(g, it) {
    const px = fitPx([it.text], it.px ?? 64, it.maxW ?? 1000), w = Math.ceil(mw(g, it.text, px) + 40), h = Math.ceil(px * 1.5);
    return { w, h, px, paint(g2) { chalkText(g2, it.text, w / 2, h / 2, px, it.seed ?? 5, it.ink ?? INK, it.paper ?? PAPER); } };
  },
  /** the dot 5 with four chalk paths drawn toward it (it.paths = 0..1 draw progress) */
  dot5(g, it) {
    const R = (it.px ?? 140) / 2, S = 520, w = S, h = S, cx = S / 2, cy = S / 2, n = it.paths ?? 1;
    const P = [[[-250, -230], [-170, -60], [-60, 20]], [[250, -230], [170, -60], [60, 20]], [[-250, 230], [-100, 190], [-40, 60]], [[250, 230], [100, 210], [40, 60]]];
    return { w, h, px: it.px ?? 140, paint(g2) {
      g2.save(); g2.translate(cx, cy); g2.lineCap = 'round'; g2.strokeStyle = INK; g2.lineWidth = 9;
      P.forEach((p, i) => { const k = Math.max(0, Math.min(1, n * 1.15 - i * 0.05)); if (k <= 0) return; g2.setLineDash([]); g2.beginPath(); const N = 28; for (let j = 0; j <= N * k; j++) { const t = j / N, x = (1 - t) * (1 - t) * p[0][0] + 2 * (1 - t) * t * p[1][0] + t * t * p[2][0], y = (1 - t) * (1 - t) * p[0][1] + 2 * (1 - t) * t * p[1][1] + t * t * p[2][1]; j ? g2.lineTo(x, y) : g2.moveTo(x, y); } g2.stroke(); });
      g2.restore();
      g2.save(); g2.shadowColor = 'rgba(20,20,22,.4)'; g2.shadowBlur = 12; g2.beginPath(); g2.arc(cx, cy, R, 0, 7); g2.fillStyle = INK; g2.fill(); g2.restore();
      g2.lineWidth = 6; g2.strokeStyle = PAPER; g2.beginPath(); g2.arc(cx, cy, R - 5, 0, 7); g2.stroke();
      setFont(g2, Math.round(R * 1.2)); g2.fillStyle = PAPER; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('5', cx, cy + R * 0.06);
    } };
  },
  heart(g, it) { const s = it.px ?? 120; return { w: s, h: s, px: s, paint(g2) { ICON.heart(g2, s / 2, s / 2, s * 0.95); } }; },
  magnifier(g, it) { const s = it.px ?? 160; return { w: s, h: s, px: s, paint(g2) { ICON.magnifier(g2, s * 0.42, s * 0.42, s * 0.95); } }; },
  /** split card: left situation | right NOT ... ; it.l / it.r = lines; it.pl / it.pr = 0..1 land progress of each half */
  split(g, it) {
    const px = it.px ?? 56, W = it.w ?? 1000, half = W / 2, pad = 22, lw = Math.max(...it.l.map((l) => mw(g, l, px))), rw = Math.max(...it.r.map((l) => mw(g, l, px)));
    const lh = Math.round(px * 1.22), n = Math.max(3, it.l.length, it.r.length), h = Math.ceil(n * lh + pad * 2 + 8), ok = Math.max(lw, rw) <= half - pad * 2;
    return { w: W, h, px, ok, paint(g2) {
      const half_ = (x0, lines, prog, notSide) => { if (prog <= 0) return; g2.save(); g2.globalAlpha = Math.min(1, prog * 3); const sc = 0.9 + 0.1 * back(prog); g2.translate(x0 + half / 2, h / 2); g2.scale(sc, sc); g2.translate(-half / 2, -h / 2);
        cardBack(g2, half - 6, h, { fill: notSide ? '#E4E1DB' : PAPER, r: 14 }); g2.fillStyle = INK; setFont(g2, px); g2.textAlign = 'center'; g2.textBaseline = 'middle';
        lines.forEach((l, i) => g2.fillText(l, (half - 6) / 2, h / 2 - (lines.length - 1) * lh / 2 + i * lh + px * 0.04)); g2.restore(); };
      half_(0, it.l, it.pl ?? 1, false); half_(half + 3, it.r, it.pr ?? 1, true);
    } };
  },
};
function tagPaint(g, text, px, x, y, align) {   // QUOTED chip hanging off a stamp/bubble corner; returns its width
  setFont(g, px); const w = Math.ceil(g.measureText(text).width + 26), h = Math.round(px * 1.35), x0 = align === 'right' ? x - w : x;
  g.save(); rr(g, x0, y - h * 0.15, w, h, 10); g.fillStyle = INK; g.fill(); g.fillStyle = PAPER; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x0 + w / 2, y - h * 0.15 + h / 2 + px * 0.04); g.restore(); return w;
}

/** lay out an item: -> {rect:{x0,y0,x1,y1}, cx, cy, w, h, px, build}  (rect = axis-aligned bounds after rotation and pop scale 1) */
export function layout(item, proj) {
  const fn = BUILD[item.kind]; if (!fn) throw new Error('overlay kind ' + item.kind);
  const b = fn(mc, item);
  let cx, cy;
  if (item.at) [cx, cy] = item.at; else { const q = proj(item.world); cx = q[0] + (item.off?.[0] ?? 0); cy = q[1] + (item.off?.[1] ?? 0); }
  const rot = (item.rot ?? 0) * Math.PI / 180, c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot));
  const hw = (b.w * c + b.h * s) / 2, hh = (b.w * s + b.h * c) / 2;
  if (item.clamp !== false && item.world) cx = Math.max(24 + hw, Math.min(W_ - 24 - hw, cx));   // world-anchored items slide sideways to stay whole in the frame (set clamp:false to forbid)
  return { item, b, cx, cy, w: b.w, h: b.h, px: b.px, rot, rect: { x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh } };
}
export function drawLaid(g, L) {
  const it = L.item, p = it.p ?? 1; if (p <= 0 || (it.a ?? 1) <= 0) return;
  const sc = it.kind === 'dot5' || it.kind === 'chalk' || it.kind === 'text' ? 1 : (0.82 + 0.18 * back(p));
  g.save(); g.globalAlpha = (it.a ?? 1) * Math.min(1, p * 4); g.translate(L.cx, L.cy); g.rotate(L.rot); g.scale(sc, sc); g.translate(-L.w / 2, -L.h / 2);
  L.b.paint(g); g.restore();
}
/** all items of one frame: laid out, sorted by z, ready to draw and to feed the caption planner */
export const layoutAll = (items, proj) => items.map((it) => layout(it, proj)).sort((a, b) => (a.item.z ?? 0) - (b.item.z ?? 0));

/** lint one frame's items: text under MIN_PX, outside the frame, lone words. -> array of strings */
export function lintItems(laid) {
  const out = [];
  for (const L of laid) {
    const it = L.item, vis = (it.p ?? 1) >= 0.99 && (it.a ?? 1) > 0.5; if (!vis) continue;
    if (['text', 'card', 'fair', 'stamp', 'bubble', 'tag', 'eq', 'chalk', 'split'].includes(it.kind) && L.px < MIN_PX && !(it.kind === 'bubble' && !(it.lines || []).length)) out.push(`${it.id}: text ${L.px} px (< ${MIN_PX})`);
    if (L.rect.x0 < 0 || L.rect.x1 > W_ || L.rect.y0 < 0 || L.rect.y1 > H_) out.push(`${it.id}: leaves the frame (${Math.round(L.rect.x0)}..${Math.round(L.rect.x1)}, ${Math.round(L.rect.y0)}..${Math.round(L.rect.y1)})`);
    const ls = it.lines || [...(it.l || []), ...(it.r || [])]; if (loneWord(it.lines || [])) out.push(`${it.id}: a line holds one word alone`);
    if (L.b.ok === false) out.push(`${it.id}: a split-card half is wider than its half`);
  }
  return out;
}
