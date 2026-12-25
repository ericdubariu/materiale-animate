'use strict';
/* „Gardă în haos” · ALEGEREA MATERIEI: din ce vin pacienții (materie → LP → nivel), înainte de tură.
   Datele vin din data/materie.json (generat din deck-urile publice). Alegerea se ține minte în garda.v1, la `alegere`:
     { v: 1, niv: { "<id LP>": ["<id nivel>", …] }, listeToate: false, stiute: ["<id LP>", …] }      (un LP e ales dacă are cel puțin un nivel ales)
   `stiute` = LP-urile care existau când s-a ales: cine avea totul ales le primește alese și pe cele apărute între timp.
   Un caz intră în joc dacă toate perechile lui (LP, nivel) sunt alese: `caz.lp` = LP-urile, `caz.niv[<LP>]` = nivelurile cerute din acel LP
   (fără `niv` pentru un LP, ajunge LP-ul). Cazurile cu `gata: false` nu intră.
   „Ce am terminat pe site” citește jurnalul site-ului de materiale (cheia `materiale.v1`). Jocul NU scrie niciodată acolo. */
const Alegere = (() => {
  let el, M, cazuri, liste, salvat, salveaza, peSchimbare, colegF, sel, deschis = false, mesaj = '', desf = {};
  const PUTINE = 4;                                    // sub atâtea cazuri, pacienții se repetă des
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cate = (n, unu, multe) => (n === 1 ? '1 ' + unu : n + ((n % 100 >= 20 || (n % 100 === 0 && n > 0)) ? ' de ' : ' ') + multe);
  const cazuriTxt = (n) => (n === 0 ? 'niciun caz' : cate(n, 'caz', 'cazuri'));
  const toateLp = () => M.materii.reduce((a, m) => a.concat(m.lp), []);
  const culoare = (k) => { const m = (liste.materii || []).find((x) => x.k === k); return (m && m.culoare) || '#FFFFFF'; };

  function tot() { const niv = {}; toateLp().forEach((l) => { niv[l.id] = l.niveluri.map((n) => n.id); }); return { v: 1, niv, listeToate: false }; }
  function curata(a) {                                 // păstrează doar LP-urile și nivelurile care există acum în materie.json
    if (!a || typeof a !== 'object' || !a.niv || typeof a.niv !== 'object') return null;
    const niv = {}; toateLp().forEach((l) => { const v = Array.isArray(a.niv[l.id]) ? l.niveluri.map((n) => n.id).filter((id) => a.niv[l.id].indexOf(id) >= 0) : []; if (v.length) niv[l.id] = v; });
    return { v: 1, niv, listeToate: !!a.listeToate };
  }
  function init(o) {
    el = o.el; cazuri = o.cazuri; liste = o.liste; M = Object.assign({}, o.materie, { materii: o.materie.materii.filter((m) => cazuri.some((c) => c.gata !== false && (c.materii || []).indexOf(m.k) >= 0)) });
    salvat = o.salvat; salveaza = o.salveaza; peSchimbare = o.peSchimbare; colegF = o.coleg || null;
    sel = curata(salvat.alegere) || tot();
    const V = salvat.alegere || {}, st = Array.isArray(V.stiute) ? V.stiute : M.materii.filter((m) => m.k === 'fizio' || m.k === 'farma').reduce((a, m) => a.concat(m.lp.map((l) => l.id)), []), L = toateLp();
    if (L.filter((l) => st.indexOf(l.id) >= 0).every((l) => areLp(l.id) && sel.niv[l.id].length === l.niveluri.length)) L.forEach((l) => { if (st.indexOf(l.id) < 0) sel.niv[l.id] = l.niveluri.map((n) => n.id); });
    el.addEventListener('click', peClick);
  }
  function tine() { salvat.alegere = { v: 1, niv: sel.niv, listeToate: sel.listeToate, stiute: toateLp().map((l) => l.id) }; salveaza(); if (peSchimbare) peSchimbare(); }

  /* ---------- ce intră în joc ---------- */
  const areLp = (id, s) => { const a = (s || sel).niv[id]; return !!(a && a.length); };
  function intra(c, s) {
    s = s || sel; if (c.gata === false) return false;
    return (c.lp || []).every((lp) => { const a = s.niv[lp]; if (!a || !a.length) return false; return ((c.niv && c.niv[lp]) || []).every((n) => a.indexOf(n) >= 0); });
  }
  const cazuriAlese = () => cazuri.filter((c) => intra(c)).map((c) => c.id);
  const cazuriLp = (lpId) => cazuri.filter((c) => c.gata !== false && (c.lp || []).indexOf(lpId) >= 0).length;
  // listele din consult: implicit doar numele care țin de LP-urile alese (liste.lp[<lista>][<nume>] = LP-urile în care apare numele)
  function listeFiltrate() {
    const out = {}, lp = liste.lp || {}, fold = Sim.fold;
    for (const k in liste.liste) { const toate = liste.liste[k], h = lp[k]; out[k] = (sel.listeToate || !h) ? toate.slice() : toate.filter((n) => (h[n] || []).some((d) => areLp(d))); }
    // probele și răspunsurile cazurilor alese nu au voie să lipsească din liste
    const cere = (nume) => { for (const k in liste.liste) { const toate = liste.liste[k], i = toate.findIndex((n) => fold(n) === fold(nume)); if (i >= 0 && out[k].indexOf(toate[i]) < 0) out[k].push(toate[i]); } };
    cazuri.filter((c) => intra(c)).forEach((c) => { Object.keys(c.probe || {}).forEach(cere); ((c.rezolvare && c.rezolvare.corect) || []).forEach(cere); Object.keys((c.rezolvare && c.rezolvare.acceptat) || {}).forEach(cere); });
    for (const k in out) { const ord = new Map(liste.liste[k].map((n, i) => [n, i])); out[k].sort((a, b) => ord.get(a) - ord.get(b)); }
    return cuConcluzii(out);
  }
  // „Concluzia” e o singură listă, din concluziile tuturor materiilor (Fiziologie, Genetică)
  function cuConcluzii(o) { o.concluzii = Object.keys(o).filter((k) => /_concluzii$/.test(k)).reduce((a, k) => a.concat(o[k]), []).filter((n, i, v) => v.indexOf(n) === i).sort((a, b) => a.localeCompare(b, 'ro')); return o; }
  const listeIntregi = () => cuConcluzii(Object.assign({}, liste.liste));
  function pentru(a) { const v = sel; sel = curata(a) || tot(); try { return { cazuri: cazuriAlese(), liste: listeFiltrate() }; } finally { sel = v; } }
  // „LP 1–3, 5” din numerele LP-urilor alese
  function siruri(nr) {
    const out = []; let a = null, b = null;
    nr.forEach((n) => { if (a == null) { a = b = n; } else if (n === b + 1) b = n; else { out.push(a === b ? '' + a : a + '–' + b); a = b = n; } });
    if (a != null) out.push(a === b ? '' + a : a + '–' + b); return out.join(', ');
  }
  function rezumat() {
    const parti = [];
    M.materii.forEach((m) => {
      const al = m.lp.filter((l) => areLp(l.id)); if (!al.length) return;
      const nr = al.map((l) => parseInt(String(l.scurt).replace(/\D+/g, ''), 10)).filter((x) => !isNaN(x)), parte = al.some((l) => sel.niv[l.id].length < l.niveluri.length);
      parti.push(m.nume + ' LP ' + (nr.length === al.length ? siruri(nr) : al.map((l) => l.scurt).join(', ')) + (parte ? ' (pe niveluri)' : ''));
    });
    const n = cazuriAlese().length, tot_ = toateLp().every((l) => areLp(l.id) && sel.niv[l.id].length === l.niveluri.length);
    return { text: tot_ ? 'Toată materia: ' + M.materii.map((m) => m.nume).join(', ') : parti.length ? parti.join(' · ') : 'Nimic ales', cazuri: n, cazuriTxt: cazuriTxt(n), putine: n > 0 && n < PUTINE };
  }

  /* ---------- presetări ---------- */
  function terminatPeSite() {                          // DOAR citit: nivelurile cu un eveniment „niv” (citit până la capăt) sau „st” (stația spusă)
    let ev = null;
    try { const o = JSON.parse(localStorage.getItem('materiale.v1') || 'null'); if (o && Array.isArray(o.ev)) ev = o.ev; } catch (e) { ev = null; }
    if (!ev) return null;
    const facut = {}; ev.forEach((e) => { if (!e || (e.k !== 'niv' && e.k !== 'st') || !e.d || e.n == null) return; const d = String(e.d).replace(/-(anim|nivele)$/, ''); (facut[d] || (facut[d] = {}))[String(e.n)] = 1; });
    const niv = {}; let n = 0;
    toateLp().forEach((l) => { const v = l.niveluri.map((x) => x.id).filter((id) => facut[l.id] && facut[l.id][id]); if (v.length) { niv[l.id] = v; n += v.length; } });
    return { niv, n };
  }
  function fa(a, d) {
    mesaj = '';
    if (a === 'gata') return inchide();
    if (a === 'tot') sel.niv = tot().niv;
    else if (a === 'nimic') sel.niv = {};
    else if (a === 'site') {
      const t = terminatPeSite();
      if (!t || !t.n) { mesaj = 'Pe dispozitivul acesta nu am găsit niciun nivel terminat pe site, la materiile din joc. Alegerea a rămas cum era.'; return randeaza(); }
      sel.niv = t.niv; mesaj = 'Am ales ' + cate(t.n, 'nivel terminat', 'niveluri terminate') + ' pe site.';
    }
    else if (a === 'amandoi' || a === 'macar') {
      const c = colegF && colegF(), cs = c && c.site ? curata({ niv: c.site.niv }) : null, eu = (terminatPeSite() || { niv: {} }).niv, al = cs ? cs.niv : {}, niv = {}; let n = 0;
      toateLp().forEach((l) => { const A = eu[l.id] || [], B = al[l.id] || [], v = l.niveluri.map((x) => x.id).filter((id) => (a === 'amandoi' ? A.indexOf(id) >= 0 && B.indexOf(id) >= 0 : A.indexOf(id) >= 0 || B.indexOf(id) >= 0)); if (v.length) { niv[l.id] = v; n += v.length; } });
      if (!n) { mesaj = a === 'amandoi' ? 'Nu am găsit niciun nivel terminat pe site de amândoi. Alegerea a rămas cum era.' : 'Niciunul dintre voi nu are niveluri terminate pe site. Alegerea a rămas cum era.'; return randeaza(); }
      sel.niv = niv; mesaj = 'Am ales ' + cate(n, 'nivel terminat', 'niveluri terminate') + (a === 'amandoi' ? ' de amândoi.' : ' de măcar unul dintre voi.');
    }
    else if (a === 'mat') { const m = M.materii.find((x) => x.k === d.k), toateAlese = m.lp.every((l) => areLp(l.id) && sel.niv[l.id].length === l.niveluri.length); m.lp.forEach((l) => { if (toateAlese) delete sel.niv[l.id]; else sel.niv[l.id] = l.niveluri.map((n) => n.id); }); }
    else if (a === 'lp') { const l = toateLp().find((x) => x.id === d.id); if (areLp(l.id) && sel.niv[l.id].length === l.niveluri.length) delete sel.niv[l.id]; else sel.niv[l.id] = l.niveluri.map((n) => n.id); }
    else if (a === 'doar') { const l = toateLp().find((x) => x.id === d.id); sel.niv = {}; sel.niv[l.id] = l.niveluri.map((n) => n.id); desf = {}; desf[l.id] = true; }
    else if (a === 'niv') { const l = toateLp().find((x) => x.id === d.id), are = (sel.niv[l.id] || []).slice(), i = are.indexOf(d.n); if (i >= 0) are.splice(i, 1); else are.push(d.n); const v = l.niveluri.map((n) => n.id).filter((id) => are.indexOf(id) >= 0); if (v.length) sel.niv[l.id] = v; else delete sel.niv[l.id]; }
    else if (a === 'desf') { desf[d.id] = !desf[d.id]; return randeaza(); }
    else if (a === 'liste') sel.listeToate = !sel.listeToate;
    tine(); randeaza();
  }
  function peClick(e) { const b = e.target.closest('[data-a]'); if (!b || b.disabled) { if (e.target === el) inchide(); return; } e.preventDefault(); fa(b.dataset.a, b.dataset); }

  /* ---------- ecranul ---------- */
  function randeaza() {
    const cheie = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset.f : null, corpVechi = el.querySelector('.al-corp'), sus = corpVechi ? corpVechi.scrollTop : 0;
    const R = rezumat(), toate = toateLp();
    const totAles = toate.every((l) => areLp(l.id) && sel.niv[l.id].length === l.niveluri.length);
    let h = `<div class="al-cutie" role="dialog" aria-label="Din ce vin pacienții"><div class="al-sus"><h1>Din ce vin pacienții</h1><div class="al-pre">`;
    h += `<button class="al-p ${totAles ? 'da' : ''}" data-a="tot" data-f="tot">Tot</button><button class="al-p" data-a="site" data-f="site">Ce am terminat pe site</button>${colegF && colegF() ? '<button class="al-p" data-a="amandoi" data-f="amandoi">Ce am terminat amândoi</button><button class="al-p" data-a="macar" data-f="macar">Ce a terminat măcar unul</button>' : ''}<button class="al-p" data-a="nimic" data-f="nimic">Golește</button></div></div>`;
    h += `<p class="al-msg" ${mesaj ? '' : 'hidden'}>${esc(mesaj)}</p><div class="al-corp">`;
    M.materii.forEach((m) => {
      const al = m.lp.filter((l) => areLp(l.id)), plin = al.length === m.lp.length && al.every((l) => sel.niv[l.id].length === l.niveluri.length);
      const nc = cazuri.filter((c) => intra(c) && (c.materii || []).indexOf(m.k) >= 0).length;
      h += `<section class="al-mat" style="--col:${culoare(m.k)}"><button class="al-mh" data-a="mat" data-k="${m.k}" data-f="mat-${m.k}"><i class="al-bifa ${plin ? 'da' : al.length ? 'parte' : ''}"></i><b>${esc(m.nume)}</b><small>${al.length} din ${m.lp.length} LP-uri · ${cazuriTxt(nc)}</small></button>`;
      m.lp.forEach((l) => {
        const a = sel.niv[l.id] || [], plinL = a.length === l.niveluri.length, nl = cazuriLp(l.id), d = !!desf[l.id] || (a.length > 0 && !plinL);
        h += `<div class="al-lp ${a.length ? 'ales' : ''}"><button class="al-lr" data-a="lp" data-id="${l.id}" data-f="lp-${l.id}"><i class="al-bifa ${plinL ? 'da' : a.length ? 'parte' : ''}"></i><span><b>${esc(l.scurt)}</b> ${esc(l.titlu)}</span><small>${nl ? cazuriTxt(nl) : 'fără cazuri încă'}</small></button>`;
        h += `<button class="al-mic" data-a="desf" data-id="${l.id}" data-f="desf-${l.id}" aria-expanded="${d}">${a.length && !plinL ? a.length + ' din ' + l.niveluri.length : 'niveluri'} ${d ? '▴' : '▾'}</button><button class="al-mic" data-a="doar" data-id="${l.id}" data-f="doar-${l.id}">Doar acesta</button>`;
        if (d) h += `<div class="al-niv">` + l.niveluri.map((n, i) => `<button class="al-n ${a.indexOf(n.id) >= 0 ? 'da' : ''}" data-a="niv" data-id="${l.id}" data-n="${esc(n.id)}" data-f="niv-${l.id}-${esc(n.id)}"><i>${i + 1}</i>${esc(n.titlu)}</button>`).join('') + `</div>`;
        h += `</div>`;
      });
      h += `</section>`;
    });
    h += `</div><div class="al-jos"><div class="al-cate ${R.cazuri ? (R.putine ? 'putine' : '') : 'zero'}"><b>${esc(R.cazuriTxt)}</b> în ce ai ales<span>${R.cazuri === 0 ? 'Alege cel puțin un LP care are cazuri, altfel tura nu poate porni.' : R.putine ? 'Sunt puține: pacienții se vor repeta.' : ''}</span></div>`;
    h += `<button class="al-com ${sel.listeToate ? 'da' : ''}" data-a="liste" data-f="liste" aria-pressed="${sel.listeToate}"><i class="al-sw"></i><span><b>Liste din toată materia</b><small>${sel.listeToate ? 'în liste apare tot, și din LP-urile nealese' : 'în liste apare doar ce ține de LP-urile alese'}</small></span></button>`;
    h += `<button class="btn-mare al-gata" data-a="gata" data-f="gata">Gata <kbd>Q</kbd></button></div></div>`;
    el.innerHTML = h;
    const corp = el.querySelector('.al-corp'); if (corp) corp.scrollTop = sus;
    const f = cheie ? el.querySelector('[data-f="' + cheie + '"]') : null; if (f) f.focus({ preventScroll: true });
  }
  function deschide() { deschis = true; mesaj = ''; el.hidden = false; document.body.classList.add('in-alegere'); randeaza(); const b = el.querySelector('[data-f="tot"]'); if (b && !document.body.classList.contains('atingere')) b.focus({ preventScroll: true }); }
  function inchide() { deschis = false; el.hidden = true; el.innerHTML = ''; document.body.classList.remove('in-alegere'); if (peSchimbare) peSchimbare(); }
  function tasta(e) {                                  // W/S sau săgeți: muți · E sau Enter: apeși · Q sau Esc: gata
    if (!deschis) return false;
    const k = e.key, kk = k.toLowerCase(), B = Array.from(el.querySelectorAll('button:not([disabled])')), i = B.indexOf(document.activeElement);
    const mut = (pas) => { const b = B[Math.max(0, Math.min(B.length - 1, (i < 0 ? (pas > 0 ? -1 : B.length) : i) + pas))]; if (b) { b.focus(); if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); } e.preventDefault(); };
    if (kk === 'q' || k === 'Escape') { inchide(); e.preventDefault(); }
    else if (kk === 's' || k === 'ArrowDown' || kk === 'd' || k === 'ArrowRight') mut(1);
    else if (kk === 'w' || k === 'ArrowUp' || kk === 'a' || k === 'ArrowLeft') mut(-1);
    else if (kk === 'e') { if (i >= 0) B[i].click(); e.preventDefault(); }
    return true;
  }
  return { init, deschide, inchide, tasta, cazuriAlese, listeFiltrate, listeIntregi, rezumat, intra, terminatPeSite, pentru, get deschis() { return deschis; }, get sel() { return sel; } };
})();
