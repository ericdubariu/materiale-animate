'use strict';
/* „Gardă în haos” · SUNET făcut în cod (fără fișiere). Pornește după prima apăsare; se poate opri din buton. */
const Sfx = (() => {
  let ac = null, mut = false;
  function porneste() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } if (ac && ac.state === 'suspended') ac.resume(); }
  function ton(f, d, tip = 'square', v = 0.05, t = 0, f2 = null) {
    if (!ac || mut) return; const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + t;
    o.type = tip; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + d + 0.03);
  }
  const S = {
    tratat: () => [523, 659, 784, 1047].forEach((f, i) => ton(f, 0.18, 'triangle', 0.1, i * 0.08)),
    gresit: () => ton(220, 0.28, 'sawtooth', 0.06, 0, 110), plecat: () => ton(300, 0.45, 'sawtooth', 0.06, 0, 90),
    'cutie-gata': () => { ton(880, 0.08, 'square', 0.04); ton(1320, 0.12, 'square', 0.04, 0.09); },
    luat: () => ton(520, 0.06, 'triangle', 0.08), aruncat: () => ton(400, 0.2, 'sine', 0.08, 0, 900), prins: () => ton(700, 0.09, 'triangle', 0.09), cazut: () => ton(160, 0.1, 'square', 0.05),
    consult: () => { ton(440, 0.07, 'triangle', 0.07); ton(660, 0.1, 'triangle', 0.07, 0.07); }, iesit: () => ton(500, 0.06, 'triangle', 0.05, 0, 380),
    asezat: () => { ton(660, 0.1, 'sine', 0.08); ton(880, 0.16, 'sine', 0.08, 0.1); }, 'aparat-pus': () => ton(330, 0.14, 'square', 0.04, 0, 660), apucat: () => ton(300, 0.07, 'square', 0.04),
    'proba-gata': () => { ton(988, 0.08, 'sine', 0.08); ton(1319, 0.18, 'sine', 0.08, 0.09); }, reteta: () => ton(600, 0.07, 'square', 0.04), cerere: () => ton(740, 0.06, 'sine', 0.06), zice: () => ton(560, 0.05, 'sine', 0.05),
    final: () => [392, 523, 659, 784, 1047].forEach((f, i) => ton(f, 0.24, 'triangle', 0.1, i * 0.11)),
  };
  return { porneste, cant: (n) => { if (S[n]) S[n](); }, get mut() { return mut; }, set mut(v) { mut = !!v; } };
})();
