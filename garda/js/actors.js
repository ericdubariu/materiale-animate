'use strict';
/* Personaje și obiecte pentru secția văzută de sus (3/4). Toate se desenează în cod, cu același kit. */

const SKIN = ['#FFD2A8', '#F2B88F', '#D99A6C', '#FFE0C2'];
const HAIR = ['#3B2A20', '#151515', '#8A5A2B', '#C9C9C9', '#5A3A28'];

function medBox(g, x, y, label, col, s = 1, showLabel = true, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  paint(g, RR(-25, -19, 50, 38, 8), col, mix(col, '#000000', 0.3), [-25, -19, 50, 38], 4.5);
  g.save(); g.beginPath(); g.roundRect(-25, -19, 50, 38, 8); g.clip(); g.fillStyle = '#FFFFFF'; g.fillRect(-25, -6, 50, 13); g.restore();
  line(g, -6, 0.5, 6, 0.5, col, 4); line(g, 0, -5, 0, 6, col, 4);
  paint(g, RR(-25, -19, 50, 38, 8), null, null, null, 4.5);
  g.restore();
  if (showLabel && label) pill(g, x, y - 40 * s, label, { size: 20 * s, w: 800, f: FT, fill: '#FFFFFF', c: '#000', ow: 0, padX: 12, h: 30 * s });
}

function hairFront(g, hs, hy, hair) {
  const sh = mix(hair, '#000000', 0.35);
  if (hs === 'bald') { paint(g, ELL(-27, hy - 6, 8, 12), hair, null, null, 4); paint(g, ELL(27, hy - 6, 8, 12), hair, null, null, 4); return; }
  if (hs === 'curly') {
    const cs = []; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i * 0.84 / 6); cs.push([Math.cos(a) * 25, hy - 5 + Math.sin(a) * 25]); }
    g.save(); g.strokeStyle = C.alb; g.lineWidth = 9; cs.forEach((c) => { g.beginPath(); g.arc(c[0], c[1], 11, 0, 7); g.stroke(); });
    g.fillStyle = hair; cs.forEach((c) => { g.beginPath(); g.arc(c[0], c[1], 11.5, 0, 7); g.fill(); }); g.restore(); return;
  }
  if (hs === 'ciufulit') { g.save(); g.translate(0, hy); g.scale(0.305, 0.305); parCiufulit(g, hair, sh, mix(hair, '#FFFFFF', 0.3), 16.4, false); g.restore(); return; }
  if (hs === 'ondulat') {            // șaten închis, ondulat, cărare pe mijloc, șuvițe pe lângă frunte
    const q = new Path2D(); q.moveTo(-36, hy + 2); q.bezierCurveTo(-42, hy - 4, -40, hy - 17, -36, hy - 25); q.bezierCurveTo(-34, hy - 37, -23, hy - 46, -12, hy - 46); q.bezierCurveTo(-7, hy - 47, -2, hy - 45, 1, hy - 42); q.bezierCurveTo(4, hy - 46, 10, hy - 47, 16, hy - 46); q.bezierCurveTo(25, hy - 46, 34, hy - 37, 36, hy - 26); q.bezierCurveTo(40, hy - 17, 42, hy - 4, 36, hy + 2);
    q.bezierCurveTo(32, hy + 1, 30, hy - 2, 28, hy - 7); q.bezierCurveTo(26, hy - 14, 21, hy - 22, 13, hy - 26); q.bezierCurveTo(9, hy - 28, 5, hy - 29, 2, hy - 29); q.bezierCurveTo(-2, hy - 29, -7, hy - 28, -11, hy - 26); q.bezierCurveTo(-19, hy - 22, -24, hy - 14, -27, hy - 7); q.bezierCurveTo(-29, hy - 2, -32, hy + 1, -36, hy + 2); q.closePath();
    paint(g, q, hair, sh, [-42, hy - 47, 84, 50], 5);
    g.save(); g.lineCap = 'round'; g.strokeStyle = mix(hair, '#FFFFFF', 0.3); g.lineWidth = 3; g.beginPath(); g.moveTo(-4, hy - 38); g.quadraticCurveTo(-26, hy - 36, -34, hy - 14); g.moveTo(6, hy - 38); g.quadraticCurveTo(28, hy - 36, 35, hy - 14); g.stroke();
    g.strokeStyle = C.inl; g.lineWidth = 2.5; g.beginPath(); g.moveTo(2, hy - 29); g.lineTo(1, hy - 41); g.stroke(); g.restore(); return;
  }
  if (hs === 'lateral') {          // scurt, șaten deschis, pieptănat într-o parte
    const q = new Path2D(); q.moveTo(-31, hy); q.bezierCurveTo(-37, hy - 22, -28, hy - 41, -10, hy - 44); q.bezierCurveTo(13, hy - 50, 38, hy - 37, 32, hy - 1);
    q.bezierCurveTo(31, hy - 9, 28, hy - 14, 23, hy - 17); q.bezierCurveTo(11, hy - 23, -7, hy - 24, -18, hy - 19); q.bezierCurveTo(-24, hy - 15, -28, hy - 8, -31, hy); q.closePath();
    paint(g, q, hair, sh, [-37, hy - 50, 74, 50], 5);
    g.save(); g.lineCap = 'round'; g.strokeStyle = mix(hair, '#FFFFFF', 0.32); g.lineWidth = 3; g.beginPath(); g.moveTo(-14, hy - 29); g.quadraticCurveTo(6, hy - 39, 27, hy - 25); g.moveTo(-8, hy - 37); g.quadraticCurveTo(8, hy - 44, 24, hy - 35); g.stroke();
    g.strokeStyle = C.inl; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-18, hy - 19); g.lineTo(-15, hy - 39); g.stroke(); g.restore(); return;
  }
  const p = new Path2D();
  if (hs === 'teen') {
    p.moveTo(-32, hy + 2); p.arc(0, hy - 4, 32, Math.PI, 0); p.lineTo(32, hy);
    p.lineTo(22, hy - 14); p.lineTo(14, hy - 4); p.lineTo(5, hy - 16); p.lineTo(-5, hy - 5); p.lineTo(-15, hy - 17); p.lineTo(-23, hy - 6); p.closePath();
  } else {
    p.moveTo(-31, hy); p.arc(0, hy - 4, 31, Math.PI, 0); p.lineTo(31, hy - 4);
    p.quadraticCurveTo(16, hy - 22, -2, hy - 17); p.quadraticCurveTo(-18, hy - 13, -31, hy); p.closePath();
  }
  paint(g, p, hair, sh, [-32, hy - 36, 64, 40], 5);
  if (hs === 'bun') paint(g, CIRC(0, hy - 38, 12), hair, sh, [-12, hy - 50, 24, 24], 5);
}

/* o: x,y (tălpi), kind 'doc'|'pat', col, skin, hair, hs, face, walk, moving, t, sit, carry{label,col}, jump, sc,
      name, busy, bangAge, eyes, mouth, armsUp, seed, acc (accesoriul, vezi accesorii.js), halat (culoarea halatului), casti (căștile audiometrului),
      bebe (culoarea păturicii: ține în brațe un nou-născut) */
function person(g, o) {
  const s = o.sc || 1, t = o.t || 0, face = o.face || 0, mv = !!o.moving, p = o.walk || 0;
  const jump = o.jump || 0;
  g.save(); g.fillStyle = 'rgba(255,255,255,0.11)'; g.beginPath(); g.ellipse(o.x, o.y + 3, 40 * s * (1 - jump / 200), 11 * s * (1 - jump / 200), 0, 0, 7); g.fill(); g.restore();
  g.save(); g.translate(o.x, o.y - jump); g.scale(s, s);
  const pj = o.kind === 'pat';
  const skin = o.skin || SKIN[0], hair = o.hair || HAIR[0], hal = o.halat || '#FFFFFF', halU = hal === '#FFFFFF' ? '#C3CDE0' : mix(hal, '#000000', 0.3);
  const bob = mv ? -Math.abs(Math.sin(p)) * 6 : Math.sin(t * 2.2 + (o.seed || 0)) * 1.3;
  const legCol = o.col, legShade = mix(o.col, '#000000', 0.32);
  for (const sd of [-1, 1]) {
    const ph = p + (sd > 0 ? 0 : Math.PI);
    const lift = mv ? Math.max(0, Math.sin(ph)) * 11 : 0;
    const fx = sd * 14 + (mv ? Math.cos(ph) * 6 * (face || 1) : 0);
    const lh = o.sit ? 20 : 28;
    const sw = o.sit ? Math.sin(t * 2.4 + sd * 1.7 + (o.seed || 0)) * 2.5 : 0;
    paint(g, RR(fx - 10 + sw, -lh - lift, 20, lh, 8), legCol, legShade, [fx - 10 + sw, -lh - lift, 20, lh], 4);
    paint(g, ELL(fx + face * 4 + sw, -3 - lift, 13, 7), pj ? '#F4F4F4' : '#1c1c1c', null, null, 4);
  }
  g.translate(0, bob + (o.sit ? 6 : 0));
  const by = -94, bh = 70;
  if (o.hs === 'long') paint(g, RR(-38, by - 50, 76, 76, 30), hair, mix(hair, '#000000', 0.35), [-38, by - 50, 76, 76], 5);
  if (pj) {
    paint(g, RR(-33, by, 66, bh, 20), o.col, legShade, [-33, by, 66, bh], 5);
    g.save(); g.beginPath(); g.roundRect(-33, by, 66, bh, 20); g.clip();
    g.strokeStyle = rgba('#000000', 0.28); g.lineWidth = 4; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 13, by); g.lineTo(i * 13, by + bh); g.stroke(); }
    g.restore(); paint(g, RR(-33, by, 66, bh, 20), null, null, null, 5);
  } else {
    paint(g, RR(-33, by, 66, bh, 20), hal, halU, [-33, by, 66, bh], 5);
    paint(g, POLY([[-14, by + 2], [14, by + 2], [0, by + 26]]), o.col, null, null, 3, C.inl);
    line(g, 0, by + 26, 0, by + bh - 3, C.inl, 3);
    paint(g, RR(10, by + 38, 17, 15, 3), null, null, null, 3, C.inl); line(g, 15, by + 33, 15, by + 43, o.col, 4);
    g.save(); g.strokeStyle = o.col; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-15, by + 6); g.quadraticCurveTo(-20, by + 30, -12, by + 40); g.stroke(); g.restore();
    paint(g, CIRC(-12, by + 43, 5.5), '#DDE3EF', null, null, 3, C.inl);
  }
  // brațe
  const up = o.armsUp || 0;
  const hands = [];
  for (const sd of [-1, 1]) {
    const sx = sd * 30, sy = by + 15; let hx, hy;
    if (o.carry || o.bebe) { hx = sd * 17 + face * 6; hy = by + 44; }
    else if (up > 0) { hx = sx + sd * 12; hy = lerp(sy + 30, sy - 40, up); }
    else { const a = mv ? Math.sin(p + (sd > 0 ? Math.PI : 0)) * 0.9 : 0; hx = sx + Math.sin(a) * 14 * (face || 1) + sd * 3; hy = sy + 33 - Math.abs(Math.sin(a)) * 5; }
    const sleeve = pj ? o.col : hal;
    g.save(); g.lineCap = 'round';
    g.strokeStyle = C.alb; g.lineWidth = 22; g.beginPath(); g.moveTo(sx, sy); g.lineTo(hx, hy); g.stroke();
    g.strokeStyle = C.inl; g.lineWidth = 17; g.stroke();
    g.strokeStyle = sleeve; g.lineWidth = 12; g.stroke(); g.restore();
    hands.push([hx, hy]);
  }
  if (o.carry) medBox(g, face * 6, by + 46, o.carry.label, o.carry.col, 1, false);
  if (o.bebe) { g.save(); g.translate(face * 4, by + 40); g.rotate(-0.2 + Math.sin(t * 1.8) * 0.05); paint(g, RR(-30, -14, 60, 28, 14), o.bebe, mix(o.bebe, '#000000', 0.25), [-30, -14, 60, 28], 4.5); paint(g, CIRC(-16, -3, 10.5), skin, null, null, 3, C.inl); line(g, -21, -3, -18, -3, INK, 2.2); line(g, -14, -3, -11, -3, INK, 2.2); g.restore(); }
  hands.forEach(([hx, hy]) => paint(g, CIRC(hx, hy, 8.5), skin, null, null, 3, C.inl));
  // cap
  const hy = by - 20, fx = face * 5;
  paint(g, CIRC(-29, hy + 2, 7), skin, null, null, 4); paint(g, CIRC(29, hy + 2, 7), skin, null, null, 4);
  paint(g, CIRC(0, hy, 30), skin, mix(skin, '#8a4a2a', 0.22), [-30, hy - 30, 60, 60], 5);
  hairFront(g, o.hs || 'short', hy, hair);
  if (o.fh) {
    const fc = o.fh === 'ondulat' || o.fh === 'fin' ? mix(hair, skin, 0.1) : mix(hair, '#000000', 0.05);
    if (o.fh === 'fin') { g.save(); g.beginPath(); g.arc(0, hy, 27.5, 0, 7); g.clip(); g.fillStyle = mix(hair, skin, 0.42); g.beginPath(); g.ellipse(fx * 0.5, hy + 40, 17, 16, 0, 0, 7); g.fill(); g.restore(); }
    else if (o.fh !== 'mustata') {
      g.save(); g.beginPath(); g.arc(0, hy, 27.5, 0, 7); g.clip(); g.fillStyle = o.fh === 'ondulat' ? mix(hair, skin, 0.42) : fc; g.beginPath();
      if (o.fh === 'ondulat') g.ellipse(fx * 0.5, hy + 39, 23, 16, 0, 0, 7); else g.ellipse(fx, hy + 25.5, 5, 4, 0, 0, 7);
      g.fill(); g.restore();
    }
    g.save(); g.strokeStyle = fc; g.lineWidth = 2.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(fx - 9, hy + 11); g.quadraticCurveTo(fx - 4, hy + 7.5, fx, hy + 9); g.quadraticCurveTo(fx + 4, hy + 7.5, fx + 9, hy + 11); g.stroke(); g.restore();
  }
  const ey = o.eyes || 'open';
  g.save(); g.fillStyle = '#16101c'; g.strokeStyle = '#16101c'; g.lineWidth = 3.5; g.lineCap = 'round';
  for (const sd of [-1, 1]) {
    const ex = fx + sd * 11, eyy = hy + 2;
    if (ey === 'closed') { g.beginPath(); g.moveTo(ex - 5, eyy); g.quadraticCurveTo(ex, eyy + 4, ex + 5, eyy); g.stroke(); }
    else if (ey === 'happy') { g.beginPath(); g.moveTo(ex - 5, eyy + 2); g.quadraticCurveTo(ex, eyy - 5, ex + 5, eyy + 2); g.stroke(); }
    else if (ey === 'wide') { g.beginPath(); g.arc(ex, eyy, 6.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 2, eyy - 2, 2.2, 0, 7); g.fill(); g.fillStyle = '#16101c'; }
    else { g.beginPath(); g.ellipse(ex, eyy, 4.3, 5.6, 0, 0, 7); g.fill(); if (o.ochi === 'relaxati') { g.fillStyle = skin; g.fillRect(ex - 6, eyy - 8, 12, 4.4); g.fillStyle = '#16101c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(ex - sd * 4.6, eyy - 3.2); g.quadraticCurveTo(ex, eyy - 4.4, ex + sd * 5.8, eyy - 2); g.stroke(); g.lineWidth = 3.5; } }
  }
  const mo = o.mouth || 'smile'; const mx = fx, my = hy + 15;
  if (mo === 'smile') { g.beginPath(); g.moveTo(mx - 7, my - 2); g.quadraticCurveTo(mx, my + 6, mx + 7, my - 2); g.stroke(); }
  else if (mo === 'neutral') { g.beginPath(); g.moveTo(mx - 5, my); g.lineTo(mx + 5, my); g.stroke(); }
  else if (mo === 'sad') { g.beginPath(); g.moveTo(mx - 6, my + 3); g.quadraticCurveTo(mx, my - 4, mx + 6, my + 3); g.stroke(); }
  else if (mo === 'open') { g.beginPath(); g.ellipse(mx, my, 6, 7, 0, 0, 7); g.fill(); }
  else if (mo === 'o') { g.beginPath(); g.ellipse(mx, my, 3.5, 4, 0, 0, 7); g.fill(); }
  else if (mo === 'grin') { g.beginPath(); g.moveTo(mx - 9, my - 3); g.quadraticCurveTo(mx, my + 13, mx + 9, my - 3); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(mx - 6, my - 2.5, 12, 3.5); g.fillStyle = '#16101c'; }
  g.restore();
  g.save(); g.globalAlpha = 0.45; g.fillStyle = C.roz; g.beginPath(); g.ellipse(fx - 18, hy + 11, 6, 4, 0, 0, 7); g.ellipse(fx + 18, hy + 11, 6, 4, 0, 0, 7); g.fill(); g.restore();
  if (o.casti) Acc.mic(g, 'casti', hy, { col: C.verde, fx, hs: o.hs });
  if (o.acc) Acc.mic(g, o.acc, hy, { col: o.col, fx, hs: o.hs, t });
  if (o.eeg) { for (const [dx, dy] of [[-16, -22], [2, -27], [19, -20]]) paint(g, CIRC(dx, hy + dy, 5), '#FFFFFF', null, null, 3, C.inl); }
  // etichete deasupra capului
  let top = hy - 44;
  if (o.name) { const nk = o.nk || 1; pill(g, 0, top - 12 - (nk - 1) * 14, o.name, { size: 21 * nk, w: 800, f: FT, fill: o.col, c: '#000', ow: 3.5, padX: 13, h: 32 * nk, ls: 0.5 }); top -= 44 * nk; }
  if (o.busy) {
    paint(g, CIRC(0, top - 16, 23), '#111', null, null, 4, o.col);
    if (o.busy === 'chat') icoChat(g, 0, top - 17, 0.62, C.alb); else if (o.busy === 'steto') icoStetho(g, 0, top - 18, 0.72, C.alb); else if (o.busy === 'clip') { paint(g, RR(-9, top - 28, 18, 24, 3), '#111', null, null, 3, C.alb); line(g, -4, top - 20, 4, top - 20, C.alb, 2.5); line(g, -4, top - 14, 4, top - 14, C.alb, 2.5); }
    top -= 50;
  }
  if (o.bangAge != null && o.bangAge >= 0 && o.bangAge < 1.0) icoBang(g, 36, hy - 40, 1, o.bangAge);
  g.restore();
}

/* pat văzut de sus, cu numărul pe perete; lying = pacient culcat (o) */
function bed(g, cx, top, o = {}) {
  const bl = o.blanket || '#0C4A63';
  paint(g, RR(cx - 106, top - 18, 212, 36, 10), C.obiect2, '#1d1d1d', [cx - 106, top - 18, 212, 36], 5);
  paint(g, RR(cx - 95, top + 8, 190, 238, 22), '#E9EDF4', '#BFC8D9', [cx - 95, top + 8, 190, 238], 5);
  paint(g, RR(cx - 64, top + 22, 128, 60, 20), '#FFFFFF', '#D3DAE8', [cx - 64, top + 22, 128, 60], 3.5, C.inl);
  if (o.lying) {
    const L = o.lying, hy = top + 54, skin = L.skin, hair = L.hair;
    paint(g, CIRC(cx - 27, hy + 2, 7), skin, null, null, 3, C.inl); paint(g, CIRC(cx + 27, hy + 2, 7), skin, null, null, 3, C.inl);
    paint(g, CIRC(cx, hy, 28), skin, mix(skin, '#8a4a2a', 0.22), [cx - 28, hy - 28, 56, 56], 4, C.inl);
    g.save(); g.translate(cx, 0); hairFront(g, L.hs || 'bald', hy, hair); g.restore();
    g.save(); g.strokeStyle = '#16101c'; g.fillStyle = '#16101c'; g.lineWidth = 3.5; g.lineCap = 'round';
    for (const sd of [-1, 1]) { const ex = cx + sd * 10, ey = hy + 2; if (L.eyes === 'open') { g.beginPath(); g.ellipse(ex, ey, 4.2, 5.4, 0, 0, 7); g.fill(); } else { g.beginPath(); g.moveTo(ex - 5, ey); g.quadraticCurveTo(ex, ey + 4, ex + 5, ey); g.stroke(); } }
    if (L.mouth === 'smile') { g.beginPath(); g.moveTo(cx - 7, hy + 12); g.quadraticCurveTo(cx, hy + 20, cx + 7, hy + 12); g.stroke(); } else { g.beginPath(); g.ellipse(cx, hy + 15, 3.5, 3, 0, 0, 7); g.fill(); }
    g.restore();
  }
  const br = o.breath || 0;
  paint(g, RR(cx - 95, top + 104 - br, 190, 142 + br, 22), bl, mix(bl, '#000000', 0.35), [cx - 95, top + 104, 190, 142], 5);
  paint(g, RR(cx - 95, top + 104 - br, 190, 28, 13), mix(bl, '#FFFFFF', 0.6), null, null, 4);
  if (o.lying) {
    const L = o.lying;
    for (const sd of [-1, 1]) {
      g.save(); g.lineCap = 'round'; g.strokeStyle = C.alb; g.lineWidth = 22; g.beginPath(); g.moveTo(cx + sd * 62, top + 122); g.lineTo(cx + sd * 50, top + 176); g.stroke();
      g.strokeStyle = L.col; g.lineWidth = 14; g.stroke(); g.restore();
      paint(g, CIRC(cx + sd * 50, top + 180, 9), L.skin, null, null, 3, C.inl);
    }
  }
}
function bedPlaque(g, cx, y, n, col = C.alb, fill = '#111') {
  paint(g, CIRC(cx, y, 26), fill, null, null, 4.5, col);
  TX(g, String(n), cx, y + 13, { size: 36, w: 800, f: FT, al: 'center', c: col });
}

/* căruciorul unui aparat (o.tip: 'eeg' | 'emg' | 'audiometru'): monitor cu traseu; connectTo = [x,y] unde se leagă la pacient */
const NUME_CART = { eeg: 'EEG', emg: 'EMG', audiometru: 'AUDIO' };
function cart(g, x, y, t, o = {}) {
  const tip = o.tip || 'eeg';
  g.save(); g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.ellipse(x, y + 3, 44, 11, 0, 0, 7); g.fill(); g.restore();
  if (o.connectTo) {
    const [px, py] = o.connectTo; g.save(); g.lineCap = 'round';
    for (const [dx, col] of tip === 'audiometru' ? [[0, C.gri]] : [[-6, C.albastru], [6, C.verde]]) { g.strokeStyle = col; g.lineWidth = 4.5; g.beginPath(); g.moveTo(x - 30, y - 104 + dx); g.bezierCurveTo(x - 90, y - 150 + dx, px + 70, py - (tip === 'emg' ? 20 : 90), px + dx, py); g.stroke(); }
    g.restore();
  }
  paint(g, CIRC(x - 24, y - 4, 9), '#111', null, null, 4); paint(g, CIRC(x + 24, y - 4, 9), '#111', null, null, 4);
  paint(g, RR(x - 34, y - 58, 68, 48, 9), C.obiect2, '#1a1a1a', [x - 34, y - 58, 68, 48], 5);
  line(g, x - 20, y - 34, x + 20, y - 34, C.gri, 3); TX(g, NUME_CART[tip] || 'EEG', x, y - 40, { size: tip === 'audiometru' ? 13 : 15, w: 800, f: FT, al: 'center', c: C.alb, ls: tip === 'audiometru' ? 0 : 1 });
  line(g, x, y - 58, x, y - 84, C.alb, 6);
  paint(g, RR(x - 46, y - 144, 92, 62, 10), o.stins ? '#050505' : tip === 'emg' ? '#171003' : tip === 'audiometru' ? '#0b0616' : '#04130A', null, null, 5);
  if (o.stins) return;
  g.save(); g.beginPath(); g.roundRect(x - 42, y - 140, 84, 54, 7); g.clip(); g.lineWidth = 3; g.lineJoin = 'round'; g.lineCap = 'round';
  if (tip === 'audiometru') {       // două curbe, ca pe o audiogramă, fără nicio valoare
    [[C.galben, 0], [C.violet, 9]].forEach(([col, d], j) => { g.strokeStyle = o.on ? col : C.gri2; g.beginPath(); for (let i = 0; i < 6; i++) { const xx = x - 32 + i * 13, yy = y - 124 + d + (o.on ? Math.sin(i * 1.1 + j * 2 + Math.floor(t * 1.5)) * 5 : 0) + i * 2.2; if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.stroke(); });
  } else {
    g.strokeStyle = o.on ? (tip === 'emg' ? C.portocaliu : C.verde) : C.gri2; g.beginPath();
    for (let i = 0; i <= 42; i++) { const xx = x - 42 + i * 2; const u = i / 42 + (o.on ? t * 0.9 : 0); let yy = y - 113;
      if (o.on && tip === 'emg') { const e = Math.max(0, Math.sin(u * 5)) ** 2; yy += (hash(Math.floor(u * 60)) - 0.5) * (6 + 40 * e); }
      else if (o.on) { const ph = (u * 3) % 1; yy += o.spike ? (ph < 0.12 ? -18 * Math.sin(ph / 0.12 * Math.PI) : 9 * Math.sin((ph - 0.12) / 0.88 * Math.PI)) : Math.sin(u * 40) * 4 + Math.sin(u * 23) * 2; }
      if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
    g.stroke();
  }
  g.restore();
}

function plant(g, x, y, t) {
  paint(g, POLY([[x - 20, y - 34], [x + 20, y - 34], [x + 15, y], [x - 15, y]]), C.portocaliu, mix(C.portocaliu, '#000000', 0.3), [x - 20, y - 34, 40, 34], 4.5);
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.42 + Math.sin(t * 1.3 + i) * 0.03; const lx = x + Math.cos(a) * 46, ly = y - 34 + Math.sin(a) * 46; g.save(); g.translate((x + lx) / 2, (y - 34 + ly) / 2); g.rotate(a); paint(g, ELL(0, 0, 26, 10), C.verde, mix(C.verde, '#000000', 0.3), [-26, -10, 52, 20], 4); g.restore(); }
}
function chair(g, x, y) {
  paint(g, RR(x - 30, y - 58, 60, 34, 9), C.obiect2, null, null, 4.5);
  paint(g, RR(x - 34, y - 28, 68, 26, 9), C.violet, mix(C.violet, '#000000', 0.35), [x - 34, y - 28, 68, 26], 4.5);
  line(g, x - 26, y, x - 26, y + 10, C.alb, 5); line(g, x + 26, y, x + 26, y + 10, C.alb, 5);
}
function microscope(g, x, y) {
  paint(g, RR(x - 34, y - 12, 68, 14, 6), C.obiect2, null, null, 4.5);
  g.save(); g.strokeStyle = C.alb; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 18, y - 12); g.quadraticCurveTo(x + 34, y - 52, x + 4, y - 70); g.stroke(); g.strokeStyle = C.roz; g.lineWidth = 8; g.stroke(); g.restore();
  g.save(); g.translate(x - 4, y - 62); g.rotate(-0.5); paint(g, RR(-9, -34, 18, 58, 6), '#E9EDF4', '#BFC8D9', [-9, -34, 18, 58], 4.5); paint(g, RR(-12, -44, 24, 14, 5), C.obiect2, null, null, 4); g.restore();
  paint(g, RR(x - 26, y - 30, 40, 8, 3), '#E9EDF4', null, null, 3.5);
}
