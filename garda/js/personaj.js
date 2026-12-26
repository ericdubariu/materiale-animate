'use strict';
/* „Gardă în haos” · PERSONAJUL: nume, culoarea uniformei, pielea, părul, coafura, barba și mustața.
   Se ține în garda.v1, la `personaj`: { nume, col, look: { piele, par, hs, fh, acc, halat } }. Accesoriile și halatele se câștigă cu stele (progres.js). Numele rămâne pe dispozitiv și, în doi, ajunge doar la coleg.
   Două presetări desenate, fără nume pe ele; de la ele se poate schimba orice. Desenul de probă folosește aceleași funcții ca jocul. */
const Personaj = (() => {
  let el, salvat, salveaza, peSchimbare, deschis = false, P = null, pv = null, mini = false;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const numeBun = (s) => String(s || '').toUpperCase().replace(/[^0-9A-ZĂÂÎȘȚŞŢÁÉÍÓÖŐÚÜŰ .\-]/g, '').replace(/\s+/g, ' ').replace(/^ /, '').slice(0, 10);
  const NUME_PAR = ['negru', 'brun', 'șaten închis', 'castaniu', 'șaten', 'șaten deschis', 'blond', 'roșcat', 'cărunt'], NUME_COL = ['albastru', 'verde', 'galben', 'portocaliu', 'violet', 'roz'];

  function citit() {
    const s = salvat.personaj && typeof salvat.personaj === 'object' ? salvat.personaj : {};
    return { nume: numeBun(s.nume).trim(), col: Look.CULORI.indexOf(s.col) >= 0 ? s.col : Look.CULORI[0], look: Look.eVechi(s.look) ? Object.assign(Look.norm('ondulat'), { acc: Look.norm(s.look).acc, halat: Look.norm(s.look).halat }) : Look.norm(s.look || 'ondulat') };
  }
  function init(o) { el = o.el; salvat = o.salvat; salveaza = o.salveaza; peSchimbare = o.peSchimbare; P = citit(); el.addEventListener('click', peClick); el.addEventListener('input', peInput); }
  const profil = () => ({ nume: P.nume.trim(), col: P.col, look: Object.assign({}, P.look) });
  function tine() { salvat.personaj = { nume: P.nume.trim(), col: P.col, look: P.look }; salveaza(); if (peSchimbare) peSchimbare(); }

  const sw = (a, v, cul, ales, nume) => `<button class="pe-sw ${ales ? 'da' : ''}" data-a="${a}" data-v="${v}" style="--c:${cul}" aria-label="${esc(nume)}" aria-pressed="${ales}"></button>`;
  const ch = (a, v, text, ales) => `<button class="pe-ch ${ales ? 'da' : ''}" data-a="${a}" data-v="${v}" aria-pressed="${ales}">${esc(text)}</button>`;
  function randeaza() {
    const L = P.look, pre = Object.keys(Look.PRESETARI).find((k) => Look.eCa(L, k));
    let h = `<div class="pe-cutie" role="dialog" aria-label="Personajul tău"><canvas id="pe-prev"></canvas>`;
    h += `<div class="pe-dr"><h1>Personajul tău</h1>`;
    h += `<div class="pe-g"><small>PORNEȘTE DE LA</small><div class="pe-rand">` + Object.keys(Look.PRESETARI).map((k, i) => `<button class="pe-pre ${pre === k ? 'da' : ''}" data-a="pre" data-v="${k}" aria-label="Presetarea ${i + 1}" aria-pressed="${pre === k}"><canvas class="pe-mini" data-k="${k}" width="176" height="176"></canvas></button>`).join('') + `</div></div>`;
    h += `<div class="pe-g"><small>UNIFORMA</small><div class="pe-rand">` + Look.CULORI.map((c, i) => sw('col', c, c, P.col === c, NUME_COL[i])).join('') + `</div></div>`;
    h += `<div class="pe-g"><small>PIELEA</small><div class="pe-rand">` + Look.PIELE.concat(Look.PIELE.indexOf(L.piele) < 0 ? [L.piele] : []).map((c, i) => sw('piele', c, c, L.piele === c, 'nuanța ' + (i + 1))).join('') + `</div></div>`;
    h += `<div class="pe-g"><small>PĂRUL</small><div class="pe-rand">` + Look.PAR.map((c, i) => sw('par', c, c, L.par === c, NUME_PAR[i])).join('') + `</div></div>`;
    h += `<div class="pe-g"><small>COAFURA</small><div class="pe-rand">` + Look.COAFURI.map((c) => ch('hs', c[0], c[1], L.hs === c[0])).join('') + `</div></div>`;
    h += `<div class="pe-g"><small>BARBĂ ȘI MUSTAȚĂ</small><div class="pe-rand">` + Look.BARBI.map((c) => ch('fh', c[0], c[1], (L.fh || '') === c[0])).join('') + `</div></div>`;
    h += `<div class="pe-g pe-2"><div><small>FAȚA</small><div class="pe-rand">` + Look.FETE.map((c) => ch('fata', c[0], c[1], L.fata === c[0])).join('') + `</div></div><div><small>OCHII</small><div class="pe-rand">` + Look.OCHI.map((c) => ch('ochi', c[0], c[1], L.ochi === c[0])).join('') + `</div></div></div>`;
    const st = Progres.stele(), inc = (a, v, nume, are, cat, ales) => `<button class="pe-ch ${ales ? 'da' : ''} ${are ? '' : 'inchis'}" data-a="${a}" data-v="${v}" aria-pressed="${ales}" ${are ? '' : 'disabled'}>${esc(nume)}${are ? '' : ` <i class="pe-st">★ ${cat}</i>`}</button>`;
    h += `<div class="pe-g"><small>ACCESORII · ${st} ${st === 1 ? 'STEA' : 'STELE'}</small><div class="pe-rand">` + Acc.LISTA.filter((c) => c[2] >= 0 || Progres.areAcc(c[0])).map((c) => inc('acc', c[0], c[1], !c[0] || Progres.areAcc(c[0]), c[2], (L.acc || '') === c[0])).join('') + `</div></div>`;
    h += `<div class="pe-g"><small>HALATUL</small><div class="pe-rand">` + Acc.HALATE.map((c) => inc('halat', c[0], c[1], Progres.areHalat(c[0]), c[2], L.halat === c[0])).join('') + `</div></div>`;
    h += `</div><div class="pe-jos"><label class="pe-nume"><span>Numele (îl vede doar colegul)</span><input id="pe-nume" type="text" maxlength="10" value="${esc(P.nume)}" placeholder="numele tău" aria-label="Numele tău" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"></label><button class="btn-mare pe-gata" data-a="gata">Gata</button></div></div>`;
    const sus = el.querySelector('.pe-dr'), y = sus ? sus.scrollTop : 0, foc = document.activeElement && el.contains(document.activeElement) ? document.activeElement : null, fk = foc && foc.dataset.a ? '[data-a="' + foc.dataset.a + '"][data-v="' + (foc.dataset.v || '') + '"]' : null;
    el.innerHTML = h; pv = el.querySelector('#pe-prev'); mini = false;
    const d = el.querySelector('.pe-dr'); if (d) d.scrollTop = y;
    const f = fk ? el.querySelector(fk) : null; if (f) f.focus({ preventScroll: true });
  }
  function peClick(e) {
    const b = e.target.closest('[data-a]'); if (!b) { if (e.target === el) inchide(); return; }
    const a = b.dataset.a, v = b.dataset.v;
    if (a === 'gata') return inchide();
    if (a === 'pre') P.look = Object.assign(Look.norm(v), { acc: P.look.acc, halat: P.look.halat }); else if (a === 'col') P.col = v; else if (a === 'piele' || a === 'par' || a === 'hs' || a === 'fh' || a === 'fata' || a === 'ochi' || a === 'acc' || a === 'halat') P.look = Look.norm(Object.assign({}, P.look, { [a]: v }));
    tine(); randeaza();
  }
  function peInput(e) { if (e.target && e.target.id === 'pe-nume') { const v = numeBun(e.target.value); if (v !== e.target.value) e.target.value = v; P.nume = v; tine(); } }
  // desenul de probă, la fiecare cadru cât e deschis ecranul
  function cadru(T) {
    if (!deschis || !pv) return;
    const rp = pv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), W0 = Math.round(rp.width * dpr), H0 = Math.round(rp.height * dpr); if (W0 < 10 || H0 < 10) return; if (pv.width !== W0 || pv.height !== H0) { pv.width = W0; pv.height = H0; }
    const g = pv.getContext('2d'), w = 560, h = 640, nume = P.nume.trim() || 'TU', k0 = Math.min(W0 / w, H0 / h);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W0, H0); g.setTransform(k0, 0, 0, k0, (W0 - w * k0) / 2, H0 - h * k0);        // lipit de marginea de jos a ramei
    g.save(); g.save(); g.translate(w / 2, h + 340); g.rotate(T * 0.05); for (let i = 0; i < 20; i += 2) { const a0 = i * Math.PI / 10, a1 = (i + 1) * Math.PI / 10; g.fillStyle = '#101010'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a0) * 1400, Math.sin(a0) * 1400); g.lineTo(Math.cos(a1) * 1400, Math.sin(a1) * 1400); g.closePath(); g.fill(); } g.restore();
    const clip = (T % 4.2) < 0.13;
    bust(g, { look: Look.bust(P.look), kind: 'doc', col: P.col, x: 232, y: 250 + Math.sin(T * 1.4) * 4, s: 1.12, turn: 0.25, gaze: 0.4, mouth: 'smile', eyes: clip ? 'closed' : 'open', t: T });
    const lm = Look.mic(P.look);
    person(g, { x: 468, y: 606, kind: 'doc', col: P.col, name: nume, skin: lm.skin, hair: lm.hair, hs: lm.hs, fh: lm.fh, ochi: lm.ochi, acc: lm.acc, halat: lm.halat, face: 1, walk: T * 9, moving: true, t: T, seed: 1, sc: 1.25, mouth: 'smile' });
    g.restore();
    if (!mini) { mini = true; el.querySelectorAll('.pe-mini').forEach((c) => { const k = c.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, c.width, c.height); k.save(); k.beginPath(); k.rect(0, 0, c.width, c.height); k.clip(); bust(k, { look: Look.bust(c.dataset.k), kind: 'doc', col: '#FFFFFF', x: 88, y: 108, s: 0.6, turn: 0.2, mouth: 'smile', hold: 'tablet' }); k.restore(); }); }
  }
  function deschide() { deschis = true; el.hidden = false; document.body.classList.add('in-personaj'); randeaza(); const b = el.querySelector('.pe-gata'); if (b && !document.body.classList.contains('atingere')) b.focus({ preventScroll: true }); }
  function inchide() { deschis = false; el.hidden = true; el.innerHTML = ''; pv = null; document.body.classList.remove('in-personaj'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (peSchimbare) peSchimbare(); }
  function tasta(e) {                    // săgeți: muți · Enter: apeși · Esc: gata; în câmpul numelui, tastele scriu
    if (!deschis) return false;
    const k = e.key, inNume = e.target && e.target.id === 'pe-nume';
    if (k === 'Escape' || (k === 'Enter' && inNume)) { inchide(); e.preventDefault(); return true; }
    if (inNume) return true;
    const B = Array.from(el.querySelectorAll('button, input')), i = B.indexOf(document.activeElement);
    const mut = (pas) => { const b = B[Math.max(0, Math.min(B.length - 1, (i < 0 ? 0 : i) + pas))]; if (b) { b.focus(); if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); } e.preventDefault(); };
    if (k === 'ArrowRight' || k === 'ArrowDown') mut(1); else if (k === 'ArrowLeft' || k === 'ArrowUp') mut(-1);
    return true;
  }
  // ceva abia deblocat, pus direct de pe ecranul de final
  function pune(fel, id) { P.look = Look.norm(Object.assign({}, P.look, { [fel]: id })); tine(); }
  return { init, profil, pune, deschide, inchide, tasta, cadru, numeBun, get deschis() { return deschis; } };
})();
