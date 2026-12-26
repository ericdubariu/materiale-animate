'use strict';
/* „Gardă în haos” · CE RĂMÂNE de la o tură la alta: stelele, ce se deblochează cu ele (doar aspect), albumul de cazuri, cazurile care revin,
   garda zilei. Totul stă în garda.v1, pe dispozitiv: niveluri { id: { scor, stele, ture } }, album { caz: { n: rezolvat, p: din prima,
   g: greșeli, s: cele mai multe noțiuni spuse la raport } }, revin [ids], zile ['2026-12-26', …], mos (căciula primită de sărbători). */
const Progres = (() => {
  let salvat, salveaza, M, cazuri, el, deschis = false;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  function init(o) {
    salvat = o.salvat; salveaza = o.salveaza; M = o.materie; cazuri = o.cazuri; el = o.el; if (!salvat.album) salvat.album = {}; if (!Array.isArray(salvat.zile)) salvat.zile = [];
    if (Acc.sarbatori(new Date()) && !salvat.mos) { salvat.mos = 1; salveaza(); }
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-x]')) inchide(); });
  }
  /* ---------- stelele și ce deblochează ---------- */
  function stele() { const m = {}; Object.keys(salvat.niveluri || {}).forEach((k) => { if (!/^n\d+(\+2)?$/.test(k)) return; const b = k.split('+')[0]; m[b] = Math.max(m[b] || 0, (salvat.niveluri[k] || {}).stele || 0); }); return Object.values(m).reduce((a, b) => a + b, 0); }
  const areAcc = (id) => { const a = Acc.LISTA.find((x) => x[0] === id); return !a ? false : a[2] < 0 ? !!salvat.mos : stele() >= a[2]; };
  const areHalat = (c) => { const h = Acc.HALATE.find((x) => x[0] === c); return !!h && stele() >= h[2]; };
  const noi = (inainte, dupa) => Acc.LISTA.filter((a) => a[2] > inainte && a[2] <= dupa).map((a) => ({ fel: 'acc', id: a[0], nume: a[1] })).concat(Acc.HALATE.filter((h) => h[2] > inainte && h[2] <= dupa).map((h) => ({ fel: 'halat', id: h[0], nume: 'halat ' + h[1] })));
  const urmatorul = () => { const s = stele(), v = Acc.LISTA.filter((a) => a[2] > s).map((a) => [a[2], a[1]]).concat(Acc.HALATE.filter((h) => h[2] > s).map((h) => [h[2], 'halat ' + h[1]])).sort((a, b) => a[0] - b[0])[0]; return v ? { la: v[0], nume: v[1], mai: v[0] - s } : null; };
  /* ---------- după tură și după raport ---------- */
  function dupaTura(fise) {
    const A = salvat.album, gr = [];
    fise.forEach((f) => { const a = A[f.caz] || (A[f.caz] = { n: 0, p: 0, g: 0, s: 0 }); if (f.ok) { a.n++; if (!f.gres) a.p++; } a.g += f.gres || 0; if (!f.ok || f.gres) { if (gr.indexOf(f.caz) < 0) gr.push(f.caz); } });
    // ce s-a greșit acum revine tura viitoare; ce a revenit și a mers din prima iese din listă
    const bune = fise.filter((f) => f.ok && !f.gres).map((f) => f.caz); salvat.revin = gr.concat((salvat.revin || []).filter((id) => gr.indexOf(id) < 0 && bune.indexOf(id) < 0)).slice(0, 8);
  }
  function dupaRaport(spusePe) { Object.keys(spusePe).forEach((id) => { const a = salvat.album[id] || (salvat.album[id] = { n: 0, p: 0, g: 0, s: 0 }); a.s = Math.max(a.s || 0, spusePe[id]); }); }
  /* ---------- garda zilei: aceeași pentru toți, în ziua aceea ---------- */
  const ziua = (d) => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const numar = (zi) => { let h = 2166136261; for (const c of String(zi)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const MODIF = { stagiar: 'un stagiar care mută aparatele', uda: 'pe jos e ud', noapte: 'lumina e stinsă', graba: 'pacienții sunt grăbiți', urgente: 'tot al treilea vine pe targă' };
  function zilnica(niv, zi) {
    const h = numar(zi), baza = niv.niveluri.slice(1, 7)[h % 6], m0 = Object.keys(MODIF).filter((k) => !(k === 'urgente' ? baza.urgente : k === 'noapte' ? baza.noapte : k === 'stagiar' ? baza.stagiar : k === 'uda' ? (niv.harti[baza.harta].uda || []).length : false)), mod = m0[(h >>> 8) % m0.length];
    const n = JSON.parse(JSON.stringify(baza)); n.id = 'zi'; n.zi = zi; n.nr = 0; n.nume = 'Garda zilei'; n.seed = h & 0x7fffffff; n.idee = 'Aceeași pentru toți, azi: „' + baza.nume + '”, și ' + MODIF[mod] + '.'; n.modif = mod;
    const pune = (x) => { if (mod === 'stagiar') x.stagiar = true; if (mod === 'noapte') x.noapte = true; if (mod === 'urgente') x.urgente = { la_fiecare: 3, rabdare_s: 60 }; if (mod === 'graba' && x.pacienti && x.pacienti.rabdare_s) x.pacienti.rabdare_s = Math.round(x.pacienti.rabdare_s * 0.82); };
    pune(n); if (n.in_doi) { delete n.in_doi.idee; }
    const harta = niv.harti[n.harta]; if (mod === 'uda') { const g = Sim.geo(harta), uda = []; for (let i = 0, s = h; uda.length < 2 && i < 60; i++) { s = Math.imul(s ^ (s >>> 13), 1540483477) >>> 0; const x = 260 + s % 1300, y = 620 + (s >>> 12) % 300; if (Sim.liberDrept(g, x - 90, y, x + 90, y) && Math.abs(y - harta.usa.y) > 60 && !uda.some((u) => Math.abs(u.x - x) < 320)) uda.push({ x, y, rx: 118, ry: 46 }); } n.harta_ = Object.assign({}, harta, { uda }); }
    return n;
  }
  function ziFacuta(zi, scor) { if (salvat.zile.indexOf(zi) < 0) salvat.zile.push(zi); if (salvat.zile.length > 400) salvat.zile = salvat.zile.slice(-400); const z = salvat.zi && salvat.zi.d === zi ? salvat.zi : { d: zi, scor: 0 }; z.scor = Math.max(z.scor, scor); salvat.zi = z; }
  /* ---------- albumul: ce cazuri ați rezolvat, pe LP-uri ---------- */
  const ST = (n) => (n === 1 ? 'o stea' : n + (n % 100 >= 20 || (n % 100 === 0 && n > 0) ? ' de' : '') + ' stele'), CZ = (n) => n + (n % 100 >= 20 || (n % 100 === 0 && n > 0) ? ' de' : '') + ' cazuri';
  function deschide() {
    deschis = true; el.hidden = false; const A = salvat.album, st = stele(), u = urmatorul(), toate = cazuri.filter((c) => c.gata !== false), facute = toate.filter((c) => (A[c.id] || {}).n).length;
    let h = `<div class="al-cutie alb" role="dialog" aria-label="Albumul"><div class="al-sus"><h1>Albumul de cazuri</h1><button class="re-x" data-x aria-label="Închide">×</button></div>`;
    h += `<p class="alb-sus"><b>${facute} din ${CZ(toate.length)}</b> rezolvate · <b>${st} din ${ST(24)}</b>${u ? ` · la ${ST(u.la)} primești: ${esc(u.nume)}` : ''}${salvat.zile.length ? ` · <b>${salvat.zile.length}</b> ${salvat.zile.length === 1 ? 'gardă a zilei' : 'gărzi ale zilei'}` : ''}</p><div class="al-corp">`;
    M.materii.forEach((m) => {
      const cm = toate.filter((c) => (c.materii || [])[0] === m.k || ((c.materii || []).indexOf(m.k) >= 0 && c.materii.length === 1)); if (!cm.length) return;
      h += `<section class="al-mat" style="--col:${m.culoare || '#fff'}"><div class="alb-m"><b>${esc(m.nume)}</b><small>${cm.filter((c) => (A[c.id] || {}).n).length} din ${cm.length}</small></div>`;
      m.lp.forEach((l) => { const cl = cm.filter((c) => (c.lp || [])[0] === l.id || (c.materii.length > 1 && (c.lp || []).indexOf(l.id) >= 0)); if (!cl.length) return;
        h += `<div class="alb-lp"><h2>${esc(l.scurt)} · ${esc(l.titlu)}</h2><div class="alb-r">` + cl.map((c) => { const a = A[c.id] || {}, nt = (c.raport || []).length, niv = l.niveluri.find((x) => ((c.niv || {})[l.id] || []).indexOf(x.id) >= 0); return a.n ? `<span class="alb-c da" title="rezolvat ${a.n === 1 ? 'o dată' : 'de ' + a.n + ' ori'}"><b>${esc(cap(Raport.raspuns(c)))}</b><small>${a.p ? 'din prima' : 'după greșeli'}${a.s ? ` · ${a.s} din ${nt} noțiuni spuse` : ''}</small></span>` : `<span class="alb-c"><b>?</b><small>${esc(niv ? niv.titlu : 'nerezolvat')}</small></span>`; }).join('') + `</div></div>`; });
      h += `</section>`;
    });
    el.innerHTML = h + `</div></div>`; const b = el.querySelector('[data-x]'); if (b && !document.body.classList.contains('atingere')) b.focus({ preventScroll: true });
  }
  function inchide() { deschis = false; el.hidden = true; el.innerHTML = ''; }
  function tasta(e) { const c = el.querySelector('.al-corp'), k = e.key.toLowerCase(); if (k === 'escape' || k === 'q' || k === 'enter' || k === 'a') inchide(); else if (c && (k === 'arrowdown' || k === 's')) c.scrollTop += 90; else if (c && (k === 'arrowup' || k === 'w')) c.scrollTop -= 90; else return true; e.preventDefault(); return true; }
  return { init, stele, areAcc, areHalat, noi, urmatorul, dupaTura, dupaRaport, ziua, zilnica, ziFacuta, deschide, inchide, tasta, get deschis() { return deschis; } };
})();
