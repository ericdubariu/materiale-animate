'use strict';
/* Kit de desen pentru „Gardă în haos”: contur gros alb pe negru, culori pure (aceeași temă ca deck-urile). */
const W = 1920, H = 1080, FPS = 30;
// browsere mai vechi (iOS sub 16) nu au roundRect: îl adăugăm aici, o dată
(function () {
  function rr(x, y, w, h, r) {
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    r = Math.max(0, Math.min(typeof r === 'number' ? r : (Array.isArray(r) ? r[0] : 0) || 0, w / 2, h / 2));
    this.moveTo(x + r, y); this.lineTo(x + w - r, y); this.arcTo(x + w, y, x + w, y + r, r); this.lineTo(x + w, y + h - r); this.arcTo(x + w, y + h, x + w - r, y + h, r);
    this.lineTo(x + r, y + h); this.arcTo(x, y + h, x, y + h - r, r); this.lineTo(x, y + r); this.arcTo(x, y, x + r, y, r); this.closePath();
  }
  if (typeof Path2D !== 'undefined' && !Path2D.prototype.roundRect) Path2D.prototype.roundRect = rr;
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = rr;
})();
const C = {
  negru: '#000000', alb: '#FFFFFF', gri: '#9A9A9A', gri2: '#5E5E5E', linie: '#2E2E2E', rosu: '#FF4D4D',
  albastru: '#00B7FF', verde: '#00E676', galben: '#FFD600', portocaliu: '#FF8A00', violet: '#B14DFF', roz: '#FF4FA3',
  panou: '#0D0D0D', panou2: '#181818', obiect: '#232323', obiect2: '#333333', inl: '#1A1024',
};
const FT = '"Bricolage Grotesque", Inter, sans-serif';
const FX = 'Inter, sans-serif';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const outCubic = (t) => { t = clamp(t); return 1 - Math.pow(1 - t, 3); };
const inCubic = (t) => { t = clamp(t); return t * t * t; };
const outBack = (t, c = 1.7) => { t = clamp(t); return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const outElastic = (t) => { t = clamp(t); if (t === 0 || t === 1) return t; return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1; };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const win = (t, a, b, fi = 0.2, fo = 0.2) => Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b));
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',') + ')'; }
function rgba(h, a) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }

/* ---------- forme ---------- */
// un telefon cu un browser mai vechi (Safari dinainte de 16) nu știe roundRect; fără rândurile acestea, jocul ar rămâne negru
if (typeof window !== 'undefined') [window.Path2D, window.CanvasRenderingContext2D].forEach((K) => {
  if (!K || K.prototype.roundRect) return;
  K.prototype.roundRect = function (x, y, w, h, r) { r = Math.max(0, Math.min(Array.isArray(r) ? r[0] : r || 0, Math.abs(w) / 2, Math.abs(h) / 2)); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
});
function RR(x, y, w, h, r) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; }
function CIRC(x, y, r) { const p = new Path2D(); p.arc(x, y, r, 0, Math.PI * 2); return p; }
function ELL(x, y, rx, ry, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); return p; }
function POLY(pts, close = true) { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); if (close) p.closePath(); return p; }

// umplere plată + umbră plată (jos-dreapta) + contur gros
function paint(g, p, base, shade, box, ow = 5, out = C.alb) {
  g.save();
  if (base) { g.fillStyle = base; g.fill(p); }
  if (shade && box) {
    g.save(); g.clip(p); const [x, y, w, h] = box;
    g.fillStyle = shade; g.beginPath(); g.ellipse(x + w * 0.68, y + h * 1.04, w * 0.8, h * 0.58, 0, 0, 7); g.fill(); g.restore();
  }
  if (ow > 0) { g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = out; g.lineWidth = ow; g.stroke(p); }
  g.restore();
}
function line(g, x0, y0, x1, y1, col, lw = 4, dash = null) {
  g.save(); g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = lw; if (dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
}

/* ---------- text ---------- */
function font(size, w = 600, f = FX) { return `${w} ${size}px ${f}`; }
function TX(g, s, x, y, o = {}) {
  g.save(); g.font = font(o.size || 32, o.w || 600, o.f || FX); g.textAlign = o.al || 'left'; g.textBaseline = o.base || 'alphabetic';
  if (o.ls) g.letterSpacing = o.ls + 'px';
  if (o.a != null) g.globalAlpha *= o.a;
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.strokeC || '#000'; g.lineWidth = o.stroke; g.strokeText(s, x, y); }
  g.fillStyle = o.c || C.alb; g.fillText(s, x, y); const m = g.measureText(s).width; g.restore(); return m;
}
function TW(g, s, o = {}) { g.save(); g.font = font(o.size || 32, o.w || 600, o.f || FX); if (o.ls) g.letterSpacing = o.ls + 'px'; const m = g.measureText(s).width; g.restore(); return m; }
function wrapLines(g, str, maxW, o = {}) {
  g.save(); g.font = font(o.size || 32, o.w || 600, o.f || FX);
  const words = str.split(' '); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); g.restore(); return lines;
}
// o linie cu bucăți roșii marcate !!așa!! (ca în deck-uri: roșu = ce dă puncte)
function rich(g, s, x, y, o = {}) {
  const parts = s.split('!!'); let total = 0; parts.forEach((p) => { total += TW(g, p, o); });
  let cx = o.al === 'center' ? x - total / 2 : o.al === 'right' ? x - total : x;
  parts.forEach((p, i) => { cx += TX(g, p, cx, y, { ...o, al: 'left', c: i % 2 ? C.rosu : (o.c || C.alb) }); });
  return total;
}

/* ---------- piese de interfață ---------- */
function pill(g, cx, cy, text, o = {}) {
  const size = o.size || 26, padX = o.padX ?? 20, h = o.h || size + 22;
  const tw = TW(g, text, { size, w: o.w || 700, f: o.f || FT, ls: o.ls });
  const iw = o.iconW || 0; const w = Math.max(o.minW || 0, tw + padX * 2 + iw);
  const x = o.al === 'left' ? cx : cx - w / 2;
  paint(g, RR(x, cy - h / 2, w, h, o.r ?? h / 2), o.fill || C.panou, null, null, o.ow ?? 4, o.out || C.alb);
  TX(g, text, x + padX + iw + (w - padX * 2 - iw) / 2, cy + size * 0.35, { size, w: o.w || 700, f: o.f || FT, c: o.c || C.alb, al: 'center', ls: o.ls });
  return { x, w, h };
}
function bar(g, x, y, w, h, frac, col, back = '#2A2A2A') {
  g.save(); g.fillStyle = back; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
  if (frac > 0.001) { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, Math.max(h, w * clamp(frac)), h, h / 2); g.fill(); }
  g.restore();
}
const patCol = (f) => (f > 0.5 ? C.verde : f > 0.25 ? C.galben : C.rosu);
function ring(g, x, y, r, frac, col, lw = 8, back = '#2A2A2A') {
  g.save(); g.lineCap = 'round'; g.lineWidth = lw;
  if (back) { g.strokeStyle = back; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
  if (frac > 0.001) { g.strokeStyle = col; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(frac)); g.stroke(); }
  g.restore();
}
function keycap(g, x, y, ch, s = 1, col = C.alb) {
  const w = 44 * s, h = 44 * s;
  paint(g, RR(x - w / 2, y - h / 2 + 4 * s, w, h, 10 * s), '#3a3a3a', null, null, 0);
  paint(g, RR(x - w / 2, y - h / 2, w, h, 10 * s), '#111', null, null, 3.5 * s, col);
  TX(g, ch, x, y + 10 * s, { size: 26 * s, w: 800, f: FT, al: 'center', c: col });
}

/* ---------- iconițe ---------- */
function starPath(x, y, r, n = 5, k = 0.46, rot = -Math.PI / 2) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n; const rr = i % 2 ? r * k : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } return POLY(pts); }
function icoStar(g, x, y, r, fill = C.galben, ow = 4) { paint(g, starPath(x, y, r), fill, null, null, ow); }
function icoCheck(g, x, y, s, col = C.verde, lw = 9) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x - s * 0.5, y + s * 0.02); g.lineTo(x - s * 0.12, y + s * 0.38); g.lineTo(x + s * 0.55, y - s * 0.38); g.stroke(); g.restore(); }
function icoCross(g, x, y, s, col = C.rosu, lw = 9) { line(g, x - s * 0.4, y - s * 0.4, x + s * 0.4, y + s * 0.4, col, lw); line(g, x + s * 0.4, y - s * 0.4, x - s * 0.4, y + s * 0.4, col, lw); }
function icoClock(g, x, y, r, col = C.alb) { paint(g, CIRC(x, y, r), '#111', null, null, 4, col); line(g, x, y, x, y - r * 0.55, col, 4); line(g, x, y, x + r * 0.42, y + r * 0.12, col, 4); }
function icoMic(g, x, y, s, col = C.alb) {
  paint(g, RR(x - 7 * s, y - 18 * s, 14 * s, 24 * s, 7 * s), col, null, null, 0);
  g.save(); g.strokeStyle = col; g.lineWidth = 3.5 * s; g.lineCap = 'round'; g.beginPath(); g.arc(x, y - 4 * s, 13 * s, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.beginPath(); g.moveTo(x, y + 9 * s); g.lineTo(x, y + 17 * s); g.moveTo(x - 8 * s, y + 17 * s); g.lineTo(x + 8 * s, y + 17 * s); g.stroke(); g.restore();
}
function icoEye(g, x, y, s, col = C.alb) {
  const p = new Path2D(); p.moveTo(x - 22 * s, y); p.quadraticCurveTo(x, y - 20 * s, x + 22 * s, y); p.quadraticCurveTo(x, y + 20 * s, x - 22 * s, y); p.closePath();
  paint(g, p, '#111', null, null, 4 * s, col); paint(g, CIRC(x, y, 7 * s), col, null, null, 0);
}
function icoPill(g, x, y, s, col = C.portocaliu, rot = -0.6) {
  g.save(); g.translate(x, y); g.rotate(rot);
  paint(g, RR(-22 * s, -10 * s, 44 * s, 20 * s, 10 * s), C.alb, null, null, 0);
  g.save(); g.beginPath(); g.rect(-22 * s, -12 * s, 22 * s, 24 * s); g.clip(); paint(g, RR(-22 * s, -10 * s, 44 * s, 20 * s, 10 * s), col, null, null, 0); g.restore();
  paint(g, RR(-22 * s, -10 * s, 44 * s, 20 * s, 10 * s), null, null, null, 3.5 * s);
  g.restore();
}
function icoChat(g, x, y, s, col = C.alb) {
  const p = new Path2D(); p.roundRect(x - 20 * s, y - 16 * s, 40 * s, 28 * s, 10 * s);
  paint(g, p, '#111', null, null, 3.5 * s, col);
  paint(g, POLY([[x - 8 * s, y + 11 * s], [x - 12 * s, y + 22 * s], [x + 2 * s, y + 11 * s]]), '#111', null, null, 3.5 * s, col);
  g.fillStyle = '#111'; g.fillRect(x - 9 * s, y + 7 * s, 12 * s, 5 * s);
  [-9, 0, 9].forEach((d) => paint(g, CIRC(x + d * s, y - 2 * s, 3 * s), col, null, null, 0));
}
function icoStetho(g, x, y, s, col = C.alb) {
  g.save(); g.strokeStyle = col; g.lineWidth = 4 * s; g.lineCap = 'round'; g.beginPath();
  g.moveTo(x - 12 * s, y - 16 * s); g.lineTo(x - 12 * s, y - 2 * s); g.arc(x, y - 2 * s, 12 * s, Math.PI, 0, true); g.lineTo(x + 12 * s, y - 16 * s); g.stroke();
  g.beginPath(); g.moveTo(x, y + 10 * s); g.lineTo(x, y + 16 * s); g.stroke(); g.restore();
  paint(g, CIRC(x + 9 * s, y + 18 * s, 6 * s), '#111', null, null, 3.5 * s, col);
  line(g, x, y + 16 * s, x + 4 * s, y + 18 * s, col, 4 * s);
}
function icoSiren(g, x, y, s, t) {
  const on = Math.sin(t * 14) > 0;
  g.save(); g.strokeStyle = C.rosu; g.lineWidth = 5 * s; g.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = -Math.PI + (i + 0.5) * Math.PI / 5; const r0 = 30 * s, r1 = (on ? 46 : 40) * s; g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y - 4 * s + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y - 4 * s + Math.sin(a) * r1); g.stroke(); }
  g.restore();
  const p = new Path2D(); p.moveTo(x - 18 * s, y + 12 * s); p.lineTo(x - 18 * s, y - 4 * s); p.arc(x, y - 4 * s, 18 * s, Math.PI, 0); p.lineTo(x + 18 * s, y + 12 * s); p.closePath();
  paint(g, p, on ? C.rosu : '#7a1f1f', null, null, 4 * s);
  paint(g, RR(x - 24 * s, y + 10 * s, 48 * s, 10 * s, 4 * s), '#111', null, null, 4 * s);
}
function icoBang(g, x, y, s, age) {
  const k = outBack(seg(age, 0, 0.25)); if (k <= 0) return;
  g.save(); g.translate(x, y); g.scale(k, k);
  paint(g, starPath(0, 0, 26 * s, 8, 0.7, 0), C.galben, null, null, 4);
  TX(g, '!', 0, 13 * s, { size: 36 * s, w: 800, f: FT, al: 'center', c: '#000' }); g.restore();
}

/* ---------- efecte ---------- */
function sparkles(g, x, y, age, n = 8, R = 70, col = C.galben, dur = 0.8) {
  if (age < 0 || age > dur) return; const u = age / dur;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hash(i) * 0.8; const r = R * outCubic(u) * (0.6 + hash(i + 9) * 0.6);
    const s = (1 - u) * (9 + hash(i + 3) * 9);
    paint(g, starPath(x + Math.cos(a) * r, y + Math.sin(a) * r, s, 4, 0.38, u * 3 + i), col, null, null, 0);
  }
}
function confetti(g, x, y, age, n = 46, dur = 2.2) {
  if (age < 0 || age > dur) return; const cols = [C.albastru, C.verde, C.galben, C.portocaliu, C.violet, C.roz, C.alb];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (hash(i) - 0.5) * 2.2; const v = 520 + hash(i + 5) * 520;
    const px = x + Math.cos(a) * v * age; const py = y + Math.sin(a) * v * age + 620 * age * age;
    g.save(); g.translate(px, py); g.rotate(age * (4 + hash(i + 2) * 8)); g.globalAlpha = clamp((dur - age) / 0.5);
    g.fillStyle = cols[i % cols.length]; g.fillRect(-7, -4, 14, 8); g.restore();
  }
}
function popup(g, x, y, text, age, col = C.alb, o = {}) {
  const dur = o.dur || 1.5; if (age < 0 || age > dur) return;
  const k = outBack(seg(age, 0, 0.22)); const yy = y - 70 * outCubic(age / dur);
  g.save(); g.globalAlpha = clamp((dur - age) / 0.35); g.translate(x, yy); g.scale(k, k);
  TX(g, text, 0, 0, { size: o.size || 46, w: 800, f: FT, al: 'center', c: col, stroke: 10 }); g.restore();
}
function iris(g, cx, cy, r) {
  g.save(); g.fillStyle = '#000'; g.beginPath(); g.rect(-10, -10, W + 20, H + 20); g.arc(cx, cy, Math.max(0, r), 0, Math.PI * 2, true); g.fill('evenodd'); g.restore();
  if (r > 4 && r < 1400) { g.save(); g.strokeStyle = C.alb; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.restore(); }
}
// balon de vorbit, cu vârf în jos spre (x,y)
function bubble(g, x, y, text, age, o = {}) {
  const k = outBack(seg(age, 0, 0.22)); if (k <= 0) return;
  const size = o.size || 28, maxW = o.maxW || 420;
  const lines = wrapLines(g, text, maxW, { size, w: 700, f: FX });
  let tw = 0; lines.forEach((l) => { tw = Math.max(tw, TW(g, l, { size, w: 700 })); });
  const tagH = o.tag ? 30 : 0; const w = Math.max(tw, o.tag ? TW(g, o.tag, { size: 18, w: 800, f: FT, ls: 1 }) + 44 : 0) + 44, h = lines.length * (size + 8) + 30 + tagH;
  g.save(); g.translate(x, y); g.scale(k, k); g.globalAlpha = o.a ?? 1;
  const bx = clamp(-w / 2 + (o.dx || 0), 20 - x, W - 20 - x - w), by = -h - 26;
  const p = new Path2D(); p.roundRect(bx, by, w, h, 20);
  paint(g, POLY([[-14, by + h - 4], [0, 0], [16, by + h - 4]]), C.alb, null, null, 0);
  paint(g, p, C.alb, null, null, 0);
  if (o.tag) { if (o.mic) icoMic(g, bx + 24, by + 24, 0.62, o.col || '#000'); TX(g, o.tag, bx + (o.mic ? 40 : 22), by + 30, { size: 18, w: 800, f: FT, c: o.col || '#000', ls: 1 }); }
  lines.forEach((l, i) => TX(g, l, bx + 22, by + tagH + 22 + size * 0.82 + i * (size + 8), { size, w: 700, c: '#000' }));
  g.restore();
}
