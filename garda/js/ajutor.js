'use strict';
/* „Gardă în haos” · CUM SE JOACĂ: o singură pagină, în desene făcute cu aceleași personaje ca jocul.
   Se deschide de pe ecranul de start (butonul „Cum se joacă” sau tasta H) și din pauză. */
const Ajutor = (() => {
  let el, o, deschis = false, T0 = 0, T = 0;
  const kbd = (k) => `<kbd>${k}</kbd>`;
  // o = { el, profil() → { look, col } }
  function init(x) { o = x; el = x.el; el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-x]')) inchide(); }); }

  /* ---------- desenele, pe o suprafață de 480 × 250 ---------- */
  const COLEG = () => ({ look: Look.eCa(o.profil().look, 'lateral') ? 'ondulat' : 'lateral', col: o.profil().col === C.portocaliu ? C.albastru : C.portocaliu });
  const doc = (g, p, x, y, q) => { const m = Look.mic(p.look); person(g, Object.assign({ x, y, kind: 'doc', col: p.col, name: '', skin: m.skin, hair: m.hair, hs: m.hs, fh: m.fh, ochi: m.ochi, acc: m.acc, halat: m.halat, t: T, seed: 1, mouth: 'smile', face: 1 }, q)); };
  const bifa = (g, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); paint(g, CIRC(0, 0, 21), C.verde, null, null, 4.5); icoCheck(g, 0, 0, 22, '#000', 6.5); g.restore(); };
  const DESEN = {
    pacient(g, u) {
      g.save(); g.translate(118, 4); g.scale(0.86, 0.86); bed(g, 0, 26); person(g, { x: 0, y: 262, kind: 'pat', sit: true, col: C.violet, skin: SKIN[1], hair: '#8A5A2B', hs: 'long', face: 1, t: T, seed: 2, mouth: 'neutral' }); g.restore();
      const m = outCubic(seg(u, 0.2, 1.7)), mers = m < 1 && u > 0.2; doc(g, o.profil(), lerp(440, 262, m), 236, { face: -1, moving: mers, walk: T * 9 });
      if (m >= 1) { if (document.body.classList.contains('atingere')) pill(g, 380, 104, 'Vorbești', { size: 26, w: 800, f: FT, fill: C.albastru, c: '#000', ow: 5, h: 56, padX: 20 }); else { keycap(g, 338, 104 - Math.abs(Math.sin(T * 3)) * 5, 'E', 1.25); TX(g, 'vorbești', 374, 113, { size: 24, w: 700 }); } }
    },
    proba(g, u) {
      paint(g, RR(156, 14, 312, 218, 18), '#1b1b1b', null, null, 5); g.save(); g.beginPath(); g.roundRect(168, 26, 288, 194, 10); g.clip(); g.fillStyle = '#03120A'; g.fillRect(168, 26, 288, 194); g.strokeStyle = '#0D3A1F'; g.lineWidth = 2; for (let x = 168; x < 460; x += 48) { g.beginPath(); g.moveTo(x, 26); g.lineTo(x, 220); g.stroke(); }
      const acum = 288 * ((T * 0.42) % 1); g.strokeStyle = C.verde; g.lineWidth = 3.5; g.lineJoin = 'round'; for (let c = 0; c < 4; c++) { g.beginPath(); for (let x = 0; x <= acum; x += 2) { const v = Math.sin(x * 0.31 + c) * 7 + Math.sin(x * 0.13 + c * 2) * 6 + Math.sin(x * 0.53 + c * 3) * 3, y = 54 + c * 46 + v; if (x) g.lineTo(168 + x, y); else g.moveTo(168, y); } g.stroke(); } line(g, 168 + acum, 30, 168 + acum, 216, '#E4FFEF', 3); g.restore();
      const p = o.profil(); g.save(); g.beginPath(); g.rect(0, 0, 480, 250); g.clip(); bust(g, { look: Look.bust(p.look), kind: 'doc', col: p.col, x: 78, y: 118, s: 0.52, turn: 0.7, gaze: 1, brow: 0.7, mouth: 'neutral', eyes: (T % 4.1) < 0.12 ? 'closed' : 'open', t: T }); g.restore();
      TX(g, '?', 128, 62 + Math.sin(T * 2.4) * 4, { size: 54, w: 800, f: FT, al: 'center', c: C.galben });
    },
    lista(g, u) {
      const scris = 'paro'.slice(0, Math.max(0, Math.floor((u - 0.5) * 3.2))), ales = u > 2.2, R = ales ? ['Paroxetină'] : ['Olanzapină', 'Oxazepam', 'Oxcarbazepină'];
      paint(g, RR(24, 14, 432, 54, 14), '#000', null, null, 4.5); g.save(); g.strokeStyle = C.gri; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.arc(52, 39, 10, 0, 7); g.moveTo(60, 47); g.lineTo(67, 54); g.stroke(); g.restore();
      TX(g, scris || 'scrii ca să cauți', 82, 50, { size: 26, w: scris ? 700 : 500, c: scris ? C.alb : C.gri2 }); if (scris && Math.sin(T * 7) > 0) line(g, 88 + TW(g, scris, { size: 26, w: 700 }), 27, 88 + TW(g, scris, { size: 26, w: 700 }), 54, C.alb, 3);
      R.forEach((n, i) => { const y = 82 + i * 54, da = ales; if (da) paint(g, RR(24, y, 432, 52, 14), C.portocaliu, null, null, 5); TX(g, n, 46, y + 35, { size: 26, w: da ? 800 : 500, c: da ? '#000' : '#cfcfcf' }); if (!da && i < 2) line(g, 34, y + 53, 446, y + 53, '#2a2a2a', 3); });
      if (ales) { TX(g, 'sau', 40, 196, { size: 24, w: 600, c: C.gri }); pill(g, 96, 188, 'Concluzia', { al: 'left', size: 26, w: 800, f: FT, fill: '#fff', c: '#000', ow: 0, h: 46, padX: 20 }); }
    },
    aduci(g, u) {
      const z = seg(u, 1.1, 2.1), arunc = win(u, 0.95, 1.5, 0.1, 0.25), prins = u >= 2.1, cl = COLEG();
      doc(g, cl, 74, 236, { armsUp: arunc, carry: u < 1.1 ? { label: '', col: C.galben } : null }); doc(g, o.profil(), 404, 236, { face: -1, carry: prins ? { label: '', col: C.galben } : null, armsUp: prins ? 0 : 0.6 });
      if (z > 0 && z < 1) { const px = lerp(98, 382, z), py = 120 - Math.sin(z * Math.PI) * 84; g.save(); g.strokeStyle = C.alb; g.lineWidth = 3.5; g.setLineDash([9, 10]); g.globalAlpha = 0.6; g.beginPath(); for (let i = 0; i <= 12; i++) { const v = z * i / 12; g.lineTo(lerp(98, 382, v), 120 - Math.sin(v * Math.PI) * 84); } g.stroke(); g.restore(); medBox(g, px, py, '', C.galben, 1.1, false, z * 6); }
      g.save(); g.translate(238, 240); g.scale(1.02, 1.02); cart(g, 0, 0, T, { on: true }); g.restore();
    },
    lama(g) {
      g.save(); g.translate(112, 226); g.scale(1.9, 1.9); microscope(g, 0, 0); g.restore();
      const cx = 336, cy = 122; paint(g, CIRC(cx, cy, 104), '#121216', null, null, 5); g.save(); g.beginPath(); g.arc(cx, cy, 90, 0, 7); g.clip(); g.fillStyle = '#F6DCE9'; g.fillRect(cx - 100, cy - 100, 200, 200); g.translate(Math.sin(T * 0.5) * 10, Math.cos(T * 0.4) * 8);
      for (let i = 0; i < 34; i++) { const a = hash(i * 3.1) * 6.3, r = Math.sqrt(hash(i * 7.7)) * 104, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, m = 9 + hash(i) * 7; g.fillStyle = i % 3 ? '#E58FB8' : '#D8649C'; g.beginPath(); g.ellipse(x, y, m * 1.5, m, a, 0, 7); g.fill(); g.fillStyle = '#5B2A86'; g.beginPath(); g.arc(x, y, m * 0.42, 0, 7); g.fill(); } g.restore();
      paint(g, CIRC(cx, cy, 90), null, null, null, 6, '#000');
    },
    raport(g, u) {
      const p = o.profil(), n = Math.min(3, Math.floor(u / 0.9)); g.save(); g.beginPath(); g.rect(0, 0, 480, 250); g.clip(); bust(g, { look: Look.bust(p.look), kind: 'doc', col: p.col, x: 92, y: 124, s: 0.58, turn: 0.5, gaze: 0.8, mouth: u < 3 && Math.sin(T * 15) > -0.1 ? 'talk' : 'smile', eyes: 'open', t: T }); g.restore();
      for (let i = 0; i < 4; i++) { const y = 20 + i * 56, da = i < n; paint(g, RR(204, y, 252, 46, 12), da ? '#0a1f13' : '#161616', null, null, 4, da ? C.verde : '#4a4a4a'); line(g, 256, y + 23, 256 + [170, 132, 158, 104][i], y + 23, da ? C.alb : '#5a5a5a', 8); if (da) bifa(g, 230, y + 23, 0.72); else paint(g, CIRC(230, y + 23, 13), null, null, null, 4, '#5a5a5a'); }
    },
    doi(g, u) {
      const cl = COLEG(), cod = 'K7MP', n = Math.min(4, Math.floor((u - 0.6) * 2.4)), leg = u > 2.6;
      [[10, o.profil(), 4], [286, cl, Math.max(0, n)]].forEach(([x, p, k], j) => {
        paint(g, RR(x, 26, 184, 124, 18), '#0d0d0d', null, null, 6); for (let i = 0; i < 4; i++) { const bx = x + 18 + i * 38; paint(g, RR(bx, 62, 33, 44, 8), i < k ? C.galben : '#161616', null, null, 3.5, i < k ? C.alb : '#4a4a4a'); if (i < k) TX(g, cod[i], bx + 16.5, 95, { size: 28, w: 800, f: FT, al: 'center', c: '#000' }); }
        g.save(); g.beginPath(); g.rect(x, 140, 184, 110); g.clip(); doc(g, p, x + 92, 292, { sc: 0.95, face: j ? -1 : 1, mouth: leg ? 'open' : 'smile' }); g.restore();
      });
      line(g, 202, 88, 278, 88, leg ? C.verde : '#4a4a4a', 7, leg ? null : [8, 10]); if (leg) bifa(g, 240, 88, 0.8 * outBack(seg(u, 2.6, 2.9)));
    },
  };
  const CARD = (k, titlu, text) => `<div class="aj-c"><canvas data-d="${k}"></canvas><b>${titlu}</b><p>${text}</p></div>`;
  function deschide() {
    const at = document.body.classList.contains('atingere'), plin = window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone, sf = document.fullscreenEnabled || document.webkitFullscreenEnabled;
    deschis = true; el.hidden = false; T0 = T;
    let h = `<div class="al-cutie aj" role="dialog" aria-label="Cum se joacă"><div class="al-sus"><h1>Cum se joacă</h1><button class="re-x" data-x aria-label="Închide">×</button></div><div class="al-corp"><div class="aj-g">`;
    h += CARD('pacient', 'Mergi la pacient', at ? 'Lângă pat, atingi butonul albastru.' : 'Lângă pat, apeși E.');
    h += CARD('proba', 'Ceri o probă', 'Din Fiziologie sau Genetică. Rezultatul vine brut: ce înseamnă hotărăști tu.');
    h += CARD('lista', 'Hotărăști', 'Un medicament sau o concluzie, din lista întreagă. Scrii câteva litere și o găsești.');
    h += CARD('aduci', 'Aduci sau ceri', 'Aparatul și cutia de la farmacie le aduci tu sau le ceri colegului. Cutia se și aruncă.');
    h += CARD('lama', 'La laborator', 'Vin lame fără etichetă. Spui țesutul sau organul, apoi colorația.');
    h += CARD('raport', 'Raportul, la final', 'Spui cazurile cu voce tare și bifezi ce ai spus. Ce ai uitat te duce la slide-ul din LP.');
    h += `</div><div class="aj-doi"><canvas data-d="doi"></canvas><div><b>În doi, fiecare pe dispozitivul lui</b><ol><li>Unul apasă <i>În doi</i>, apoi <i>Fac eu camera</i>. Primește 4 litere.</li><li>Celălalt apasă <i>În doi</i>, scrie cele 4 litere și intră.</li><li>Cine a făcut camera alege nivelul și pornește tura.</li></ol><p><b>Nu se leagă?</b> Faceți camera de pe celălalt dispozitiv. Dacă tot nu merge, unul trece pe internetul de pe telefon.</p></div></div>`;
    h += at ? `<p class="aj-t">Mergi cu degetul din stânga ecranului; dus până la capăt, fugi. Rezultatele și lamele le atingi ca să le vezi mari.${!plin && !sf ? ' Pe iPhone, jocul umple ecranul dacă îl adaugi pe ecranul principal, din butonul de partajare (acolo stelele se țin separat).' : ''}</p>`
      : `<p class="aj-t"><span>${kbd('W')}${kbd('A')}${kbd('S')}${kbd('D')} mergi</span><span>${kbd('Shift')} fugi</span><span>${kbd('E')} acționezi</span><span>${kbd('Spațiu')} arunci cutia</span><span>${kbd('↑')}${kbd('↓')}${kbd('Enter')} alegi din listă</span><span>${kbd('1')}–${kbd('5')} îi strigi colegului</span><span>${kbd('Esc')} pauză</span></p>`;
    el.innerHTML = h + `<p class="aj-t gri">Singur, colegul e un bot: îți aduce ce îi ceri. Cu o stea se deschide nivelul următor.</p></div></div>`;
    const b = el.querySelector('[data-x]'); if (b && !at) b.focus({ preventScroll: true });
  }
  function cadru(t) {
    T = t; if (!deschis) return; const dpr = Math.min(window.devicePixelRatio || 1, 2), sus = el.querySelector('.al-corp').getBoundingClientRect();
    el.querySelectorAll('canvas').forEach((cv, i) => {
      const r = cv.getBoundingClientRect(); if (r.bottom < sus.top || r.top > sus.bottom || r.width < 10) return;        // ce nu se vede nu se desenează
      const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const g = cv.getContext('2d'), k = Math.min(w / 480, h / 250); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.setTransform(k, 0, 0, k, (w - 480 * k) / 2, (h - 250 * k) / 2); DESEN[cv.dataset.d](g, (t - T0 + i * 0.7) % 5.2);
    });
  }
  function inchide() { if (!deschis) return; deschis = false; el.hidden = true; el.innerHTML = ''; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  function tasta(e) { const c = el.querySelector('.al-corp'), k = e.key.toLowerCase(); if (k === 'arrowdown' || k === 's') c.scrollTop += 90; else if (k === 'arrowup' || k === 'w') c.scrollTop -= 90; else if (k === 'escape' || k === 'enter' || k === 'e' || k === 'h' || k === 'q' || k === ' ') inchide(); else return true; e.preventDefault(); return true; }
  return { init, deschide, inchide, cadru, tasta, get deschis() { return deschis; } };
})();
