'use strict';
/* „Gardă în haos” · SECȚIA desenată din starea simulării (văzută de sus, ca la Overcooked).
   Harta vine din date (ctx.harta); nimic de aici nu schimbă starea. Efectele (scântei, confetti, cifre care sar)
   pornesc din evenimentele simulării: Ward.eveniment(e, T). */
const Ward = (() => {
  // numele de deasupra capului: cel scris de jucător sau, fără nume, „TU” și „COLEG” (fiecare dispozitiv îl vede pe al lui ca „TU”)
  const nume = (P, eu) => (P.nume ? P.nume + (P.bot ? ' · bot' : '') : P.id === eu ? 'TU' : 'COLEG');
  const numeProp = (P, eu) => (P.nume ? P.nume : P.id === eu ? 'Tu' : 'Colegul');
  const CUL_PAC = [C.violet, C.roz, C.verde, C.galben, C.albastru];
  const PAR_COPIL = ['#F0C75E', '#8A5A2B', '#3B2A20', '#C96A2B'];
  let fx = [], tremur = 0, tremurT = -9, scorT = -9, alb = -9;
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const jumpAt = (t, t0, h = 44, d = 0.42) => { const u = (t - t0) / d; return u > 0 && u < 1 ? Math.sin(u * Math.PI) * h : 0; };

  function lookPac(q, caz) {
    const r = (k) => hash(q.chip * 0.731 + k * 17.3), copil = /copil/.test((caz && caz.pacient && caz.pacient.cine) || '');
    const batran = /v[âa]rstnic/.test((caz && caz.pacient && caz.pacient.cine) || '');
    const hair = copil ? PAR_COPIL[Math.floor(r(3) * PAR_COPIL.length)] : batran ? '#D5D9E0' : HAIR[Math.floor(r(3) * HAIR.length)];
    return { col: CUL_PAC[Math.floor(r(1) * CUL_PAC.length)], skin: SKIN[Math.floor(r(2) * SKIN.length)], hair, hs: copil ? 'teen' : ['short', 'long', 'bun', 'curly'][Math.floor(r(4) * 4)], sc: copil ? 0.88 : 1, copil };
  }

  function eveniment(e, T) {
    if (e.t === 'tratat') { fx.push({ k: 'scantei', x: e.x, y: e.y - 110, t0: T, n: 14, R: 150, col: C.verde, dur: 1 }, { k: 'cifra', x: e.x + 10, y: e.y + 70, t0: T, text: (e.tip === 'concluzie' ? 'LĂMURIT  +' : 'TRATAT  +') + e.pts, col: C.verde, size: 58, dur: 2.2 }, { k: 'confetti', x: e.x + 20, y: e.y - 120, t0: T }); scorT = T; alb = T; tremur = 10; tremurT = T; }
    else if (e.t === 'gresit') { fx.push({ k: 'cifra', x: e.x, y: e.y - 150, t0: T, text: e.tip === 'concluzie' ? 'Nu e asta' : 'Nu și-a revenit', col: C.rosu, size: 44, dur: 2 }); tremur = 16; tremurT = T; }
    else if (e.t === 'plecat') { fx.push({ k: 'cifra', x: e.x, y: e.y - 150, t0: T, text: 'A plecat', col: C.rosu, size: 48, dur: 2 }); tremur = 20; tremurT = T; }
    else if (e.t === 'asezat') fx.push({ k: 'cifra', x: e.x, y: e.y - 300, t0: T, text: 'Pacient nou', col: C.alb, size: 34, dur: 1.6 });
    else if (e.t === 'prins') fx.push({ k: 'scantei', x: e.x, y: e.y - 110, t0: T, n: 8, R: 70, col: C.galben, dur: 0.6 });
    else if (e.t === 'cazut') fx.push({ k: 'scantei', x: e.x, y: e.y - 10, t0: T, n: 6, R: 46, col: C.gri, dur: 0.5 });
    else if (e.t === 'cutie-gata') fx.push({ k: 'scantei', x: e.x || 0, y: e.y || 0, t0: T, n: 8, R: 70, col: C.portocaliu, dur: 0.7, tava: true });
    else if (e.t === 'final') fx = [];
  }

  /* ---------- decorul, din hartă ---------- */
  function camera(g, T, h) {
    const c = h.camera, x0 = c.x, y0 = c.y, x1 = c.x + c.w, y1 = c.y + c.h, uy = h.usa.y;
    g.fillStyle = '#000'; g.fillRect(-40, -40, W + 80, H + 80);
    g.save(); g.beginPath(); g.rect(x0, y0, c.w, c.h); g.clip();
    g.strokeStyle = '#151515'; g.lineWidth = 2; g.beginPath();
    for (let x = x0; x <= x1; x += 89) { g.moveTo(x, y0); g.lineTo(x, y1); }
    for (let y = y0; y <= y1; y += 76) { g.moveTo(x0, y); g.lineTo(x1, y); }
    g.stroke();
    g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 8; g.globalAlpha = 0.5;
    const a = h.aparate[0], f = h.farmacie, l = h.laborator;
    if (a) { g.strokeStyle = C.albastru; g.beginPath(); g.moveTo(x0, uy); g.lineTo(a.x - 108, uy); g.lineTo(a.x - 108, a.y + 50); g.stroke(); }
    if (f) { g.strokeStyle = C.portocaliu; g.beginPath(); g.moveTo(x0, uy + 26); g.lineTo(f.x + 175, uy + 26); g.lineTo(f.x + 175, f.y + 490); g.stroke(); }
    if (l) { g.strokeStyle = C.roz; g.beginPath(); g.moveTo(x0, uy + 52); g.lineTo(l.x - 80, uy + 52); g.lineTo(l.x - 80, l.y + 43); g.lineTo(l.x, l.y + 43); g.stroke(); }
    g.restore();
    paint(g, RR(x0, y0 - 100, c.w, 100, 0), '#101010', null, null, 5);
    g.save(); g.strokeStyle = C.alb; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
    g.moveTo(x0, y0); g.lineTo(x0, uy - 90); g.moveTo(x0, uy + 90); g.lineTo(x0, y1); g.lineTo(x1, y1); g.lineTo(x1, y0); g.stroke(); g.restore();
    paint(g, RR(x0 - 18, uy - 105, 36, 18, 5), C.obiect2, null, null, 4); paint(g, RR(x0 - 18, uy + 87, 36, 18, 5), C.obiect2, null, null, 4);
    paint(g, RR(x0 + 14, uy - 73, 58, 146, 12), '#06222e', null, null, 4, C.albastru);
    g.save(); g.strokeStyle = C.albastru; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const yy of [uy - 33, uy, uy + 33]) { g.beginPath(); g.moveTo(x0 + 34, yy - 10); g.lineTo(x0 + 52, yy); g.lineTo(x0 + 34, yy + 10); g.stroke(); } g.restore();
    pill(g, x0 + 166, uy - 39, 'INTRARE', { size: 22, w: 800, fill: '#111', c: C.alb, ow: 3.5, ls: 2, h: 38 });
    h.paturi.forEach((b, i) => bedPlaque(g, b.x, y0 - 50, i + 1));
    h.aparate.forEach((ap) => {
      pill(g, ap.x, ap.y > y0 + 400 ? ap.y + 48 : y0 - 50, 'APARATE', { size: 22, w: 800, fill: C.albastru, c: '#000', ow: 4, ls: 2, h: 40 });      // aparat parcat jos: eticheta e sub el, nu pe peretele de sus
      g.save(); g.strokeStyle = C.albastru; g.globalAlpha = 0.7; g.lineWidth = 4; g.setLineDash([14, 10]); g.strokeRect(ap.x - 56, ap.y - 64, 112, 84); g.restore();
    });
    const d = h.decor || {};
    (d.plante || []).forEach((p, i) => plant(g, p[0], p[1], T + i * 2));
    (d.scaune || []).forEach((p) => chair(g, p[0], p[1]));
  }
  function farmacie(g, T, S, h) {
    const f = h.farmacie; g.save(); g.translate(f.x - 1470, f.y - 150);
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
    const q = S.farm.coada[0];
    if (q) {
      const txt = 'Rp/ ' + cap(q.nume), w = TW(g, txt, { size: 24, w: 800, f: FT }) + 92, x = 1655 - w / 2, y = 420;
      paint(g, RR(x, y, w, 54, 12), '#FFFFFF', null, null, 0); TX(g, txt, x + 18, y + 36, { size: 24, w: 800, f: FT, c: '#000' });
      ring(g, x + w - 30, y + 27, 14, 1 - q.ramas / q.total, C.portocaliu, 6, '#d0d0d0');
      if (S.farm.coada.length > 1) pill(g, x + w + 26, y + 27, '+' + (S.farm.coada.length - 1), { size: 20, w: 800, fill: '#111', ow: 3, h: 34, padX: 10 });
    }
    g.restore();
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
  function icoEEG(g, x, y, s, col = C.alb) { g.save(); g.strokeStyle = col; g.lineWidth = 4.5 * s; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 24 * s, y); g.lineTo(x - 12 * s, y); g.lineTo(x - 6 * s, y - 15 * s); g.lineTo(x + 3 * s, y + 13 * s); g.lineTo(x + 9 * s, y); g.lineTo(x + 24 * s, y); g.stroke(); g.restore(); }
  function ticket(g, x, y, o) {
    const sh = o.urgent ? Math.sin(o.t * 40) * 3 : 0, k = outBack(seg(o.age, 0, 0.3)); if (k <= 0) return;
    g.save(); g.translate(x + 88 + sh, y + 48); g.scale(k, k); g.translate(-88, -48);
    paint(g, RR(0, 0, 176, 96, 18), o.urgent ? '#2a0808' : C.panou, null, null, 4.5, o.urgent ? C.rosu : C.alb);
    paint(g, CIRC(34, 36, 22), '#111', null, null, 4, o.urgent ? C.rosu : C.alb); TX(g, String(o.bed), 34, 47, { size: 30, w: 800, f: FT, al: 'center', c: o.urgent ? C.rosu : C.alb });
    if (o.icon === 'eye') icoEye(g, 112, 36, 1.15); else if (o.icon === 'steto') icoStetho(g, 112, 32, 1.0); else if (o.icon === 'chat') icoChat(g, 112, 36, 1.0);
    else if (o.icon === 'pill') icoPill(g, 112, 36, 1.0, C.portocaliu); else if (o.icon === 'eeg') icoEEG(g, 112, 36, 1.0); else if (o.icon === 'walk') { g.save(); g.strokeStyle = C.alb; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 0; i < 3; i++) { g.globalAlpha = 0.35 + 0.65 * ((Math.floor(o.t * 4) + i) % 3 === 2 ? 1 : 0.3); g.beginPath(); g.moveTo(92 + i * 18, 26); g.lineTo(102 + i * 18, 36); g.lineTo(92 + i * 18, 46); g.stroke(); } g.restore(); }
    bar(g, 16, 72, 144, 11, o.frac, o.urgent ? C.rosu : patCol(o.frac));
    g.restore();
  }
  /* cererile dintre cei doi: cine ce a cerut și cine vine; cel căruia i se cere răspunde cu tasta 1 (sau din „Zi-i”, la atingere) */
  function cereri(g, S, T, o) {
    const eu = o.eu || 0, x0 = o.xCereri || 40; let y = 144, n = 0;
    S.cer.forEach((c) => {
      const D = S.juc[c.de], Hh = c.luat != null ? S.juc[c.luat] : null; if (!D || n >= 3) return;
      const d = c.tip === 'aparat' ? S.ap.find((a) => a.tip === c.ap) : null, ce = c.tip === 'aparat' ? (d ? d.scurt : 'aparatul') : 'cutia', unde = ' la patul ' + (c.pat + 1);
      let text, col = D.col, tasta = false;
      if (c.de === eu) text = Hh ? numeProp(Hh, eu) + ' aduce ' + ce + unde : 'Ai cerut ' + ce + unde + '…';
      else if (c.luat === eu) { text = 'Tu duci ' + ce + unde; col = C.verde; }
      else if (Hh) return;
      else { text = numeProp(D, eu) + ' cere ' + ce + unde; tasta = true; }
      const k = outBack(seg(S.t - c.t, 0, 0.25)), pu = tasta ? 0.5 + 0.5 * Math.sin(T * 7) : 0, cuTasta = tasta && !o.atingere;
      g.save(); g.translate(x0, y); g.scale(k, k);
      pill(g, cuTasta ? 50 : 0, 0, text, { al: 'left', size: 21, w: 700, f: FX, fill: '#111', c: C.alb, ow: 3.5 + pu * 2.5, out: col, h: 40, padX: 16 });
      if (cuTasta) keycap(g, 20, 0, '1', 0.8);
      g.restore(); y += 50; n++;
    });
    return n;
  }
  function legatura(g, r) {
    const bun = r.stare === 'legat', txt = bun ? (r.ping != null ? Math.round(r.ping) + ' ms' : 'legat') : r.stare === 'reiau' ? 'fără legătură' : r.stare === 'astept' ? 'fără coleg' : '…';
    const col = bun ? (r.ping != null && r.ping > 180 ? C.galben : C.verde) : C.rosu, w = TW(g, txt, { size: 18, w: 700, f: FX }) + 46, x = 1560 - w;
    paint(g, RR(x, 50, w, 32, 16), '#111', null, null, 2.5, C.gri2); paint(g, CIRC(x + 17, 66, 6), col, null, null, 0); TX(g, txt, x + 31, 72.5, { size: 18, w: 700, f: FX, c: C.gri });
  }
  function hud(g, S, ctx, T, o = {}) {
    cereri(g, S, T, o); if (o.retea) legatura(g, o.retea);
    let x = 40;
    S.pac.forEach((q) => {
      if (q.st !== 'asteapta' && q.st !== 'vine') return;
      const prs = Object.values(q.probe), urgent = q.st === 'asteapta' && q.rab < 0.25;
      const icon = q.st === 'vine' ? 'walk' : q.rx ? 'pill' : prs.some((p) => p.st === 'gata' && p.util) ? 'eye' : prs.length ? 'eeg' : q.doc != null ? 'steto' : 'chat';
      ticket(g, x, 20, { bed: q.pat + 1, icon, frac: q.rab, age: S.t - q.t0, urgent, t: T }); x += 190;
    });
    const sec = Math.max(0, Math.ceil(S.ramas - 1e-6)), low = S.ramas <= 20, pk = low && S.faza === 'joc' ? 1 + 0.06 * Math.max(0, Math.sin(T * Math.PI * 4)) : 1;
    g.save(); g.translate(960, 66); g.scale(pk, pk);
    paint(g, RR(-118, -36, 236, 72, 36), C.panou, null, null, 4.5, low ? C.rosu : C.alb);
    icoClock(g, -74, 0, 20, low ? C.rosu : C.alb);
    TX(g, Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), 22, 17, { size: 48, w: 800, f: FT, al: 'center', c: low ? C.rosu : C.alb });
    g.restore();
    const sk = 1 + 0.16 * win(T, scorT, scorT + 0.6, 0.12, 0.4);
    g.save(); g.translate(1740, 66); g.scale(sk, sk);
    paint(g, RR(-140, -36, 280, 72, 36), C.panou, null, null, 4.5);
    icoStar(g, -96, 0, 22); TX(g, String(S.scor).replace(/\B(?=(\d{3})+(?!\d))/g, ' '), 22, 17, { size: 46, w: 800, f: FT, al: 'center', c: C.alb });
    g.restore();
  }

  /* ---------- ghidul nivelului 1: ce ai de făcut acum, într-un rând, și o săgeată pe țintă ---------- */
  function ghid(S, ctx, P) {
    const G = Sim.geo(ctx.harta);
    if (P.carry) {
      const q = S.pac.find((x) => x.id === P.carry.pid && x.st === 'asteapta');
      if (q) { const b = G.paturi[q.pat]; return { text: 'Du cutia la patul ' + (q.pat + 1), x: b.sx, y: b.sy - 250 }; }
      return { text: 'Cutia asta nu mai are pacient. O poți arunca.' };
    }
    if (P.push) { const q = S.pac.find((x) => x.st === 'asteapta' && Object.values(x.probe).some((p) => p.st === 'cer')); if (!q) return null; const b = G.paturi[q.pat]; return { text: 'Du aparatul lângă patul ' + (q.pat + 1), x: b.ax, y: b.ay - 310 }; }
    const q = S.pac.find((x) => x.st === 'asteapta' && x.doc == null);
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
    const h = ctx.harta, G = Sim.geo(h), eu = o.eu == null ? 0 : o.eu;
    let shx = 0, shy = 0; const ta = T - tremurT;
    if (!o.pip && ta >= 0 && ta < 0.4) { const a = tremur * (1 - ta / 0.4); shx = (hash(Math.floor(T * 60)) - 0.5) * a; shy = (hash(Math.floor(T * 60) + 7) - 0.5) * a; }
    g.save(); g.translate(shx, shy);
    camera(g, T, h);
    h.paturi.forEach((b) => bed(g, b.x, b.top, {}));
    S.pac.forEach((q) => {
      if (q.st !== 'asteapta' || q.rab >= 0.25) return; const b = h.paturi[q.pat], pu = 0.5 + 0.5 * Math.sin(T * 12);
      g.save(); g.strokeStyle = C.rosu; g.lineWidth = 8 + pu * 6; g.globalAlpha = 0.55 + 0.45 * pu; g.beginPath(); g.roundRect(b.x - 112, b.top - 28, 224, 290, 26); g.stroke(); g.restore();
    });
    if (h.farmacie) farmacie(g, T, S, h); if (h.laborator) laborator(g, h);
    const L = [], criza = typeof Raw !== 'undefined' ? Raw.criza(T) : false, aprins = {};
    S.ap.forEach((d) => {
      const q = d.pat != null && d.de == null ? Sim.pacLaPat(S, d.pat) : null, pr = q ? Object.values(q.probe).find((x) => x.ap === d.tip) : null;
      const on = !!(pr && q.st === 'asteapta' && (pr.st === 'merge' || pr.st === 'gata'));
      let lk = null; if (on) { aprins[q.id] = true; lk = lookPac(q, ctx.cazuri[q.caz]); }
      L.push({ y: d.y, f: () => cart(g, d.x, d.y, T, { on, spike: on && criza, connectTo: on ? [q.x + 16, q.y - 134 * lk.sc] : null }) });
    });
    S.pac.forEach((q) => {
      const lk = lookPac(q, ctx.cazuri[q.caz]), sit = q.st === 'asteapta' || q.st === 'bine', tb = 2.2 - (q.ramas || 0);
      const A = { x: q.x, y: q.y, kind: 'pat', sit, col: lk.col, skin: lk.skin, hair: lk.hair, hs: lk.hs, sc: lk.sc, face: sit ? (q.doc != null ? -1 : 0) : q.face, walk: q.walk, moving: q.moving && !sit, t: T, seed: q.id * 1.7,
        eyes: q.ok ? 'happy' : aprins[q.id] && criza ? 'wide' : 'open', mouth: q.ok ? 'smile' : (q.st === 'pleaca' || q.rab < 0.3) ? 'sad' : 'neutral', eeg: !!aprins[q.id],
        jump: q.st === 'bine' ? jumpAt(tb, 0.05, 40) + jumpAt(tb, 0.6, 30) : 0 };
      L.push({ y: q.y, f: () => person(g, A) });
    });
    const acts = [];
    S.juc.forEach((P) => {
      const ch = Look.mic(P.chip);
      const A = { x: P.x, y: P.y, kind: 'doc', col: P.col, name: nume(P, eu), skin: ch.skin, hair: ch.hair, hs: ch.hs, fh: ch.fh, face: P.moving ? P.face : (P.consult != null ? 1 : P.face), walk: P.walk, moving: P.moving, run: P.run, t: T, seed: P.id * 1.3 + 1,
        carry: P.carry ? { label: cap(P.carry.nume), col: P.carry.col } : null, busy: P.consult != null && !P.moving ? 'chat' : null, armsUp: win(S.t, P.arunc - 0.02, P.arunc + 0.42, 0.08, 0.25), mouth: 'smile' };
      acts.push(A); L.push({ y: P.y, f: () => { dust(g, A); person(g, A); } });
    });
    S.cutii.forEach((c) => { if (c.st === 'jos') L.push({ y: c.y, f: () => medBox(g, c.x, c.y - 18, cap(c.nume), c.col, 1, true, c.rot || 0) }); });
    L.sort((a, b) => a.y - b.y).forEach((d) => d.f());
    acts.forEach((A) => { if (A.carry) pill(g, A.x + (A.face || 0) * 6, A.y - 226, A.carry.label, { size: 20, w: 800, f: FT, fill: '#FFFFFF', c: '#000', ow: 0, padX: 12, h: 30 }); });
    // răbdarea, deasupra fiecărui pacient care așteaptă
    S.pac.forEach((q) => { if (q.st !== 'asteapta') return; const lk = lookPac(q, ctx.cazuri[q.caz]); bar(g, q.x - 46, q.y - 186 * lk.sc - 8, 92, 12, q.rab, patCol(q.rab), '#3a3a3a'); });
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
        if (o.atingere) pill(g, px, py, pr.text, { size: 24, w: 800, fill: '#111', ow: 3.5, h: 44 });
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
      const P = S.juc[eu], gh = P && P.consult == null ? ghid(S, ctx, P) : null;
      if (gh) {
        pill(g, strig ? 500 : W / 2, 1046, gh.text, { size: 25, w: 700, f: FX, fill: '#111', c: C.alb, ow: 3.5, out: C.galben, h: 46, padX: 22 });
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
    });
    if (!o.pip) {
      const da = T - alb; if (da >= 0 && da < 0.22) { g.save(); g.globalAlpha = 0.4 * (1 - da / 0.22); g.fillStyle = '#FFFFFF'; g.fillRect(-40, -40, W + 80, H + 80); g.restore(); }
      S.juc.forEach((P) => { if (!P.zice) return; const age = S.t - P.zice.t; if (age < 0 || age > 2.8) return; bubble(g, P.x, P.y - 226, P.zice.text, age, { tag: nume(P, eu), mic: true, col: '#000', a: clamp((2.8 - age) / 0.2), maxW: 380 }); });
    }
    g.restore();
    if (!o.pip) hud(g, S, ctx, T, o);
  }

  return { deseneaza, eveniment, hud, lookPac, cap, nume, numeProp };
})();
