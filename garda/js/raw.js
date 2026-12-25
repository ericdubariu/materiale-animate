'use strict';
/* „Gardă în haos” · REZULTATE BRUTE
   Fiecare tip de rezultat are un desen: traseu, mișcare, valori. Fără etichete și fără diagnostic: ce înseamnă hotărăște jucătorul.
   Un tip nou = o intrare nouă în Raw.tipuri (desen pe un canvas dat) + modelele lui în datele cazurilor. */
const Raw = (() => {
  // EEG: bucla are 3 pagini de câte 3,6 s. Traseu normal, apoi complexe vârf-undă în toate canalele deodată, apoi iar normal.
  const SPAN = 3.6, PER = SPAN * 3, C0 = 1.05, C1 = 6.0;
  let origine = 0;
  const faza = (T) => (((T - origine) % PER) + PER) % PER;
  const criza = (T) => { const f = faza(T); return f >= C0 && f < C1; };
  const porneste = (T) => { origine = T; };
  function eegV(ch, tl) {
    const n = Math.sin(tl * 62.8 + ch * 2.1) * 4.2 + Math.sin(tl * 113 + ch * 5.3) * 2 + Math.sin(tl * 21 + ch) * 2.4 + (hash(Math.floor(tl * 60) + ch * 131) - 0.5) * 2.4;
    if (tl < C0 || tl > C1) return n;
    const env = Math.min(1, (tl - C0) / 0.2, (C1 - tl) / 0.12), p = ((tl - C0) * 3) % 1, A = 50 * (0.84 + 0.16 * hash(ch + 3));
    const sw = p < 0.15 ? -A * Math.sin(p / 0.15 * Math.PI) : -0.62 * A * Math.sin((p - 0.15) / 0.85 * Math.PI);
    return n * (1 - 0.65 * env) + sw * env + 12 * env;
  }
  function eeg(g, w, h, T, rez) {
    const canale = (rez && rez.canale) || ['canalul 1', 'canalul 2', 'canalul 3', 'canalul 4'], n = canale.length, k = h / 560, GR = '#8CFFBE';
    const lx = Math.max(96 * k, w * 0.25), tx0 = lx, tw = w - lx - 20 * k, pps = tw / SPAN, f = faza(T), pag = Math.floor(f / SPAN), acum = f - pag * SPAN;
    g.fillStyle = '#03120A'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#0D3A1F'; g.lineWidth = Math.max(1, 2 * k); for (let s = 0; s <= SPAN; s++) { g.beginPath(); g.moveTo(tx0 + s * pps, 14 * k); g.lineTo(tx0 + s * pps, h - 54 * k); g.stroke(); }
    const pasCanal = (h - 100 * k) / n;
    g.font = `600 ${Math.max(10, 22 * k)}px Inter, sans-serif`; g.textBaseline = 'middle';
    canale.forEach((lb, ch) => {
      const cy = 30 * k + pasCanal * (ch + 0.5);
      g.fillStyle = GR; g.fillText(lb, 16 * k, cy);
      g.strokeStyle = '#00E676'; g.lineWidth = Math.max(1.4, 3.2 * k); g.lineJoin = 'round'; g.beginPath();
      for (let t = 0; t <= acum; t += 1 / 200) { const x = tx0 + t * pps, y = cy + eegV(ch, pag * SPAN + t) * k * (pasCanal / (122 * k)); if (t) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
    });
    g.strokeStyle = '#E4FFEF'; g.lineWidth = Math.max(1.5, 3 * k); g.beginPath(); g.moveTo(tx0 + acum * pps, 12 * k); g.lineTo(tx0 + acum * pps, h - 52 * k); g.stroke();
    const by = h - 30 * k; g.strokeStyle = GR; g.lineWidth = Math.max(1.5, 4 * k); g.beginPath(); g.moveTo(tx0, by); g.lineTo(tx0 + pps, by); g.moveTo(tx0, by - 9 * k); g.lineTo(tx0, by + 9 * k); g.moveTo(tx0 + pps, by - 9 * k); g.lineTo(tx0 + pps, by + 9 * k); g.stroke();
    g.fillStyle = GR; g.font = `600 ${Math.max(10, 20 * k)}px Inter, sans-serif`; g.fillText('o secundă', tx0 + pps + 14 * k, by);
  }
  const tipuri = {
    eeg: { deseneaza: eeg, subsol: (rez) => ['se înregistrează', ((rez && rez.canale) || []).length + ' canale'] },
  };
  return { tipuri, criza, porneste, faza };
})();
