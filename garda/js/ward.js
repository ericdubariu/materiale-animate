'use strict';
/* „Gardă în haos” · SECȚIA desenată din starea simulării (văzută de sus, ca la Overcooked).
   Harta vine din date (ctx.harta); nimic de aici nu schimbă starea. Efectele (scântei, confetti, cifre care sar)
   pornesc din evenimentele simulării: Ward.eveniment(e, T). */
const Ward = (() => {
  // numele de deasupra capului: cel scris de jucător sau, fără nume, „TU” și „COLEG” (fiecare dispozitiv îl vede pe al lui ca „TU”)
  const nume = (P, eu) => (P.nume ? P.nume + (P.bot && !P.stagiar ? ' · bot' : '') : P.id === eu ? 'TU' : 'COLEG');
  const numeProp = (P, eu) => (P.nume ? P.nume : P.id === eu ? 'Tu' : 'Colegul');
  const CUL_PAC = [C.violet, C.roz, C.verde, C.galben, C.albastru];
  const PAR_COPIL = ['#F0C75E', '#8A5A2B', '#3B2A20', '#C96A2B'];
  let fx = [], tremur = 0, tremurT = -9, scorT = -9, alb = -9, npc = [], usaD = 0, usaT = 0, unghi = {}, panaT = -9;
  // pe telefon scena e desenată de trei ori mai mică: ce trebuie citit (cereri, îndemnuri, strigări, nume) se scrie mai mare
  const mareTel = () => (document.body.classList.contains('compact') ? 1.65 : 1);
  const semnScurt = (s) => { s = String(s).split(':')[0].trim(); return s; };
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const jumpAt = (t, t0, h = 44, d = 0.42) => { const u = (t - t0) / d; return u > 0 && u < 1 ? Math.sin(u * Math.PI) * h : 0; };

  // sexul, când cazul îl spune (câmpul `sex` sau contextul); la un nou-născut se vede mama, cu copilul în brațe
  const sexul = (caz) => { const p = (caz && caz.pacient) || {}; if (p.cine === 'nou-născut') return 'f'; if (p.sex) return p.sex; const c = (caz && caz.context) || ''; return /femeie|adusă/i.test(c) ? 'f' : /bărbat/i.test(c) ? 'b' : ''; };
  function lookPac(q, caz) {
    const r = (k) => hash(q.chip * 0.731 + k * 17.3), copil = /copil/.test((caz && caz.pacient && caz.pacient.cine) || ''), sex = sexul(caz), nn = !!(caz && caz.pacient && caz.pacient.cine === 'nou-născut');
    const batran = /v[âa]rstnic/.test((caz && caz.pacient && caz.pacient.cine) || ''), p = (caz && caz.pacient) || {}, tanar = /\bani\b|student|adolescent|copil|sarcin|coleg|acne|petrecere|bunic|operat/i.test(((caz && caz.context) || '') + ' ' + (p.replica || ''));
    const PAR_ = tanar ? HAIR.filter((c) => c !== '#C9C9C9') : HAIR;      // părul alb numai când nimic din caz nu spune că e tânăr
    const hair = copil ? PAR_COPIL[Math.floor(r(3) * PAR_COPIL.length)] : batran ? '#D5D9E0' : nn ? ['#3B2A20', '#151515', '#8A5A2B', '#C96A2B'][Math.floor(r(3) * 4)] : PAR_[Math.floor(r(3) * PAR_.length)];
    return { col: CUL_PAC[Math.floor(r(1) * CUL_PAC.length)], skin: SKIN[Math.floor(r(2) * SKIN.length)], hair, hs: copil ? (sex === 'f' ? 'long' : 'teen') : sex === 'f' ? ['long', 'bun'][Math.floor(r(4) * 2)] : sex === 'b' ? ['short', 'curly'][Math.floor(r(4) * 2)] : ['short', 'long', 'bun', 'curly'][Math.floor(r(4) * 4)], sc: copil ? 0.88 : 1, copil, bebe: nn ? ['#BFE6FF', '#FFE08A', '#C9F5D9', '#FFD0E4'][Math.floor(r(6) * 4)] : null };
  }

  function eveniment(e, T) {
    if (e.t === 'tratat') {
      const txt = e.tip === 'lama' ? 'IDENTIFICATĂ  +' : e.tip === 'concluzie' ? 'LĂMURIT  +' : 'TRATAT  +';
      fx.push({ k: 'scantei', x: e.x, y: e.y - 110, t0: T, n: 14, R: 150, col: C.verde, dur: 1 }, { k: 'cifra', x: e.x + 10, y: e.y + 70, t0: T, text: txt + e.pts, col: C.verde, size: 58, dur: 2.2 }, { k: 'confetti', x: e.x + 20, y: e.y - 120, t0: T });
      for (let i = 0; i < 6; i++) fx.push({ k: 'stea', x: e.x + (hash(i + e.pid) - 0.5) * 120, y: e.y - 60 - hash(i * 3 + e.pid) * 90, t0: T + 0.25 + i * 0.07 });
      if (e.ultim) fx.push({ k: 'cifra', x: e.x, y: e.y - 230, t0: T + 0.1, text: 'ÎN ULTIMA CLIPĂ!', col: C.galben, size: 54, dur: 2.2 });
      else if (e.serie >= 3) fx.push({ k: 'cifra', x: e.x, y: e.y - 230, t0: T + 0.15, text: 'SERIE ×' + e.serie, col: C.portocaliu, size: 46 + Math.min(5, e.serie) * 3, dur: 1.8 });
      scorT = T + 0.8; alb = T; tremur = 10; tremurT = T;
    }
    else if (e.t === 'gresit') { fx.push({ k: 'cifra', x: e.x, y: e.y - 150, t0: T, text: e.tip === 'medicament' ? 'Nu și-a revenit' : 'Nu e asta', col: C.rosu, size: 44, dur: 2 }); tremur = 16; tremurT = T; }
    else if (e.t === 'plecat') { fx.push({ k: 'cifra', x: e.x, y: e.y - 150, t0: T, text: e.lab ? 'Lama s-a uscat' : e.urg ? 'Preluat la Terapie Intensivă' : 'A plecat', col: C.rosu, size: e.urg ? 40 : 48, dur: 2.2 }); tremur = 20; tremurT = T; }
    else if (e.t === 'asezat') { if (e.urg) { npc.push({ pat: e.pat, t0: T, x: e.x - 60, y: e.y + 26 }); tremur = 8; tremurT = T; } fx.push({ k: 'cifra', x: e.x, y: e.y - (e.urg ? 40 : 300), t0: T, text: e.urg ? 'URGENȚĂ' : 'Pacient nou', col: e.urg ? C.rosu : C.alb, size: e.urg ? 46 : 34, dur: 1.6 }); }
    else if (e.t === 'lama-noua') fx.push({ k: 'cifra', x: e.x + 60, y: e.y - 190, t0: T, text: 'Lamă nouă', col: C.roz, size: 38, dur: 1.8 }, { k: 'scantei', x: e.x, y: e.y - 150, t0: T, n: 10, R: 90, col: C.roz, dur: 0.8 });
    else if (e.t === 'prins') fx.push({ k: 'scantei', x: e.x, y: e.y - 110, t0: T, n: 8, R: 70, col: C.galben, dur: 0.6 }, { k: 'cifra', x: e.x, y: e.y - 190, t0: T, text: 'Prins!', col: C.galben, size: 34, dur: 0.9 });
    else if (e.t === 'cazut') fx.push({ k: 'scantei', x: e.x, y: e.y - 10, t0: T, n: 6, R: 46, col: C.gri, dur: 0.5 });
    else if (e.t === 'cutie-gata') fx.push({ k: 'scantei', x: e.x || 0, y: e.y || 0, t0: T, n: 8, R: 70, col: C.portocaliu, dur: 0.7, tava: true });
    else if (e.t === 'pana') { tremur = 26; tremurT = T; panaT = T; }
    else if (e.t === 'siguranta') { fx.push({ k: 'scantei', x: e.x, y: e.y, t0: T, n: 9, R: 80, col: C.galben, dur: 0.45 }); tremur = 5; tremurT = T; }
    else if (e.t === 'curent') { alb = T; fx.push({ k: 'cifra', x: e.x, y: e.y + 150, t0: T, text: 'Curentul e înapoi!', col: C.galben, size: 46, dur: 1.8 }); }
    else if (e.t === 'final') { fx = []; npc = []; }
  }

  /* ---------- decorul, din hartă ---------- */
  function podea(g, h) {
    const c = h.camera, x0 = c.x, y0 = c.y, x1 = c.x + c.w, y1 = c.y + c.h; g.strokeStyle = '#161616'; g.lineWidth = 2; g.beginPath();
    if (h.podea === 'romb') for (let d = -c.h; d < c.w; d += 96) { g.moveTo(x0 + d, y0); g.lineTo(x0 + d + c.h, y1); g.moveTo(x0 + d + c.h, y0); g.lineTo(x0 + d, y1); }
    else if (h.podea === 'scandura') for (let y = y0, r = 0; y <= y1; y += 58, r++) { g.moveTo(x0, y); g.lineTo(x1, y); for (let x = x0 + (r % 3) * 120; x <= x1; x += 360) { g.moveTo(x, y); g.lineTo(x, y + 58); } }
    else if (h.podea === 'fagure') for (let r = 0; r * 52 < c.h + 60; r++) for (let q = 0; q * 120 < c.w + 80; q++) { const x = x0 + q * 120 + (r % 2) * 60, y = y0 + r * 52; g.moveTo(x, y); g.lineTo(x + 30, y + 17); g.lineTo(x + 30, y + 52); g.moveTo(x, y); g.lineTo(x - 30, y + 17); }
    else { for (let x = x0; x <= x1; x += 89) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = y0; y <= y1; y += 76) { g.moveTo(x0, y); g.lineTo(x1, y); } }
    g.stroke();
  }
  function ghirlanda(g, T, x0, x1, y) {           // de sărbători: becuri colorate pe perete
    const cols = [C.rosu, C.galben, C.verde, C.albastru, C.roz], n = Math.round((x1 - x0) / 178), pas = (x1 - x0) / n;
    g.save(); g.strokeStyle = '#4a4a4a'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < n; i++) { const a = x0 + i * pas; g.moveTo(a, y); g.quadraticCurveTo(a + pas / 2, y + 34, a + pas, y); } g.stroke();
    for (let i = 0; i < n * 4; i++) { const u = ((i % 4) + 0.5) / 4, a = x0 + Math.floor(i / 4) * pas, x = a + u * pas, yy = y + 34 * 2 * u * (1 - u) + 9, on = Math.sin(T * 2.1 + i * 1.7) > -0.35, col = cols[i % 5]; if (on) { g.globalAlpha = 0.25; g.fillStyle = col; g.beginPath(); g.arc(x, yy, 13, 0, 7); g.fill(); g.globalAlpha = 1; } g.fillStyle = on ? col : mix(col, '#000000', 0.62); g.beginPath(); g.ellipse(x, yy, 5.5, 7.5, 0, 0, 7); g.fill(); }
    g.restore();
  }
  function camera(g, T, h, S, ctx, o) {
    const c = h.camera, x0 = c.x, y0 = c.y, x1 = c.x + c.w, y1 = c.y + c.h, uy = h.usa.y;
    g.fillStyle = '#000'; g.fillRect(-40, -40, W + 80, H + 80);
    g.save(); g.beginPath(); g.rect(x0, y0, c.w, c.h); g.clip();
    podea(g, h);
    g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 8; g.globalAlpha = 0.5;
    const a = h.aparate[0], f = h.farmacie, l = h.laborator;
    if (h.linii) h.linii.forEach(([col, pts]) => { g.strokeStyle = C[col] || col; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); });
    else {
      if (a) { g.strokeStyle = C.albastru; g.beginPath(); g.moveTo(x0, uy); g.lineTo(a.x - 108, uy); g.lineTo(a.x - 108, a.y + 50); g.stroke(); }
      if (f) { g.strokeStyle = C.portocaliu; g.beginPath(); g.moveTo(x0, uy + 26); g.lineTo(f.x + 175, uy + 26); g.lineTo(f.x + 175, f.y + 490); g.stroke(); }
      if (l) { g.strokeStyle = C.roz; g.beginPath(); g.moveTo(x0, uy + 52); g.lineTo(l.x - 80, uy + 52); g.lineTo(l.x - 80, l.y + 43); g.lineTo(l.x, l.y + 43); g.stroke(); }
    }
    g.globalAlpha = 1;
    (h.uda || []).forEach((u) => {
      g.save(); g.fillStyle = 'rgba(0,183,255,.20)'; g.strokeStyle = 'rgba(0,183,255,.75)'; g.lineWidth = 4; g.beginPath(); g.ellipse(u.x, u.y, u.rx, u.ry, 0, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 5; for (let i = 0; i < 3; i++) { const xx = u.x - u.rx * 0.5 + i * u.rx * 0.42 + Math.sin(T * 1.2 + i) * 6, yy = u.y - u.ry * 0.25 + (i % 2) * u.ry * 0.5; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 30, yy); g.stroke(); } g.restore();
    });
    g.restore();
    paint(g, RR(x0, y0 - 100, c.w, 100, 0), '#101010', null, null, 5);
    if (Acc.sarbatori(new Date())) ghirlanda(g, T, x0 + 6, h.farmacie && !h.farmacie.tip && h.farmacie.x > 1300 ? h.farmacie.x - 6 : x1 - 6, y0 - 96);
    g.save(); g.strokeStyle = C.alb; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
    g.moveTo(x0, y0); g.lineTo(x0, uy - 90); g.moveTo(x0, uy + 90); g.lineTo(x0, y1); g.lineTo(x1, y1); g.lineTo(x1, y0); g.stroke(); g.restore();
    // ușa glisantă: se deschide când trece cineva
    const linga = S.pac.some((q) => (q.st === 'vine' || q.st === 'pleaca') && Math.abs(q.x - x0) < 170 && Math.abs(q.y - uy) < 130), dt = clamp(T - usaT, 0, 0.1); if (!o.pip) { usaT = T; usaD += ((linga ? 1 : 0) - usaD) * Math.min(1, dt * 9); }
    if (usaD < 0.98) { const lung = 88 * (1 - usaD); g.save(); g.strokeStyle = C.albastru; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, uy - 88); g.lineTo(x0, uy - 88 + lung); g.moveTo(x0, uy + 88); g.lineTo(x0, uy + 88 - lung); g.stroke(); g.restore(); }
    paint(g, RR(x0 - 18, uy - 105, 36, 18, 5), C.obiect2, null, null, 4); paint(g, RR(x0 - 18, uy + 87, 36, 18, 5), C.obiect2, null, null, 4);
    paint(g, RR(x0 + 14, uy - 73, 58, 146, 12), '#06222e', null, null, 4, C.albastru);
    g.save(); g.strokeStyle = C.albastru; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const yy of [uy - 33, uy, uy + 33]) { g.beginPath(); g.moveTo(x0 + 34, yy - 10); g.lineTo(x0 + 52, yy); g.lineTo(x0 + 34, yy + 10); g.stroke(); } g.restore();
    if (!h.tejghele || uy > 700) pill(g, x0 + 166, uy - 39, 'INTRARE', { size: 22, w: 800, fill: '#111', c: C.alb, ow: 3.5, ls: 2, h: 38 });
    h.paturi.forEach((b, i) => { if (!placaSus(h, b)) bedPlaque(g, b.x, b.top - 62, i + 1); });
    const jos = h.aparate.filter((ap) => ap.y > y0 + 400), sus = h.aparate.filter((ap) => ap.y <= y0 + 400);      // aparat parcat jos: eticheta e sub el, nu pe peretele de sus
    [[jos, (v) => v[0].y + 48], [sus, () => y0 - 50]].forEach(([v, y]) => { if (v.length) pill(g, (Math.min(...v.map((z) => z.x)) + Math.max(...v.map((z) => z.x))) / 2, y(v), 'APARATE', { size: 22, w: 800, fill: C.albastru, c: '#000', ow: 4, ls: 2, h: 40 }); });
    h.aparate.forEach((ap) => { g.save(); g.strokeStyle = C.albastru; g.globalAlpha = 0.7; g.lineWidth = 4; g.setLineDash([14, 10]); g.strokeRect(ap.x - 56, ap.y - 64, 112, 84); g.restore(); });
    const d = h.decor || {};
    (d.scaune || []).forEach((p) => chair(g, p[0], p[1]));
  }
  // patul de lângă un perete despărțitor: numărul ar cădea sub perete, așa că se pune pe el, desenat după
  const placaSus = (h, b) => (h.tejghele || []).some((t) => b.x > t.x - 30 && b.x < t.x + t.w + 30 && b.top - 62 > t.y - 30 && b.top - 62 < t.y + t.h + 40);
  // tejghea joasă: nu se trece peste ea, dar cutiile zboară
  function tejghea(g, t, i) {
    const f = Math.min(34, t.h * 0.6);
    paint(g, RR(t.x, t.y, t.w, t.h, 10), '#151515', null, null, 5);
    g.save(); g.strokeStyle = '#2c2c2c'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); for (let x = t.x + 58; x < t.x + t.w - 20; x += 92) { g.moveTo(x, t.y + t.h - f + 9); g.lineTo(x, t.y + t.h - 8); } g.stroke(); g.restore();
    paint(g, RR(t.x, t.y, t.w, t.h - f, 10), '#3a3a3a', null, null, 4.5);
    if (t.h - f < 26) return;
    const cy = t.y + (t.h - f) / 2, n = t.w > t.h ? Math.floor(t.w / 260) : 0;           // câteva lucruri de birou pe ea
    for (let k = 0; k < n; k++) {
      const x = t.x + 90 + k * 260 + hash(k + i * 7) * 60, fel = Math.floor(hash(k * 3 + i) * 4);
      if (fel === 0) { paint(g, RR(x - 20, cy - 11, 40, 22, 3), '#F4F4F4', null, null, 0); line(g, x - 12, cy - 4, x + 10, cy - 4, '#9a9a9a', 3); line(g, x - 12, cy + 4, x + 4, cy + 4, '#9a9a9a', 3); }
      else if (fel === 1) { paint(g, CIRC(x, cy, 11), C.roz, null, null, 3.5); paint(g, CIRC(x, cy, 5), '#3b2314', null, null, 0); }
      else if (fel === 2) { paint(g, RR(x - 24, cy - 12, 48, 24, 4), '#111', null, null, 3.5); paint(g, RR(x - 18, cy - 7, 36, 14, 2), '#0C4A63', null, null, 0); }
      else { paint(g, RR(x - 15, cy - 9, 30, 18, 4), C.albastru, null, null, 3.5); line(g, x - 5, cy, x + 5, cy, C.alb, 3.5); line(g, x, cy - 5, x, cy + 5, C.alb, 3.5); }
    }
  }
  function tablou(g, T, h, S) {                    // cutia cu siguranțe, pe peretele de sus
    if (!h.tablou) return; const x = h.tablou.x, y = h.camera.y - 50, on = Sim.curentOn(S), c = S.curent, cl = !on && Math.sin(T * 10) > 0;
    paint(g, RR(x - 44, y - 40, 88, 80, 10), '#26262a', '#151518', [x - 44, y - 40, 88, 80], 5, on ? C.alb : cl ? C.galben : C.alb);
    const p = POLY([[x - 24, y - 26], [x - 38, y + 2], [x - 27, y + 2], [x - 33, y + 26], [x - 12, y - 6], [x - 23, y - 6], [x - 15, y - 26]]); paint(g, p, on ? C.galben : cl ? C.galben : '#6b5a00', null, null, 0);
    paint(g, RR(x + 2, y - 26, 28, 52, 6), '#0c0c0c', null, null, 3.5); const u = on ? 0 : c ? 1 - c.ap / Sim.SIG : 0;
    paint(g, RR(x + 6, y - 22 + u * 22, 20, 22, 4), on ? C.verde : C.rosu, null, null, 3);
    if (!on) { paint(g, CIRC(x + 40, y - 36, 7), cl ? C.rosu : '#4a0d0d', null, null, 3); }
  }
  function reteta(g, S, x, y, on) {              // ce pregătește farmacia acum
    const q = S.farm.coada[0]; if (!q) return;
    const txt = on ? 'Rp/ ' + cap(q.nume) : 'Fără curent', w = TW(g, txt, { size: 24, w: 800, f: FT }) + 92, x0 = x - w / 2;
    paint(g, RR(x0, y, w, 54, 12), on ? '#FFFFFF' : C.galben, null, null, 0); TX(g, txt, x0 + 18, y + 36, { size: 24, w: 800, f: FT, c: '#000' });
    ring(g, x0 + w - 30, y + 27, 14, 1 - q.ramas / q.total, on ? C.portocaliu : '#7a6600', 6, on ? '#d0d0d0' : '#c9a800');
    if (S.farm.coada.length > 1) pill(g, x0 + w + 26, y + 27, '+' + (S.farm.coada.length - 1), { size: 20, w: 800, fill: '#111', ow: 3, h: 34, padX: 10 });
  }
  function farmacieMica(g, T, S, h) {
    const f = h.farmacie, x = f.x, y = f.y, cols = [C.galben, C.portocaliu, C.verde, C.violet, C.roz, C.albastru];
    paint(g, RR(x, y, 330, 196, 14), '#0F0F0F', null, null, 5); paint(g, RR(x + 14, y + 30, 302, 62, 10), '#060606', null, null, 4);
    for (let i = 0; i < 6; i++) { const col = cols[(i * 5 + 1) % 6], bx = x + 30 + i * 47, by = y + 42; paint(g, RR(bx, by, 34, 42, 6), col, mix(col, '#000000', 0.3), [bx, by, 34, 42], 3.5); g.fillStyle = '#fff'; g.fillRect(bx + 2, by + 16, 30, 9); }
    pill(g, x + 165, y + 6, 'FARMACIE', { size: 24, w: 800, fill: C.portocaliu, c: '#000', ow: 4, ls: 2, h: 40 });
    paint(g, RR(x, y + 102, 330, 94, 12), C.obiect, '#141414', [x, y + 102, 330, 94], 5); paint(g, RR(x, y + 102, 330, 26, 12), '#3c3c3c', null, null, 4); paint(g, RR(x + 106, y + 114, 118, 70, 12), '#0a0a0a', null, null, 4);
    const tv = S.farm.tava, n = tv.length; tv.forEach((c, i) => medBox(g, x + 165 + (i - (n - 1) / 2) * 70, y + 150 + Math.sin(T * 4 + i) * 3, cap(c.nume), c.col, 1, true));
    reteta(g, S, x + 165, y + 40, Sim.curentOn(S));
  }
  function farmacie(g, T, S, h) {
    const f = h.farmacie; if (f.tip === 'mica') return farmacieMica(g, T, S, h); g.save(); g.translate(f.x - 1470, f.y - 150);
    paint(g, RR(1470, 150, 370, 462, 14), '#0F0F0F', null, null, 5);
    pill(g, 1655, 196, 'FARMACIE', { size: 28, w: 800, fill: C.portocaliu, c: '#000', ow: 4, ls: 2, h: 46 });
    paint(g, RR(1500, 236, 310, 232, 12), '#060606', null, null, 4.5);
    const cols = [C.galben, C.portocaliu, C.verde, C.violet, C.roz, C.albastru];
    for (let r = 0; r < 3; r++) {
      line(g, 1508, 306 + r * 72, 1802, 306 + r * 72, C.alb, 4);
      for (let i = 0; i < 6; i++) { const col = cols[(i * 5 + r * 2) % 6], x = 1522 + i * 47, y = 262 + r * 72; paint(g, RR(x, y, 34, 42, 6), col, mix(col, '#000000', 0.3), [x, y, 34, 42], 3.5); g.fillStyle = '#fff'; g.fillRect(x + 2, y + 16, 30, 9); paint(g, RR(x, y, 34, 42, 6), null, null, null, 3.5); }
    }
    paint(g, RR(1470, 492, 370, 120, 12), C.obiect, '#141414', [1470, 492, 370, 120], 5);
    paint(g, RR(1470, 492, 370, 30, 12), '#3c3c3c', null, null, 4);
    paint(g, RR(1586, 506, 118, 86, 12), '#0a0a0a', null, null, 4);
    const tv = S.farm.tava, n = tv.length;
    tv.forEach((c, i) => { const x = 1645 + (i - (n - 1) / 2) * 70, bob = Math.sin(T * 4 + i) * 3; medBox(g, x, 548 + bob, cap(c.nume), c.col, 1, true); });
    reteta(g, S, 1655, 420, Sim.curentOn(S));
    g.restore();
  }
  // targa: pacientul întins, împins de un paramedic; se vede numai pe drum
  function targa(g, x, y, t, L, face) {
    const f = face || 1, cl = Math.sin(t * 14) > 0;
    person(g, { x: x - f * 108, y: y + 2, kind: 'doc', col: C.rosu, halat: '#FFE1E1', skin: '#F2B88F', hair: '#151515', hs: 'short', face: f, walk: t * 14, moving: true, t, seed: 3, mouth: 'open' });
    g.save(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(x, y + 4, 92, 13, 0, 0, 7); g.fill(); g.restore();
    for (const d of [-54, 54]) { line(g, x + d, y - 34, x + d, y - 10, C.alb, 6); paint(g, CIRC(x + d, y - 6, 9), '#111', null, null, 4); }
    paint(g, RR(x - 84, y - 60, 168, 28, 12), '#E9EDF4', '#BFC8D9', [x - 84, y - 60, 168, 28], 5);
    paint(g, RR(x + (f > 0 ? 30 : -78), y - 78, 48, 24, 10), '#FFFFFF', '#D3DAE8', [x + (f > 0 ? 30 : -78), y - 78, 48, 24], 4);
    const hx = x + f * 54, hy = y - 88; paint(g, CIRC(hx, hy, 21), L.skin, mix(L.skin, '#8a4a2a', 0.22), [hx - 21, hy - 21, 42, 42], 4.5);
    paint(g, POLY([[hx + f * 4, hy - 21], [hx + f * 22, hy - 10], [hx + f * 23, hy + 8], [hx + f * 10, hy + 2], [hx + f * 2, hy - 10]]), L.hair, null, null, 3.5);
    line(g, hx - f * 9, hy - 5, hx - f * 3, hy - 5, INK, 3.5); paint(g, CIRC(hx - f * 9, hy + 8, 3), INK, null, null, 0);
    paint(g, RR(x - (f > 0 ? 82 : 34), y - 92, 116, 42, 18), L.col, mix(L.col, '#000000', 0.32), [x - (f > 0 ? 82 : 34), y - 92, 116, 42], 5);
    paint(g, RR(x + f * 84 - 8, y - 82, 16, 18, 5), cl ? C.rosu : '#5a1010', null, null, 3.5);
    if (cl) { g.save(); g.globalAlpha = 0.28; g.fillStyle = C.rosu; g.beginPath(); g.arc(x + f * 84, y - 74, 46, 0, 7); g.fill(); g.restore(); }
  }
  // la urgențe: cât timp mai e și ce semne are, pe perete, deasupra patului (le vede și cel care aleargă)
  function fisaPerete(g, q, caz, b, T) {
    const semne = (caz.semne || []).map(semnScurt), sec = Math.max(0, Math.ceil(q.rab * q.rabS)), rosu = q.crono && q.rab < 0.35, pu = rosu ? 0.5 + 0.5 * Math.sin(T * 11) : 0;
    let sz = 20, L; for (; sz >= 16; sz--) { L = []; semne.forEach((s) => wrapLines(g, s, 186, { size: sz, w: 700 }).forEach((l, i) => L.push([l, i === 0]))); if (L.length * (sz + 4) <= 104) break; }
    if (L.length * (sz + 4) > 104) { L = L.slice(0, 5); L[4] = ['…', false]; }
    const h = Math.max(82, L.length * (sz + 4) + 20), x = b.x - 142, y = b.top - 22 - h;
    paint(g, RR(x, y, 284, h, 16), 'rgba(18,2,2,.94)', null, null, 4 + pu * 3, C.rosu);
    if (q.crono) { ring(g, x + 38, y + h / 2, 25, q.rab, rosu ? C.rosu : q.rab < 0.6 ? C.galben : C.alb, 7, '#3a1212'); TX(g, String(sec), x + 38, y + h / 2 + 9.5, { size: 26 + pu * 4, w: 800, f: FT, al: 'center', c: rosu ? C.rosu : C.alb }); }
    else icoSiren(g, x + 38, y + h / 2 + 6, 0.62, T * 0.5);
    let yy = y + (h - L.length * (sz + 4)) / 2 + sz * 0.92; L.forEach(([l, prim]) => { if (prim && l !== '…') paint(g, CIRC(x + 80, yy - sz * 0.32, 3.5), C.rosu, null, null, 0); TX(g, l, x + 91, yy, { size: sz, w: 700 }); yy += sz + 4; });
  }
  function lamaLab(g, q, h, T) {
    const l = h.laborator, x = l.x + 90, y = l.y - 118, pu = Math.sin(T * 5) * 4, rosu = q.rab < 0.25;
    paint(g, CIRC(x, y + pu * 0.4, 31), '#1a0510', null, null, 0); ring(g, x, y + pu * 0.4, 31, q.rab, rosu ? C.rosu : C.roz, 7, '#3b1023'); icoLama(g, x, y + pu * 0.4, 0.95);
  }
  function icoLama(g, x, y, s, col = C.alb) { g.save(); g.translate(x, y); g.rotate(-0.32); paint(g, RR(-21 * s, -9 * s, 42 * s, 18 * s, 3 * s), '#FBE9F1', null, null, 3.5 * s, col); paint(g, CIRC(4 * s, 0, 5 * s), C.roz, null, null, 0); g.restore(); }
  /* întunericul: noaptea, la garda de 24 de ore și când cade curentul. Se vede doar ce luminează cineva sau ceva */
  let nb = null;
  function intuneric(g, S, ctx, T, d, o) {
    const h = ctx.harta, G = Sim.geo(h), on = Sim.curentOn(S); if (!nb) { nb = document.createElement('canvas'); nb.width = 480; nb.height = 270; }
    const k = nb.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, 480, 270); k.fillStyle = 'rgba(0,2,10,' + d + ')'; k.fillRect(0, 0, 480, 270);
    k.setTransform(0.25, 0, 0, 0.25, 0, 0); k.globalCompositeOperation = 'destination-out';
    const lum = (x, y, r, a) => { const gr = k.createRadialGradient(x, y, r * 0.15, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(0.6, 'rgba(0,0,0,' + a * 0.72 + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = gr; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); };
    S.juc.forEach((P) => {
      const x = P.x, y = P.y - 66; lum(x, y, P.stagiar ? 150 : 250, 1); if (P.stagiar) return;
      const t = Math.atan2(P.dy, P.dx); let u = unghi[P.id] == null ? t : unghi[P.id], df = t - u; while (df > Math.PI) df -= 2 * Math.PI; while (df < -Math.PI) df += 2 * Math.PI; u += df * 0.16; if (!o.pip) unghi[P.id] = u;       // lanterna se întoarce lin
      const gr = k.createRadialGradient(x, y, 40, x, y, 620); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(0.7, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = gr; k.beginPath(); k.moveTo(x, y); k.arc(x, y, 620, u - 0.4, u + 0.4); k.closePath(); k.fill();
    });
    S.pac.forEach((q) => { const b = G.paturi[q.pat]; if (q.lab) lum(b.x, b.sy - 150, 150, 0.85); else if (q.st === 'asteapta') lum(b.x, b.top + (q.urg ? 60 : 150), q.urg ? 210 : 165, on ? 0.6 : 0.3); });
    if (on) { if (G.tava) lum(G.tava.x, G.tava.y, S.farm.tava.length ? 230 : 170, S.farm.tava.length ? 0.95 : 0.6); S.ap.forEach((a) => lum(a.x, a.y - 100, 100, 0.5)); lum(G.usa.x + 40, G.usa.y, 150, 0.5); }
    if (G.tablou && !on) lum(G.tablou.x, G.tablou.y, 90 + Math.sin(T * 10) * 26, 0.9);
    g.save(); g.imageSmoothingEnabled = true; g.drawImage(nb, 0, 0, 480, 270, 0, 0, W, H); g.restore();
  }
  function laborator(g, h) {
    const l = h.laborator; g.save(); g.translate(l.x - 1500, l.y - 862);
    paint(g, RR(1500, 862, 330, 100, 12), C.obiect, '#141414', [1500, 862, 330, 100], 5);
    paint(g, RR(1500, 862, 330, 28, 12), '#3c3c3c', null, null, 4);
    microscope(g, 1590, 872);
    for (let i = 0; i < 4; i++) paint(g, RR(1672 + i * 34, 846, 26, 34, 3), '#FBE9F1', null, null, 3.5, C.roz);
    pill(g, 1665, 806, 'LABORATOR', { size: 22, w: 800, fill: C.roz, c: '#000', ow: 4, ls: 2, h: 40 });
    g.restore();
  }
  function dust(g, a) {
    if (!a.run) return; const f = a.face || 1;
    for (let k = 0; k < 4; k++) { const r = 12 - k * 2.2 + Math.abs(Math.sin(a.walk + k * 1.3)) * 4; g.save(); g.globalAlpha = 0.55 - k * 0.12; g.fillStyle = '#4a4a4a'; g.beginPath(); g.arc(a.x - f * (34 + k * 24), a.y - 6 - k * 3, r, 0, 7); g.fill(); g.restore(); }
    g.save(); g.strokeStyle = C.alb; g.lineCap = 'round'; g.lineWidth = 4;
    for (let k = 0; k < 3; k++) { const y = a.y - 52 - k * 26, x0 = a.x - f * (58 + hash(k + Math.floor(a.walk)) * 26); g.globalAlpha = 0.5 - k * 0.1; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 - f * (46 + k * 12), y); g.stroke(); }
    g.restore();
  }
  function stropi(g, a, T) { g.save(); g.strokeStyle = 'rgba(0,183,255,.9)'; g.lineWidth = 4; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { const u = (T * 3 + k / 6) % 1, an = Math.PI * (1.1 + 0.8 * k / 5), r = 26 + u * 40; g.globalAlpha = 1 - u; g.beginPath(); g.moveTo(a.x + Math.cos(an) * r, a.y + Math.sin(an) * r * 0.5); g.lineTo(a.x + Math.cos(an) * (r + 9), a.y + Math.sin(an) * (r + 9) * 0.5); g.stroke(); } g.restore(); }
  function icoEEG(g, x, y, s, col = C.alb) { g.save(); g.strokeStyle = col; g.lineWidth = 4.5 * s; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 24 * s, y); g.lineTo(x - 12 * s, y); g.lineTo(x - 6 * s, y - 15 * s); g.lineTo(x + 3 * s, y + 13 * s); g.lineTo(x + 9 * s, y); g.lineTo(x + 24 * s, y); g.stroke(); g.restore(); }
  function ticket(g, x, y, o) {
    const sh = o.urgent ? Math.sin(o.t * 40) * 3 : 0, k = outBack(seg(o.age, 0, 0.3)); if (k <= 0) return;
    g.save(); g.translate(x + 88 + sh, y + 48); g.scale(k, k); g.translate(-88, -48);
    paint(g, RR(0, 0, 176, 96, 18), o.urgent ? '#2a0808' : C.panou, null, null, 4.5, o.urgent ? C.rosu : C.alb);
    paint(g, CIRC(34, 36, 22), '#111', null, null, 4, o.urgent ? C.rosu : C.alb); TX(g, o.lab ? 'L' : String(o.bed), 34, 47, { size: 30, w: 800, f: FT, al: 'center', c: o.urgent ? C.rosu : C.alb });
    if (o.icon === 'siren') icoSiren(g, 112, 46, 0.66, o.t); else if (o.icon === 'lama') icoLama(g, 112, 36, 1.2); else if (o.icon === 'eye') icoEye(g, 112, 36, 1.15); else if (o.icon === 'steto') icoStetho(g, 112, 32, 1.0); else if (o.icon === 'chat') icoChat(g, 112, 36, 1.0);
    else if (o.icon === 'pill') icoPill(g, 112, 36, 1.0, C.portocaliu); else if (o.icon === 'eeg') icoEEG(g, 112, 36, 1.0); else if (o.icon === 'walk') { g.save(); g.strokeStyle = C.alb; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 0; i < 3; i++) { g.globalAlpha = 0.35 + 0.65 * ((Math.floor(o.t * 4) + i) % 3 === 2 ? 1 : 0.3); g.beginPath(); g.moveTo(92 + i * 18, 26); g.lineTo(102 + i * 18, 36); g.lineTo(92 + i * 18, 46); g.stroke(); } g.restore(); }
    bar(g, 16, 72, 144, 11, o.frac, o.urgent ? C.rosu : patCol(o.frac));
    g.restore();
  }
  /* cererile dintre cei doi: cine ce a cerut și cine vine; cel căruia i se cere răspunde cu tasta 1 (sau din „Zi-i”, la atingere) */
  function cereri(g, S, T, o) {
    const eu = o.eu || 0, sus = o.xCereri != null, K = mareTel(), z = 21 * K; let y = sus ? 124 + 20 * K : 962, n = 0;      // pe secție stau jos, la mijloc; în consult, sus
    S.cer.forEach((c) => {
      const D = S.juc[c.de], Hh = c.luat != null ? S.juc[c.luat] : null; if (!D || n >= 3) return;
      const d = c.tip === 'aparat' ? S.ap.find((a) => a.tip === c.ap) : null, ce = c.tip === 'aparat' ? (d ? d.scurt : 'aparatul') : 'cutia', unde = ' la patul ' + (c.pat + 1);
      let text, col = D.col, tasta = false;
      if (c.de === eu) text = Hh ? numeProp(Hh, eu) + ' aduce ' + ce + unde : 'Ai cerut ' + ce + unde + '…';
      else if (c.luat === eu) { text = 'Tu duci ' + ce + unde; col = C.verde; }
      else if (Hh) return;
      else { text = numeProp(D, eu) + ' cere ' + ce + unde; tasta = true; }
      const k = outBack(seg(S.t - c.t, 0, 0.25)), pu = tasta ? 0.5 + 0.5 * Math.sin(T * 7) : 0, cuTasta = tasta && !o.atingere;
      const lat = TW(g, text, { size: z, w: 700, f: FX }) + 32 + (cuTasta ? 50 : 0);
      g.save(); g.translate(sus ? o.xCereri : W / 2 - lat / 2, y); g.scale(k, k);
      pill(g, cuTasta ? 50 : 0, 0, text, { al: 'left', size: z, w: 700, f: FX, fill: '#111', c: C.alb, ow: (3.5 + pu * 2.5) * (K > 1 ? 1.4 : 1), out: col, h: 40 * K, padX: 16 });
      if (cuTasta) keycap(g, 20, 0, '1', 0.8);
      g.restore(); y += (sus ? 50 : -48) * K; n++;
    });
    return n;
  }
  function legatura(g, r) {
    const bun = r.stare === 'legat', txt = bun ? (r.ping != null ? Math.round(r.ping) + ' ms' : 'legat') : r.stare === 'reiau' ? 'fără legătură' : r.stare === 'astept' ? 'fără coleg' : '…';
    const col = bun ? (r.ping != null && r.ping > 180 ? C.galben : C.verde) : C.rosu, w = TW(g, txt, { size: 18, w: 700, f: FX }) + 46, x = 1560 - w;
    paint(g, RR(x, 50, w, 32, 16), '#111', null, null, 2.5, C.gri2); paint(g, CIRC(x + 17, 66, 6), col, null, null, 0); TX(g, txt, x + 31, 72.5, { size: 18, w: 700, f: FX, c: C.gri });
  }
  function inima(g, x, y, s, plina) { const p = new Path2D(); p.moveTo(x, y + 14 * s); p.bezierCurveTo(x - 24 * s, y - 2 * s, x - 14 * s, y - 20 * s, x, y - 8 * s); p.bezierCurveTo(x + 14 * s, y - 20 * s, x + 24 * s, y - 2 * s, x, y + 14 * s); p.closePath(); paint(g, p, plina ? C.rosu : '#1d1d1d', null, null, 4, plina ? C.alb : C.gri2); }
  function hud(g, S, ctx, T, o = {}) {
    cereri(g, S, T, o); if (o.retea) legatura(g, o.retea);
    const N = ctx.nivel, bon = S.pac.filter((q) => q.st === 'asteapta' || q.st === 'vine'), st = S.stat || {}, kB = bon.length > 4 ? 0.8 : 1; let x = 40;
    bon.forEach((q) => {
      const prs = Object.values(q.probe), sec = q.rab * q.rabS, urgent = q.st === 'asteapta' && (q.crono ? sec < 25 : q.rab < 0.25);
      const icon = q.lab ? 'lama' : q.st === 'vine' ? (q.urg ? 'siren' : 'walk') : q.rx ? 'pill' : prs.some((p) => p.st === 'gata' && p.util) ? 'eye' : prs.length ? 'eeg' : q.doc != null ? 'steto' : q.urg ? 'siren' : 'chat';
      g.save(); g.translate(x, 20); g.scale(kB, kB); ticket(g, 0, 0, { bed: q.pat + 1, lab: q.lab, icon, frac: q.rab, age: S.t - q.t0, urgent: urgent || (q.crono && q.st === 'vine'), t: T }); g.restore(); x += 190 * kB;
    });
    const sec = Math.max(0, Math.ceil(S.ramas - 1e-6)), low = !N.infinit && S.ramas <= 20, pk = low && S.faza === 'joc' ? 1 + 0.06 * Math.max(0, Math.sin(T * Math.PI * 4)) : 1;
    g.save(); g.translate(960, 66); g.scale(pk, pk);
    paint(g, RR(-118, -36, 236, 72, 36), C.panou, null, null, 4.5, low ? C.rosu : C.alb);
    if (N.infinit) {          // garda de 24 de ore: ora din joc
      const h = Sim.ora(S, N), noapte = h >= 20 || h < 6.9; if (noapte) { paint(g, CIRC(-76, 0, 17), C.galben, null, null, 0); paint(g, CIRC(-68, -6, 15), C.panou, null, null, 0); } else { paint(g, CIRC(-74, 0, 11), C.galben, null, null, 0); for (let i = 0; i < 8; i++) { const u = i * Math.PI / 4 + T * 0.2; line(g, -74 + Math.cos(u) * 16, Math.sin(u) * 16, -74 + Math.cos(u) * 21, Math.sin(u) * 21, C.galben, 4); } }
      TX(g, String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 6) * 10).padStart(2, '0'), 24, 17, { size: 48, w: 800, f: FT, al: 'center' });
    } else {
      icoClock(g, -74, 0, 20, low ? C.rosu : C.alb);
      TX(g, Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), 22, 17, { size: 48, w: 800, f: FT, al: 'center', c: low ? C.rosu : C.alb });
    }
    g.restore();
    if (st.vieti != null) for (let i = 0; i < 3; i++) inima(g, 1120 + i * 52, 66, 1, i < st.vieti);
    const sk = 1 + 0.16 * win(T, scorT, scorT + 0.6, 0.12, 0.4);
    g.save(); g.translate(1740, 66); g.scale(sk, sk);
    paint(g, RR(-140, -36, 280, 72, 36), C.panou, null, null, 4.5);
    icoStar(g, -96, 0, 22); TX(g, String(S.scor).replace(/\B(?=(\d{3})+(?!\d))/g, ' '), 22, 17, { size: 46, w: 800, f: FT, al: 'center', c: C.alb });
    g.restore();
    if (st.serie >= 2 && o.xCereri == null) {       // seria fără greșeală
      const k = 1 + 0.12 * win(T, scorT - 0.8, scorT, 0.1, 0.5); g.save(); g.translate(1690, 131); g.scale(k, k); pill(g, 0, 0, 'serie ×' + st.serie, { size: 23, w: 800, fill: '#1c0e00', c: C.portocaliu, ow: 3, out: C.portocaliu, h: 36, padX: 16 }); g.restore();
    }
    if (!Sim.curentOn(S)) { const pu = 0.5 + 0.5 * Math.sin(T * 8); pill(g, o.xCereri != null ? 1160 : 960, o.xCereri != null ? 66 + 62 : 131, 'Pană de curent: ridicați siguranța', { size: 23 * mareTel(), w: 800, fill: C.galben, c: '#000', ow: 3 + pu * 3, h: 40 * mareTel(), padX: 18 }); }
  }

  /* ---------- ghidul nivelului 1: ce ai de făcut acum, într-un rând, și o săgeată pe țintă ---------- */
  function ghid(S, ctx, P) {
    const G = Sim.geo(ctx.harta);
    if (S.pac.some((x) => x.lab && x.st === 'asteapta' && x.doc == null) && !P.carry && !P.push && !S.pac.some((x) => !x.lab && x.st === 'asteapta')) { const b = G.paturi[G.lab]; return { text: 'E o lamă la laborator. Uită-te la microscop.', x: b.sx, y: b.sy - 300 }; }
    if (P.carry) {
      const q = S.pac.find((x) => x.id === P.carry.pid && x.st === 'asteapta');
      if (q) { const b = G.paturi[q.pat]; return { text: 'Du cutia la patul ' + (q.pat + 1), x: b.sx, y: b.sy - 250 }; }
      return { text: 'Cutia asta nu mai are pacient. O poți arunca.' };
    }
    if (P.push) { const q = S.pac.find((x) => x.st === 'asteapta' && Object.values(x.probe).some((p) => p.st === 'cer')); if (!q) return null; const b = G.paturi[q.pat]; return { text: 'Du aparatul lângă patul ' + (q.pat + 1), x: b.ax, y: b.ay - 310 }; }
    const q = S.pac.find((x) => x.st === 'asteapta' && x.doc == null && !x.lab);
    if (!q) return S.pac.some((x) => x.st === 'vine') ? { text: 'Vine un pacient. Așteaptă-l la pat.' } : null;
    const b = G.paturi[q.pat], prs = Object.values(q.probe), col = S.cer.filter((c) => c.pid === q.id), cerAp = prs.find((p) => p.st === 'cer');
    if (cerAp && !col.some((c) => c.tip === 'aparat')) { const d = S.ap.find((a) => a.tip === cerAp.ap); if (d && d.de == null) return { text: 'Adu ' + d.nume + ' la patul ' + (q.pat + 1), x: d.x, y: d.y - 200 }; }
    if (q.rx && !col.some((c) => c.tip === 'cutie') && G.tava) {
      if (q.rx.st === 'farm') return { text: 'Farmacia pregătește cutia. Mergi la tejghea.', x: G.tava.x, y: G.tava.y - 130 };
      if (q.rx.st === 'gata') return { text: 'Ia cutia de la farmacie', x: G.tava.x, y: G.tava.y - 130 };
      return null;
    }
    if (col.length) return { text: 'Colegul se ocupă. Poți intra iar la pacient.' };
    if (prs.some((p) => p.st === 'merge')) return { text: 'Proba se face. Intră la pacient să vezi rezultatul.', x: b.sx, y: b.sy - 250 };
    return { text: prs.some((p) => p.st === 'gata') ? 'Întoarce-te la patul ' + (q.pat + 1) + ' și hotărăște' : 'Vorbește cu pacientul de la patul ' + (q.pat + 1), x: b.sx, y: b.sy - 250 };
  }

  /* ---------- secția întreagă ---------- */
  function deseneaza(g, S, ctx, T, o = {}) {
    const h = ctx.harta, G = Sim.geo(h), eu = o.eu == null ? 0 : o.eu, on = Sim.curentOn(S), bezna = Sim.intuneric(S, ctx);
    let shx = 0, shy = 0; const ta = T - tremurT;
    if (!o.pip && ta >= 0 && ta < 0.4) { const a = tremur * (1 - ta / 0.4); shx = (hash(Math.floor(T * 60)) - 0.5) * a; shy = (hash(Math.floor(T * 60) + 7) - 0.5) * a; }
    g.save(); g.translate(shx, shy);
    camera(g, T, h, S, ctx, o); tablou(g, T, h, S);
    const culcat = {}; S.pac.forEach((q) => { if (q.urg && q.st === 'asteapta') culcat[q.pat] = q; });
    h.paturi.forEach((b, i) => {
      const q = culcat[i], lk = q ? lookPac(q, ctx.cazuri[q.caz]) : null, rau = q && q.rab < 0.35;
      bed(g, b.x, b.top, q ? { lying: { skin: lk.skin, hair: lk.hair, hs: lk.hs === 'long' || lk.hs === 'bun' ? 'short' : lk.hs, col: lk.col, eyes: 'closed', mouth: 'o' }, breath: Math.sin(T * (rau ? 5 : 2.6)) * 3 } : {});
    });
    S.pac.forEach((q) => {
      if (q.st !== 'asteapta' || q.lab || (q.crono ? q.rab >= 0.35 : q.rab >= 0.25)) return; const b = h.paturi[q.pat], pu = 0.5 + 0.5 * Math.sin(T * 12);
      g.save(); g.strokeStyle = C.rosu; g.lineWidth = 8 + pu * 6; g.globalAlpha = 0.55 + 0.45 * pu; g.beginPath(); g.roundRect(b.x - 112, b.top - 28, 224, 290, 26); g.stroke(); g.restore();
    });
    if (h.farmacie) farmacie(g, T, S, h); if (h.laborator) { laborator(g, h); const ql = S.pac.find((q) => q.lab && q.st === 'asteapta'); if (ql) lamaLab(g, ql, h, T); }
    const L = [], criza = typeof Raw !== 'undefined' ? Raw.criza(T) : false, aprins = {};
    (h.tejghele || []).forEach((t, i) => L.push({ y: t.y + t.h - 12, f: () => tejghea(g, t, i) }));
    ((h.decor || {}).plante || []).forEach((p, i) => L.push({ y: p[1], f: () => plant(g, p[0], p[1], T + i * 2) }));
    (h.uda || []).forEach((u) => L.push({ y: u.y - u.ry + 6, f: () => { const x = u.x + u.rx * 0.72, y = u.y - u.ry + 4; paint(g, POLY([[x - 20, y], [x - 11, y - 50], [x + 11, y - 50], [x + 20, y]]), C.galben, mix(C.galben, '#000000', 0.25), [x - 20, y - 50, 40, 50], 4); TX(g, '!', x, y - 14, { size: 30, w: 800, f: FT, al: 'center', c: '#000' }); } }));
    S.ap.forEach((d) => {
      const q = d.pat != null && d.de == null ? Sim.pacLaPat(S, d.pat) : null, pr = q ? Object.values(q.probe).find((x) => x.ap === d.tip) : null;
      const merge = !!(pr && q.st === 'asteapta' && (pr.st === 'merge' || pr.st === 'gata')) && on;
      let lk = null; if (merge) { aprins[q.id] = d.tip; lk = lookPac(q, ctx.cazuri[q.caz]); }
      L.push({ y: d.y, f: () => cart(g, d.x, d.y, T, { tip: d.tip, stins: !on, on: merge, spike: merge && d.tip === 'eeg' && criza, connectTo: merge ? (d.tip === 'emg' ? [q.x + 32, q.y - 62 * lk.sc] : [q.x + 16, q.y - 134 * lk.sc]) : null }) });
    });
    S.pac.forEach((q) => {
      if (q.lab || culcat[q.pat] === q) return;
      const lk = lookPac(q, ctx.cazuri[q.caz]), sit = q.st === 'asteapta' || q.st === 'bine', tb = 2.2 - (q.ramas || 0);
      if (q.urg && (q.st === 'vine' || (q.st === 'pleaca' && !q.ok))) { L.push({ y: q.y, f: () => targa(g, q.x, q.y, T, lk, q.face || 1) }); return; }
      const A = { x: q.x, y: q.y, kind: 'pat', sit, col: lk.col, skin: lk.skin, hair: lk.hair, hs: lk.hs, sc: lk.sc, bebe: lk.bebe, face: sit ? (q.doc != null ? -1 : 0) : q.face, walk: q.walk, moving: q.moving && !sit, t: T, seed: q.id * 1.7,
        eyes: q.ok ? 'happy' : aprins[q.id] === 'eeg' && criza ? 'wide' : 'open', mouth: q.ok ? 'smile' : (q.st === 'pleaca' || q.rab < 0.3) ? 'sad' : 'neutral', eeg: aprins[q.id] === 'eeg', casti: aprins[q.id] === 'audiometru',
        jump: q.st === 'bine' ? jumpAt(tb, 0.05, 40) + jumpAt(tb, 0.6, 30) : 0 };
      L.push({ y: q.y, f: () => person(g, A) });
    });
    // paramedicul care a adus targa se întoarce la ușă (doar desen)
    npc = npc.filter((n) => { const dr = [[n.x, n.y]].concat(G.paturi[n.pat].iesire || []); let s = (T - n.t0) * 330; for (let i = 1; i < dr.length; i++) { const dx = dr[i][0] - dr[i - 1][0], dy = dr[i][1] - dr[i - 1][1], l = Math.hypot(dx, dy); if (s <= l) { const x = dr[i - 1][0] + dx * s / l, y = dr[i - 1][1] + dy * s / l; L.push({ y, f: () => person(g, { x, y, kind: 'doc', col: C.rosu, halat: '#FFE1E1', skin: '#F2B88F', hair: '#151515', hs: 'short', face: Math.abs(dx) > 6 ? Math.sign(dx) : -1, walk: s / 21, moving: true, t: T, seed: 3 }) }); return true; } s -= l; } return false; });
    const acts = [];
    S.juc.forEach((P) => {
      const ch = Look.mic(P.chip), qc = P.consult != null ? S.pac.find((x) => x.id === P.consult) : null, ud = G.uda.some((u) => ((P.x - u.x) / u.rx) ** 2 + ((P.y - u.y) / u.ry) ** 2 < 1);
      const A = { x: P.x, y: P.y, kind: 'doc', col: P.col, name: nume(P, eu), nk: o.pip ? 1 : mareTel() > 1 ? 1.45 : 1, skin: ch.skin, hair: ch.hair, hs: ch.hs, fh: ch.fh, ochi: ch.ochi, acc: ch.acc, halat: ch.halat, face: P.moving ? P.face : (P.consult != null ? 1 : P.face), walk: P.walk, moving: P.moving, run: P.run, t: T, seed: P.id * 1.3 + 1,
        carry: P.carry ? { label: cap(P.carry.nume), col: P.carry.col } : null, busy: P.consult != null && !P.moving ? (qc && qc.lab ? 'clip' : 'chat') : null, armsUp: Math.max(win(S.t, P.arunc - 0.02, P.arunc + 0.42, 0.08, 0.25), ud && P.moving ? 0.7 : 0), mouth: ud && P.moving ? 'open' : 'smile', eyes: ud && P.moving ? 'wide' : 'open' };
      acts.push(A); L.push({ y: P.y, f: () => { if (ud && P.moving) stropi(g, A, T); else dust(g, A); person(g, A); } });
    });
    S.cutii.forEach((c) => { if (c.st === 'jos') L.push({ y: c.y, f: () => medBox(g, c.x, c.y - 18, cap(c.nume), c.col, 1, true, c.rot || 0) }); });
    L.sort((a, b) => a.y - b.y).forEach((d) => d.f());
    h.paturi.forEach((b, i) => { if (placaSus(h, b)) bedPlaque(g, b.x, b.top - 44, i + 1); });
    S.pac.forEach((q) => { if (q.urg && q.st === 'asteapta') fisaPerete(g, q, ctx.cazuri[q.caz], h.paturi[q.pat], T); });
    if (bezna > 0.02) intuneric(g, S, ctx, T, bezna, o);
    if (bezna > 0.3) S.pac.forEach((q) => { if (!q.crono || q.st !== 'asteapta') return; const b = h.paturi[q.pat], r = 190 + Math.sin(T * 6) * 18, gr = g.createRadialGradient(b.x, b.top + 40, 20, b.x, b.top + 40, r); gr.addColorStop(0, 'rgba(255,60,60,.26)'); gr.addColorStop(1, 'rgba(255,60,60,0)'); g.fillStyle = gr; g.fillRect(b.x - r, b.top + 40 - r, r * 2, r * 2); });
    acts.forEach((A) => { if (A.carry) pill(g, A.x + (A.face || 0) * 6, A.y - 226, A.carry.label, { size: 20 * A.nk * 1.05, w: 800, f: FT, fill: '#FFFFFF', c: '#000', ow: 0, padX: 12, h: 30 * A.nk }); });
    // răbdarea, deasupra fiecărui pacient care așteaptă
    S.pac.forEach((q) => { if (q.st !== 'asteapta' || q.lab || q.crono) return; if (q.urg) { const b = h.paturi[q.pat]; bar(g, b.x - 46, b.top + 92, 92, 12, q.rab, patCol(q.rab), '#3a3a3a'); return; } const lk = lookPac(q, ctx.cazuri[q.caz]); bar(g, q.x - 46, q.y - 186 * lk.sc - 8, 92, 12, q.rab, patCol(q.rab), '#3a3a3a'); });
    // cutii în zbor
    S.cutii.forEach((c) => {
      if (c.st !== 'zbor') return;
      g.save(); g.strokeStyle = C.alb; g.lineWidth = 4; g.setLineDash([10, 12]); g.globalAlpha = 0.6; g.beginPath();
      for (let i = 0; i <= 12; i++) { const u = Math.min(1, c.u) * i / 12, x = lerp(c.x0, c.x1, u), y = lerp(c.y0, c.y1, u) - Math.sin(u * Math.PI) * 190; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke(); g.restore();
      medBox(g, c.x, c.y - c.z, '', c.col, 1.1, false, c.rot); pill(g, c.x, c.y - c.z - 46, cap(c.nume), { size: 20, w: 800, f: FT, fill: '#FFFFFF', c: '#000', ow: 0, padX: 12, h: 30 });
    });
    // ce face E acum
    if (!o.pip && S.faza === 'joc') {
      const P = S.juc[eu], pr = Sim.indemn(S, ctx, P);
      if (pr) {
        const px = clamp(pr.peJuc ? P.x : pr.x, 220, W - 320), py = Math.max(150, pr.peJuc ? P.y - 236 : pr.y) - 6 * Math.sin(T * 5);
        if (o.atingere) pill(g, px, py, pr.text, { size: 24 * mareTel(), w: 800, fill: '#111', ow: 3.5, h: 44 * mareTel() });
        else { keycap(g, px - 62, py, 'E'); pill(g, px - 30, py, pr.text, { al: 'left', size: 22, w: 800, fill: '#111', ow: 3.5, h: 40 }); }
      } else if (P && P.carry && !o.atingere) { const py = P.y - 270; pill(g, clamp(P.x, 200, W - 200), py, 'Spațiu: aruncă', { size: 19, w: 700, fill: '#111', c: C.gri, ow: 2.5, out: C.gri2, h: 34 }); }
    }
    // strigările rapide, când colegul e om: ce spune fiecare tastă acum
    const strig = !o.pip && !o.atingere && S.faza === 'joc' && S.juc.some((x) => x.id !== eu && !x.bot) && S.juc[eu] ? Strigari.lista(S, ctx, eu) : null;
    if (strig) {
      const lat = strig.map((x) => TW(g, x.scurt, { size: 18, w: 600 })); let x = W - 44 - lat.reduce((a, b) => a + b + 62, -22);
      strig.forEach((st, i) => { keycap(g, x + 15, 1046, String(i + 1), 0.62, C.gri); TX(g, st.scurt, x + 36, 1052.5, { size: 18, w: 600, c: C.gri }); x += lat[i] + 62; });
    }
    // cererea pe care am luat-o eu: o săgeată verde pe ce am de luat, apoi pe patul la care îl duc
    if (!o.pip && S.faza === 'joc') {
      const P = S.juc[eu], k = P && P.consult == null ? S.cer.find((c) => c.luat === eu) : null;
      if (k) {
        let tx = null, ty = 0; const b = G.paturi[k.pat];
        if (k.tip === 'aparat') { const d = S.ap.find((a) => a.tip === k.ap); if (d && P.push === d.id) { tx = b.ax; ty = b.ay - 310; } else if (d && d.de == null) { tx = d.x; ty = d.y - 200; } }
        else if (P.carry && P.carry.id === k.rx) { tx = b.sx; ty = b.sy - 250; }
        else if (S.farm.tava.some((c) => c.id === k.rx) && G.tava) { tx = G.tava.x; ty = G.tava.y - 130; }
        else { const j = S.cutii.find((c) => c.id === k.rx && c.st === 'jos'); if (j) { tx = j.x; ty = j.y - 110; } }
        if (tx != null) { const yy = Math.max(120, ty) + Math.sin(T * 6) * 9; paint(g, POLY([[tx - 22, yy - 26], [tx + 22, yy - 26], [tx, yy + 6]]), C.verde, null, null, 4.5); }
      }
    }
    if (!o.pip && S.faza === 'joc' && ctx.nivel.ghid) {
      const P = S.juc[eu], gh = P && P.consult == null && !S.cer.some((c) => c.luat === eu) ? ghid(S, ctx, P) : null;        // cât duci ceva cerut de coleg, ghidul tace: săgeata verde îți arată drumul
      if (gh) {
        const K = mareTel(); pill(g, strig ? 500 : W / 2, K > 1 ? 1036 : 1046, gh.text, { size: 25 * K, w: 700, f: FX, fill: '#111', c: C.alb, ow: 3.5 * K, out: C.galben, h: 46 * K, padX: 22 });
        if (gh.x != null && Math.hypot(P.x - gh.x, P.y - (gh.y + 250)) > 230) { const yy = Math.max(120, gh.y) + Math.sin(T * 6) * 9; paint(g, POLY([[gh.x - 22, yy - 26], [gh.x + 22, yy - 26], [gh.x, yy + 6]]), C.galben, null, null, 4.5); }
      }
    }
    // efecte
    const tv = G.tava;
    fx = fx.filter((f) => T - f.t0 < 3);
    fx.forEach((f) => {
      const age = T - f.t0, x = f.tava && tv ? tv.x : f.x, y = f.tava && tv ? tv.y : f.y;
      if (f.k === 'scantei') sparkles(g, x, y, age, f.n, f.R, f.col, f.dur);
      else if (f.k === 'cifra') popup(g, clamp(x, 260, W - 260), y, f.text, age, f.col, { size: f.size, dur: f.dur });
      else if (f.k === 'confetti') confetti(g, x, y, age);
      else if (f.k === 'stea' && age > 0 && age < 0.75) { const u = age / 0.75, e = u * u * (3 - 2 * u); icoStar(g, lerp(x, 1644, e), lerp(y, 66, e) - Math.sin(u * Math.PI) * 120, 20 - 6 * u, C.galben, 3); }
    });
    if (!o.pip) {
      const pan = T - panaT; if (pan >= 0 && pan < 0.5) { g.save(); g.globalAlpha = (Math.floor(pan * 16) % 2 ? 0.55 : 0) * (1 - pan); g.fillStyle = '#FFFFFF'; g.fillRect(-40, -40, W + 80, H + 80); g.restore(); }
      if (S.faza === 'joc') { const cr = S.pac.filter((q) => q.crono && q.st === 'asteapta' && q.rab < 0.5).reduce((m, q) => Math.max(m, 1 - q.rab * 2), 0); if (cr > 0) { const gr = g.createRadialGradient(W / 2, H / 2, 520, W / 2, H / 2, 1120); gr.addColorStop(0, 'rgba(255,30,30,0)'); gr.addColorStop(1, 'rgba(255,30,30,' + (0.12 + 0.3 * cr) * (0.75 + 0.25 * Math.sin(T * 7)) + ')'); g.fillStyle = gr; g.fillRect(-40, -40, W + 80, H + 80); } }
      const da = T - alb; if (da >= 0 && da < 0.22) { g.save(); g.globalAlpha = 0.4 * (1 - da / 0.22); g.fillStyle = '#FFFFFF'; g.fillRect(-40, -40, W + 80, H + 80); g.restore(); }
      S.juc.forEach((P) => { if (!P.zice) return; const age = S.t - P.zice.t; if (age < 0 || age > 2.8) return; bubble(g, P.x, P.y - 226, P.zice.text, age, { tag: nume(P, eu), mic: true, col: '#000', a: clamp((2.8 - age) / 0.2), size: mareTel() > 1 ? 44 : 28, maxW: mareTel() > 1 ? 620 : 380 }); });
    }
    g.restore();
    if (!o.pip) hud(g, S, ctx, T, o);
  }

  return { deseneaza, eveniment, hud, lookPac, cap, nume, numeProp };
})();
