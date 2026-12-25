'use strict';
/* „Gardă în haos” · SESIUNEA (cusătura pentru jocul în doi)
   Gazda e singura care rulează simularea. Fiecare jucător, om sau bot, local sau din rețea, îi dă intrările lui prin
   Sesiune.intrare(pid, I); gazda le aplică la pasul următor și anunță evenimentele (S.ev) prin funcția dată la ruleaza().
   Pasul 3 (rețeaua) pune aici transportul: pe gazdă, mesajele venite de la celălalt cheamă Sesiune.intrare(pid, I) și,
   după ruleaza(), se trimite starea S (JSON simplu) împreună cu evenimentele; pe celălalt dispozitiv nu se cheamă ruleaza(),
   ci Sesiune.primeste(S, ev). Desenul (Ward, Consult) citește doar Sesiune.S, deci nu știe pe ce parte e. */
const Sesiune = (() => {
  let S = null, ctx = null, boti = [], acc = 0, coada = {};
  function porneste(c, opt = {}) { ctx = c; S = Sim.creeaza(ctx, opt); boti = opt.boti || []; acc = 0; coada = {}; return S; }
  function intrare(pid, I) {
    const q = coada[pid] || (coada[pid] = { mx: 0, my: 0, sprint: false, acts: [] });
    q.mx = I.mx; q.my = I.my; q.sprint = !!I.sprint; if (I.acts && I.acts.length) q.acts.push.apply(q.acts, I.acts);      // acțiunile nu se pierd între pași
  }
  function ruleaza(dt, peEveniment) {
    if (!S) return; acc += dt; let n = 0;
    while (acc >= Sim.DT && S.faza === 'joc') {
      if (++n > 15) { acc = 0; break; }            // după o pauză lungă (filă ascunsă) nu recuperăm tot
      acc -= Sim.DT;
      const I = {}; for (const pid in coada) { const q = coada[pid]; I[pid] = { mx: q.mx, my: q.my, sprint: q.sprint, acts: q.acts }; q.acts = []; }
      for (const b of boti) I[b.pid] = b.gandeste(S, ctx);
      Sim.pas(S, ctx, I);
      if (peEveniment) for (const e of S.ev) peEveniment(e);
    }
  }
  function primeste(stare, ev, peEveniment) { S = stare; if (ev && peEveniment) for (const e of ev) peEveniment(e); }   // pentru cel care nu e gazdă
  return { porneste, intrare, ruleaza, primeste, get S() { return S; }, get ctx() { return ctx; } };
})();
