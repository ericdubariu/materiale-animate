'use strict';
/* „Gardă în haos” · LUPA: un rezultat brut sau poza unei lame, cât tot ecranul (pe telefon, ecranul din cabinet e prea mic ca să citești de pe el).
   O filă = { nume, deseneaza(g, w, h, T) } sau { nume, img: adresa }. Se închide din ×, din orice atingere pe imagine sau din Esc. */
const Lupa = (() => {
  let el, F = [], i = 0, deschis = false;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function init(x) {
    el = x; el.addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (b) { i = +b.dataset.l; randeaza(); } else inchide(); });
    // pozele din raport și de la stație: orice element cu data-mare = adresa pozei
    document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-mare]'); if (!b) return; const v = Array.from(b.parentNode.querySelectorAll('[data-mare]')); deschide(v.map((x) => ({ nume: x.dataset.nume || '', img: x.dataset.mare })), v.indexOf(b)); });
  }
  function deschide(file, k) { if (!el || !file || !file.length) return; F = file; i = Math.max(0, k || 0); deschis = true; el.hidden = false; randeaza(); }
  function randeaza() {
    const f = F[i], file = F.length > 1 ? F.map((x, j) => `<button class="pe-ch ${j === i ? 'da' : ''}" data-l="${j}">${esc(x.nume)}</button>`).join('') : `<b>${esc(f.nume)}</b>`;
    el.classList.toggle('una', F.length < 2); el.innerHTML = `<div class="lu-sus"><div class="lu-file">${file}</div><button class="re-x" aria-label="Închide">×</button></div><div class="lu-corp">${f.img ? `<img src="${esc(f.img)}" alt="">` : '<canvas></canvas>'}</div>`;
  }
  function cadru(T) {
    if (!deschis) return; const f = F[i], cv = el.querySelector('canvas'); if (!cv || !f || !f.deseneaza) return;
    const r = cv.parentNode.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (w < 10 || h < 10) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } f.deseneaza(cv.getContext('2d'), w, h, T);
  }
  function inchide() { if (!deschis) return; deschis = false; F = []; el.hidden = true; el.innerHTML = ''; }
  function tasta(e) { if (!deschis) return false; const n = F.length; if (n > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Tab')) { i = (i + (e.key === 'ArrowLeft' ? n - 1 : 1)) % n; randeaza(); } else inchide(); e.preventDefault(); return true; }
  return { init, deschide, inchide, cadru, tasta, get deschis() { return deschis; } };
})();
