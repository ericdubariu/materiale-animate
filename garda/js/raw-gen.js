'use strict';
/* „Gardă în haos” · REZULTATE BRUTE LA GENETICĂ: cariotipul, FISH, testul Barr, arborele genealogic.
   Se adaugă la Raw.tipuri (raw.js). La fel ca acolo: se desenează ce se vede, fără nume de boli și fără formulă; jucătorul numără și compară.
     cariotip  { formula: '47,XX,+21' }  înțelege: numărul și sexul, +13/+18/+21, del(5p), rob(14;21), t(9;22), mozaic (cu bară: două celule)
     fish      { sonda: '22q11.2', semnale: 1 }  două nuclee: sonda și controlul, lângă un om sănătos
     barr      { corpusculi: 0 | 1 | 2 }
     arbore    { pers: [{ id: 'I1', g: 1, x: 0–100, s: 'b' | 'f', p: bolnav, d: decedat }], cup: [{ a, b, dubla, copii: [id] }], proband: id }
   Lungimile cromozomilor și locul centromerului sunt cele adevărate (procente din setul haploid); culorile și benzile sunt ale jocului,
   aceleași la cromozomii pereche, ca să se vadă ce bucată de unde vine. */
(() => {
  const { K, cl, hs, cadru, tx, ln, cutie, cerc, sigur, bucla } = Raw.unelte;
  // [lungimea, % din setul haploid; brațul scurt, % din cromozom]
  const CR = { 1: [8.44, 48], 2: [8.02, 39], 3: [6.83, 47], 4: [6.3, 29], 5: [6.08, 29], 6: [5.9, 39], 7: [5.36, 39], 8: [4.93, 34], 9: [4.8, 35], 10: [4.59, 34], 11: [4.61, 40], 12: [4.66, 30], 13: [3.74, 17], 14: [3.56, 19], 15: [3.46, 20], 16: [3.36, 41], 17: [3.25, 34], 18: [2.93, 31], 19: [2.67, 47], 20: [2.56, 45], 21: [1.9, 31], 22: [2.04, 30], X: [5.12, 40], Y: [2.15, 27] };
  const RAND = [[1, 2, 3, 0, 4, 5], [6, 7, 8, 9, 10, 11, 12], [13, 14, 15, 0, 16, 17, 18], [19, 20, 0, 21, 22, 0, 'X', 'Y']], CUL = {};
  Object.keys(CR).forEach((c, i) => { const h = (i * 67 + 12) % 360; CUL[c] = [`hsl(${h},82%,66%)`, `hsl(${h},70%,38%)`]; });
  const lung = (c) => 20 + CR[c][0] * 8.8, bratL = (c, b) => lung(c) * (b === 'p' ? CR[c][1] : 100 - CR[c][1]) / 100;      // cei mici ceva mai mari decât la scară, ca să se vadă pe telefon

  // o bucată de braț, de la a la b (0 = centromer, 1 = capăt); y crește dinspre centromer; întoarce lungimea desenată
  function bucata(g, c, b, a0, a1, w, y0, sens) {
    const L = bratL(c, b), h = L * (a1 - a0), n = Math.max(2, Math.round(L / 9)), y = sens > 0 ? y0 : y0 - h; g.fillStyle = CUL[c][0]; g.fillRect(-w / 2, y, w, h);
    g.fillStyle = CUL[c][1]; for (let i = 0; i < n; i++) { if (hs(i * 7.3 + (b === 'p' ? 100 : 0) + (+c || (c === 'X' ? 31 : 37)) * 13.7) < 0.42) continue; const u0 = (i + 0.12) / n, u1 = (i + 0.7) / n, p0 = Math.max(a0, u0), p1 = Math.min(a1, u1); if (p1 <= p0) continue; const d0 = (p0 - a0) * L, d1 = (p1 - a0) * L; g.fillRect(-w / 2, sens > 0 ? y0 + d0 : y0 - d1, w, d1 - d0); }
    return h;
  }
  // un cromozom = brațul de sus și cel de jos, fiecare din una sau mai multe bucăți [cromozom, braț, de la, până la]
  const normal = (c) => ({ sus: [[c, 'p', 0, 1]], jos: [[c, 'q', 0, 1]] });
  const lungB = (v) => v.reduce((s, [c, b, a0, a1]) => s + bratL(c, b) * (a1 - a0), 0);
  function cromozom(g, x, yb, k, w) {      // yb = baza (capătul de jos)
    const hs_ = lungB(k.sus), hj = lungB(k.jos), yc = yb - hj, forma = new Path2D(), r = w / 2; g.save(); g.translate(x, yc);
    forma.moveTo(-r * 0.45, 0); forma.quadraticCurveTo(-r, -3, -r, -Math.min(8, hs_ * 0.5)); forma.lineTo(-r, -hs_ + r * 0.9); forma.quadraticCurveTo(-r, -hs_, 0, -hs_); forma.quadraticCurveTo(r, -hs_, r, -hs_ + r * 0.9); forma.lineTo(r, -Math.min(8, hs_ * 0.5)); forma.quadraticCurveTo(r, -3, r * 0.45, 0);
    forma.quadraticCurveTo(r, 3, r, Math.min(8, hj * 0.5)); forma.lineTo(r, hj - r * 0.9); forma.quadraticCurveTo(r, hj, 0, hj); forma.quadraticCurveTo(-r, hj, -r, hj - r * 0.9); forma.lineTo(-r, Math.min(8, hj * 0.5)); forma.quadraticCurveTo(-r, 3, -r * 0.45, 0); forma.closePath();
    g.save(); g.clip(forma); let y = 0; k.sus.forEach(([c, b, a0, a1]) => { y -= bucata(g, c, b, a0, a1, w, y, -1); }); y = 0; k.jos.forEach(([c, b, a0, a1]) => { y += bucata(g, c, b, a0, a1, w, y, 1); }); g.restore();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(forma); g.restore();
  }
  // formula → ce cromozomi stau la fiecare loc
  function dinFormula(f) {
    const P = {}, sex = (f.split(',')[1] || 'XX').trim(); for (let c = 1; c <= 22; c++) P[c] = [normal(c), normal(c)]; P.X = []; P.Y = []; for (const s of sex) if (P[s]) P[s].push(normal(s));
    (f.match(/\+\d+/g) || []).forEach((m) => { const c = +m.slice(1); if (P[c]) P[c].push(normal(c)); });
    let m = f.match(/del\((\d+)p\)/); if (m) P[+m[1]][1] = { sus: [[+m[1], 'p', 0, 0.28]], jos: [[+m[1], 'q', 0, 1]] };
    m = f.match(/rob\((\d+);(\d+)\)/); if (m) { const a = +m[1], b = +m[2]; P[a].pop(); P[b].pop(); P[a].push({ sus: [[b, 'q', 0, 1]], jos: [[a, 'q', 0, 1]] }); }
    m = f.match(/t\((\d+);(\d+)\)/); if (m) { const a = +m[1], b = +m[2], [ua, ub] = a === 9 && b === 22 ? [0.88, 0.3] : [0.55, 0.5]; P[a][1] = { sus: [[a, 'p', 0, 1]], jos: [[a, 'q', 0, ua], [b, 'q', ub, 1]] }; P[b][1] = { sus: [[b, 'p', 0, 1]], jos: [[b, 'q', 0, ub], [a, 'q', ua, 1]] }; }
    return P;
  }
  const tinut = {};
  function cariotip(g, w, h, T, rez) {
    const celule = String(rez.formula || '46,XX').split('/'), i = celule.length > 1 ? Math.floor(bucla(T, 4.5 * celule.length) / 4.5) : 0, f = celule[i], P = tinut[f] || (tinut[f] = dinFormula(f));
    cadru(g, w, h, 1000, 472, '#0b0b10'); const JOS = [104, 210, 297, 396], W = 17;
    RAND.forEach((r, ir) => {
      const plin = r.filter(Boolean).length, gol = r.length - plin, pas = (1000 - 70 - gol * 40) / plin; let x = 35;
      r.forEach((c) => {
        if (!c) { x += 40; return; } const v = P[c] || [], cx = x + pas / 2, d = 25; g.strokeStyle = '#4a4a55'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - Math.min(48, pas * 0.42), JOS[ir] + 7); g.lineTo(cx + Math.min(48, pas * 0.42), JOS[ir] + 7); g.stroke();
        v.forEach((k, j) => cromozom(g, cx + (j - (v.length - 1) / 2) * d, JOS[ir], k, W)); tx(g, c, cx, JOS[ir] + 20, 18, { al: 'center', w: 700, c: '#c9c9d2' }); x += pas;
      });
    });
    if (celule.length > 1) tx(g, 'celula ' + (i + 1) + ' din ' + celule.length + ', de la același om', 500, 454, 20, { al: 'center', w: 700, c: K.galben }); else tx(g, 'cromozomii unei celule, așezați pe perechi', 500, 454, 17, { al: 'center', w: 600, c: K.gri });
    g.restore();
  }

  /* ---------- FISH: câte semnale dă sonda pe regiunea căutată ---------- */
  function nucleu(g, x, y, r, semn, T, s0, punctat) {
    g.save(); g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, rr = r * (1 + 0.035 * Math.sin(a * 3 + s0) + 0.03 * Math.sin(a * 5 + s0 * 2)); const px = x + Math.cos(a) * rr * 1.12, py = y + Math.sin(a) * rr; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath();
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r * 1.2); gr.addColorStop(0, '#3b4bd6'); gr.addColorStop(1, '#141a63'); g.fillStyle = gr; g.fill(); g.strokeStyle = punctat ? '#9A9A9A' : '#FFFFFF'; g.lineWidth = 5; if (punctat) g.setLineDash([12, 9]); g.stroke(); g.setLineDash([]); g.restore();
    semn.forEach(([col, u, v], i) => { const px = x + u * r, py = y + v * r, p = 1 + 0.1 * Math.sin(T * 3 + i * 1.9); const gl = g.createRadialGradient(px, py, 2, px, py, 30 * p); gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.globalAlpha = 0.65; g.fillStyle = gl; g.beginPath(); g.arc(px, py, 30 * p, 0, 7); g.fill(); g.restore(); cerc(g, px, py, 10 * p, col, '#FFFFFF', 2.5); });
  }
  function fish(g, w, h, T, rez) {
    const R = '#FF4FA3', V = '#00E676', n = rez.semnale == null ? 1 : +rez.semnale, loc = [[-0.45, -0.3], [0.5, 0.32]], ctl = [[-0.18, 0.5], [0.34, -0.46]]; cadru(g, w, h, 1000, 472, '#000');
    const semn = (k) => loc.slice(0, k).map(([a, b]) => [R, a, b]).concat(ctl.map(([a, b]) => [V, a, b])); nucleu(g, 270, 205, 148, semn(n), T, 1, false); nucleu(g, 730, 205, 118, semn(2), T, 4, true);
    tx(g, 'pacientul', 270, 384, 25, { al: 'center', w: 800 }); tx(g, 'un om sănătos', 730, 384, 25, { al: 'center', w: 700, c: K.gri });
    cerc(g, 262, 436, 10, R, '#fff', 2.5); tx(g, 'sonda pentru ' + (rez.sonda || 'regiune'), 284, 437, 23, { w: 700 }); cerc(g, 612, 436, 10, V, '#fff', 2.5); tx(g, 'sonda de control', 634, 437, 23, { w: 700 }); g.restore();
  }

  /* ---------- testul Barr: corpusculii de cromatină X, lipiți de membrana nucleului ---------- */
  function barr(g, w, h, T, rez) {
    const n = Math.max(0, Math.min(2, +rez.corpusculi || 0)); cadru(g, w, h, 1000, 472, '#1c1016');
    [[210, 215, 0.4], [510, 250, 2.2], [805, 205, 4.4]].forEach(([x, y, s0], k) => {
      g.save(); g.beginPath(); for (let i = 0; i <= 50; i++) { const a = i / 50 * 6.2832, rr = 158 * (1 + 0.09 * Math.sin(a * 3 + s0) + 0.05 * Math.sin(a * 5 + k)); const px = x + Math.cos(a) * rr * 0.92, py = y + Math.sin(a) * rr; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.fillStyle = '#F6C3D8'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.restore();
      g.save(); g.fillStyle = '#C98BD0'; g.beginPath(); g.ellipse(x, y, 74, 66, s0, 0, 7); g.fill(); g.strokeStyle = '#5b2a72'; g.lineWidth = 4; g.stroke(); for (let i = 0; i < 26; i++) { const a = hs(i + k * 40) * 6.28, r = hs(i * 3 + k * 40) * 52; g.fillStyle = 'rgba(91,42,114,.28)'; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.86, 4 + hs(i) * 4, 0, 7); g.fill(); } g.restore();
      for (let j = 0; j < n; j++) { const a = s0 + 0.7 + j * 2.6, c = Math.cos(s0), s = Math.sin(s0), ex = 68 * Math.cos(a), ey = 60 * Math.sin(a), bx = x + ex * c - ey * s, by = y + ex * s + ey * c; g.save(); g.translate(bx, by); g.rotate(Math.atan2(by - y, bx - x)); g.fillStyle = '#2b0b3d'; g.beginPath(); g.ellipse(-4, 0, 9, 15, 0, 0, 7); g.fill(); g.restore(); }
    });
    tx(g, 'trei celule, cu nucleul colorat', 500, 448, 20, { al: 'center', w: 600, c: '#d6b8c6' }); g.restore();
  }

  /* ---------- arborele genealogic: simbolurile din LP ---------- */
  const ROM = ['', 'I', 'II', 'III', 'IV'];
  function arbore(g, w, h, T, rez) {
    const pers = rez.pers || [], G = Math.max(...pers.map((p) => p.g), 1), R = G > 3 ? 24 : 29, y = (k) => 62 + (k - 1) * (G > 3 ? 96 : 134), X = (v) => 90 + v * 8.6, P = {}; pers.forEach((p) => { P[p.id] = { ...p, X: X(p.x), Y: y(p.g) }; }); cadru(g, w, h, 1000, 472, '#000');
    for (let k = 1; k <= G; k++) tx(g, ROM[k], 34, y(k), 26, { al: 'center', w: 800, c: K.gri });
    (rez.cup || []).forEach((c) => {
      const A = P[c.a], B = P[c.b]; if (!A || !B) return; const st = A.X < B.X ? A : B, dr = st === A ? B : A, m = (st.X + dr.X) / 2;
      if (c.dubla) { ln(g, [[st.X + R, A.Y - 5], [dr.X - R, A.Y - 5]], K.alb, 4); ln(g, [[st.X + R, A.Y + 5], [dr.X - R, A.Y + 5]], K.alb, 4); } else ln(g, [[st.X + R, A.Y], [dr.X - R, A.Y]], K.alb, 4);
      const co = (c.copii || []).map((id) => P[id]).filter(Boolean); if (!co.length) return; const yb = co[0].Y - R - 24, xs = co.map((o) => o.X); ln(g, [[m, A.Y + (c.dubla ? 5 : 0)], [m, yb]], K.alb, 4); ln(g, [[Math.min(m, ...xs), yb], [Math.max(m, ...xs), yb]], K.alb, 4); co.forEach((o) => ln(g, [[o.X, yb], [o.X, o.Y - R]], K.alb, 4));
    });
    const nr = {}; pers.forEach((p0) => {
      const p = P[p0.id], pr = rez.proband === p.id; nr[p.g] = (nr[p.g] || 0) + 1; const fill = p.p ? '#FFFFFF' : '#000000';
      if (p.s === 'b') cutie(g, p.X - R, p.Y - R, 2 * R, 2 * R, 3, fill, K.alb, 5); else cerc(g, p.X, p.Y, R + 1, fill, K.alb, 5);
      if (p.d) ln(g, [[p.X - R - 11, p.Y + R + 11], [p.X + R + 11, p.Y - R - 11]], p.p ? K.gri : K.alb, 4);
      tx(g, nr[p.g], p.X + R + 7, p.Y + R + 5, 18, { w: 700, c: K.gri }); if (pr) { const a = 5 * Math.sin(T * 3); g.save(); g.strokeStyle = K.galben; g.fillStyle = K.galben; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.X - R - 46 + a, p.Y + R + 34 - a); g.lineTo(p.X - R - 14 + a, p.Y + R + 8 - a); g.stroke(); g.beginPath(); g.moveTo(p.X - R - 4 + a, p.Y + R - a); g.lineTo(p.X - R - 26 + a, p.Y + R + 4 - a); g.lineTo(p.X - R - 12 + a, p.Y + R + 22 - a); g.closePath(); g.fill(); g.restore(); }
    });
    const L = [['bărbat', 'b', 0], ['femeie', 'f', 0], ['bolnav', 'b', 1]]; let x = 118; L.forEach(([t, s, p]) => { if (s === 'b') cutie(g, x, 441, 20, 20, 2, p ? '#fff' : '#000', K.alb, 3); else cerc(g, x + 10, 451, 10.5, '#000', K.alb, 3); tx(g, t, x + 30, 452, 19, { w: 600, c: K.gri }); x += 122; });
    if (pers.some((p) => p.d)) { cutie(g, x, 441, 20, 20, 2, '#000', K.alb, 3); ln(g, [[x - 5, 466], [x + 25, 436]], K.alb, 3); tx(g, 'decedat', x + 34, 452, 19, { w: 600, c: K.gri }); x += 130; }
    if ((rez.cup || []).some((c) => c.dubla)) { ln(g, [[x, 448], [x + 30, 448]], K.alb, 3); ln(g, [[x, 455], [x + 30, 455]], K.alb, 3); tx(g, 'căsătorie între rude', x + 40, 452, 19, { w: 600, c: K.gri }); x += 230; }
    ln(g, [[x, 462], [x + 18, 448]], K.galben, 4); tx(g, 'probandul', x + 30, 452, 19, { w: 600, c: K.gri }); g.restore();
  }

  Object.assign(Raw.tipuri, {
    cariotip: { mare: true, deseneaza: sigur(cariotip, 'Cariotipul'), subsol: (rez) => ['cariotipul', String((rez && rez.formula) || '').indexOf('/') > 0 ? 'două celule' : 'o celulă'] },
    fish: { mare: true, deseneaza: sigur(fish, 'FISH'), subsol: (rez) => ['sonda', (rez && rez.sonda) || ''] },
    barr: { deseneaza: sigur(barr, 'Testul Barr'), subsol: () => ['cromatina X', 'trei celule'] },
    arbore: { mare: true, deseneaza: sigur(arbore, 'Arborele genealogic'), subsol: () => ['ancheta familială', 'arborele desenat'] },
  });
})();
