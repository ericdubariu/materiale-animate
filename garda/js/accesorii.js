'use strict';
/* „Gardă în haos” · ACCESORII ȘI HALATE, câștigate cu stele. Doar aspect: nu schimbă nimic în joc.
   Fiecare accesoriu se desenează de două ori: mic, pe secție (capul are raza 30, centrul în (0, hy)), și mare, față în față (capul are
   raza ~100, centrul în origine). Căciula de Crăciun se primește de sărbători, fără stele, și rămâne. */
const Acc = (() => {
  const LISTA = [['', 'fără', 0], ['ochelari', 'ochelari', 1], ['boneta', 'bonetă', 3], ['masca', 'mască', 5], ['casti', 'căști', 8], ['soare', 'ochelari de soare', 11], ['frontal', 'oglindă frontală', 14], ['urechi', 'urechi de pisică', 17], ['coroana', 'coroană', 20], ['aureola', 'aureolă', 24], ['mos', 'căciulă de Crăciun', -1]];
  const HALATE = [['#FFFFFF', 'alb', 0], ['#BFE6FF', 'bleu', 2], ['#BDF5D3', 'verde', 6], ['#3A3A46', 'negru', 12], ['#FFD600', 'auriu', 24]];
  const sarbatori = (d) => { const l = d.getMonth(), z = d.getDate(); return l === 11 || (l === 0 && z <= 7); };

  /* k = cât e de mare desenul: 1 = mic (raza 30), 3.3 = mare (raza 100); aceeași formă la amândouă, cu contur potrivit */
  function desen(g, k, id, o) {
    const ow = k > 2 ? 7 : 4.5, dx = o.dx, y = (v) => v * k, X = (v) => v * k, col = o.col || C.albastru;
    const P = (f) => { const p = new Path2D(); f(p); return p; };
    if (id === 'ochelari' || id === 'soare') {
      const s = id === 'soare', r = s ? 10.5 : 9.5;
      line(g, X(-29), y(0), X(-20) + dx, y(1), s ? '#111' : C.alb, s ? 4 * k / 2 + 1.5 : ow * 0.7); line(g, X(29), y(0), X(20) + dx, y(1), s ? '#111' : C.alb, s ? 4 * k / 2 + 1.5 : ow * 0.7);
      for (const sd of [-1, 1]) {
        const cx = X(sd * 11.5) + dx, cy = y(2);
        if (s) { paint(g, P((p) => { p.moveTo(cx - X(r), cy - y(6)); p.lineTo(cx + X(r), cy - y(6)); p.quadraticCurveTo(cx + X(r), cy + y(8), cx, cy + y(8)); p.quadraticCurveTo(cx - X(r), cy + y(8), cx - X(r), cy - y(6)); p.closePath(); }), '#0b0b12', null, null, ow * 0.6); line(g, cx - X(5), cy + y(2), cx + X(1), cy - y(4), 'rgba(255,255,255,.75)', ow * 0.5); }
        else { g.save(); g.fillStyle = 'rgba(0,183,255,.18)'; g.beginPath(); g.arc(cx, cy, X(r), 0, 7); g.fill(); g.restore(); paint(g, CIRC(cx, cy, X(r)), null, null, null, ow * 0.75, '#1b1424'); paint(g, CIRC(cx, cy, X(r)), null, null, null, ow * 0.3, C.alb); }
      }
      line(g, X(-2.5) + dx, y(1), X(2.5) + dx, y(1), s ? '#111' : C.alb, ow * 0.6);
    } else if (id === 'boneta') {
      const p = P((q) => { q.moveTo(X(-31), y(-8)); q.bezierCurveTo(X(-40), y(-34), X(-20), y(-50), 0, y(-49)); q.bezierCurveTo(X(20), y(-50), X(40), y(-34), X(31), y(-8)); q.quadraticCurveTo(0, y(-25), X(-31), y(-8)); q.closePath(); });
      paint(g, p, col, mix(col, '#000000', 0.32), [X(-36), y(-50), X(72), y(44)], ow); g.save(); g.clip(p); [[-18, -28], [2, -36], [20, -26], [-4, -24]].forEach(([a, b]) => paint(g, CIRC(X(a), y(b), X(3.2)), 'rgba(255,255,255,.85)', null, null, 0)); g.restore();
    } else if (id === 'masca') {
      line(g, X(-29), y(5), X(-17) + dx, y(9), C.alb, ow * 0.5); line(g, X(29), y(5), X(17) + dx, y(9), C.alb, ow * 0.5);
      const p = P((q) => { q.moveTo(X(-19) + dx, y(8)); q.quadraticCurveTo(dx, y(3), X(19) + dx, y(8)); q.quadraticCurveTo(X(20) + dx, y(24), dx, y(29)); q.quadraticCurveTo(X(-20) + dx, y(24), X(-19) + dx, y(8)); q.closePath(); });
      paint(g, p, '#9FE3FF', '#5FB9DE', [X(-20) + dx, y(4), X(40), y(26)], ow * 0.8); line(g, X(-12) + dx, y(13), X(12) + dx, y(13), 'rgba(0,60,90,.5)', ow * 0.35); line(g, X(-12) + dx, y(19), X(12) + dx, y(19), 'rgba(0,60,90,.5)', ow * 0.35);
    } else if (id === 'casti') {
      g.save(); g.lineCap = 'round'; g.beginPath(); g.arc(0, y(-6), X(39), Math.PI * 1.06, Math.PI * 1.94); g.strokeStyle = C.alb; g.lineWidth = ow * 2.6; g.stroke(); g.strokeStyle = '#26262e'; g.lineWidth = ow * 1.5; g.stroke(); g.restore();
      for (const sd of [-1, 1]) paint(g, RR(X(sd * 34) - X(7), y(-9), X(14), y(24), X(6)), col, mix(col, '#000000', 0.3), [X(sd * 34) - X(7), y(-9), X(14), y(24)], ow * 0.9);
    } else if (id === 'frontal') {          // oglinda de pe fruntea doctorilor din desene
      g.save(); g.lineCap = 'round'; g.beginPath(); g.moveTo(X(-31), y(-9)); g.quadraticCurveTo(0, y(-24), X(31), y(-9)); g.strokeStyle = C.alb; g.lineWidth = ow * 2; g.stroke(); g.strokeStyle = '#26262e'; g.lineWidth = ow * 1.1; g.stroke(); g.restore();
      paint(g, CIRC(X(9) + dx, y(-26), X(12)), '#DDE8F4', '#8EA3BC', [X(-3) + dx, y(-38), X(24), y(24)], ow * 0.9); paint(g, CIRC(X(9) + dx, y(-26), X(3)), '#111', null, null, 0); line(g, X(2) + dx, y(-29), X(6) + dx, y(-34), '#FFFFFF', ow * 0.6);
    } else if (id === 'urechi') {
      for (const sd of [-1, 1]) { const a = [[X(sd * 30), y(-20)], [X(sd * 27), y(-52)], [X(sd * 7), y(-37)]]; paint(g, POLY(a), '#1b1b22', null, null, ow); paint(g, POLY([[X(sd * 26), y(-26)], [X(sd * 24.5), y(-43)], [X(sd * 14), y(-35)]]), C.roz, null, null, 0); }
      g.save(); g.lineCap = 'round'; g.beginPath(); g.arc(0, y(-3), X(34), Math.PI * 1.13, Math.PI * 1.87); g.strokeStyle = '#1b1b22'; g.lineWidth = ow * 0.9; g.stroke(); g.restore();
    } else if (id === 'coroana') {
      const p = POLY([[X(-22), y(-26)], [X(-26), y(-54)], [X(-12), y(-42)], [0, y(-60)], [X(12), y(-42)], [X(26), y(-54)], [X(22), y(-26)]]);
      paint(g, p, C.galben, '#C79A00', [X(-26), y(-60), X(52), y(34)], ow); [[-14, C.rosu], [0, C.albastru], [14, C.verde]].forEach(([a, c]) => paint(g, CIRC(X(a), y(-33), X(3.4)), c, null, null, ow * 0.35));
    } else if (id === 'aureola') {
      const b = Math.sin((o.t || 0) * 2.2) * 2; g.save(); g.shadowColor = C.galben; g.shadowBlur = 14 * k; g.strokeStyle = C.alb; g.lineWidth = ow * 1.9; g.beginPath(); g.ellipse(0, y(-58 + b), X(24), y(7), 0, 0, 7); g.stroke(); g.shadowBlur = 0; g.strokeStyle = C.galben; g.lineWidth = ow * 1.1; g.stroke(); g.restore();
    } else if (id === 'mos') {
      const p = P((q) => { q.moveTo(X(-30), y(-20)); q.bezierCurveTo(X(-26), y(-52), X(2), y(-62), X(20), y(-56)); q.bezierCurveTo(X(38), y(-50), X(46), y(-34), X(44), y(-20)); q.bezierCurveTo(X(38), y(-32), X(32), y(-34), X(30), y(-20)); q.closePath(); });
      paint(g, p, C.rosu, '#B01F1F', [X(-30), y(-60), X(76), y(42)], ow); paint(g, RR(X(-35), y(-27), X(70), y(13), X(6.5)), '#FFFFFF', '#D5DCE8', [X(-35), y(-27), X(70), y(13)], ow * 0.8); paint(g, CIRC(X(44), y(-16), X(7)), '#FFFFFF', '#D5DCE8', [X(37), y(-23), X(14), y(14)], ow * 0.8);
    }
  }
  function mic(g, id, hy, o) { g.save(); g.translate(0, hy); desen(g, 1, id, { col: o.col, dx: o.fx || 0, t: o.t }); g.restore(); }
  function mare(g, id, o) { g.save(); desen(g, 3.4, id, { col: o.col, dx: o.dx || 0, t: o.t }); g.restore(); }
  return { LISTA, HALATE, sarbatori, mic, mare };
})();
