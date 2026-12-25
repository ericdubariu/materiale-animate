'use strict';
/* „Gardă în haos” · SUNETUL, făcut tot în cod (fără fișiere): efectele și muzica.
   Pornește după prima apăsare (așa cer browserele). Trei trepte, din buton: muzică și efecte · doar efecte · nimic.
   Muzica e scrisă pe pași de câte o șaisprezecime și se schimbă după ce se întâmplă: calmă la început, mai vioaie în tură, grăbită
   spre sfârșit, rară noaptea, doar o bătaie de inimă când cade curentul, deloc cât vorbești (la raport, la stație); în consult se aude mai încet și mai înfundat, ca să poți gândi. */
const Sfx = (() => {
  let ac = null, iesire = null, gFx = null, gMuz = null, filtru = null, zgomot = null, treapta = 0;
  const st = { ecran: 'start', grabit: false, noapte: false, pana: false, consult: false, pauza: false, liniste: false };
  function porneste() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
      lant(ac, ac.destination); urm = ac.currentTime + 0.1; setInterval(bate, 60);
      document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });
    }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
  }
  function lant(c, dest) {
    iesire = c.createDynamicsCompressor(); iesire.threshold.value = -14; iesire.ratio.value = 5; iesire.connect(dest);
    gFx = c.createGain(); gFx.gain.value = 1.5; gFx.connect(iesire);
    filtru = c.createBiquadFilter(); filtru.type = 'lowpass'; filtru.frequency.value = 9000; gMuz = c.createGain(); gMuz.gain.value = 0; filtru.connect(gMuz); gMuz.connect(iesire);
    const n = Math.floor(c.sampleRate * 0.5); zgomot = c.createBuffer(1, n, c.sampleRate); const d = zgomot.getChannelData(0); let s = 1234567; for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; }
  }

  /* ---------- unelte ---------- */
  function ton(f, d, tip = 'square', v = 0.05, t = 0, f2 = null, dest = null) {
    if (!ac || treapta === 2) return; const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + t;
    o.type = tip; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + Math.min(0.008, d / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g); g.connect(dest || gFx); o.start(t0); o.stop(t0 + d + 0.03);
  }
  function fos(d, v, t = 0, fr = 3000, q = 0.8, tip = 'bandpass', fr2 = null, dest = null) {       // un fâșâit scurt, dintr-un zgomot filtrat
    if (!ac || treapta === 2) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t0 = ac.currentTime + t;
    s.buffer = zgomot; s.loop = true; f.type = tip; f.Q.value = q; f.frequency.setValueAtTime(fr, t0); if (fr2) f.frequency.exponentialRampToValueAtTime(fr2, t0 + d);
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); s.connect(f); f.connect(g); g.connect(dest || gFx); s.start(t0, Math.random() * 0.3); s.stop(t0 + d + 0.02);
  }

  /* ---------- efectele ---------- */
  const S = {
    // seria fără greșeală urcă tonul
    tratat: (e) => { const k = Math.pow(2, Math.min(5, Math.max(0, ((e && e.serie) || 1) - 1)) / 12); [523, 659, 784, 1047].forEach((f, i) => ton(f * k, 0.2, 'triangle', 0.11, i * 0.075)); if (e && e.ultim) [1319, 1568, 2093].forEach((f, i) => ton(f, 0.16, 'square', 0.035, 0.32 + i * 0.07)); },
    gresit: () => { ton(220, 0.28, 'sawtooth', 0.06, 0, 110); ton(165, 0.3, 'square', 0.03, 0.05, 80); }, plecat: () => { ton(392, 0.2, 'sawtooth', 0.05, 0, 330); ton(311, 0.22, 'sawtooth', 0.05, 0.18, 262); ton(233, 0.5, 'sawtooth', 0.05, 0.38, 98); },
    'cutie-gata': () => { ton(880, 0.08, 'square', 0.04); ton(1320, 0.12, 'square', 0.04, 0.09); },
    luat: () => ton(520, 0.06, 'triangle', 0.09, 0, 640), aruncat: () => { ton(400, 0.2, 'sine', 0.08, 0, 900); fos(0.22, 0.05, 0, 900, 0.7, 'bandpass', 2600); }, prins: () => { ton(700, 0.09, 'triangle', 0.1); fos(0.05, 0.1, 0, 1400); }, cazut: () => { ton(160, 0.1, 'square', 0.05, 0, 90); fos(0.09, 0.1, 0, 500); },
    consult: () => { ton(440, 0.07, 'triangle', 0.07); ton(660, 0.1, 'triangle', 0.07, 0.07); }, iesit: () => ton(500, 0.06, 'triangle', 0.05, 0, 380),
    asezat: (e) => { if (e && e.urg) return; ton(660, 0.1, 'sine', 0.08); ton(880, 0.16, 'sine', 0.08, 0.1); },
    vine: (e) => { if (e && e.urg) for (let i = 0; i < 4; i++) { ton(784, 0.17, 'triangle', 0.075, i * 0.34, 760); ton(587, 0.17, 'triangle', 0.075, i * 0.34 + 0.17, 570); } },
    'aparat-pus': () => { ton(330, 0.14, 'square', 0.04, 0, 660); fos(0.06, 0.07, 0, 700); }, apucat: () => { ton(300, 0.07, 'square', 0.04); fos(0.12, 0.04, 0, 400); },
    'proba-ceruta': () => ton(740, 0.05, 'sine', 0.05), 'proba-gata': () => { ton(988, 0.08, 'sine', 0.08); ton(1319, 0.18, 'sine', 0.08, 0.09); }, reteta: () => ton(600, 0.07, 'square', 0.04), cerere: () => { ton(740, 0.06, 'sine', 0.07); ton(740, 0.06, 'sine', 0.07, 0.1); }, zice: () => ton(560, 0.05, 'sine', 0.05),
    'lama-noua': () => { ton(1568, 0.35, 'sine', 0.06); ton(2349, 0.5, 'sine', 0.035, 0.07); },
    pana: () => { ton(420, 0.9, 'sawtooth', 0.09, 0, 40); fos(0.35, 0.16, 0, 1800, 0.6, 'bandpass', 200); }, siguranta: () => { fos(0.05, 0.22, 0, 1700, 1.2); ton(190, 0.07, 'square', 0.07); },
    curent: () => { ton(90, 0.5, 'sawtooth', 0.06, 0, 240); [392, 523, 659, 784].forEach((f, i) => ton(f, 0.13, 'square', 0.035, 0.12 + i * 0.06)); },
    final: () => [392, 523, 659, 784, 1047].forEach((f, i) => ton(f, 0.24, 'triangle', 0.1, i * 0.11)),
    stea: (e) => { const i = (e && e.i) || 0; ton([784, 988, 1175][i] || 784, 0.4, 'triangle', 0.12); ton(([784, 988, 1175][i] || 784) * 2, 0.3, 'sine', 0.05, 0.04); },
    bifa: () => { ton(880, 0.06, 'triangle', 0.09); ton(1175, 0.1, 'triangle', 0.08, 0.05); }, clic: () => ton(620, 0.035, 'triangle', 0.05), sters: () => ton(420, 0.05, 'triangle', 0.05, 0, 330),
    deblocat: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => ton(f, 0.3, 'triangle', 0.08, i * 0.09)); fos(0.8, 0.03, 0.2, 5000, 0.5, 'highpass'); },
    tic: () => { ton(1200, 0.03, 'square', 0.03); fos(0.02, 0.05, 0, 4000); },
  };

  /* ---------- muzica ---------- */
  const F = (n) => 440 * Math.pow(2, (n - 69) / 12);
  // acordurile: [basul, sunetele din care se alege melodia]
  const ZI = [[36, [60, 64, 67, 71, 74]], [45, [60, 64, 67, 69, 72]], [38, [62, 65, 69, 72, 74]], [43, [59, 62, 65, 67, 74]], [36, [60, 64, 67, 71, 76]], [45, [60, 64, 69, 72, 76]], [41, [60, 65, 69, 72, 77]], [43, [59, 62, 67, 71, 74]]];
  const NOAPTE = [[45, [57, 60, 64, 67, 72]], [41, [57, 60, 65, 69, 72]], [38, [57, 62, 65, 69, 74]], [40, [56, 59, 64, 68, 71]]];
  let urm = 0, pasM = 0, melodie = 3, sam = 77;
  const rn = () => { sam = (sam * 16807) % 2147483647; return sam / 2147483647; };
  const bpm = () => (st.pana ? 60 : st.ecran === 'start' || st.ecran === 'final' ? 96 : st.noapte ? 92 : st.grabit ? 138 : 114);
  function pasMuz(n, t) {              // un pas (o șaisprezecime) la momentul t
    const dt = t - ac.currentTime, bat = n % 16;
    if (st.pana) { if (bat === 0 || bat === 3) ton(58, 0.22, 'sine', bat ? 0.35 : 0.5, dt, 38, filtru); return; }       // bătaia de inimă din beznă
    const A = st.noapte ? NOAPTE : ZI, bar = Math.floor(n / 16), [bas, sunete] = A[bar % A.length], calm = st.ecran !== 'joc', sw = bat % 2 ? 60 / bpm() / 4 * 0.24 : 0, d = dt + sw;        // puțin legănat
    if (!calm && (bat === 0 || bat === 8 || (st.grabit && (bat === 4 || bat === 12)))) ton(118, 0.13, 'sine', 0.34, d, 44, filtru);
    if (!calm && !st.noapte && (bat === 4 || bat === 12)) fos(0.09, 0.07, d, 1900, 0.7, 'bandpass', null, filtru);
    if (bat % 4 === 2 || (st.grabit && bat % 2 === 0)) fos(0.035, calm ? 0.012 : 0.03, d, 7500, 0.7, 'highpass', null, filtru);
    const bp = st.noapte ? { 0: 0, 10: 7 } : calm ? { 0: 0, 8: 7 } : { 0: 0, 3: 12, 6: 7, 8: 0, 11: 12, 14: 10 };
    if (bp[bat] != null) ton(F(bas + 12 + (bp[bat] === 10 ? 7 : bp[bat])), st.noapte ? 0.5 : 0.22, 'triangle', 0.2, d, null, filtru);
    const des = st.noapte ? 0.2 : calm ? 0.3 : 0.44;           // melodia: o plimbare prin sunetele acordului, cu pauze; pe primul timp cântă mereu
    if (bat === 0 || (bat % 2 === 0 && rn() < des) || (bat % 2 === 1 && rn() < des * 0.3)) {
      melodie = Math.max(0, Math.min(sunete.length - 1, melodie + (rn() < 0.5 ? -1 : 1) * (rn() < 0.25 ? 2 : 1))); const f = F(sunete[melodie] + (st.grabit ? 12 : 0));
      ton(f, st.noapte ? 0.7 : 0.26, 'sine', 0.15, d, null, filtru); ton(f * 4, 0.07, 'sine', 0.035, d, null, filtru);      // ca o marimbă: sunetul și armonica lui scurtă
    }
    if (bat === 0 && (calm || st.noapte)) sunete.slice(0, 3).forEach((s) => ton(F(s - 12), 1.6, 'sine', 0.045, d, null, filtru));
  }
  function bate() {
    if (!ac || ac.state !== 'running') return;
    const vol = st.liniste ? 0 : treapta || st.pauza ? (st.pauza && !treapta ? 0.08 : 0) : st.consult ? 0.2 : st.ecran === 'joc' ? 0.42 : 0.36, tn = ac.currentTime;
    gMuz.gain.setTargetAtTime(vol, tn, 0.25); filtru.frequency.setTargetAtTime(st.consult ? 900 : 8000, tn, 0.2);
    if (treapta) { urm = tn + 0.1; return; }
    if (urm < tn) urm = tn + 0.05;
    while (urm < tn + 0.18) { pasMuz(pasM++, urm); urm += 60 / bpm() / 4; }
  }
  // ce se întâmplă acum; muzica se potrivește singură de la următorul pas
  function stare(o) { Object.assign(st, o); }
  return { porneste, cant: (n, e) => { if (S[n] && ac) S[n](e); }, stare, get treapta() { return treapta; }, set treapta(v) { treapta = v === 1 || v === 2 ? v : 0; }, get mut() { return treapta === 2; },
    // pentru probe: aceeași muzică într-un context fără difuzor
    proba(c, sec, o) { const v = [ac, iesire, gFx, gMuz, filtru, zgomot, urm, pasM]; ac = c; Object.assign(st, o || {}); lant(c, c.destination); gMuz.gain.value = 0.26; let t = 0, n = 0; while (t < sec) { pasMuz(n++, t); t += 60 / bpm() / 4; } [ac, iesire, gFx, gMuz, filtru, zgomot, urm, pasM] = v; } };
})();
