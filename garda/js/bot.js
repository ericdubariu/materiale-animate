'use strict';
/* „Gardă în haos” · BOȚII
   Un bot produce aceleași intrări ca un om ({mx, my, sprint, acts}), deci simularea nu știe cine joacă.
   coleg(pid)   = colegul care aduce aparate și cutii când i se cere, ridică siguranța dacă nu se duce nimeni și, când te vede cu o
                  cutie în mână, se așază lângă pacientul ei, ca să i-o poți arunca. Peste o tejghea aruncă el cutia la tine.
   stagiar(pid) = personajul care se plimbă și mută aparatele care stau (garda de 24 de ore). Vrea binele.
   doctor(pid)  = joacă singur cazurile cap-coadă; folosit la teste (și cu ?demo=1 în pagină). */
const Bot = (() => {
  const S_ = typeof Sim !== 'undefined' ? Sim : require('./sim.js');
  const DEPARTE = 1e4;
  // merge spre (x, y), ocolind ce e în drum; întoarce distanța numai dacă drumul e drept (altfel nu e „lângă”)
  function spre(I, P, g, x, y, stop = 14) {
    const w = S_.directie(g, P.x, P.y, x, y), drept = w[0] === x && w[1] === y, dx = w[0] - P.x, dy = w[1] - P.y, d = Math.hypot(dx, dy);
    if (!drept) { if (d > 1) { I.mx = dx / d; I.my = dy / d; } I.sprint = true; return DEPARTE; }
    if (d > stop) { const s = Math.min(1, d / 70 + 0.25); I.mx = dx / d * s; I.my = dy / d * s; I.sprint = d > 420; }
    return d;
  }
  // are o cutie în mână: o duce la pacientul ei (sau o lasă din mână, dacă nu mai are pacient)
  function duCutia(I, S, g, P) {
    const q = S.pac.find((x) => x.id === P.carry.pid && x.st === 'asteapta');
    if (!q) { I.acts.push({ t: 'arunca' }); return; }
    const b = g.paturi[q.pat]; if (spre(I, P, g, b.sx + 96, b.sy + 60, 20) < 100) I.acts.push({ t: 'da', pat: q.pat });
  }

  function coleg(pid, opt = {}) {         // opt.om: se poartă ca un om (fuge, își aduce și singur ce a cerut); doar pentru uneltele care măsoară cât de greu e un nivel
    const B = { pid, sarcina: null, acasa: null, sig: 0, asteapta: 0 };
    B.gandeste = (S, ctx) => { const I = B.gand(S, ctx); if (!B.graba && !opt.om) I.sprint = false; return I; };       // colegul-bot merge, nu fuge (fuge doar la urgențe, la siguranță și unde drumul e lung)
    B.gand = (S, ctx) => {
      const P = S.juc[pid], g = S_.geo(ctx.harta), I = { mx: 0, my: 0, sprint: false, acts: [] }; B.graba = false;
      if (!B.acasa) B.acasa = { x: P.x, y: P.y };
      if (P.consult != null) { I.acts.push({ t: 'iesi' }); return I; }
      // a căzut curentul și nu se duce nimeni: se duce el
      if (!S_.curentOn(S) && g.tablou) {
        const T = g.tablou, eu = S_.catE(g, P.x, P.y, T.sx, T.sy), vine = S.juc.some((o) => o.id !== pid && (!o.bot || opt.om) && !o.stagiar && o.consult == null && S_.catE(g, o.x, o.y, T.sx, T.sy) < Math.min(420, eu));
        if (!vine && S.t - S.curent.t > 3.5) {
          if (P.push) { I.acts.push({ t: 'lasa' }); return I; }
          if (!B.sig) { B.sig = 1; I.acts.push({ t: 'zice', text: 'Mă duc eu la siguranță!' }); }
          B.graba = true; if (spre(I, P, g, T.sx, T.sy, 20) < 110 && S.tick % 9 === 0) I.acts.push({ t: 'siguranta' }); return I;
        }
      } else B.sig = 0;
      let k = B.sarcina != null ? S.cer.find((c) => c.id === B.sarcina) : null;
      if (!k) {
        if (B.sarcina != null && !P.carry && !P.push) I.acts.push({ t: 'zice', text: 'Gata!' });
        B.sarcina = null; B.asteapta = 0;
        const libere = S.cer.filter((c) => c.luat == null && (c.de !== pid || (opt.om && S.t - c.t > 3))), urg = (c) => { const q = S.pac.find((x) => x.id === c.pid); return q && q.crono ? 0 : 1; };
        k = libere.sort((a, b) => urg(a) - urg(b))[0];
        if (k) {
          B.sarcina = k.id; const d = k.tip === 'aparat' ? S.ap.find((x) => x.tip === k.ap) : null;
          I.acts.push({ t: 'iau', id: k.id }, { t: 'zice', text: k.tip === 'aparat' ? 'Aduc ' + (d ? d.scurt : 'aparatul') + ' la patul ' + (k.pat + 1) + '!' : 'Aduc eu cutia la patul ' + (k.pat + 1) + '!' });
        }
      }
      const qk = k ? S.pac.find((x) => x.id === k.pid) : null; B.graba = !!(k && (g.cuZid || (qk && qk.crono)));
      if (P.carry && !(k && k.tip === 'cutie' && P.carry.id === k.rx)) { duCutia(I, S, g, P); return I; }      // o cutie prinsă din zbor
      if (k && k.tip === 'aparat') {
        const d = S.ap.find((x) => x.tip === k.ap), b = g.paturi[k.pat];
        if (!d) return I;
        if (P.push === d.id) { if (spre(I, P, g, b.ax - 24, b.ay + 14, 24) < 64) I.acts.push({ t: 'pune', pat: k.pat }); }
        else if (P.push) I.acts.push({ t: 'lasa' });
        else if (d.de == null) { const a = S_.punctAparat(g, d); if (spre(I, P, g, a[0] - 30, a[1] + 30, 20) < 100) I.acts.push({ t: 'apuca', ap: d.id }); }
        else spre(I, P, g, B.acasa.x, B.acasa.y, 24);
      } else if (k && k.tip === 'cutie') {
        const b = g.paturi[k.pat], H = S.juc[k.de];
        if (P.push) I.acts.push({ t: 'lasa' });
        else if (P.carry) {
          // peste tejghea e mult mai scurt: vine în dreptul tău și ți-o aruncă, dacă ești pe secție cu mâinile goale (te așteaptă puțin)
          if (g.cuZid && ctx.harta.pasa && H && !H.bot && !S_.liberDrept(g, P.x, P.y, b.sx + 96, b.sy + 60) && S_.catE(g, P.x, P.y, b.sx, b.sy) > 900 && B.asteapta < 30 * 9) {
            const liber = H.consult == null && !H.carry && !H.push, tx = liber ? H.x : b.sx, dx = H.x - P.x, dy = H.y - P.y, d = Math.hypot(dx, dy);
            const la = spre(I, P, g, tx, ctx.harta.pasa.y, 60);
            if (!B.asteapta) I.acts.push({ t: 'zice', text: liber ? 'Ți-o arunc!' : 'Ieși puțin, ți-o arunc peste tejghea!' });
            B.asteapta++;
            if (liber && d > 80 && d < 620 && la < 260) { I.mx = dx / d * 0.3; I.my = dy / d * 0.3; I.sprint = false; if ((P.dx * dx + P.dy * dy) / d > 0.96) I.acts.push({ t: 'arunca' }, { t: 'zice', text: 'Prinde!' }); }
            return I;
          }
          if (spre(I, P, g, b.sx + 96, b.sy + 60, 20) < 100) I.acts.push({ t: 'da', pat: k.pat });
        } else {
          const jos = S.cutii.find((c) => c.id === k.rx && c.st === 'jos');
          if (jos) { if (spre(I, P, g, jos.x, jos.y, 20) < 80) I.acts.push({ t: 'ridica', id: jos.id }); }
          else if (S.cutii.some((c) => c.id === k.rx) || S.juc.some((o) => o.id !== pid && o.carry && o.carry.id === k.rx)) { if (!g.cuZid) spre(I, P, g, b.sx + 96, b.sy + 130, 30); }
          else if (g.ghiseu) { const dd = spre(I, P, g, g.ghiseu.x, g.ghiseu.y, 16); if (dd < 130 && S.farm.tava.some((c) => c.id === k.rx)) I.acts.push({ t: 'ia', id: k.rx }); }
        }
      } else if (P.push) I.acts.push({ t: 'lasa' });
      else {
        // n-are nimic de făcut: dacă ai o cutie în mână și ești departe de pacientul ei, se așază lângă el, să i-o arunci
        const O = S.juc.find((o) => !o.bot && o.carry), q = O ? S.pac.find((x) => x.id === O.carry.pid && x.st === 'asteapta') : null, b = q ? g.paturi[q.pat] : null;
        if (b && Math.hypot(O.x - b.sx, O.y - b.sy) > 520 && S_.catE(g, P.x, P.y, b.sx, b.sy) < S_.catE(g, O.x, O.y, b.sx, b.sy)) spre(I, P, g, b.sx + 110, b.sy + 74, 24);
        else spre(I, P, g, B.acasa.x, B.acasa.y, 24);
      }
      return I;
    };
    return B;
  }

  const LA_LUAT = ['Îl pun la locul lui!', 'Ăsta stă în drum…', 'Mă ocup eu de el!', 'Unde era, de fapt?'], LA_LASAT = ['Gata, l-am aranjat!', 'Aici e mai bine, nu?', 'De nimic!', 'L-am pus la loc… cred.'];
  function stagiar(pid) {
    const B = { pid, urm: 16, ce: null, loc: null, pct: null, stau: 0 }, al = (v) => v[Math.floor(Math.random() * v.length)];
    const folosit = (S, d) => d.de != null || (d.pat != null && S.pac.some((q) => q.pat === d.pat && q.st === 'asteapta' && Object.values(q.probe).some((x) => x.ap === d.tip && x.st !== 'gata'))) || S.cer.some((c) => c.tip === 'aparat' && c.ap === d.tip) || S.pac.some((q) => q.st === 'asteapta' && Object.values(q.probe).some((x) => x.ap === d.tip && x.st === 'cer'));
    const undeva = (g) => { for (let k = 0; k < 30; k++) { const x = g.x0 + 60 + Math.random() * (g.x1 - g.x0 - 120), y = g.y0 + 230 + Math.random() * (g.y1 - g.y0 - 250); if (S_.liberDrept(g, x, y, x + 1, y)) return { x, y }; } return { x: g.usa.x + 200, y: g.usa.y }; };
    B.gandeste = (S, ctx) => {
      const P = S.juc[pid], g = S_.geo(ctx.harta), I = { mx: 0, my: 0, sprint: false, acts: [] }; if (!P) return I;
      if (P.consult != null) { I.acts.push({ t: 'iesi' }); return I; }
      if (P.carry) { duCutia(I, S, g, P); I.sprint = false; return I; }
      if (P.push) {
        if (!B.loc) B.loc = undeva(g);
        if (spre(I, P, g, B.loc.x, B.loc.y, 26) < 60) { I.acts.push({ t: 'lasa' }, { t: 'zice', text: al(LA_LASAT) }); B.loc = null; B.ce = null; B.urm = 22 + Math.random() * 14; }
        I.sprint = false; return I;
      }
      if (B.ce) {
        const d = S.ap.find((x) => x.id === B.ce); if (!d || folosit(S, d)) { B.ce = null; B.urm = 8; return I; }
        const a = S_.punctAparat(g, d); if (spre(I, P, g, a[0] - 20, a[1] + 24, 20) < 90) { I.acts.push({ t: 'apuca', ap: d.id }, { t: 'zice', text: al(LA_LUAT) }); B.loc = undeva(g); }
        I.sprint = false; return I;
      }
      B.urm -= S_.DT; if (B.urm <= 0) { const v = S.ap.filter((d) => !folosit(S, d)); if (v.length) B.ce = al(v).id; else B.urm = 6; return I; }
      if (B.stau > 0) { B.stau -= S_.DT; return I; }
      if (!B.pct) B.pct = undeva(g);
      if (spre(I, P, g, B.pct.x, B.pct.y, 24) < 30) { B.pct = null; B.stau = 1.5 + Math.random() * 3; }
      I.mx *= 0.62; I.my *= 0.62; I.sprint = false; return I;
    };
    return B;
  }

  function doctor(pid, opt = {}) {
    const B = { pid, asteapta: 0 };
    B.gandeste = (S, ctx) => {
      const P = S.juc[pid], g = S_.geo(ctx.harta), I = { mx: 0, my: 0, sprint: false, acts: [] };
      if (B.asteapta > 0) { B.asteapta--; return I; }
      if (P.consult == null) {
        if (P.carry) { duCutia(I, S, g, P); return I; }
        if (P.push) { I.acts.push({ t: 'lasa' }); return I; }
        if (!S_.curentOn(S) && g.tablou) { if (spre(I, P, g, g.tablou.sx, g.tablou.sy, 20) < 110 && S.tick % 6 === 0) I.acts.push({ t: 'siguranta' }); return I; }
        const v = S.pac.filter((x) => x.st === 'asteapta' && x.doc == null && !(g.cuZid && x.rx && S.cer.some((c) => c.tip === 'cutie' && c.pid === x.id))).sort((a, b) => a.rab * a.rabS - b.rab * b.rabS), q = v[0];
        if (!q) { const w = S.pac.find((x) => x.st === 'asteapta' && x.rx); if (w) { const b = g.paturi[w.pat]; spre(I, P, g, b.sx + 60, b.sy + 40, 30); } return I; }
        const b = g.paturi[q.pat]; if (spre(I, P, g, b.tx, b.ty, 20) < 70) I.acts.push({ t: 'vorbeste', pat: q.pat });
        return I;
      }
      const q = S.pac.find((x) => x.id === P.consult); if (!q) return I;
      const caz = ctx.cazuri[q.caz];
      if (q.st === 'bine') { I.acts.push({ t: 'iesi' }); B.asteapta = 12; return I; }
      if (q.lab) { I.acts.push({ t: 'lama', nume: caz.rezolvare.corect[0], col: caz.rezolvare.colorant[0] }); B.asteapta = 40; return I; }
      for (const nume of Object.keys(caz.probe || {})) if (!q.probe[nume]) { I.acts.push({ t: 'proba', nume }); B.asteapta = 20; return I; }
      if (Object.values(q.probe).some((x) => x.st === 'cer') && !S.cer.some((c) => c.tip === 'aparat' && c.pid === q.id)) { I.acts.push({ t: 'cere', ce: 'aparat' }); return I; }
      if (Object.values(q.probe).some((x) => x.st !== 'gata')) { if (!S_.curentOn(S)) I.acts.push({ t: 'iesi' }); return I; }
      if (caz.rezolvare.tip === 'medicament') {
        if (!q.rx) { let nume = caz.rezolvare.corect[0]; if (opt.gresitIntai && q.gres === 0) nume = opt.gresitIntai; I.acts.push({ t: 'rx', nume }); B.asteapta = 20; return I; }
        if (!S.cer.some((c) => c.tip === 'cutie' && c.rx === q.rx.id)) I.acts.push({ t: 'cere', ce: 'cutie' });
        else if (g.cuZid) I.acts.push({ t: 'iesi' });
      } else { I.acts.push({ t: 'concl', nume: caz.rezolvare.corect[0] }); B.asteapta = 20; }
      return I;
    };
    return B;
  }
  return { coleg, stagiar, doctor };
})();
if (typeof module !== 'undefined') module.exports = Bot;
