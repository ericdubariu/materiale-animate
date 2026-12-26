'use strict';
/* „Gardă în haos” · REZULTATE BRUTE
   Fiecare tip de rezultat are un desen: traseu, mișcare, valori. Fără etichete și fără diagnostic: ce înseamnă hotărăște jucătorul.
   Un tip nou = o intrare nouă în Raw.tipuri (desen pe un canvas dat) + modelele lui în datele cazurilor.
   Tipuri: eeg (vârf-undă, ritm, plat, schimbare), emg, reflex, reflexograma, audiograma, diapazon (weber, rinne, schwabach),
   optotip, camp, valori. Parametrii fiecăruia sunt în contractul rezultatelor (joc/unelte) și în comentariul de deasupra desenului.
   Unde jucătorul are de comparat cu ceva, desenul are un „martor” punctat (cum arată la un om sănătos), niciodată un cuvânt care interpretează. */
const Raw = (() => {
  // EEG: bucla are 3 pagini de câte 3,6 s. Traseu normal, apoi complexe vârf-undă în toate canalele deodată, apoi iar normal.
  const SPAN = 3.6, PER = SPAN * 3, C0 = 1.05, C1 = 6.0;
  let origine = 0, ultimEEG = { T: -99, vu: true };
  const faza = (T) => (((T - origine) % PER) + PER) % PER;
  // „criza” (pacientul privește fix) e adevărată doar cât se desenează modelul vârf-undă
  const criza = (T) => { if (!ultimEEG.vu && Math.abs(T - ultimEEG.T) < 1.5) return false; const f = faza(T); return f >= C0 && f < C1; };
  const porneste = (T) => { origine = T; };

  /* ---------- ajutoare comune ---------- */
  const K = { alb: '#FFFFFF', gri: '#9A9A9A', gri2: '#5E5E5E', linie: '#2E2E2E', rosu: '#FF4D4D', albastru: '#00B7FF', verde: '#00E676', galben: '#FFD600', portocaliu: '#FF8A00', violet: '#B14DFF', roz: '#FF4FA3', piele: '#F2C6A0', piele2: '#D9A982' };
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const hs = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const fo = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const are = (s, ...chei) => { const f = fo(s); return chei.some((c) => f.indexOf(c) >= 0); };
  const nr = (v, d) => { if (typeof v === 'number' && isFinite(v)) return v; if (typeof v === 'string') { const m = v.replace(',', '.').match(/-?\d+(\.\d+)?/); if (m) return +m[0]; } return d; };
  const cifra = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  const bucla = (T, per) => (((T - origine) % per) + per) % per;
  const lin = (t, a, b) => cl((t - a) / (b - a));
  const neted = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
  // spațiu de desen fix (bw × bh), potrivit și centrat în canvas; întoarce scara
  function cadru(g, w, h, bw, bh, fond) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = fond || '#000'; g.fillRect(0, 0, w, h);
    const k = Math.min(w / bw, h / bh); g.translate((w - bw * k) / 2, (h - bh * k) / 2); g.scale(k, k); g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([]); return k;
  }
  function tx(g, s, x, y, size, o) { o = o || {}; g.font = `${o.w || 600} ${size}px ${o.f || 'Inter, sans-serif'}`; g.textAlign = o.al || 'left'; g.textBaseline = o.base || 'middle'; g.fillStyle = o.c || K.alb; g.fillText(String(s), x, y); }
  function ln(g, pts, col, lw, dash) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); }
  function cutie(g, x, y, w, h, r, fill, col, lw) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); if (fill) { g.fillStyle = fill; g.fill(); } if (col) { g.strokeStyle = col; g.lineWidth = lw || 4; g.stroke(); } }
  function cerc(g, x, y, r, fill, col, lw) { g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (col) { g.strokeStyle = col; g.lineWidth = lw || 4; g.stroke(); } }
  function rupe(g, s, maxW, size, wgt) { g.font = `${wgt || 600} ${size}px Inter, sans-serif`; const out = []; let cur = ''; String(s).split(/\s+/).forEach((wd) => { const c = cur ? cur + ' ' + wd : wd; if (g.measureText(c).width > maxW && cur) { out.push(cur); cur = wd; } else cur = c; }); if (cur) out.push(cur); return out; }
  // un segment gros, rotunjit, cu contur alb (braț, gambă, deget)
  function membru(g, x0, y0, x1, y1, gros, fill) { g.lineCap = 'round'; ln(g, [[x0, y0], [x1, y1]], K.alb, gros + 9); ln(g, [[x0, y0], [x1, y1]], fill || K.piele, gros); }
  // când desenul nu are din ce se face: propoziția neutră din caz
  function propozitie(g, w, h, rez, titlu) {
    cadru(g, w, h, 800, 460); cutie(g, 40, 40, 720, 380, 26, '#0D0D0D', K.alb, 5);
    if (titlu) tx(g, titlu, 76, 92, 26, { c: K.gri, w: 700 });
    const L = rupe(g, (rez && rez.desen) || 'Rezultatul nu are un desen.', 640, 36, 600).slice(0, 7), y0 = 230 - (L.length - 1) * 24 + (titlu ? 20 : 0);
    L.forEach((l, i) => tx(g, l, 76, y0 + i * 48, 36));
    g.restore();
  }

  /* ---------- EEG ----------
     model: "varf-unda-toate-canalele" (implicit) · "ritm" (hz, amplitudine: mica|medie|mare, opțional amplitudine_uV) · "plat"
     · "schimbare" (hz_inainte, hz_dupa, amplitudine_inainte, amplitudine_dupa, eveniment) · canale: [nume] */
  function eegV(ch, tl) {
    const n = Math.sin(tl * 62.8 + ch * 2.1) * 4.2 + Math.sin(tl * 113 + ch * 5.3) * 2 + Math.sin(tl * 21 + ch) * 2.4 + (hash(Math.floor(tl * 60) + ch * 131) - 0.5) * 2.4;
    if (tl < C0 || tl > C1) return n;
    const env = Math.min(1, (tl - C0) / 0.2, (C1 - tl) / 0.12), p = ((tl - C0) * 3) % 1, A = 50 * (0.84 + 0.16 * hash(ch + 3));
    const sw = p < 0.15 ? -A * Math.sin(p / 0.15 * Math.PI) : -0.62 * A * Math.sin((p - 0.15) / 0.85 * Math.PI);
    return n * (1 - 0.65 * env) + sw * env + 12 * env;
  }
  const ampEEG = (cuv, uV) => (uV != null ? cl(uV * 0.4, 3, 46) : are(cuv, 'mic', 'scazut', 'joas') ? 8 : are(cuv, 'mar', 'crescut', 'inalt', 'ampl') ? 36 : 19);
  const ritmV = (ch, t, hz, A) => A * Math.sin(6.2832 * hz * t + ch * 1.9) * (0.8 + 0.2 * Math.sin(t * 4.1 + ch * 2.3)) + (hs(Math.floor(t * 90) + ch * 57) - 0.5) * Math.min(3, A * 0.16);
  // cadrul comun: canale, rețea de secunde, cursor, bara de o secundă · o = { span, pagini, v(ch, t), ev: { t, text }, uV: [valoare, înălțime în unități] }
  function eegCadru(g, w, h, T, rez, o) {
    const canale = (rez && Array.isArray(rez.canale) && rez.canale.length ? rez.canale : ['canalul 1', 'canalul 2', 'canalul 3', 'canalul 4']).slice(0, 8), n = canale.length, k = Math.min(h / 560, w / 560), GR = '#8CFFBE';
    const span = o.span, per = span * o.pagini, f = bucla(T, per), pag = Math.floor(f / span), acum = f - pag * span;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.setLineDash([]);
    g.font = `600 ${Math.max(10, 22 * k)}px Inter, sans-serif`; const lx = Math.max(96 * k, w * 0.25, Math.max(...canale.map((x) => g.measureText(String(x)).width)) + 34 * k), tx0 = lx, tw = w - lx - 20 * k, pps = tw / span;
    g.fillStyle = '#03120A'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#0D3A1F'; g.lineWidth = Math.max(1, 2 * k); for (let s = 0; s <= span + 0.001; s++) { g.beginPath(); g.moveTo(tx0 + s * pps, 14 * k); g.lineTo(tx0 + s * pps, h - 54 * k); g.stroke(); }
    const pasCanal = (h - 100 * k) / n, um = pasCanal / 122;
    g.font = `600 ${Math.max(10, 22 * k)}px Inter, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left';
    const pas = Math.max(1 / 400, span / Math.max(200, tw));
    canale.forEach((lb, ch) => {
      const cy = 30 * k + pasCanal * (ch + 0.5);
      g.fillStyle = GR; g.fillText(String(lb), 16 * k, cy);
      g.strokeStyle = '#00E676'; g.lineWidth = Math.max(1.4, 3.2 * k); g.lineJoin = 'round'; g.beginPath();
      for (let t = 0; t <= acum; t += pas) { const x = tx0 + t * pps, y = cy + o.v(ch, pag * span + t) * um; if (t) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
    });
    if (o.ev) {      // momentul marcat pe traseu
      const x = tx0 + o.ev.t * pps; g.strokeStyle = K.galben; g.lineWidth = Math.max(1.5, 3 * k); g.setLineDash([8 * k, 7 * k]); g.beginPath(); g.moveTo(x, 34 * k); g.lineTo(x, h - 54 * k); g.stroke(); g.setLineDash([]);
      g.font = `700 ${Math.max(10, 21 * k)}px Inter, sans-serif`; const tw2 = g.measureText(o.ev.text).width + 20 * k, bx = cl(x - tw2 / 2, tx0, w - tw2 - 6 * k);
      g.fillStyle = K.galben; g.beginPath(); if (g.roundRect) g.roundRect(bx, 6 * k, tw2, 30 * k, 8 * k); else g.rect(bx, 6 * k, tw2, 30 * k); g.fill(); g.fillStyle = '#000'; g.textAlign = 'center'; g.fillText(o.ev.text, bx + tw2 / 2, 22 * k); g.textAlign = 'left';
    }
    g.strokeStyle = '#E4FFEF'; g.lineWidth = Math.max(1.5, 3 * k); g.beginPath(); g.moveTo(tx0 + acum * pps, (o.ev ? 38 : 12) * k); g.lineTo(tx0 + acum * pps, h - 52 * k); g.stroke();
    const by = h - 30 * k; g.strokeStyle = GR; g.lineWidth = Math.max(1.5, 4 * k); g.beginPath(); g.moveTo(tx0, by); g.lineTo(tx0 + pps, by); g.moveTo(tx0, by - 9 * k); g.lineTo(tx0, by + 9 * k); g.moveTo(tx0 + pps, by - 9 * k); g.lineTo(tx0 + pps, by + 9 * k); g.stroke();
    g.fillStyle = GR; g.font = `600 ${Math.max(10, 20 * k)}px Inter, sans-serif`; g.fillText('o secundă', tx0 + pps + 14 * k, by);
    if (o.uV) {      // scala de amplitudine, doar când cazul dă microvolți
      const hh = o.uV[1] * um, x = 30 * k; g.beginPath(); g.moveTo(x, by + 12 * k); g.lineTo(x, by + 12 * k - hh); g.moveTo(x - 7 * k, by + 12 * k); g.lineTo(x + 7 * k, by + 12 * k); g.moveTo(x - 7 * k, by + 12 * k - hh); g.lineTo(x + 7 * k, by + 12 * k - hh); g.stroke();
      g.fillText(cifra(o.uV[0]) + ' µV', x + 14 * k, by + 12 * k - hh / 2);
    }
    g.restore();
  }
  function eeg(g, w, h, T, rez) {
    rez = rez || {}; const m = fo(rez.model);
    ultimEEG = { T, vu: !(are(m, 'ritm', 'plat', 'izoelectric', 'schimbare', 'blocare')) };
    if (are(m, 'plat', 'izoelectric')) return eegCadru(g, w, h, T, rez, { span: SPAN, pagini: 3, v: (ch, t) => (hs(Math.floor(t * 50) + ch * 31) - 0.5) * 0.9 });
    if (are(m, 'schimbare', 'blocare')) {
      const h1 = nr(rez.hz_inainte, 10), h2 = nr(rez.hz_dupa, 20), u1 = nr(rez.amplitudine_inainte_uV, null), u2 = nr(rez.amplitudine_dupa_uV, null);
      const A1 = ampEEG(rez.amplitudine_inainte || 'medie', u1), A2 = ampEEG(rez.amplitudine_dupa || 'mica', u2), span = cl(40 / Math.max(h1, h2, 1), 3, 5), te = span * 0.5;
      return eegCadru(g, w, h, T, rez, { span, pagini: 1, ev: { t: te, text: String(rez.eveniment || 'aici') }, v: (ch, t) => { const u = neted(lin(t, te, te + 0.18)); return ritmV(ch, t, h1, A1) * (1 - u) + ritmV(ch, t, h2, A2) * u; } });
    }
    if (are(m, 'ritm')) {
      const cuv = fo(rez.frecventa);
      if (rez.hz == null && cuv) {      // LP-ul dă frecvența doar în cuvinte („unde dese”): traseu neregulat, fără un ritm de numărat
        const A0 = ampEEG(rez.amplitudine, null), rapid = are(cuv, 'mar', 'des', 'rapid', 'crescut'), fr = rapid ? [17, 22, 27] : [1.3, 2.1, 3.2];
        return eegCadru(g, w, h, T, rez, { span: rapid ? 2 : 4, pagini: 3, v: (ch, t) => A0 * (0.55 * Math.sin(6.2832 * fr[0] * t + ch * 1.7) + 0.4 * Math.sin(6.2832 * fr[1] * t + ch * 2.9 + 1) + 0.32 * Math.sin(6.2832 * fr[2] * t + ch * 0.7 + 2)) + (hs(Math.floor(t * 90) + ch * 57) - 0.5) * 2 });
      }
      const hz = Math.max(0.2, nr(rez.hz, 10)), uV = nr(rez.amplitudine_uV, null), A = ampEEG(rez.amplitudine, uV), span = cl(24 / hz, 1.2, 4);
      return eegCadru(g, w, h, T, rez, { span, pagini: 3, v: (ch, t) => ritmV(ch, t, hz, A), uV: uV != null ? [uV, A * 2] : null });
    }
    return eegCadru(g, w, h, T, rez, { span: SPAN, pagini: 3, v: eegV });
  }

  /* ---------- EMG ----------
     traseu: liniste|simplu|intermediar|interferenta · amplitudine: mica|normala|mare · durata: scurta|normala|lunga · efort: repaus|usor|mediu|maxim
     Sus traseul; jos un singur potențial mărit, peste conturul punctat al martorului (ca amplitudinea și durata să se poată compara). */
  const formaPot = (u) => (u <= 0 || u >= 1 ? 0 : Math.sin(6.2832 * u) * Math.sin(3.1416 * u) * 1.3 - 0.25 * Math.sin(3.1416 * u) * Math.sin(9.42 * u));
  function emg(g, w, h, T, rez) {
    rez = rez || {};
    const tr = fo(rez.traseu), dens = are(tr, 'interferen') ? 3 : are(tr, 'intermedi') ? 2 : are(tr, 'linist', 'repaus', 'izoelectric', 'fara') ? 0 : are(tr, 'simplu') ? 1 : (are(rez.efort, 'repaus') ? 0 : 1);
    if (!rez.traseu && !rez.amplitudine && !rez.durata && rez.desen && !rez.efort) return propozitie(g, w, h, rez, 'Electromiograma');
    const A = are(rez.amplitudine, 'mic', 'scazut') ? 0.36 : are(rez.amplitudine, 'mar', 'crescut', 'gigant') ? 1 : 0.62, Dw = are(rez.durata, 'scurt') ? 0.5 : are(rez.durata, 'lung', 'crescut') ? 1.9 : 1;
    cadru(g, w, h, 800, 460);
    const x0 = 30, x1 = 770, cy = 150, hh = 98, span = 2, pps = (x1 - x0) / span, rata = [0, 6, 20, 62][dens], dur0 = 0.03 * Dw;
    cutie(g, x0 - 6, cy - 132, x1 - x0 + 12, 264, 14, '#050505', K.linie, 3);
    for (let i = 0; i <= 8; i++) ln(g, [[x0 + (x1 - x0) * i / 8, cy - 128], [x0 + (x1 - x0) * i / 8, cy + 128]], '#161616', 2);
    ln(g, [[x0, cy], [x1, cy]], '#262626', 2);
    [-1, 1].forEach((s) => ln(g, [[x0, cy + s * hh * 0.62], [x1, cy + s * hh * 0.62]], K.gri2, 2.5, [9, 9]));
    const f = bucla(T, span * 3), pag = Math.floor(f / span), acum = f - pag * span;
    const val = (t) => {
      if (!rata) return (hs(Math.floor(t * 200)) - 0.5) * 0.012;
      let v = 0; const i0 = Math.floor((t - 0.08 * Dw) * rata) - 1, i1 = Math.floor(t * rata) + 1;
      for (let i = i0; i <= i1; i++) { if (i < 0) continue; const ti = (i + hs(i * 7.31) * 0.9) / rata, d = dur0 * (0.8 + 0.5 * hs(i * 1.93)), a = A * (0.55 + 0.45 * hs(i * 3.17)) * (hs(i * 5.7) > 0.25 ? 1 : -1); v += a * formaPot((t - ti) / d); }
      return cl(v, -A * 1.2, A * 1.2);
    };
    g.beginPath(); for (let t = 0; t <= acum; t += 1 / 700) { const x = x0 + t * pps, y = cy - val(pag * span + t) * hh; if (t) g.lineTo(x, y); else g.moveTo(x, y); }
    g.strokeStyle = K.albastru; g.lineWidth = 3; g.stroke();
    ln(g, [[x0 + acum * pps, cy - 128], [x0 + acum * pps, cy + 128]], '#DDF4FF', 2.5);
    cutie(g, x1 - 92, cy + hh * 0.62 + 8, 88, 28, 6, '#050505', null); tx(g, 'martor', x1 - 10, cy + hh * 0.62 + 23, 19, { al: 'right', c: K.gri, w: 700 });
    const ef = fo(rez.efort); if (ef) { const et = are(ef, 'repaus') ? 'în repaus' : 'efort ' + (are(ef, 'usor') ? 'ușor' : ef); g.font = '700 22px Inter, sans-serif'; cutie(g, x0 + 2, cy - 128, g.measureText(et).width + 20, 32, 6, '#050505', null); tx(g, et, x0 + 12, cy - 111, 22, { c: K.alb, w: 700 }); }
    // jos: un potențial, mărit
    const by = 372;
    if (dens > 0) {
      tx(g, 'un potențial, mărit', x0, 300, 22, { c: K.gri, w: 700 });
      const cx = 380, wr = 140, ar = 36;
      const curba = (wd, am, col, lw, dash) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, x = cx - wd / 2 + u * wd, y = by - formaPot(u) * am; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
      ln(g, [[cx - 230, by], [cx + 230, by]], '#262626', 2);
      curba(wr, ar, K.gri, 3, [7, 7]); curba(wr * Dw, ar * A / 0.62, K.albastru, 5);
      ln(g, [[600, 352], [644, 352]], K.albastru, 5); tx(g, 'pacientul', 654, 352, 21);
      ln(g, [[600, 392], [644, 392]], K.gri, 3, [7, 7]); tx(g, 'martorul', 654, 392, 21, { c: K.gri });
    } else tx(g, 'niciun potențial pe traseu', x0, 330, 24, { c: K.gri, w: 700 });
    g.restore();
  }

  /* ---------- REFLEXE ----------
     care: rotulian|achilian|bicipital|tricipital|cutanat plantar|cutanate abdominale|pupilar · raspuns: normal|exagerat|diminuat|abolit|
     "extensia halucelui, degetele in evantai"|"flexia degetelor" · parte: dreapta|stanga|ambele. Punctat: cât se mișcă la martor. */
  function ciocan(g, x, y, rot, lovit) {
    g.save(); g.translate(x, y); g.rotate(rot);
    ln(g, [[0, 0], [0, -150]], K.alb, 15); ln(g, [[0, 0], [0, -150]], '#8A8F99', 8);
    g.beginPath(); g.moveTo(-34, -12); g.lineTo(26, -22); g.lineTo(26, 22); g.lineTo(-34, 12); g.closePath(); g.fillStyle = K.portocaliu; g.fill(); g.strokeStyle = K.alb; g.lineWidth = 5; g.stroke();
    g.restore();
    if (lovit > 0) { g.save(); g.globalAlpha = lovit; for (let i = 0; i < 5; i++) { const a = -2.4 + i * 0.5; ln(g, [[x + Math.cos(a) * 30, y + Math.sin(a) * 30], [x + Math.cos(a) * 52, y + Math.sin(a) * 52]], K.galben, 5); } g.restore(); }
  }
  // unghiul de răspuns în timp: lovitura la 0,55 s; exagerat = amplu, cu câteva oscilații
  function raspunsUnghi(tl, fel) {
    const u = tl - 0.62; if (u <= 0) return 0;
    if (fel === 'abolit') return 0;
    const amp = fel === 'exagerat' ? 1.05 : fel === 'diminuat' ? 0.2 : 0.56, d = fel === 'exagerat' ? 1.7 : 3.6;
    return amp * Math.exp(-u * d) * Math.sin(u * 9);
  }
  const felRaspuns = (r) => (are(r, 'abolit', 'absent', 'lipse', 'nu apare') ? 'abolit' : are(r, 'exagerat', 'viu', 'vii', 'crescut', 'hiper') ? 'exagerat' : are(r, 'diminuat', 'slab', 'scazut', 'hipo', 'lent') ? 'diminuat' : 'normal');
  function reflex(g, w, h, T, rez) {
    rez = rez || {}; const care = fo(rez.care || rez.reflex || rez.model || ''), rs = fo(rez.raspuns || rez.model || '');
    cadru(g, w, h, 800, 460);
    const per = 3.2, tl = bucla(T, per), fel = felRaspuns(rs), parte = fo(rez.parte);
    const eticheta = (s) => { tx(g, s, 30, 34, 25, { w: 700 }); if (parte) tx(g, are(parte, 'ambele', 'bilateral') ? 'pe ambele părți' : 'partea ' + (are(parte, 'stang') ? 'stângă' : 'dreaptă'), 770, 34, 23, { al: 'right', c: K.gri }); };
    const lovitura = lin(tl, 0.3, 0.55), hit = tl > 0.55 && tl < 0.85 ? 1 - (tl - 0.55) / 0.3 : 0;
    const legenda = () => { ln(g, [[30, 436], [74, 436]], K.gri, 4, [8, 8]); tx(g, 'cât se mișcă la martor', 86, 436, 21, { c: K.gri }); };
    if (are(care, 'plantar') || are(rs, 'haluce', 'evantai', 'babinski', 'flexia deget')) {
      /* talpa din profil: călcâiul la stânga, degetele la dreapta; un vârf bont trece pe marginea tălpii */
      const ext = are(rs, 'extensi', 'evantai', 'babinski'), abol = fel === 'abolit' && !ext, u = neted(lin(tl, 1.25, 1.75)) * (1 - neted(lin(tl, 2.75, 3.1)));
      eticheta('reflexul cutanat plantar');
      g.save(); g.translate(135, 22);
      const ax = 505, ay = 250;
      membru(g, 250, 60, 262, 235, 74); // gamba
      g.beginPath(); g.moveTo(205, 262); g.quadraticCurveTo(196, 330, 262, 332); g.lineTo(ax, 322); g.quadraticCurveTo(ax + 34, 300, ax, 262); g.quadraticCurveTo(400, 215, 318, 212); g.quadraticCurveTo(232, 208, 205, 262); g.closePath();
      g.fillStyle = K.piele; g.fill(); g.strokeStyle = K.alb; g.lineWidth = 5; g.stroke();
      // degetele mici (în spate), apoi halucele
      for (let i = 3; i >= 0; i--) { const a0 = 0.06 + i * 0.02, a = a0 + (abol ? 0 : ext ? (-0.55 + i * 0.3) * u : (0.5 + i * 0.04) * u), L = 62 - i * 6, x0 = ax + 4, y0 = ay + 34 - i * 9; membru(g, x0, y0, x0 + Math.cos(a) * L, y0 + Math.sin(a) * L, 17, K.piele2); }
      const ah = 0.04 + (abol ? 0 : ext ? -0.95 * u : 0.55 * u); membru(g, ax + 2, ay + 44, ax + 2 + Math.cos(ah) * 86, ay + 44 + Math.sin(ah) * 86, 30);
      // stimulul: de la călcâi spre degete, pe marginea tălpii
      const s = neted(lin(tl, 0.3, 1.25)), sx = 232 + (ax - 250) * s, sy = 350 - 10 * s;
      if (tl < 1.5) { ln(g, [[232, 350], [sx, sy]], K.galben, 5, [3, 11]); ln(g, [[sx, sy + 4], [sx - 46, sy + 84]], K.alb, 13); ln(g, [[sx, sy + 4], [sx - 46, sy + 84]], '#8A8F99', 7); }
      g.restore();
      tx(g, 'se excită marginea tălpii, de la călcâi spre degete', 30, 440, 21, { c: K.gri });
    } else if (are(care, 'abdominal')) {
      eticheta('reflexele cutanate abdominale');
      const u = fel === 'abolit' ? 0 : neted(lin(tl, 1.0, 1.3)) * (1 - neted(lin(tl, 2.0, 2.6))) * (fel === 'diminuat' ? 0.3 : 1), st = are(parte, 'stang') ? 1 : -1;   // stânga pacientului e în dreapta desenului
      g.beginPath(); g.moveTo(280, 70); g.quadraticCurveTo(250, 240, 290, 410); g.lineTo(510, 410); g.quadraticCurveTo(550, 240, 520, 70); g.closePath(); g.fillStyle = K.piele; g.fill(); g.strokeStyle = K.alb; g.lineWidth = 5; g.stroke();
      ln(g, [[400, 80], [400, 400]], K.piele2, 3, [6, 10]);
      cerc(g, 400 + st * 26 * u, 250, 9, '#7A4A2A', K.alb, 3);
      [170, 250, 330].forEach((y, i) => { const s = neted(lin(tl, 0.3 + i * 0.2, 0.7 + i * 0.2)), xa = 400 + st * 130, xb = xa - st * 90 * s; ln(g, [[xa, y], [xb, y]], K.galben, 5, [3, 11]); });
      tx(g, 'se excită pielea abdomenului, de la exterior spre linia mediană', 30, 436, 21, { c: K.gri });
    } else if (are(care, 'pupil', 'fotomotor')) {
      eticheta('reflexul pupilar');
      const lum = lin(tl, 0.5, 0.8) * (1 - lin(tl, 2.5, 2.8)), kk = fel === 'abolit' ? 0 : fel === 'diminuat' ? 0.25 : 1, dr = !are(parte, 'stang');
      [[270, 'ochiul drept'], [530, 'ochiul stâng']].forEach(([x, nume], i) => {
        g.beginPath(); g.moveTo(x - 105, 230); g.quadraticCurveTo(x, 130, x + 105, 230); g.quadraticCurveTo(x, 330, x - 105, 230); g.closePath(); g.fillStyle = '#F4F7FA'; g.fill(); g.strokeStyle = K.alb; g.lineWidth = 6; g.stroke();
        cerc(g, x, 230, 50, '#5B8FB0', '#1E3F55', 4); cerc(g, x, 230, 27 - 15 * neted(lum) * kk, '#000');
        tx(g, nume, x, 352, 23, { al: 'center', c: K.gri });
        if ((i === 0) === dr && lum > 0.02) { g.save(); g.globalAlpha = 0.85 * lum; g.beginPath(); g.moveTo(x - 40, 70); g.lineTo(x + 40, 70); g.lineTo(x + 70, 180); g.lineTo(x - 70, 180); g.closePath(); g.fillStyle = K.galben; g.fill(); g.restore(); cutie(g, x - 28, 44, 56, 30, 8, '#8A8F99', K.alb, 4); }
      });
      tx(g, 'lumina cade pe un ochi; privești ambele pupile', 30, 436, 21, { c: K.gri });
    } else {
      /* reflexele osteotendinoase: un segment fix, unul care se mișcă, ciocanul pe tendon */
      const cfg = are(care, 'achil') ? { n: 'reflexul achilian', fix: [[170, 200], [470, 200]], art: [470, 200], L: 120, a0: 1.9, da: -0.85, gros: [70, 44], hx: 486, hy: 150, hr: 2.5, picior: false, ret: [70, -60] }
        : are(care, 'bicipit') ? { n: 'reflexul bicipital', fix: [[330, 60], [330, 250]], art: [330, 250], L: 190, a0: 0.5, da: -0.75, gros: [62, 50], hx: 384, hy: 240, hr: 1.25, mana: true, ret: [110, -30] }
          : are(care, 'tricipit') ? { n: 'reflexul tricipital', fix: [[190, 170], [420, 170]], art: [420, 170], L: 185, a0: 1.57, da: -0.7, gros: [62, 50], hx: 396, hy: 118, hr: 3.0, mana: true, ret: [-20, -80] }
            : { n: are(care, 'osteotendin') || !care ? 'reflexul rotulian' : 'reflexul ' + (rez.care || 'rotulian'), fix: [[190, 170], [430, 170]], art: [430, 170], L: 200, a0: 1.57, da: -1.0, gros: [84, 58], hx: 478, hy: 214, hr: 1.2, picior: true, ret: [120, -70] };
      eticheta(cfg.n);
      const seg2 = (ang, fill, fantoma) => {
        const ex = cfg.art[0] + Math.cos(ang) * cfg.L, ey = cfg.art[1] + Math.sin(ang) * cfg.L;
        if (fantoma) { ln(g, [cfg.art, [ex, ey]], K.gri, 4, [9, 9]); return; }
        membru(g, cfg.art[0], cfg.art[1], ex, ey, cfg.gros[1], fill);
        if (cfg.picior) membru(g, ex, ey, ex + Math.cos(ang - 1.45) * 64, ey + Math.sin(ang - 1.45) * 64, 34, fill);
        if (cfg.mana) cerc(g, ex + Math.cos(ang) * 22, ey + Math.sin(ang) * 22, 24, fill || K.piele, K.alb, 5);
      };
      const ang = cfg.a0 + cfg.da * raspunsUnghi(tl, fel);
      seg2(cfg.a0 + cfg.da * 0.31, null, true);
      membru(g, cfg.fix[0][0], cfg.fix[0][1], cfg.fix[1][0], cfg.fix[1][1], cfg.gros[0]);
      seg2(ang);
      cerc(g, cfg.art[0], cfg.art[1], cfg.gros[1] * 0.55, K.piele, null);
      const inapoi = neted(lin(tl, 0.62, 0.86)) * (1 - neted(lin(tl, 2.7, 3.15))), rotC = cfg.hr + (1 - neted(lovitura)) * 0.7 + inapoi * 0.25;
      ciocan(g, cfg.hx + cfg.ret[0] * inapoi, cfg.hy + cfg.ret[1] * inapoi, rotC, hit);
      legenda();
    }
    g.restore();
  }

  /* ---------- REFLEXOGRAMA ACHILEANĂ ----------
     semitimp_ms: număr (de la percuție până la jumătatea relaxării) · opțional scala_ms (cât ține axa). Hârtie cu pătrățele; fără liniile de construcție. */
  function reflexograma(g, w, h, T, rez) {
    rez = rez || {}; const Tm = nr(rez.semitimp_ms != null ? rez.semitimp_ms : rez.semitimp, null);
    if (Tm == null || Tm <= 0) return propozitie(g, w, h, rez, 'Reflexograma achileană');
    cadru(g, w, h, 800, 460);
    let tot = nr(rez.scala_ms, 0); if (!(tot > Tm * 1.3)) tot = Math.max(400, Math.ceil(Tm * 1.9 / 100) * 100);
    const x0 = 70, x1 = 770, y0 = 360, yv = 96, px = (x1 - x0) / tot, mic = tot <= 700 ? 50 : 100, mare = tot <= 700 ? 100 : 200;
    cutie(g, x0, 50, x1 - x0, y0 - 50 + 22, 0, '#050505', null);
    for (let t = 0; t <= tot + 0.1; t += mic) ln(g, [[x0 + t * px, 50], [x0 + t * px, y0 + 22]], t % mare ? '#1B1B1B' : '#333', t % mare ? 2 : 2.5);
    for (let i = 0; i <= 8; i++) { const y = yv + (y0 - yv) * i / 8; ln(g, [[x0, y], [x1, y]], i % 2 ? '#1B1B1B' : '#333', i % 2 ? 2 : 2.5); }
    for (let t = 0; t <= tot + 0.1; t += mare) tx(g, String(t), x0 + t * px, y0 + 46, 23, { al: 'center', c: K.alb, w: 700 });
    tx(g, 'milisecunde', x1, y0 + 80, 21, { al: 'right', c: K.gri });
    const tL = Tm * 0.12, tV = Tm * 0.45, tE = 2 * Tm - tV, val = (t) => (t < tL ? 0 : t < tV ? neted((t - tL) / (tV - tL)) : t < tE ? 1 - neted((t - tV) / (tE - tV)) : 0);
    const tl = bucla(T, 4.2), pana = tot * lin(tl, 0.5, 2.1);
    ln(g, [[x0, 62], [x0, y0 + 22]], K.galben, 4); tx(g, 'percuția', x0 + 10, 70, 21, { c: K.galben, w: 700 });
    g.beginPath(); for (let t = 0; t <= pana; t += tot / 400) { const x = x0 + t * px, y = y0 - val(t) * (y0 - yv); if (t) g.lineTo(x, y); else g.moveTo(x, y); }
    g.strokeStyle = K.verde; g.lineWidth = 5; g.stroke();
    tx(g, 'reflexograma achileană', 70, 26, 24, { w: 700 });
    g.restore();
  }

  /* ---------- AUDIOGRAMA ----------
     frecvente_hz: [...] · aer_db: [...] · os_db: [...] · ureche: dreapta|stanga. Dacă valorile sunt cuvinte, curbele se desenează fără cifre pe axă. */
  function audiograma(g, w, h, T, rez) {
    rez = rez || {};
    const cuv = (v) => (are(v, 'normal', 'pastrat', 'neschimbat', 'sus') ? 10 : are(v, 'sever', 'mult', 'profund') ? 75 : are(v, 'cobor', 'scazut', 'jos', 'pierdere', 'crescut', 'afectat') ? 52 : null);
    const sir = (v, n) => (Array.isArray(v) ? v.map((x) => nr(x, null)) : (cuv(v) != null ? Array.from({ length: n }, () => cuv(v)) : null));
    let fr = Array.isArray(rez.frecvente_hz) ? rez.frecvente_hz.map((x) => nr(x, null)).filter((x) => x != null) : null;
    const nrPct = (fr && fr.length) || (Array.isArray(rez.aer_db) && rez.aer_db.length) || (Array.isArray(rez.os_db) && rez.os_db.length) || 7;
    const aer = sir(rez.aer_db != null ? rez.aer_db : rez.aer, nrPct), os = sir(rez.os_db != null ? rez.os_db : rez.os, nrPct);
    if (!aer && !os) return propozitie(g, w, h, rez, 'Audiograma');
    const cuCifre = Array.isArray(rez.aer_db) || Array.isArray(rez.os_db), n = Math.max((aer || []).length, (os || []).length, fr ? fr.length : 0);
    if (!fr || fr.length < n) fr = cuCifre && n <= 7 ? [125, 250, 500, 1000, 2000, 4000, 8000].slice(0, n) : null;
    cadru(g, w, h, 800, 460);
    const x0 = 96, x1 = 770, y0 = 62, y1 = 368, toate = (aer || []).concat(os || []).filter((v) => v != null), maxDb = Math.max(100, Math.ceil((Math.max.apply(null, toate.concat([0])) + 10) / 20) * 20), minDb = Math.min(0, Math.floor(Math.min.apply(null, toate.concat([0])) / 10) * 10);
    const X = (i) => x0 + (n > 1 ? (x1 - x0 - 60) * i / (n - 1) : (x1 - x0) / 2) + 30, Y = (db) => y0 + (y1 - y0) * (db - minDb) / (maxDb - minDb);
    cutie(g, x0, y0, x1 - x0, y1 - y0, 0, '#050505', K.gri2, 3);
    for (let d = minDb; d <= maxDb; d += 20) { ln(g, [[x0, Y(d)], [x1, Y(d)]], '#2A2A2A', 2); if (cuCifre) tx(g, String(d), x0 - 12, Y(d), 21, { al: 'right', w: 700 }); }
    for (let i = 0; i < n; i++) { ln(g, [[X(i), y0], [X(i), y1]], '#2A2A2A', 2); if (fr) tx(g, fr[i] >= 1000 ? cifra(fr[i] / 1000) + 'k' : String(fr[i]), X(i), y1 + 24, 21, { al: 'center', w: 700 }); }
    tx(g, 'dB', x0 - 12, y0 - 22, 21, { al: 'right', c: K.gri, w: 700 });
    tx(g, fr ? 'frecvența (Hz)' : 'sunete joase  →  sunete înalte', x1, y1 + 54, 21, { al: 'right', c: K.gri });
    if (!cuCifre) { g.save(); g.translate(x0 - 30, (y0 + y1) / 2); g.rotate(Math.PI / 2); tx(g, 'sunet tot mai tare  →', 0, 0, 20, { al: 'center', c: K.gri }); g.restore(); }
    const stg = are(rez.ureche, 'stang'), colAer = stg ? K.albastru : K.rosu, arata = neted(lin(bucla(T, 60), 0.2, 1.4)) * n;
    const curba = (v, col, dash, semn, doarSemne) => {
      if (!v) return; const pts = []; v.forEach((d, i) => { if (d != null && i < arata) pts.push([X(i), Y(d)]); });
      if (pts.length > 1 && !doarSemne) ln(g, pts, col, 4.5, dash);
      if (semn) pts.forEach((p) => { if (semn === 'o') cerc(g, p[0], p[1], 10, '#050505', col, 4.5); else ln(g, [[p[0] - 7, p[1] - 14], [p[0] - 17, p[1] - 14], [p[0] - 17, p[1] + 14], [p[0] - 7, p[1] + 14]], col, 4.5); });
    };
    curba(aer, colAer, null, null); curba(os, K.galben, [10, 12], '['); curba(aer, colAer, null, 'o', true);
    // legenda
    const ly = 432; cerc(g, 110, ly, 9, '#050505', colAer, 4); ln(g, [[124, ly], [160, ly]], colAer, 4.5); tx(g, 'prin aer', 170, ly, 22);
    ln(g, [[306, ly - 10], [294, ly - 10], [294, ly + 10], [306, ly + 10]], K.galben, 4.5); ln(g, [[312, ly], [348, ly]], K.galben, 4.5, [10, 8]); tx(g, 'prin os', 358, ly, 22);
    if (rez.ureche) tx(g, 'urechea ' + (stg ? 'stângă' : 'dreaptă'), 770, 30, 23, { al: 'right', w: 700, c: colAer });
    tx(g, 'audiograma', 96, 30, 24, { w: 700 });
    g.restore();
  }

  /* ---------- PROBELE CU DIAPAZON ----------
     weber: aude_mai_tare: dreapta|stanga|la fel · ureche_cu_probleme: dreapta|stanga
     rinne: ureche · mai_lung: aer|os · opțional aer_s, os_s        schwabach: pacient_fata_de_examinator: mai lung|mai scurt|egal */
  function diapazonDesen(g, x, y, s, T) {
    const v = Math.sin(T * 40) * 2.5 * s;
    ln(g, [[x, y], [x, y - 46 * s]], K.alb, 9 * s); ln(g, [[x, y], [x, y - 46 * s]], '#B9C0CC', 5 * s);
    ln(g, [[x - 13 * s + v, y - 112 * s], [x - 13 * s, y - 58 * s], [x, y - 46 * s], [x + 13 * s, y - 58 * s], [x + 13 * s - v, y - 112 * s]], K.alb, 9 * s);
    ln(g, [[x - 13 * s + v, y - 112 * s], [x - 13 * s, y - 58 * s], [x, y - 46 * s], [x + 13 * s, y - 58 * s], [x + 13 * s - v, y - 112 * s]], '#B9C0CC', 5 * s);
  }
  function bare(g, T, randuri, titlu, sub) {     // randuri: [eticheta, fracție 0..1, culoare, text la capăt]
    tx(g, titlu, 40, 44, 26, { w: 700 }); if (sub) tx(g, sub, 760, 44, 23, { al: 'right', c: K.gri });
    const tl = bucla(T, 6), u = lin(tl, 0.4, 3.2), x0 = 60, L = 600;
    randuri.forEach((r, i) => {
      const y = 150 + i * 130, f = Math.min(u, r[1]);
      tx(g, r[0], x0, y - 34, 24, { w: 700 });
      cutie(g, x0, y - 12, L, 46, 12, '#111', K.gri2, 3); if (f > 0.01) cutie(g, x0, y - 12, L * f, 46, 12, r[2], null);
      cutie(g, x0, y - 12, L, 46, 12, null, K.alb, 4);
      if (u >= r[1]) tx(g, r[3] || 'nu mai aude', x0 + L * r[1] + 12 > x0 + L - 150 ? x0 + L - 8 : x0 + L * r[1] + 12, y + 56, 21, { c: K.gri, al: x0 + L * r[1] + 12 > x0 + L - 150 ? 'right' : 'left' });
    });
    tx(g, 'lungimea barei: cât timp aude diapazonul', 40, 436, 21, { c: K.gri });
  }
  function diapazon(g, w, h, T, rez) {
    rez = rez || {}; const p = fo(rez.proba || rez.model);
    if (are(p, 'weber')) {
      cadru(g, w, h, 800, 460);
      const tare = fo(rez.aude_mai_tare != null ? rez.aude_mai_tare : rez.lateralizat), prob = fo(rez.ureche_cu_probleme), fel = are(tare, 'la fel', 'egal', 'ambele', 'centru', 'nelateral', 'mijloc') ? 0 : are(tare, 'stang') ? 1 : are(tare, 'dreapt', 'drept') ? -1 : null;
      if (fel == null) { g.restore(); return propozitie(g, w, h, rez, 'Proba Weber'); }
      // capul din față: urechea DREAPTĂ a pacientului e în stânga desenului
      const cx = 400, cy = 270;
      [[-1, 'urechea dreaptă'], [1, 'urechea stângă']].forEach(([s, nume]) => {
        g.beginPath(); g.ellipse(cx + s * 116, cy + 6, 22, 38, 0, 0, 7); g.fillStyle = K.piele; g.fill(); g.strokeStyle = K.alb; g.lineWidth = 5; g.stroke();
        tx(g, nume, cx + s * 190, cy + 92, 23, { al: s < 0 ? 'right' : 'left', w: 700 });
        if (prob && (s < 0 ? are(prob, 'dreapt', 'drept') : are(prob, 'stang'))) tx(g, 'cu ea aude mai slab', cx + s * 190, cy + 122, 20, { al: s < 0 ? 'right' : 'left', c: K.gri });
        const putere = fel === 0 ? 0.6 : fel === s ? 1 : 0.16, nArc = fel === 0 ? 2 : fel === s ? 3 : 1;
        for (let i = 0; i < nArc; i++) { const ph = (bucla(T, 1.2) / 1.2 + i / nArc) % 1, r = 46 + ph * 70; g.save(); g.globalAlpha = putere * (1 - ph); g.beginPath(); g.arc(cx + s * 138, cy + 6, r, s < 0 ? 2.2 : -0.94, s < 0 ? 4.08 : 0.94); g.strokeStyle = K.galben; g.lineWidth = 7; g.stroke(); g.restore(); }
      });
      g.beginPath(); g.ellipse(cx, cy, 110, 132, 0, 0, 7); g.fillStyle = K.piele; g.fill(); g.strokeStyle = K.alb; g.lineWidth = 6; g.stroke();
      cerc(g, cx - 44, cy - 14, 9, '#2A1A12'); cerc(g, cx + 44, cy - 14, 9, '#2A1A12'); ln(g, [[cx - 26, cy + 62], [cx + 26, cy + 62]], '#2A1A12', 6);
      diapazonDesen(g, cx, cy - 130, 1.0, T);
      tx(g, 'diapazonul pe creștet', 40, 40, 24, { w: 700 });
      tx(g, fel === 0 ? 'îl aude la fel în ambele urechi' : 'îl aude mai tare în urechea ' + (fel < 0 ? 'dreaptă' : 'stângă'), 400, 436, 24, { al: 'center', c: K.galben, w: 700 });
      g.restore(); return;
    }
    if (are(p, 'rinne')) {
      const lung = fo(rez.mai_lung != null ? rez.mai_lung : rez.aer_fata_de_os), a = nr(rez.aer_s, null), o = nr(rez.os_s, null);
      let fa, fos;
      if (a != null && o != null) { const m = Math.max(a, o, 1); fa = a / m; fos = o / m; }
      else if (are(lung, 'os')) { fa = 0.5; fos = 1; } else if (are(lung, 'aer')) { fa = 1; fos = 0.5; } else if (are(lung, 'egal', 'la fel')) { fa = fos = 0.8; } else return propozitie(g, w, h, rez, 'Proba Rinne');
      cadru(g, w, h, 800, 460);
      bare(g, T, [['pe os: diapazonul pe mastoidă', fos, K.galben, o != null ? cifra(o) + ' s' : 'nu mai aude'], ['prin aer: diapazonul în fața urechii', fa, K.albastru, a != null ? cifra(a) + ' s' : 'nu mai aude']], 'aceeași ureche, pe două căi', rez.ureche ? 'urechea ' + (are(rez.ureche, 'stang') ? 'stângă' : 'dreaptă') : '');
      g.restore(); return;
    }
    if (are(p, 'schwabach')) {
      const normal = rez.normal_s != null ? nr(rez.normal_s, null) : null;      // LP-ul dă durata normală; fără ea, comparația e cu examinatorul
      const c = fo(rez.fata_de_normal != null ? rez.fata_de_normal : rez.pacient_fata_de_examinator != null ? rez.pacient_fata_de_examinator : rez.os_pacient_fata_de_examinator), fp = are(c, 'lung', 'prelung') ? 1 : are(c, 'scurt') ? 0.45 : are(c, 'egal', 'la fel') ? 0.72 : null;
      if (fp == null) return propozitie(g, w, h, rez, 'Proba Schwabach');
      cadru(g, w, h, 800, 460);
      bare(g, T, [['pacientul', fp, K.galben, 'nu mai aude'], normal != null ? ['durata normală', 0.72, K.gri, cifra(normal) + ' s'] : ['examinatorul', 0.72, K.gri, 'nu mai aude']], 'diapazonul pe mastoidă (pe os)', rez.ureche ? 'urechea ' + (are(rez.ureche, 'stang') ? 'stângă' : 'dreaptă') : '');
      g.restore(); return;
    }
    return propozitie(g, w, h, rez, 'Proba cu diapazonul');
  }

  /* ---------- OPTOTIPUL ----------
     distanta_m · randuri · ultimul_rand_citit · opțional cu_lentila ("convergenta (+)"|"divergenta (−)"|"cilindrica") și rand_cu_lentila
     opțional distante_randuri_m: [de la ce distanță se citește normal fiecare rând] */
  const LITERE = 'EFPTOZLPEDPECFDEDFCZPFELOPZDDEFPOTECLEFODPCT';
  // distanțele de citire ale unei planșe zecimale cu 10 rânduri (primul rând 50 m, ultimul 5 m); se AFIȘEAZĂ doar cele pe care le dă cazul
  const DIST10 = [50, 25, 16.7, 12.5, 10, 8.3, 7.1, 6.25, 5.6, 5];
  function randOptotip(v, n) {      // → { r: numărul rândului, m: distanța numită în caz (sau null) }
    if (v == null) return null;
    if (typeof v === 'number') return { r: v, m: null };
    const f = fo(v), dm = f.match(/de la\s*(\d+(?:[.,]\d+)?)\s*m/);
    if (dm) { const m = +dm[1].replace(',', '.'); let best = 0; DIST10.forEach((d, i) => { if (Math.abs(d - m) < Math.abs(DIST10[best] - m)) best = i; }); return { r: Math.round(1 + best * (n - 1) / 9), m }; }
    if (are(f, 'ultimul')) return { r: n, m: null };
    if (are(f, 'primul')) return { r: 1, m: null };
    const x = nr(v, null); return x == null ? null : { r: x, m: null };
  }
  function tabla(g, x, y, wd, ht, n, citit, titlu, col, etichete) {
    cutie(g, x, y, wd, ht, 14, '#F6F6F2', K.alb, 5);
    const pas = (ht - 20) / n;
    for (let r = 0; r < n; r++) {
      const sz = Math.max(9, Math.min(pas * 0.95, 46 * Math.pow(0.8, r) * (10 / Math.max(n, 6)) + 6)), nl = Math.min(2 + r, 9), cyy = y + 12 + pas * (r + 0.5), vazut = r < citit;
      g.font = `800 ${sz}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = vazut ? '#000' : '#C9C9C4';
      const sp = Math.min(sz * 1.5, (wd - 150) / nl); for (let i = 0; i < nl; i++) g.fillText(LITERE[(r * 7 + i * 3) % LITERE.length], x + wd / 2 - 8 + (i - (nl - 1) / 2) * sp, cyy);
      tx(g, String(r + 1), x + 20, cyy, 17, { c: vazut ? '#000' : '#9A9A95', w: 800, al: 'center' });
      if (etichete && etichete[r + 1]) tx(g, etichete[r + 1], x + wd - 8, cyy, 16, { c: '#3A3A38', w: 800, al: 'right' });
      if (r === citit - 1) { g.beginPath(); g.moveTo(x - 6, cyy); g.lineTo(x - 30, cyy - 13); g.lineTo(x - 30, cyy + 13); g.closePath(); g.fillStyle = col; g.fill(); ln(g, [[x + 36, cyy + pas / 2], [x + wd - 10, cyy + pas / 2]], col, 3.5); }
    }
    tx(g, titlu, x + wd / 2, y - 22, 23, { al: 'center', w: 700, c: col });
  }
  function optotip(g, w, h, T, rez) {
    rez = rez || {}; const dist = Array.isArray(rez.distante_randuri_m) ? rez.distante_randuri_m.map((x) => nr(x, null)) : null;
    let n = cl(Math.round(nr(rez.randuri, dist ? dist.length : 10)), 3, 14);
    const a = randOptotip(rez.ultimul_rand_citit, n), b = randOptotip(rez.rand_cu_lentila, n), lent = rez.cu_lentila;
    if (!a || !(a.r >= 0)) return propozitie(g, w, h, rez, 'Optotipul');
    n = cl(Math.max(n, a.r, b ? b.r : 0), 3, 14);
    const et = {}; if (dist) dist.forEach((d, i) => { if (d != null) et[i + 1] = cifra(d) + ' m'; });
    if (a.m != null) et[a.r] = cifra(a.m) + ' m'; if (b && b.m != null) et[b.r] = cifra(b.m) + ' m';
    cadru(g, w, h, 800, 460);
    const doua = lent && b, wd = doua ? 320 : 400, numeL = 'cu lentilă ' + String(lent || '').replace(/a \(/, 'ă (').replace(/^cilindrica$/, 'cilindrică');
    tabla(g, doua ? 58 : 200, 84, wd, 316, n, a.r, doua ? 'fără lentilă' : 'ultimul rând citit corect', K.galben, et);
    if (doua) tabla(g, 440, 84, wd, 316, n, b.r, numeL, K.verde, et);
    else if (lent) tx(g, numeL, 620, 240, 22, { c: K.verde, w: 700 });
    tx(g, 'optotipul' + (rez.distanta_m != null ? ', citit de la ' + cifra(nr(rez.distanta_m, 5)) + ' m' : '') + (rez.ochi ? ', ' + rez.ochi : ''), 40, 30, 24, { w: 700 });
    tx(g, 'săgeata: ultimul rând citit corect', 40, 422, 19, { c: K.gri });
    if (Object.keys(et).length) tx(g, 'în dreapta rândului: distanța de la care se citește normal', 40, 446, 19, { c: K.gri });
    g.restore();
  }

  /* ---------- CÂMPUL VIZUAL ----------
     stang: [...], drept: [...] cu: temporal | nazal | tot | cadran temporal superior | cadran temporal inferior | cadran nazal superior | cadran nazal inferior
     Ochiul stâng e desenat în stânga (cum vede pacientul): la el, temporal = spre stânga. Zonele nevăzute sunt hașurate. */
  function camp(g, w, h, T, rez) {
    rez = rez || {}; const S = [].concat(rez.stang || rez.ochi_stang || []), D = [].concat(rez.drept || rez.ochi_drept || []);
    if (!rez.stang && !rez.drept && !rez.ochi_stang && !rez.ochi_drept) return propozitie(g, w, h, rez, 'Câmpul vizual');
    cadru(g, w, h, 800, 460);
    const R = 142, cy = 220;
    const ochi = (cx, zone, temporalSpreStanga, nume) => {
      cerc(g, cx, cy, R, '#DDEBF5', null);
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
      zone.forEach((z) => {
        const f = fo(z); let x = cx - R, y = cy - R, ww = 2 * R, hh = 2 * R;
        if (are(f, 'tot', 'intreg', 'complet')) { /* tot */ }
        else if (are(f, 'nimic', 'normal', 'intact', 'pastrat')) return;
        else {
          const temp = are(f, 'temporal'), naz = are(f, 'nazal');
          if (temp || naz) { const stangaDes = temp ? temporalSpreStanga : !temporalSpreStanga; ww = R; x = stangaDes ? cx - R : cx; }
          if (are(f, 'stang') && !temp && !naz) { ww = R; x = cx - R; } else if (are(f, 'drept') && !temp && !naz) { ww = R; x = cx; }
          if (are(f, 'superior', 'sus')) { hh = R; y = cy - R; } else if (are(f, 'inferior', 'jos')) { hh = R; y = cy; }
        }
        g.fillStyle = '#050505'; g.fillRect(x, y, ww, hh);
        g.save(); g.beginPath(); g.rect(x, y, ww, hh); g.clip(); g.strokeStyle = '#4A4A4A'; g.lineWidth = 4; for (let i = -2 * R; i < 2 * R; i += 20) { g.beginPath(); g.moveTo(x + i, y + hh); g.lineTo(x + i + hh, y); g.stroke(); } g.restore();
      });
      g.restore();
      ln(g, [[cx - R, cy], [cx + R, cy]], '#7F8A93', 2, [6, 8]); ln(g, [[cx, cy - R], [cx, cy + R]], '#7F8A93', 2, [6, 8]);
      cerc(g, cx, cy, R, null, K.alb, 6); cerc(g, cx, cy, 6, K.rosu, '#000', 2);
      tx(g, nume, cx, cy + R + 34, 24, { al: 'center', w: 700 });
      tx(g, temporalSpreStanga ? 'temporal' : 'nazal', cx - R + 4, cy - R - 2, 19, { al: 'center', c: K.gri }); tx(g, temporalSpreStanga ? 'nazal' : 'temporal', cx + R - 4, cy - R - 2, 19, { al: 'center', c: K.gri });
    };
    ochi(222, S, true, 'ochiul stâng'); ochi(578, D, false, 'ochiul drept');
    cutie(g, 40, 424, 26, 26, 4, '#050505', K.alb, 3); ln(g, [[44, 446], [62, 428]], '#4A4A4A', 4); tx(g, 'nu vede', 78, 438, 21, { c: K.gri });
    cutie(g, 190, 424, 26, 26, 4, '#DDEBF5', K.alb, 3); tx(g, 'vede', 228, 438, 21, { c: K.gri });
    tx(g, 'câmpul vizual, fiecare ochi pe rând', 40, 30, 24, { w: 700 });
    g.restore();
  }

  /* ---------- VALORI ---------- randuri: [["ce s-a măsurat", "valoarea cu unitate"], …] */
  function valori(g, w, h, T, rez) {
    rez = rez || {}; const R = (Array.isArray(rez.randuri) ? rez.randuri : []).filter((r) => r != null).map((r) => (Array.isArray(r) ? [String(r[0]), String(r[1] == null ? '' : r[1])] : (typeof r === 'object' ? [String(r.ce || r.eticheta || r.nume || ''), String(r.valoare || r.v || '')] : [String(r), ''])));
    if (!R.length) return propozitie(g, w, h, rez, null);
    cadru(g, w, h, 800, 460);
    cutie(g, 30, 24, 740, 412, 22, '#0D0D0D', K.alb, 5);
    const n = Math.min(R.length, 8), rr = R.slice(0, n); let sz = n < 3 ? 44 : n < 5 ? 36 : 30, plan = null;
    for (; sz >= 17; sz -= 1) {
      g.font = `800 ${sz}px Inter, sans-serif`; const vMax = Math.max.apply(null, rr.map((r) => g.measureText(r[1]).width)), colV = cl(vMax, 60, n < 3 ? 400 : 330), colL = 690 - colV - 24;
      plan = rr.map((r) => ({ L: rupe(g, r[0], colL, sz, 600), V: rupe(g, r[1], colV, sz, 800) }));
      const tot = plan.reduce((a, p) => a + Math.max(p.L.length, p.V.length) * sz * 1.2 + 20, 0);
      if (tot <= 396 || sz === 17) { plan.tot = tot; break; }
    }
    const arata = lin(bucla(T, 600), 0.15, 0.15 + n * 0.22) * n; let y = 30 + Math.max(0, (400 - plan.tot) / 2);
    plan.forEach((p, i) => {
      const hh = Math.max(p.L.length, p.V.length) * sz * 1.2 + 20;
      if (i < arata) {
        if (i) ln(g, [[52, y], [748, y]], K.linie, 2);
        p.L.forEach((l, j) => tx(g, l, 54, y + hh / 2 + (j - (p.L.length - 1) / 2) * sz * 1.2, sz, { c: '#C9C9C9' }));
        p.V.forEach((l, j) => tx(g, l, 746, y + hh / 2 + (j - (p.V.length - 1) / 2) * sz * 1.2, sz, { al: 'right', w: 800 }));
      }
      y += hh;
    });
    g.restore();
  }

  const sigur = (f, nume) => (g, w, h, T, rez) => { try { f(g, w, h, T, rez); } catch (e) { try { g.restore(); } catch (e2) { /* nimic */ } try { propozitie(g, w, h, rez, nume); } catch (e3) { /* nimic */ } } };
  const parteTxt = (r) => (r && r.parte ? (are(r.parte, 'ambele') ? 'ambele părți' : 'partea ' + (are(r.parte, 'stang') ? 'stângă' : 'dreaptă')) : 'se repetă');
  const tipuri = {
    eeg: { deseneaza: sigur(eeg, 'Electroencefalograma'), subsol: (rez) => ['se înregistrează', ((rez && Array.isArray(rez.canale) && rez.canale.length) || 4) + ' canale'] },
    emg: { deseneaza: sigur(emg, 'Electromiograma'), subsol: (rez) => ['se înregistrează', rez && rez.efort ? (are(rez.efort, 'repaus') ? 'în repaus' : 'efort ' + String(rez.efort).replace('usor', 'ușor')) : 'un canal'] },
    reflex: { deseneaza: sigur(reflex, 'Reflexul'), subsol: (rez) => ['se repetă', parteTxt(rez) === 'se repetă' ? 'privești mișcarea' : parteTxt(rez)] },
    reflexograma: { deseneaza: sigur(reflexograma, 'Reflexograma achileană'), subsol: () => ['înregistrare', 'timpul în milisecunde'] },
    audiograma: { deseneaza: sigur(audiograma, 'Audiograma'), subsol: (rez) => ['audiometrie', rez && rez.ureche ? 'urechea ' + (are(rez.ureche, 'stang') ? 'stângă' : 'dreaptă') : 'două curbe'] },
    diapazon: { deseneaza: sigur(diapazon, 'Proba cu diapazonul'), subsol: (rez) => ['proba cu diapazonul', rez && rez.ureche ? 'urechea ' + (are(rez.ureche, 'stang') ? 'stângă' : 'dreaptă') : (rez && are(rez.proba, 'weber') ? 'ambele urechi' : 'pe os')] },
    optotip: { deseneaza: sigur(optotip, 'Optotipul'), subsol: (rez) => ['optotipul', rez && rez.distanta_m != null ? 'de la ' + cifra(nr(rez.distanta_m, 5)) + ' m' : 'cu un singur ochi'] },
    camp: { deseneaza: sigur(camp, 'Câmpul vizual'), subsol: () => ['câmpul vizual', 'fiecare ochi pe rând'] },
    valori: { deseneaza: sigur(valori, null), subsol: (rez) => { const n = (rez && Array.isArray(rez.randuri) && rez.randuri.length) || 0; return ['valori măsurate', n === 1 ? 'un rând' : n + ' rânduri']; } },
  };
  return { tipuri, criza, porneste, faza, unelte: { K, cl, hs, fo, are, nr, cadru, tx, ln, cutie, cerc, rupe, sigur, bucla } };
})();
