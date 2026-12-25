'use strict';
/* „Gardă în haos” · BOȚII
   Un bot produce aceleași intrări ca un om ({mx, my, sprint, acts}), deci simularea nu știe cine joacă.
   coleg(pid)  = colegul care aduce aparate și cutii când i se cere.
   doctor(pid) = joacă singur cazurile cap-coadă; folosit la teste (și cu ?demo=1 în pagină). */
const Bot = (() => {
  const S_ = typeof Sim !== 'undefined' ? Sim : require('./sim.js');
  function spre(I, P, x, y, stop = 14) {
    const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy);
    if (d > stop) { const s = Math.min(1, d / 70 + 0.25); I.mx = dx / d * s; I.my = dy / d * s; I.sprint = d > 420; }
    return d;
  }

  function coleg(pid) {
    const B = { pid, sarcina: null, acasa: null };
    B.gandeste = (S, ctx) => { const I = B.gand(S, ctx); I.sprint = false; return I; };       // colegul-bot merge, nu fuge: dacă te duci tu, ajungi mai repede
    B.gand = (S, ctx) => {
      const P = S.juc[pid], g = S_.geo(ctx.harta), I = { mx: 0, my: 0, sprint: false, acts: [] };
      if (!B.acasa) B.acasa = { x: P.x, y: P.y };
      if (P.consult != null) { I.acts.push({ t: 'iesi' }); return I; }
      let k = B.sarcina != null ? S.cer.find((c) => c.id === B.sarcina) : null;
      if (!k) {
        if (B.sarcina != null && !P.carry && !P.push) I.acts.push({ t: 'zice', text: 'Gata!' });
        B.sarcina = null;
        k = S.cer.find((c) => c.luat == null && c.de !== pid);
        if (k) {
          B.sarcina = k.id; const d = k.tip === 'aparat' ? S.ap.find((x) => x.tip === k.ap) : null;
          I.acts.push({ t: 'iau', id: k.id }, { t: 'zice', text: k.tip === 'aparat' ? 'Aduc ' + (d ? d.scurt : 'aparatul') + ' la patul ' + (k.pat + 1) + '!' : 'Aduc eu cutia la patul ' + (k.pat + 1) + '!' });
        }
      }
      if (P.carry && !(k && k.tip === 'cutie' && P.carry.id === k.rx)) {      // are în mână o cutie (prinsă): o duce la pacientul ei
        const q = S.pac.find((x) => x.id === P.carry.pid && x.st === 'asteapta');
        if (q) { const b = g.paturi[q.pat]; if (spre(I, P, b.sx + 96, b.sy + 70, 20) < 90) I.acts.push({ t: 'da', pat: q.pat }); }
        else I.acts.push({ t: 'arunca' });
        return I;
      }
      if (k && k.tip === 'aparat') {
        const d = S.ap.find((x) => x.tip === k.ap), b = g.paturi[k.pat];
        if (!d) return I;
        if (P.push === d.id) { if (spre(I, P, b.ax - 24, b.ay + 26, 24) < 64) I.acts.push({ t: 'pune', pat: k.pat }); }
        else if (P.push) I.acts.push({ t: 'lasa' });
        else if (d.de == null) { const a = S_.punctAparat(g, d); if (spre(I, P, a[0] - 30, a[1] + 40, 20) < 100) I.acts.push({ t: 'apuca', ap: d.id }); }
        else spre(I, P, B.acasa.x, B.acasa.y, 24);
      } else if (k && k.tip === 'cutie') {
        const b = g.paturi[k.pat];
        if (P.push) I.acts.push({ t: 'lasa' });
        else if (P.carry) { if (spre(I, P, b.sx + 96, b.sy + 70, 20) < 90) I.acts.push({ t: 'da', pat: k.pat }); }
        else {
          const jos = S.cutii.find((c) => c.id === k.rx && c.st === 'jos');
          if (jos) { if (spre(I, P, jos.x, jos.y, 20) < 80) I.acts.push({ t: 'ridica', id: jos.id }); }
          else if (S.cutii.some((c) => c.id === k.rx) || S.juc.some((o) => o.id !== pid && o.carry && o.carry.id === k.rx)) spre(I, P, b.sx + 96, b.sy + 130, 30);
          else if (g.ghiseu) { const dd = spre(I, P, g.ghiseu.x, g.ghiseu.y, 16); if (dd < 130 && S.farm.tava.some((c) => c.id === k.rx)) I.acts.push({ t: 'ia', id: k.rx }); }
        }
      } else if (P.push) I.acts.push({ t: 'lasa' });
      else spre(I, P, B.acasa.x, B.acasa.y, 24);
      return I;
    };
    return B;
  }

  function doctor(pid, opt = {}) {
    const B = { pid, asteapta: 0 };
    B.gandeste = (S, ctx) => {
      const P = S.juc[pid], g = S_.geo(ctx.harta), I = { mx: 0, my: 0, sprint: false, acts: [] };
      if (B.asteapta > 0) { B.asteapta--; return I; }
      if (P.consult == null) {
        const q = S.pac.find((x) => x.st === 'asteapta' && x.doc == null); if (!q) return I;
        const b = g.paturi[q.pat]; if (spre(I, P, b.tx, b.ty, 20) < 70) I.acts.push({ t: 'vorbeste', pat: q.pat });
        return I;
      }
      const q = S.pac.find((x) => x.id === P.consult); if (!q) return I;
      const caz = ctx.cazuri[q.caz];
      if (q.st === 'bine') { I.acts.push({ t: 'iesi' }); B.asteapta = 12; return I; }
      for (const nume of Object.keys(caz.probe || {})) if (!q.probe[nume]) { I.acts.push({ t: 'proba', nume }); B.asteapta = 20; return I; }
      if (Object.values(q.probe).some((x) => x.st === 'cer') && !S.cer.some((c) => c.tip === 'aparat' && c.pid === q.id)) { I.acts.push({ t: 'cere', ce: 'aparat' }); return I; }
      if (Object.values(q.probe).some((x) => x.st !== 'gata')) return I;
      if (caz.rezolvare.tip === 'medicament') {
        if (!q.rx) { let nume = caz.rezolvare.corect[0]; if (opt.gresitIntai && q.gres === 0) nume = opt.gresitIntai; I.acts.push({ t: 'rx', nume }); B.asteapta = 20; return I; }
        if (!S.cer.some((c) => c.tip === 'cutie' && c.rx === q.rx.id)) I.acts.push({ t: 'cere', ce: 'cutie' });
      } else { I.acts.push({ t: 'concl', nume: caz.rezolvare.corect[0] }); B.asteapta = 20; }
      return I;
    };
    return B;
  }
  return { coleg, doctor };
})();
if (typeof module !== 'undefined') module.exports = Bot;
