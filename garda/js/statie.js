'use strict';
/* „Gardă în haos” · STAȚIA DE EXAMEN: 7 minute, ca la examenul practic (1 de citit sarcinile, 6 de vorbit). Contează doar ce spui cu voce tare.
   Singur: citești, vorbești, apoi bifezi tu noțiunile din barem. În doi: colegul e examinatorul, are baremul în față, bifează pe loc și tace.
   Stațiile (enunț, sarcini, desen, barem) sunt cele din nivelurile deck-urilor (data/statii.json); vin din LP-urile alese pentru tură.
   Ca la raport, starea R o ține cel singur sau gazda, iar oaspetele trimite comenzi:
     R = { id, v: cine e la examen, f: 'citeste' | 'vorbeste' | 'bifeaza' | 'arata', b: [0/1], doi, cr: cu cronometru, rm: secunde rămase la trimitere } */
const Statie = (() => {
  const CIT = 60, VORB = 360; let el, o, D = null, incarc = null, deschis = false, alege = false, R = null, T = 0, tRm = 0, avertizat = false, sel = 0, cheie = '', rol = 0, sac = [], eroare = '', tEsc = -9;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s), kbd = (k) => `<kbd>${k}</kbd>`;
  const GR = { 'Ob. mic': 'Obiectivul mic', 'Ob. mare': 'Obiectivul mare', DD: 'Diagnosticul diferențial' };
  const ceas = (s) => { s = Math.max(0, Math.ceil(s - 1e-6)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  // o = { el, ver, materie, salvat, salveaza, alese() → { lp: [niveluri] }, doi(), eu(), nume(pid), col(pid), trimite(R), comanda }
  function init(x) { el = x.el; o = x; el.addEventListener('click', (e) => { if (e.target === el && alege) return inchide(); const b = e.target.closest('[data-s]'); if (!b || b.disabled) return; e.preventDefault(); apas(b.dataset.s, b.dataset.v); }); }
  function incarca() { return incarc || (incarc = fetch('data/statii.json?v=' + o.ver).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { D = d.statii; }).catch((e) => { incarc = null; eroare = 'Stațiile nu s-au putut încărca. Mai încearcă o dată.'; throw e; })); }
  const una = (id) => (D || []).find((x) => x.id === id), lpDe = (id) => { for (const m of o.materie.materii) { const l = m.lp.find((x) => x.id === id); if (l) return { m, l }; } return null; };
  const facuta = (id) => (o.salvat.statii || {})[id];
  // din ce s-a ales pentru tură; dacă acolo nu e nicio stație, toate
  function alese() { const a = o.alese(), v = (D || []).filter((s) => (a[s.lp] || []).indexOf(s.niv) >= 0); return v.length ? v : D || []; }
  function laIntamplare() {      // sac amestecat, întâi cele nefăcute; nu se repetă până nu trec toate
    const v = alese(), ids = v.map((s) => s.id); sac = sac.filter((id) => ids.indexOf(id) >= 0);
    if (!sac.length) sac = ids.map((id) => [(facuta(id) ? 1 : 0) + Math.random(), id]).sort((x, y) => y[0] - x[0]).map((x) => x[1]);
    return sac.pop();
  }

  /* ---------- pe dispozitivul care ține starea ---------- */
  const ramas = () => (R ? R.rm - (R.cr && (R.f === 'citeste' || R.f === 'vorbeste') ? T - tRm : 0) : 0);
  function anunta() { if (R && R.doi && o.doi()) o.trimite(Object.assign({}, R, { rm: ramas() })); }      // o stație făcută de unul singur nu se vede la coleg
  function porneste(id) { const s = una(id); if (!s) return; alege = false; const doi = o.doi(); R = { id, v: doi ? rol : 0, f: 'citeste', b: s.items.map(() => 0), doi, cr: (o.salvat.statieCeas !== false), rm: CIT }; tRm = T; avertizat = false; arata(); anunta(); }
  function faza(f) { R.f = f; R.rm = f === 'vorbeste' ? VORB : 0; tRm = T; avertizat = false; if (f === 'arata') tineMinte(); randeaza(); anunta(); }
  function tineMinte() { if (R.v !== o.eu()) return; const n = R.b.filter(Boolean).length, S = o.salvat.statii || (o.salvat.statii = {}), a = S[R.id] || (S[R.id] = { n: 0, s: 0 }); a.n++; a.s = Math.max(a.s, n); a.u = n; o.salveaza(); }
  function fa(a, j, pid) {
    if (!R) return; const ex = R.doi && pid !== R.v;
    if (a === 'incep' && R.f === 'citeste') faza('vorbeste');
    else if (a === 'gata' && R.f === 'vorbeste') faza(R.doi ? 'arata' : 'bifeaza');
    else if (a === 'gata' && R.f === 'bifeaza') faza('arata');
    else if (a === 'bifa' && R.b[j] != null && (ex ? R.f !== 'arata' : !R.doi && R.f === 'bifeaza')) { R.b[j] = R.b[j] ? 0 : 1; randeaza(); anunta(); }
    else if (a === 'alta' && R.f === 'arata') { if (R.doi) rol = 1 - R.v; porneste(laIntamplare()); }
    else if (a === 'iesi') { const d = R.doi; R = null; if (d && o.doi()) o.trimite(null); inchide(); }
  }
  // colegul a plecat: dacă el era la examen, stația se închide; altfel merge mai departe de unul singur, iar dacă se întoarce până termini, e iar examinator
  function colegPlecat() { if (!R || !R.doi) return; if (R.v !== o.eu()) { R = null; inchide(); } else { R.doi = false; R.singur = true; randeaza(); } }
  function colegIntors() { if (R && R.singur && (R.f === 'citeste' || R.f === 'vorbeste')) { R.doi = true; R.singur = false; randeaza(); } if (R && R.doi) anunta(); else o.trimite(null); }
  // la oaspete
  function primeste(st) { if (!st) { R = null; if (deschis) inchide(); return; } const nou = !R || R.id !== st.id || R.f !== st.f; R = st; tRm = T; if (nou) avertizat = false; const mers = () => { if (nou && st.f === 'arata') tineMinte(); if (!deschis) arata(); else randeaza(); }; if (D) mers(); else incarca().then(mers, () => {}); }

  function apas(a, v) {
    if (typeof Sfx !== 'undefined') Sfx.cant(a === 'bifa' ? (R && R.b[+v] ? 'sters' : 'bifa') : 'clic');
    if (alege) {
      if (a === 'intamplare') { const id = laIntamplare(); if (id) porneste(id); } else if (a === 'una') porneste(v); else if (a === 'rol') { rol = +v; randeaza(); } else if (a === 'ceas') { o.salvat.statieCeas = o.salvat.statieCeas === false; o.salveaza(); randeaza(); } else if (a === 'inchide') inchide(); return;
    }
    if (a === 'bifa') sel = +v; if (o.comanda()) { o.trimiteComanda({ a, j: v == null ? null : +v }); if (a === 'bifa' && R) { R.b[+v] = R.b[+v] ? 0 : 1; randeaza(); } } else fa(a, v == null ? null : +v, o.eu());
  }

  /* ---------- ecranul ---------- */
  function deschide() { if (deschis) return; alege = true; R = null; eroare = ''; arata(); if (!D) incarca().then(() => { if (alege) randeaza(); }, () => { if (alege) randeaza(); }); }
  function arata() { deschis = true; cheie = ''; el.hidden = false; document.body.classList.add('in-raport'); randeaza(); }
  function inchide() { deschis = false; alege = false; R = null; Lupa.inchide(); el.hidden = true; el.innerHTML = ''; document.body.classList.remove('in-raport'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  function ecranAlege() {
    const L = alese(), doi = o.doi(), cr = o.salvat.statieCeas !== false; let h = `<div class="ra-cutie st-al" role="dialog" aria-label="Stația de examen"><div class="ra-sus"><h1>Stația de examen</h1><button class="re-x" data-s="inchide" aria-label="Închide">×</button></div>`;
    h += `<p class="st-reg"><b>7 minute:</b> unul de citit, șase de vorbit. Contează doar ce spui cu voce tare. ${doi ? 'Unul e la examen, celălalt e examinatorul: are baremul în față, bifează ce aude și nu răspunde la întrebări.' : 'La sfârșit vezi baremul și bifezi ce ai spus.'}</p>`;
    if (!D) return h + `<p class="gri">${eroare || 'Se încarcă stațiile…'}</p></div>`;
    h += `<div class="st-sus"><button class="btn-mare" data-s="intamplare">Trage un bilet ${kbd('E')}</button>`;
    if (doi) h += `<div class="st-rol"><small>LA EXAMEN</small>${[0, 1].map((p) => `<button class="pe-ch ${rol === p ? 'da' : ''}" data-s="rol" data-v="${p}">${esc(o.nume(p))}</button>`).join('')}</div>`;
    h += `<button class="al-com ${cr ? 'da' : ''}" data-s="ceas" aria-pressed="${cr}"><i class="al-sw"></i><span><b>Cronometru</b></span></button></div><div class="ra-dr st-lista">`; let lp = null;
    L.forEach((s) => { if (s.lp !== lp) { lp = s.lp; const x = lpDe(lp); h += `<small class="ra-gr" style="color:${o.culoare(s.mat)}">${esc((x ? x.m.nume + ' · ' + x.l.scurt : lp).toUpperCase())}</small>`; } const f = facuta(s.id); h += `<button class="st-una ${f ? 'da' : ''}" data-s="una" data-v="${esc(s.id)}"><b>${esc(s.titlu)}</b><small>${f ? f.s + ' din ' + s.items.length + ' noțiuni' : s.items.length + ' noțiuni'}</small></button>`; });
    return h + `</div><p class="gri">${L.length} ${L.length === 1 ? 'stație' : 'stații'}, din ce ai ales la „Pacienții vin din”.</p></div>`;
  }
  const imagine = (s) => (s.poze ? `<div class="ra-poze">${s.poze.map((p) => `<figure data-mare="../../materiale-m2/${esc(p.src)}" data-nume="${p.ob === 'mic' ? 'Obiectivul mic' : 'Obiectivul mare'}"><img src="../../materiale-m2/${esc(p.src)}" alt=""><figcaption>${p.ob === 'mic' ? 'obiectivul mic' : 'obiectivul mare'}</figcaption></figure>`).join('')}</div>` : s.img ? `<div class="st-img" data-mare="${esc(s.img)}?v=${o.ver}" data-nume="Desenul stației"><img src="${esc(s.img)}?v=${o.ver}" alt=""></div>` : '');
  const sarcini = (s) => `${s.enunt ? `<p class="st-en">${esc(s.enunt)}</p>` : ''}<ol class="ra-ce st-ord">${s.ordine.map((t) => `<li><span>${esc(cap(t))}</span></li>`).join('')}</ol>${Abrev.linie([s.enunt].concat(s.ordine), s.mat)}`;
  function randeaza() {
    if (!deschis) return; if (alege) { el.innerHTML = ecranAlege(); return; } if (!R) return; const s = una(R.id); if (!s) return;
    const eu = o.eu(), ex = R.doi && R.v !== eu, bifez = ex ? R.f !== 'arata' : R.f === 'bifeaza', ar = R.f === 'arata', n = R.b.filter(Boolean).length, x = lpDe(s.lp), kN = [R.id, R.f, bifez].join('|'), nou = kN !== cheie, d0 = el.querySelector('.ra-dr'), sus = !nou && d0 ? d0.scrollTop : 0; cheie = kN; if (nou && R.f === 'citeste') sel = 0;
    let h = `<div class="ra-cutie" role="dialog" aria-label="Stația de examen"><div class="ra-sus"><h1>${bifez || ar ? esc(s.titlu) : 'Stația de examen'}</h1>${R.doi ? `<span class="ra-cine" style="--col:${o.col(R.v)}">${R.v === eu ? 'Tu ești la examen' : 'La examen: ' + esc(o.nume(R.v))}</span>` : ''}<span class="cip">${esc((x ? x.m.nume + ' ' + x.l.scurt : '').toUpperCase())}</span>${!ar && R.f !== 'bifeaza' ? `<span class="st-ceas" id="st-ceas"></span>` : ''}</div>`;
    if (!bifez && !ar) h += `<div class="ra-corp ${s.img || s.poze ? '' : 'fara'}">${s.img || s.poze ? `<div class="ra-st">${imagine(s)}</div>` : ''}<div class="ra-dr"><h2>${R.f === 'citeste' ? 'Citește sarcinile' : 'Vorbește'}</h2>${sarcini(s)}${R.doi && R.f === 'vorbeste' ? `<p class="gri">${esc(o.nume(1 - R.v))} bifează ce aude și tace, ca la examen.</p>` : ''}</div></div>`;
    else {
      h += `<div class="ra-corp"><div class="ra-st">${ex && !ar ? `<p class="st-ex">Tu ești examinatorul. Bifezi ce auzi, nu ajuți și nu răspunzi. La un minut de sfârșit îl anunță jocul.</p>` : ''}${sarcini(s)}${imagine(s)}</div><div class="ra-dr"><h2>${ar ? n + ' din ' + s.items.length + ' noțiuni' : ex ? 'Baremul' : 'Ce ai spus?'}</h2><div class="ra-lista">`; let g = null;
      s.items.forEach((it, j) => { if (it.g !== g) { g = it.g; h += `<small class="ra-gr">${esc((GR[g] || g).toUpperCase())}</small>`; } const da = R.b[j], tag = it.elim ? ' <em class="st-elim">eliminatorie</em>' : '';
        h += ar ? `<div class="ra-n ${da ? 'da' : 'nu'}"><i></i><span>${esc(cap(it.t))}${tag}</span></div>` : `<button class="ra-n ${da ? 'da' : ''} ${j === sel ? 'sel' : ''}" data-s="bifa" data-v="${j}" aria-pressed="${!!da}"><i>${j < 9 ? j + 1 : ''}</i><span>${esc(cap(it.t))}${tag}</span></button>`; });
      h += `</div>${Abrev.linie(s.items.map((it) => it.t), s.mat)}`; if (ar && s.items.some((it, j) => it.elim && !R.b[j])) h += `<p class="st-lips">Lipsește o noțiune eliminatorie.</p>`;
      if (ar && x) { const nv = (x.l.niveluri || []).find((y) => y.id === s.niv); h += `<p class="ra-leg">Se învață la: <a href="${esc(o.materie.site + x.l.path + ((nv && nv.link) || ''))}" target="_blank" rel="noopener">${esc(x.m.nume + ' ' + x.l.scurt)} · ${esc(s.titlu)}</a></p>`; }
      if (ar && s.nota) h += `<p class="gri st-nota">${esc(s.nota)}</p>`; h += `</div></div>`;
    }
    h += `<div class="ra-jos">`;
    if (ar) h += `<button class="btn-mare" data-s="alta">${R.doi ? 'Alt bilet, schimbați locurile' : 'Alt bilet'} ${kbd('E')}</button>`;
    else if (R.f === 'citeste') h += `<button class="btn-mare" data-s="incep">${ex ? 'Poate să înceapă' : 'Încep să vorbesc'} ${kbd('Enter')}</button>`;
    else h += (bifez ? `<span class="ra-pct">${n} din ${s.items.length}</span>` : '') + `<button class="btn-mare" data-s="gata">${R.f === 'bifeaza' ? 'Gata' : ex ? 'A terminat' : 'Am terminat'} ${kbd('Enter')}</button>`;
    el.innerHTML = h + `<button class="btn-doi ra-ajunge" data-s="iesi">Ieși din stație</button></div></div>`; const d1 = el.querySelector('.ra-dr'); if (d1) d1.scrollTop = sus; pune();
    if (bifez && !nou) { const b = el.querySelector('.ra-n.sel'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); }
  }
  function pune() {
    const c = el.querySelector('#st-ceas'); if (!c || !R) return; const r = ramas(); c.hidden = !R.cr; const t = (R.f === 'citeste' ? 'citit ' : '') + ceas(r); if (c.textContent !== t) c.textContent = t; c.classList.toggle('putin', R.f === 'vorbeste' && r <= 60); c.classList.toggle('mediu', R.f === 'vorbeste' && r > 60 && r <= 150);
  }
  function cadru(t) {
    T = t; if (!deschis || !R || !R.cr) return; if (R.f !== 'citeste' && R.f !== 'vorbeste') return; pune(); const r = ramas();
    if (R.f === 'vorbeste' && r <= 60 && r > 0 && !avertizat) { avertizat = true; if (typeof Sfx !== 'undefined') Sfx.cant('cerere'); if (o.anunt) o.anunt('Mai este un minut'); }
    if (r <= 0 && !o.comanda()) { if (typeof Sfx !== 'undefined') Sfx.cant('final'); if (R.f === 'citeste') faza('vorbeste'); else faza(R.doi ? 'arata' : 'bifeaza'); }
  }
  function tasta(e) {
    if (!deschis) return false; const k = e.key.toLowerCase(), ap = (s) => { const b = el.querySelector(s); if (b) b.click(); };
    if (alege) { if (k === 'escape' || k === 'q') inchide(); else if ((k === 'e' || k === 'enter') && !(document.activeElement && el.contains(document.activeElement) && document.activeElement.dataset.s)) ap('[data-s="intamplare"]'); else return true; e.preventDefault(); return true; }
    if (!R) return true; const ex = R.doi && R.v !== o.eu(), bifez = ex ? R.f !== 'arata' : R.f === 'bifeaza', n = R.b.length; if (e.repeat && !/^(w|s|arrowup|arrowdown)$/.test(k)) return true;
    if (k === 'escape') { if (T - tEsc < 3 || R.f === 'arata') ap('[data-s="iesi"]'); else { tEsc = T; if (o.anunt) o.anunt('Mai apasă o dată Esc ca să ieși din stație'); } }
    else if (bifez && (k === 's' || k === 'arrowdown')) { sel = Math.min(n - 1, sel + 1); randeaza(); } else if (bifez && (k === 'w' || k === 'arrowup')) { sel = Math.max(0, sel - 1); randeaza(); }
    else if (bifez && (k === 'e' || k === ' ')) apas('bifa', sel); else if (bifez && /^[1-9]$/.test(k) && +k <= n) apas('bifa', +k - 1);
    else if (k === 'enter' || (R.f === 'arata' && k === 'e')) ap('.ra-jos .btn-mare'); else return true;
    e.preventDefault(); return true;
  }
  return { init, deschide, inchide, tasta, cadru, fa, primeste, colegPlecat, colegIntors, get deschis() { return deschis; }, get activ() { return deschis && !alege && !!R; }, get R() { return R; } };
})();
