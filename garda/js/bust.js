'use strict';
/* Personaje mari (bust), pentru scena față în față și pentru copertă.
   Originea = centrul capului, raza capului ≈ 100. turn: -1 (privește spre stânga) … +1 (spre dreapta). */
const LOOKS = {
  ondulat: { skin: '#FFD2A8', hair: '#4A2E20', brow: '#2B1A12', browW: 10, wx: 1 },       // șaten închis, ondulat, cărare pe mijloc, mustață + barbă scurtă pe bărbie
  lateral: { skin: '#FFDCC2', hair: '#A67C52', brow: '#8A6440', browW: 7, wx: 0.95 },   // scurt, șaten deschis, într-o parte, mustață + cioc
  teen: { skin: '#FFD9B8', hair: '#F0C75E', brow: '#B58E36', browW: 7, wx: 0.97, par: 'teen' },
};
const INK = '#16101c';
const HEADP = (() => { const p = new Path2D(); p.moveTo(-100, -8); p.bezierCurveTo(-100, -74, -60, -108, 0, -108); p.bezierCurveTo(60, -108, 100, -74, 100, -8); p.bezierCurveTo(100, 56, 62, 102, 0, 102); p.bezierCurveTo(-62, 102, -100, 56, -100, -8); p.closePath(); return p; })();
// fața ovală: puțin mai lungă, cu bărbia mai plină
const HEADO = (() => { const p = new Path2D(); p.moveTo(-96, -8); p.bezierCurveTo(-96, -74, -59, -108, 0, -108); p.bezierCurveTo(59, -108, 96, -74, 96, -8); p.bezierCurveTo(96, 40, 82, 78, 48, 100); p.bezierCurveTo(33, 110, 16, 114, 0, 114); p.bezierCurveTo(-16, 114, -33, 110, -48, 100); p.bezierCurveTo(-82, 78, -96, 40, -96, -8); p.closePath(); return p; })();
/* păr ciufulit: val ridicat de pe frunte, cărare puțin spre stânga, smocuri care ies în lături și o șuviță căzută pe frunte, în dreapta.
   Același desen la mare și la mic (ow = grosimea conturului în unitățile de aici; fin = cu firele din interior) */
const CIUF = (() => { const p = new Path2D(); p.moveTo(-106, 8);
  p.bezierCurveTo(-118, 4, -126, -6, -127, -18); p.bezierCurveTo(-138, -14, -152, -18, -163, -31); p.bezierCurveTo(-150, -31, -140, -36, -134, -46);
  p.bezierCurveTo(-146, -62, -148, -84, -140, -101); p.bezierCurveTo(-149, -103, -155, -109, -158, -118); p.bezierCurveTo(-147, -115, -137, -117, -130, -122);
  p.bezierCurveTo(-114, -146, -90, -161, -62, -159); p.bezierCurveTo(-47, -158, -36, -152, -28, -143);
  p.bezierCurveTo(-14, -164, 24, -174, 54, -163); p.bezierCurveTo(80, -157, 99, -146, 110, -130); p.bezierCurveTo(123, -135, 137, -131, 147, -120); p.bezierCurveTo(139, -117, 134, -112, 132, -105);
  p.bezierCurveTo(147, -90, 153, -68, 148, -45); p.bezierCurveTo(154, -35, 160, -26, 163, -11); p.bezierCurveTo(155, -16, 150, -17, 144, -15); p.bezierCurveTo(143, 2, 136, 17, 120, 30); p.bezierCurveTo(119, 21, 116, 16, 109, 13);
  p.bezierCurveTo(105, -4, 102, -22, 94, -38); p.bezierCurveTo(84, -60, 66, -82, 40, -91);
  p.bezierCurveTo(26, -96, 8, -98, -8, -97); p.bezierCurveTo(-32, -97, -56, -94, -72, -80); p.bezierCurveTo(-86, -66, -94, -46, -97, -24); p.bezierCurveTo(-98, -12, -100, 0, -106, 8); p.closePath(); return p; })();
const SUVITE = [[[-2, -126], [34, -108, 60, -70, 82, -4], [91, -44, 88, -88, 70, -124]], [[-22, -118], [8, -112, 30, -86, 46, -48], [50, -76, 42, -104, 26, -126]]].map(([a, b, c]) => { const v = new Path2D(); v.moveTo(...a); v.bezierCurveTo(...b); v.bezierCurveTo(...c); return v; });
const AFARA_CIUF = (() => { const p = new Path2D(); p.rect(-300, -300, 600, 600); p.addPath(CIUF); return p; })();       // tot ce nu e păr: acolo șuvițele au nevoie de contur
function parCiufulit(g, hair, hsh, hhl, ow, fin) {
  paint(g, CIUF, hair, hsh, [-150, -170, 300, 196], ow); g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const v of fin ? [SUVITE[1], SUVITE[0]] : [SUVITE[0]]) { g.fillStyle = hair; g.fill(v); g.save(); g.clip(AFARA_CIUF, 'evenodd'); g.strokeStyle = C.inl; g.lineWidth = fin ? 5 : ow * 0.42; g.stroke(v); g.restore(); }
  // firele: de la cărare în lături, cu luciu
  g.strokeStyle = hsh; g.lineWidth = fin ? 5.5 : ow * 0.45; g.beginPath(); g.moveTo(-28, -142); g.bezierCurveTo(-20, -128, -8, -114, 8, -104); if (fin) { g.moveTo(-31, -140); g.bezierCurveTo(-54, -132, -72, -112, -80, -84); g.moveTo(-96, -136); g.bezierCurveTo(-120, -116, -130, -90, -128, -58); g.moveTo(20, -160); g.bezierCurveTo(72, -154, 112, -124, 126, -84); g.moveTo(30, -118); g.bezierCurveTo(70, -108, 100, -76, 108, -34); } g.stroke();
  g.strokeStyle = hhl; g.globalAlpha = 0.5; g.lineWidth = fin ? 6 : ow * 0.55; g.beginPath();
  g.moveTo(-46, -144); g.bezierCurveTo(-82, -144, -112, -118, -119, -78); g.moveTo(-10, -140); g.bezierCurveTo(30, -154, 84, -140, 116, -94);
  if (fin) { g.moveTo(-48, -122); g.bezierCurveTo(-76, -114, -98, -90, -106, -52); g.moveTo(18, -128); g.bezierCurveTo(66, -128, 106, -94, 118, -46); g.moveTo(132, -72); g.quadraticCurveTo(139, -44, 131, -12); g.moveTo(-122, -42); g.quadraticCurveTo(-124, -26, -115, -8); g.moveTo(22, -104); g.bezierCurveTo(48, -84, 68, -56, 78, -24); }
  g.stroke(); g.restore();
}
function hairOndulat() { const p = new Path2D(); p.moveTo(-117, 8); p.bezierCurveTo(-137, -14, -131, -58, -119, -84); p.bezierCurveTo(-111, -124, -76, -153, -40, -155); p.bezierCurveTo(-22, -157, -6, -151, 4, -141); p.bezierCurveTo(14, -153, 34, -159, 52, -156); p.bezierCurveTo(84, -153, 114, -125, 121, -86); p.bezierCurveTo(133, -58, 137, -14, 117, 8);
  p.bezierCurveTo(109, 2, 101, -8, 95, -22); p.bezierCurveTo(87, -46, 71, -72, 45, -86); p.bezierCurveTo(31, -93, 17, -97, 6, -98); p.bezierCurveTo(-6, -97, -22, -93, -36, -86); p.bezierCurveTo(-62, -72, -80, -46, -90, -22); p.bezierCurveTo(-98, -8, -107, 2, -117, 8); p.closePath(); return p; }
function hairLateral() { const p = new Path2D(); p.moveTo(-101, -2); p.bezierCurveTo(-113, -62, -93, -121, -44, -137); p.bezierCurveTo(6, -160, 86, -151, 107, -86); p.bezierCurveTo(114, -58, 108, -26, 101, -2); p.bezierCurveTo(99, -28, 94, -48, 80, -60); p.bezierCurveTo(44, -81, -16, -87, -60, -68); p.bezierCurveTo(-78, -56, -92, -32, -101, -2); p.closePath(); return p; }
function hairTeen() { const p = new Path2D(); p.moveTo(-104, -4); p.bezierCurveTo(-114, -72, -80, -128, 0, -132); p.bezierCurveTo(80, -128, 114, -72, 104, -4); p.lineTo(92, -32); p.lineTo(74, -60); p.lineTo(58, -22); p.lineTo(34, -64); p.lineTo(12, -20); p.lineTo(-12, -66); p.lineTo(-36, -22); p.lineTo(-58, -62); p.lineTo(-78, -26); p.lineTo(-92, -42); p.closePath(); return p; }
function hairScurt() { const p = new Path2D(); p.moveTo(-103, -4); p.bezierCurveTo(-114, -72, -82, -130, 0, -134); p.bezierCurveTo(82, -130, 114, -72, 103, -4); p.bezierCurveTo(100, -34, 90, -54, 72, -64); p.bezierCurveTo(30, -84, -34, -82, -72, -62); p.bezierCurveTo(-90, -52, -100, -32, -103, -4); p.closePath(); return p; }
function hairLung() { const p = new Path2D(); p.moveTo(-110, 80); p.bezierCurveTo(-128, 22, -124, -70, -84, -112); p.bezierCurveTo(-52, -142, 52, -142, 84, -112); p.bezierCurveTo(124, -70, 128, 22, 110, 80); p.bezierCurveTo(100, 52, 96, 12, 90, -18); p.bezierCurveTo(80, -58, 48, -84, 4, -96); p.bezierCurveTo(-44, -84, -80, -58, -90, -18); p.bezierCurveTo(-96, 12, -100, 52, -110, 80); p.closePath(); return p; }
function stache(g, cx, cy, w, th, col) {
  const p = new Path2D(); p.moveTo(cx - w, cy + 8); p.quadraticCurveTo(cx - w * 0.45, cy - th, cx, cy - th * 0.35); p.quadraticCurveTo(cx + w * 0.45, cy - th, cx + w, cy + 8);
  p.quadraticCurveTo(cx + w * 0.45, cy + th * 0.45, cx, cy + th * 0.8); p.quadraticCurveTo(cx - w * 0.45, cy + th * 0.45, cx - w, cy + 8); p.closePath(); g.fillStyle = col; g.fill(p);
}
function sleeve(g, x0, y0, x1, y1, col) {
  g.save(); g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
  g.strokeStyle = C.alb; g.lineWidth = 78; g.stroke(); g.strokeStyle = C.inl; g.lineWidth = 64; g.stroke(); g.strokeStyle = col; g.lineWidth = 54; g.stroke(); g.restore();
}

/* o: x,y,s, look, kind 'doc'|'pat', col, turn, eyes 'open'|'happy'|'closed'|'stare', gaze, brow, mouth, eeg, hold, side */
function bust(g, o) {
  const L = typeof o.look === 'object' ? o.look : LOOKS[o.look], lk = L.par || o.look, s = o.s || 1, turn = o.turn || 0, dx = turn * 16, col = o.col || C.albastru;
  const fhk = L.fh !== undefined ? L.fh : (lk === 'ondulat' || lk === 'lateral' ? lk : '');      // barba și mustața: ale presetării, dacă înfățișarea nu spune altceva
  const skin = L.skin, sk2 = mix(skin, '#8a4a2a', 0.24), hair = L.hair, hsh = mix(hair, '#000000', 0.35), hhl = mix(hair, '#FFFFFF', 0.32);
  const pat = o.kind === 'pat', hal = L.halat || '#FFFFFF', halU = hal === '#FFFFFF' ? '#C3CDE0' : mix(hal, '#000000', 0.3);
  g.save(); g.translate(o.x, o.y); g.scale(s, s);
  // ---- părul din spate (lung, coc), apoi gât și trunchi
  if (lk === 'lung') paint(g, RR(-124 * L.wx, -100, 248 * L.wx, 306, 106), hair, hsh, [-124, -100, 248, 306], 7);
  if (lk === 'coc') paint(g, CIRC(-dx * 0.4, -134, 42), hair, hsh, [-42, -176, 84, 84], 7);
  paint(g, RR(-31, 70, 62, 84, 22), skin, sk2, [-31, 70, 62, 84], 7);
  if (pat) {
    const b = new Path2D(); b.moveTo(-42, 120); b.bezierCurveTo(-104, 124, -144, 150, -150, 228); b.lineTo(-154, 430); b.lineTo(154, 430); b.lineTo(150, 228); b.bezierCurveTo(144, 150, 104, 124, 42, 120); b.quadraticCurveTo(0, 152, -42, 120); b.closePath();
    paint(g, b, col, mix(col, '#000000', 0.32), [-154, 120, 308, 310], 0);
    g.save(); g.clip(b); g.strokeStyle = rgba('#000000', 0.26); g.lineWidth = 12; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 46, 110); g.lineTo(i * 46, 440); g.stroke(); } g.restore();
    paint(g, b, null, null, null, 7);
    paint(g, POLY([[-44, 118], [0, 180], [44, 118], [30, 112], [0, 154], [-30, 112]]), mix(col, '#FFFFFF', 0.6), null, null, 5, C.inl);
    [230, 292].forEach((yy) => paint(g, CIRC(0, yy, 8), '#FFFFFF', null, null, 3.5, C.inl));
  } else {
    const b = new Path2D(); b.moveTo(-48, 120); b.bezierCurveTo(-122, 124, -174, 150, -180, 232); b.lineTo(-184, 430); b.lineTo(184, 430); b.lineTo(180, 232); b.bezierCurveTo(174, 150, 122, 124, 48, 120); b.quadraticCurveTo(0, 152, -48, 120); b.closePath();
    paint(g, b, hal, halU, [-184, 120, 368, 310], 7);
    paint(g, POLY([[-58, 122], [58, 122], [0, 258]]), col, mix(col, '#000000', 0.3), [-58, 122, 116, 136], 5, C.inl);
    paint(g, POLY([[-52, 118], [-106, 182], [-36, 228]]), hal, null, null, 5, C.inl);
    paint(g, POLY([[52, 118], [106, 182], [36, 228]]), hal, null, null, 5, C.inl);
    line(g, 0, 260, 0, 430, C.inl, 5);
    [304, 362].forEach((yy) => paint(g, CIRC(17, yy, 7), '#FFFFFF', null, null, 4, C.inl));
    if (o.hold !== 'tablet') { paint(g, RR(78, 290, 66, 60, 8), null, null, null, 5, C.inl); line(g, 97, 270, 97, 308, col, 9);
      paint(g, RR(-142, 284, 64, 42, 7), '#FFFFFF', null, null, 4.5, C.inl); g.fillStyle = col; g.fillRect(-140, 286, 60, 13); line(g, -132, 308, -90, 308, C.inl, 3.5); line(g, -132, 317, -106, 317, C.inl, 3.5); }
    // stetoscop
    const t1 = new Path2D(); t1.moveTo(-42, 114); t1.bezierCurveTo(-72, 170, -68, 224, -58, 262);
    const t2 = new Path2D(); t2.moveTo(42, 114); t2.bezierCurveTo(68, 160, 64, 198, 54, 224);
    g.save(); g.lineCap = 'round';
    for (const [w, c] of [[16, C.inl], [10, col]]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(t1); g.stroke(t2); }
    g.restore();
    paint(g, CIRC(-56, 278, 21), '#DDE3EF', '#AEB8CC', [-77, 257, 42, 42], 5, C.inl); paint(g, CIRC(-56, 278, 8), '#FFFFFF', null, null, 3.5, C.inl);
    line(g, 54, 224, 41, 248, C.inl, 8); line(g, 54, 224, 68, 246, C.inl, 8); paint(g, CIRC(41, 250, 6.5), INK, null, null, 0); paint(g, CIRC(68, 248, 6.5), INK, null, null, 0);
  }
  // ---- cap
  for (const sd of [-1, 1]) {
    if (turn * sd > 0.45) continue; const ex = sd * 97 * L.wx - dx * 0.35;
    paint(g, ELL(ex, 12, 15, 23), skin, null, null, 7); g.fillStyle = sk2; g.beginPath(); g.ellipse(ex + sd * 1.5, 12, 6, 12, 0, 0, 7); g.fill();
  }
  g.save(); g.scale(L.wx, 1);
  const CAP = L.fata === 'ovala' ? HEADO : HEADP; paint(g, CAP, skin, null, null, 0);
  g.save(); g.clip(CAP);
  g.fillStyle = mix(skin, '#8a4a2a', 0.14); g.beginPath(); g.ellipse(74, 126, 120, 62, -0.25, 0, 7); g.fill();
  if (fhk === 'ondulat') {
    g.fillStyle = mix(hair, skin, 0.4); const p = new Path2D(); p.moveTo(-78, 48); p.bezierCurveTo(-60, 100, -30, 112, 0, 112); p.bezierCurveTo(30, 112, 60, 100, 78, 48); p.lineTo(68, 56); p.bezierCurveTo(54, 86, 28, 96, 0, 96); p.bezierCurveTo(-28, 96, -54, 86, -68, 56); p.closePath(); g.fill(p);
    g.beginPath(); g.ellipse(dx * 0.5, 94, 19, 11, 0, 0, 7); g.fill();
  } else if (fhk === 'fin') {        // barbă abia crescută, doar pe marginea bărbiei
    g.fillStyle = mix(hair, skin, 0.42); const y1 = L.fata === 'ovala' ? 11 : 0, p = new Path2D(); p.moveTo(-60, 76 + y1); p.bezierCurveTo(-44, 90 + y1, -24, 90 + y1, dx * 0.6, 89 + y1); p.bezierCurveTo(24, 90 + y1, 44, 90 + y1, 60, 76 + y1); p.lineTo(60, 124); p.lineTo(-60, 124); p.closePath(); g.fill(p);
  } else if (fhk === 'lateral') { g.fillStyle = mix(hair, '#000000', 0.08); g.beginPath(); g.ellipse(dx * 0.6, 92, 16, 13, 0, 0, 7); g.fill(); }
  g.restore();
  paint(g, CAP, null, null, null, 7);
  g.restore();
  // ---- față
  g.save(); g.globalAlpha = 0.4; g.fillStyle = C.roz; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 62 + dx * 0.8, 46, 17, 11, 0, 0, 7); g.fill(); } g.restore();
  const ey = o.eyes || 'open', gz = (o.gaze || 0) * 5;
  g.save(); g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const sd of [-1, 1]) {
    const ex = sd * 40 + dx, eyy = 6, k = turn * sd > 0 ? 0.86 : 1;
    if (ey === 'happy') { g.lineWidth = 8; g.beginPath(); g.moveTo(ex - 14 * k, eyy + 5); g.quadraticCurveTo(ex, eyy - 14, ex + 14 * k, eyy + 5); g.stroke(); }
    else if (ey === 'closed') { g.lineWidth = 8; g.beginPath(); g.moveTo(ex - 14 * k, eyy); g.quadraticCurveTo(ex, eyy + 10, ex + 14 * k, eyy); g.stroke(); }
    else if (ey === 'stare') { paint(g, ELL(ex, eyy, 19 * k, 21), '#FFFFFF', null, null, 5.5, INK); g.fillStyle = INK; g.beginPath(); g.arc(ex, eyy, 7, 0, 7); g.fill(); }
    else { g.beginPath(); g.ellipse(ex + gz, eyy, 13.5 * k, 18.5, 0, 0, 7); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(ex + gz - 4, eyy - 8, 5, 0, 7); g.fill(); g.beginPath(); g.arc(ex + gz + 4, eyy + 6, 2.2, 0, 7); g.fill(); g.fillStyle = INK;
      if (L.ochi === 'relaxati') {         // pleoapa de sus lăsată puțin, cu linia genelor căzută spre afară
        const lx = ex + gz * 0.7, w = 21 * k; g.save(); g.fillStyle = skin; g.fillRect(lx - w, eyy - 21, w * 2, 42); g.fillStyle = INK; g.beginPath(); g.ellipse(ex + gz, eyy + 1, 15 * k, 18.5, 0, 0, 7); g.fill();
        const pl = new Path2D(); pl.moveTo(lx - sd * w, eyy - 7); pl.quadraticCurveTo(lx, eyy - 12, lx + sd * w, eyy - 3); pl.lineTo(lx + sd * w, eyy - 24); pl.lineTo(lx - sd * w, eyy - 24); pl.closePath(); g.fillStyle = skin; g.fill(pl);
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(ex + gz - 4.5, eyy - 0.5, 4.6, 0, 7); g.fill(); g.beginPath(); g.arc(ex + gz + 4.5, eyy + 8, 2.2, 0, 7); g.fill();
        g.lineWidth = 6; g.beginPath(); g.moveTo(lx - sd * (w - 3), eyy - 7); g.quadraticCurveTo(lx, eyy - 12, lx + sd * w, eyy - 2.5); g.stroke(); g.strokeStyle = sk2; g.lineWidth = 3.5; g.beginPath(); g.moveTo(lx - sd * (w - 9), eyy - 17); g.quadraticCurveTo(lx + sd * 2, eyy - 21, lx + sd * (w - 4), eyy - 13); g.stroke(); g.restore(); }
    }
  }
  const br = o.brow || 0; g.strokeStyle = L.brow; g.lineWidth = L.browW;
  if (L.ochi === 'relaxati') { g.fillStyle = L.brow; for (const sd of [-1, 1]) {        // sprâncene drepte, mai groase spre nas
    const ex = sd * 40 + dx, yi = -27 - br * 8, yo = -24 + br * 5, p = new Path2D(); p.moveTo(ex - sd * 19, yi - 2.5); p.quadraticCurveTo(ex + sd * 4, yi - 9, ex + sd * 24, yo); p.quadraticCurveTo(ex + sd * 3, yi - 1.5, ex - sd * 18, yi + 3.5); p.closePath(); g.fill(p); g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(p); } }
  else for (const sd of [-1, 1]) { const ex = sd * 40 + dx; g.beginPath(); g.moveTo(ex - sd * 18, -30 - br * 8); g.lineTo(ex + sd * 19, -30 + br * 5); g.stroke(); }
  g.strokeStyle = mix(skin, '#8a4a2a', 0.6); g.lineWidth = 5.5; g.beginPath(); g.arc(dx * 1.35, 25, L.fata === 'ovala' ? 10.5 : 9, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke();
  if (fhk === 'fin') { g.save(); g.fillStyle = mix(hair, skin, 0.24); for (const sd of [-1, 1]) { const x0 = dx * 1.1 + sd * 3.5, p = new Path2D(); p.moveTo(x0, 46.5); p.quadraticCurveTo(x0 + sd * 14, 41, x0 + sd * 27, 58); p.quadraticCurveTo(x0 + sd * 12, 51, x0, 52); p.closePath(); g.fill(p); } g.restore(); }
  if (fhk === 'ondulat') stache(g, dx * 1.1, 47, 30, 6.5, mix(hair, '#000000', 0.1));
  if (fhk === 'lateral') stache(g, dx * 1.1, 47, 26, 6.5, mix(hair, '#000000', 0.1));
  if (fhk === 'mustata') stache(g, dx * 1.1, 47, 31, 9, mix(hair, '#000000', 0.1));
  const mx = dx * 1.1, my = 65, mo = o.mouth || 'smile'; g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 7;
  if (mo === 'smile') { g.beginPath(); g.moveTo(mx - 17, my - 4); g.quadraticCurveTo(mx, my + 13, mx + 17, my - 4); g.stroke(); }
  else if (mo === 'neutral') { g.beginPath(); g.moveTo(mx - 12, my); g.lineTo(mx + 12, my); g.stroke(); }
  else if (mo === 'sad') { g.beginPath(); g.moveTo(mx - 14, my + 5); g.quadraticCurveTo(mx, my - 8, mx + 14, my + 5); g.stroke(); }
  else if (mo === 'o') { g.beginPath(); g.ellipse(mx, my + 1, 8, 9, 0, 0, 7); g.fill(); }
  else if (mo === 'talk') { g.beginPath(); g.ellipse(mx, my + 2, 13, 10, 0, 0, 7); g.fill(); g.fillStyle = C.roz; g.beginPath(); g.ellipse(mx, my + 8, 7, 3.5, 0, 0, 7); g.fill(); }
  else if (mo === 'grin') {
    const p = new Path2D(); p.moveTo(mx - 25, my - 8); p.quadraticCurveTo(mx, my + 28, mx + 25, my - 8); p.closePath(); g.fill(p);
    g.save(); g.clip(p); g.fillStyle = '#FFFFFF'; g.fillRect(mx - 25, my - 9, 50, 10); g.fillStyle = C.roz; g.beginPath(); g.ellipse(mx, my + 17, 11, 6, 0, 0, 7); g.fill(); g.restore(); g.lineWidth = 5; g.stroke(p);
  }
  g.restore();
  // ---- păr în față
  g.save(); g.lineCap = 'round';
  if (lk === 'ciufulit') parCiufulit(g, hair, hsh, hhl, 7, true);
  else if (lk === 'ondulat') {
    paint(g, hairOndulat(), hair, hsh, [-137, -159, 274, 170], 7);
    g.strokeStyle = hhl; g.globalAlpha = 0.5; g.lineWidth = 6; g.beginPath();
    g.moveTo(-8, -128); g.bezierCurveTo(-50, -136, -102, -108, -116, -48); g.moveTo(-10, -112); g.bezierCurveTo(-44, -114, -84, -92, -102, -40); g.moveTo(-108, -22); g.quadraticCurveTo(-114, -8, -113, 0);
    g.moveTo(18, -128); g.bezierCurveTo(60, -136, 106, -108, 118, -48); g.moveTo(20, -112); g.bezierCurveTo(52, -114, 88, -92, 104, -40); g.moveTo(110, -22); g.quadraticCurveTo(116, -8, 114, 0); g.stroke();
    g.globalAlpha = 1; g.strokeStyle = C.inl; g.lineWidth = 4.5; g.beginPath(); g.moveTo(6, -98); g.quadraticCurveTo(2, -122, 4, -141); g.stroke();
  } else if (lk === 'lateral') {
    g.save(); g.scale(L.wx, 1); paint(g, hairLateral(), hair, hsh, [-113, -158, 228, 158], 7);
    g.strokeStyle = hhl; g.globalAlpha = 0.55; g.lineWidth = 6; g.beginPath(); g.moveTo(-46, -92); g.bezierCurveTo(-6, -116, 50, -120, 92, -82); g.moveTo(-32, -116); g.bezierCurveTo(8, -138, 56, -138, 90, -112); g.stroke();
    g.globalAlpha = 1; g.strokeStyle = C.inl; g.lineWidth = 4.5; g.beginPath(); g.moveTo(-60, -68); g.quadraticCurveTo(-60, -100, -50, -130); g.stroke(); g.restore();
  } else if (lk === 'scurt' || lk === 'coc' || lk === 'lung') {
    g.save(); g.scale(L.wx, 1); paint(g, lk === 'lung' ? hairLung() : hairScurt(), hair, hsh, [-126, -140, 252, 220], 7);
    g.strokeStyle = hhl; g.globalAlpha = 0.5; g.lineWidth = 6; g.beginPath();
    if (lk === 'lung') { g.moveTo(-10, -118); g.bezierCurveTo(-56, -112, -98, -74, -106, -6); g.moveTo(18, -118); g.bezierCurveTo(60, -112, 100, -74, 108, -6); }
    else { g.moveTo(-70, -92); g.bezierCurveTo(-36, -116, 30, -120, 74, -94); g.moveTo(-40, -116); g.quadraticCurveTo(0, -128, 44, -116); }
    g.stroke(); g.restore();
  } else if (lk === 'cret') {
    const cs = []; for (let i = 0; i < 8; i++) { const a = Math.PI * (1.03 + i * 0.94 / 7); cs.push([Math.cos(a) * 92 * L.wx, -16 + Math.sin(a) * 98]); }
    g.strokeStyle = C.alb; g.lineWidth = 14; cs.forEach((c) => { g.beginPath(); g.arc(c[0], c[1], 37, 0, 7); g.stroke(); });
    cs.forEach((c) => { const gr = g.createLinearGradient(0, c[1] - 37, 0, c[1] + 37); gr.addColorStop(0, hair); gr.addColorStop(1, hsh); g.fillStyle = gr; g.beginPath(); g.arc(c[0], c[1], 37.5, 0, 7); g.fill(); });
    g.strokeStyle = hhl; g.globalAlpha = 0.5; g.lineWidth = 5; cs.forEach((c) => { g.beginPath(); g.arc(c[0], c[1], 22, Math.PI * 1.1, Math.PI * 1.7); g.stroke(); });
  } else { g.save(); g.scale(L.wx, 1); paint(g, hairTeen(), hair, hsh, [-114, -132, 228, 132], 7); g.restore(); }
  g.restore();
  if (o.casti) Acc.mare(g, 'casti', { col: C.verde, dx, par: lk });
  if (L.acc) Acc.mare(g, L.acc, { col, dx, par: lk, t: o.t || 0 });
  if (o.eeg) [[-60, -110], [0, -128], [60, -110]].forEach(([ax, ay]) => paint(g, CIRC(ax, ay, 12), '#FFFFFF', null, null, 5, C.inl));
  // ---- mâini și obiecte
  if (o.bebe) {            // un nou-născut în brațe, înfășat
    g.save(); g.translate(-6, 226 + Math.sin((o.t || 0) * 1.6) * 3); g.rotate(-0.17); paint(g, RR(-138, -60, 276, 122, 60), o.bebe, mix(o.bebe, '#000000', 0.22), [-138, -60, 276, 122], 7);
    line(g, -8, -52, 46, 54, mix(o.bebe, '#000000', 0.3), 6); paint(g, CIRC(-76, -8, 49), skin, sk2, [-125, -57, 98, 98], 5.5, C.inl);
    g.save(); g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(-76 + k * 18 - 8, -10); g.quadraticCurveTo(-76 + k * 18, -3, -76 + k * 18 + 8, -10); g.stroke(); } g.beginPath(); g.ellipse(-76, 13, 6, 6.5, 0, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = hair; g.beginPath(); g.moveTo(-84, -54); g.quadraticCurveTo(-78, -70, -66, -62); g.stroke(); g.restore();
    g.globalAlpha = 0.4; g.fillStyle = C.roz; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(-76 + k * 28, 6, 9, 6, 0, 0, 7); g.fill(); } g.restore();
    paint(g, CIRC(-122, 268, 27), skin, null, null, 5, C.inl); paint(g, CIRC(112, 236, 27), skin, null, null, 5, C.inl);
  }
  const sd = o.side || 1, slv = pat ? col : hal;
  if (o.hold === 'tablet') {
    const t = turn >= 0 ? 1 : -1;
    g.save(); g.translate(t * 82, 326); g.rotate(t * 0.13);
    paint(g, RR(-98, -66, 196, 132, 16), '#1b1b1b', '#0c0c0c', [-98, -66, 196, 132], 7);
    line(g, -14, 0, 14, 0, col, 9); line(g, 0, -14, 0, 14, col, 9); g.restore();
    paint(g, CIRC(t * 82 - 102, 346, 25), skin, null, null, 5, C.inl); paint(g, CIRC(t * 82 + 100, 312, 25), skin, null, null, 5, C.inl);
  } else if (o.hold === 'box') {
    sleeve(g, sd * 150, 214, sd * 226, 96, slv);
    medBox(g, sd * 232, 8, '', o.boxCol || C.galben, 2.2, false, sd * 0.12);
    paint(g, CIRC(sd * 232, 72, 31), skin, null, null, 6, C.inl);
  } else if (o.hold === 'thumb') {
    sleeve(g, sd * 150, 214, sd * 222, 128, slv);
    paint(g, RR(sd * 226 - 13, 30, 26, 58, 13), skin, null, null, 6, C.inl);
    paint(g, CIRC(sd * 228, 100, 34), skin, null, null, 6, C.inl);
    g.save(); g.strokeStyle = C.inl; g.lineWidth = 4.5; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(sd * 228 - sd * 4, 92 + i * 13); g.lineTo(sd * 228 + sd * 24, 92 + i * 13); g.stroke(); } g.restore();
  }
  g.restore();
}
