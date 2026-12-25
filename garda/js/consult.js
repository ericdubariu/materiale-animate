'use strict';
/* „Gardă în haos” · CONSULTUL FAȚĂ ÎN FAȚĂ
   Stânga: panoul (HTML: meniul pe materii, listele întregi cu căutare, rezultatul brut, rețeta, fișa).
   Dreapta: tu și pacientul, desenați pe canvas, cu replica jos și secția în direct într-un colț.
   Panoul nu schimbă starea direct: trimite comenzi (proba, rx, concl, cere, iesi) prin `trimite`, la fel ca tastele. */
const Consult = (() => {
  let el, ctx, trimite, eu = 0, deschis = false, V = null, cheie = '', ultimS = null, T0 = 0;
  const vazute = {}; let dlg = { text: '', t0: 0 }, pip = null, pipN = 0, brutT = 0;
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s), fold = Sim.fold;
  // „17 probe”, „96 de medicamente”, „19 medicamente”: „de” se pune de la 20 în sus
  const cate = (n, u) => { u = String(u || '').replace(/^de /, ''); return n + ((n % 100 >= 20 || (n % 100 === 0 && n > 0)) ? ' de ' : ' ') + u; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ICO = {
    fizio: '<path d="M4 20h8l4-13 7 25 4-12h9" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
    farma: '<g transform="rotate(-35 20 20)"><rect x="5" y="13" width="30" height="14" rx="7" fill="#fff" stroke="#111" stroke-width="3"/><path d="M5 20a7 7 0 0 1 7-7h8v14h-8a7 7 0 0 1-7-7z" fill="#111"/></g>',
    histo: '<g transform="rotate(-20 20 20)"><rect x="5" y="12" width="30" height="16" fill="none" stroke="#111" stroke-width="4"/><circle cx="23" cy="20" r="4.5" fill="#111"/></g>',
    gen: '<path d="M12 6l16 28M28 6L12 34" stroke="#111" stroke-width="6.5" stroke-linecap="round"/>',
    fp: '<g stroke="#111" stroke-width="6"><path d="M20 4v6M20 30v6M4 20h6M30 20h6M8.7 8.7l4.2 4.2M27.1 27.1l4.2 4.2M8.7 31.3l4.2-4.2M27.1 12.9l4.2-4.2"/></g><circle cx="20" cy="20" r="10" fill="#111"/><circle cx="20" cy="20" r="4" fill="#FFD600"/>',
    ap: '<rect x="10" y="13" width="20" height="22" fill="none" stroke="#111" stroke-width="4"/><path d="M7 8h26" stroke="#111" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="25" r="4.5" fill="#111"/>',
    concl: '<path d="M8 21l8 8 16-18" fill="none" stroke="#111" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  const STEA = '<svg viewBox="0 0 40 40" class="stea"><path d="M20 3l5.2 10.9 12 1.6-8.8 8.3 2.2 11.9L20 30.9 9.4 36.7l2.2-11.9-8.8-8.3 12-1.6z" fill="#FFD600" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>';

  function init(o) { el = o.el; ctx = o.ctx; trimite = o.trimite; eu = o.eu || 0; el.addEventListener('click', peClick); el.addEventListener('input', peCautare); }
  const pac = (S) => (V ? S.pac.find((x) => x.id === V.pid) : null);
  const coleg = (S) => S.juc.find((p) => p.id !== eu);
  const materie = (k) => ctx.liste.materii.find((m) => m.k === k);

  function deschide(S, q, T) {
    deschis = true; el.hidden = false; document.body.classList.add('in-consult'); T0 = T;
    V = { pid: q.id, ecran: 'radacina', sel: -1, materie: null, proba: null };
    if (q.st === 'bine') V.ecran = 'fisa';
    else if (q.necaz && S.t - q.necaz.t < 1.5) V.ecran = 'gresit';
    else {
      const act = Object.keys(q.probe).find((n) => q.probe[n].st !== 'gata' || (q.probe[n].util && !vazute[q.id + '|' + n]));
      if (act) { V.ecran = 'proba'; V.proba = act; } else if (q.rx) V.ecran = 'reteta';
    }
    cheie = ''; dlg = { text: '', t0: T };
  }
  function inchide() { deschis = false; el.hidden = true; el.innerHTML = ''; document.body.classList.remove('in-consult'); V = null; cheie = ''; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }

  function cheieDe(S, q) {
    const pr = Object.keys(q.probe).map((n) => n + ':' + q.probe[n].st).join(','), cer = S.cer.filter((c) => c.pid === q.id).map((c) => c.tip + (c.luat != null ? 'L' : '')).join(',');
    return [V.ecran, V.materie, V.proba, q.st, q.gres, pr, q.rx ? q.rx.id + q.rx.st : V.trimisT ? 'pe-drum' : '-', cer].join('|');
  }

  /* ---------- panoul ---------- */
  const cip = (q) => `<span class="cip">PATUL ${q.pat + 1}</span>`;
  const kbd = (k) => `<kbd>${k}</kbd>`;
  function randeaza(S, q) {
    const caz = ctx.cazuri[q.caz]; let h = '';
    const C_ = coleg(S), numeColeg = C_ && C_.nume ? esc(C_.nume[0] + C_.nume.slice(1).toLowerCase()) : 'Colegul', luiColeg = C_ && C_.nume ? 'lui ' + numeColeg : 'colegului';
    if (V.ecran === 'radacina') {
      const semneR = (caz.semne || []).join(' · '), areRep = !!(caz.pacient && caz.pacient.replica);
      h += `<div class="p-sus"><h2>Ce faci?</h2><span class="cipuri">${caz.fel === 'urgenta' ? '<span class="cip urg">URGENȚĂ</span>' : ''}${cip(q)}</span></div>`;
      // ce scrie în enunțul cazului (context) și, când pacientul vorbește, ce se vede la el; la urgență semnele sunt în replica de jos
      if (caz.context || (semneR && areRep)) h += `<div class="card fisa-pac">${caz.context ? `<small>DIN FIȘĂ</small><p>${esc(caz.context)}</p>` : ''}${semneR && areRep ? `<small>CE VEZI</small><p>${esc(semneR)}</p>` : ''}</div>`;
      else h += `<p class="p-sub">Alege materia</p>`;
      h += `<div class="randuri">`;
      Object.keys(q.probe).forEach((n) => {
        const p = q.probe[n];
        if (p.st === 'gata' && !p.util) return;
        const txt = p.st === 'gata' ? 'rezultatul e gata' : p.st === 'merge' ? 'se face acum' : 'aștepți aparatul la pat';
        h += `<button class="rand stare ${p.st === 'gata' ? 'gata' : ''}" data-act="vezi-proba" data-n="${esc(n)}"><i class="pct"></i><span><b>${esc(n)}</b><small>${txt}</small></span><em>›</em></button>`;
      });
      if (q.rx) h += `<button class="rand stare" data-act="vezi-reteta"><i class="pct port"></i><span><b>Rp/ ${esc(cap(q.rx.nume))}</b><small>${q.rx.st === 'farm' ? 'farmacia o pregătește' : q.rx.st === 'gata' ? 'cutia e pe tejghea' : 'cutia e pe drum'}</small></span><em>›</em></button>`;
      ctx.liste.materii.forEach((m) => {
        const L = m.lista ? ctx.liste.liste[m.lista] : null, are = !!(L && L.length);       // o listă goală = materia nu e în ce s-a ales înainte de tură
        h += `<button class="rand mat ${are ? '' : 'stins'}" ${are ? '' : 'disabled'} data-act="materie" data-k="${m.k}" style="--col:${m.culoare}"><i class="ico"><svg viewBox="0 0 40 40">${ICO[m.k] || ''}</svg></i><span><b>${esc(m.nume)}</b><small>${are ? esc(cate(L.length, m.unitate)) : L ? 'nu e în ce ai ales' : 'în curând'}</small></span><em>›</em></button>`;
      });
      h += `</div><button class="btn doar-atingere" data-act="iesi">‹ Pleacă de la pat</button><div class="indicii"><span>${kbd('W')}${kbd('S')} alegi</span><span>${kbd('E')} deschizi</span><span data-act="iesi" data-q class="lnk">${kbd('Q')} pleci de la pat</span></div>`;
    } else if (V.ecran === 'lista') {
      const m = materie(V.materie), L = ctx.liste.liste[m.lista], blocat = m.fel === 'medicament' && q.rx;
      h += `<button class="inapoi" data-act="radacina" data-q>‹ materii</button><div class="p-sus"><h2>${esc(m.nume)}</h2><span class="cip plin" style="--col:${m.culoare}" id="cate">${L.length} în listă</span></div>`;
      if (blocat) h += `<div class="card"><p class="mare">Ai deja o rețetă la farmacie: ${esc(cap(q.rx.nume))}.</p><p class="gri">Întâi ajunge cutia la pat, apoi poți prescrie altceva.</p></div><button class="btn plin" data-act="vezi-reteta" data-e>${kbd('E')} vezi rețeta</button>`;
      else {
        h += `<label class="cauta"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><input id="cauta" type="text" placeholder="scrie numele ca să cauți" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label>`;
        h += `<div class="lista" id="lista" style="--col:${m.culoare}">`;
        L.forEach((n) => { const facut = m.fel === 'proba' && q.probe[n]; h += `<button class="it ${facut ? 'facut' : ''}" data-act="alege" data-n="${esc(n)}" data-f="${esc(fold(n))}"><span>${esc(cap(n))}</span><em class="verb">${facut ? 'cerută deja' : kbd('Enter') + ' ' + esc(m.verb)}</em></button>`; });
        h += `<p class="nimic" hidden>Nimic cu numele acesta în listă.</p></div><div class="indicii"><span>${kbd('↑')}${kbd('↓')} sus, jos</span><span>${kbd('Enter')} ${esc(m.verb)}</span><span>${kbd('Esc')} înapoi</span><span>tastezi: cauți</span></div>`;
      }
    } else if (V.ecran === 'proba') {
      const p = q.probe[V.proba] || { st: 'merge' }, def = (caz.probe || {})[V.proba], ap = p.ap ? S.ap.find((d) => d.tip === p.ap) : null, cer = S.cer.find((c) => c.pid === q.id && c.tip === 'aparat');
      h += `<button class="inapoi" data-act="radacina" ${p.st === 'cer' ? '' : 'data-q'}>‹ materii</button><div class="p-sus"><h2 class="mic">${esc(V.proba)}</h2></div>`;
      if (p.st === 'cer') {
        h += `<div class="card"><p class="mare">Îți trebuie ${esc(ap ? ap.nume : 'aparatul')} la pat.</p><p class="gri">E unul singur pe secție.</p></div>`;
        h += cer ? `<div class="astept"><i class="rot"></i>${cer.luat != null ? numeColeg + ' îl aduce…' : 'I-ai cerut ' + luiColeg + '. Aștepți să răspundă…'}</div>` : `<button class="btn plin" data-act="cere-aparat" data-e>${kbd('E')} Cere-i ${luiColeg} să-l aducă</button>`;
        h += `<button class="btn" data-act="iesi" data-q>${kbd('Q')} Mă duc eu după el</button>`;
      } else if (p.st === 'merge') {
        h += `<div class="card"><p class="mare">Se face proba…</p><div class="bara"><i id="prog"></i></div></div>`;
      } else if (p.util && def && def.rezultat && Raw.tipuri[def.rezultat.tip]) {
        const RT = Raw.tipuri[def.rezultat.tip], sub = (RT.subsol && RT.subsol(def.rezultat)) || ['rezultatul probei', ''];
        h += `<canvas id="brut" class="brut" data-tip="${def.rezultat.tip}"></canvas><div class="rec"><span><i class="pct rosu"></i>${esc(sub[0])}</span><em>${esc(sub[1])}</em></div><p class="gri">Rezultat brut. Ce înseamnă, hotărăști tu.</p><button class="btn" data-act="radacina" data-e data-q>${kbd('Q')} înapoi la materii</button>`;
      } else if (p.util && def && def.rezultat) {     // un rezultat pe care jocul nu știe încă să-l deseneze: îl spune în cuvinte, tot neutru
        h += `<div class="card"><small>REZULTATUL PROBEI</small><p class="mare">${esc(def.rezultat.desen || 'Rezultatul e gata.')}</p></div><p class="gri">Rezultat brut. Ce înseamnă, hotărăști tu.</p><button class="btn" data-act="radacina" data-e data-q>${kbd('Q')} înapoi la materii</button>`;
      } else {
        h += `<div class="card"><p class="mare">Proba asta nu ți-a arătat nimic nou.</p><p class="gri">Timpul a mers, răbdarea a scăzut puțin.</p></div><button class="btn plin" data-act="radacina" data-e data-q>${kbd('E')} înapoi la materii</button>`;
      }
    } else if (V.ecran === 'reteta') {
      const cer = q.rx ? S.cer.find((c) => c.pid === q.id && c.tip === 'cutie') : null;
      h += `<button class="inapoi" data-act="radacina">‹ materii</button><div class="p-sus"><h2>Rețeta</h2>${cip(q)}</div>`;
      if (!q.rx && V.trimisT) h += `<div class="card"><p class="mare">Rețeta pleacă la farmacie…</p></div>`;        // comanda e pe drum spre gazdă
      else if (!q.rx) h += `<div class="card"><p class="mare">Nu ai nicio rețetă în lucru.</p></div><button class="btn plin" data-act="radacina" data-e data-q>${kbd('E')} înapoi la materii</button>`;
      else {
        h += `<div class="rp"><small>Rp/</small><b>${esc(cap(q.rx.nume))}</b></div><div class="card"><p class="mare">${q.rx.st === 'farm' ? 'Farmacia pregătește cutia.' : q.rx.st === 'gata' ? 'Cutia e pe tejghea, la farmacie.' : 'Cutia e pe drum.'}</p><p class="gri">Pacientul o primește când ajunge cutia la pat.</p></div>`;
        h += cer ? `<div class="astept"><i class="rot"></i>${cer.luat != null ? numeColeg + ' o aduce…' : 'I-ai cerut ' + luiColeg + '. Aștepți să răspundă…'}</div>` : (q.rx.st === 'dus' ? '' : `<button class="btn plin" data-act="cere-cutie" data-e>${kbd('E')} Cere-i ${luiColeg} s-o aducă</button>`);
        h += `<button class="btn" data-act="iesi" data-q>${kbd('Q')} ${cer ? 'Înapoi pe secție' : 'Mă duc eu după ea'}</button>`;
      }
    } else if (V.ecran === 'fisa') {
      const f = S.fise.find((x) => x.pid === q.id) || { probe: [], cu: q.cu, pts: q.pts || 0, sec: 0, viteza: 0, prima: 0 };
      const util = f.probe.filter((n) => q.probe[n] && q.probe[n].util);
      h += `<div class="p-sus"><h2>Fișa cazului</h2>${cip(q)}</div>`;
      h += `<div class="fisa"><small>PROBA ALEASĂ</small><b>${esc(util.join(', ') || (f.probe.length ? f.probe.join(', ') : 'fără probă'))}</b>${util.length ? '<i class="bifa"></i>' : ''}</div>`;
      h += `<div class="fisa"><small>${caz.rezolvare.tip === 'medicament' ? 'TRATAMENTUL' : 'CONCLUZIA'}</small><b>${esc(cap(f.cu || ''))}</b><i class="bifa ${f.nota ? 'slab' : ''}"></i></div>`;
      if (f.nota) h += `<div class="card galben"><small>ÎN LP</small><p>${esc(f.nota)}</p></div>`;
      h += `<div class="fisa"><small>TIMP LA PAT</small><b>${Math.floor(f.sec / 60)}:${String(f.sec % 60).padStart(2, '0')}</b></div>`;
      h += `<div class="puncte">${STEA}<b>+${f.pts}</b></div><p class="gri centru">100 pentru caz · viteză +${f.viteza}${f.prima ? ' · din prima +' + f.prima : ''}${f.nota ? (caz.rezolvare.tip === 'medicament' ? ' · nu e cel de elecție' : ' · se acceptă și așa') : ''}</p>`;
      h += `<button class="btn plin" data-act="iesi" data-e data-q>${kbd('E')} înapoi pe secție</button>`;
    } else if (V.ecran === 'gresit') {
      const nz = q.necaz || {}, concl = nz.tip === 'concluzie';
      // „altfel” = cazul cere celălalt fel de răspuns (o concluzie unde ai dat un medicament sau invers)
      const corp = nz.altfel ? (concl ? '<p>O concluzie nu îl ajută aici: pacientul are nevoie de un medicament.</p>' : '<p>Aici nu ajută un medicament. Uită-te la probă și pune concluzia.</p>')
        : (nz.text ? `<p>${esc(nz.text)}</p>` : '') + (nz.nota ? `<p class="gri">În LP: ${esc(nz.nota)}.</p>` : '');
      h += `<div class="p-sus"><h2>${concl ? (nz.altfel ? 'Nu ajunge' : 'Nu e asta') : 'Nu și-a revenit'}</h2>${cip(q)}</div><div class="card rosu"><small>${concl ? 'AI SPUS' : 'I-AI DAT'}</small><p class="mare">${esc(cap(nz.nume || ''))}</p>${corp}</div><p class="gri">Răbdarea a scăzut. ${concl && !nz.altfel ? 'Uită-te din nou la rezultat și alege iar.' : 'Alege din nou.'}</p><button class="btn plin" data-act="radacina" data-e data-q>${kbd('E')} înapoi la materii</button>`;
    }
    el.innerHTML = h; V.sel = -1;
    if (V.ecran === 'lista') { const inp = el.querySelector('#cauta'); if (inp && !document.body.classList.contains('atingere')) inp.focus({ preventScroll: true }); filtreaza(''); }
    else { const d = el.querySelector('[data-e]'); if (d) marcheaza(butoane().indexOf(d)); else if (V.ecran === 'radacina') marcheaza(0); }
    if (V.ecran === 'proba' && q.probe[V.proba] && q.probe[V.proba].st === 'gata' && q.probe[V.proba].util && !vazute[q.id + '|' + V.proba]) { vazute[q.id + '|' + V.proba] = true; Raw.porneste(brutT); }
  }
  const butoane = () => Array.from(el.querySelectorAll(V && V.ecran === 'lista' ? '.it:not([hidden])' : '.rand:not([disabled]), .btn'));
  function marcheaza(i) {
    const B = butoane(); if (!B.length) { V.sel = -1; return; }
    V.sel = Math.max(0, Math.min(B.length - 1, i));
    el.querySelectorAll('.sel').forEach((b) => b.classList.remove('sel'));
    B[V.sel].classList.add('sel'); if (B[V.sel].scrollIntoView) B[V.sel].scrollIntoView({ block: 'nearest' });
  }
  function filtreaza(text) {
    const f = fold(text), its = el.querySelectorAll('.it'); let n = 0;
    its.forEach((b) => { const ok = !f || b.dataset.f.indexOf(f) >= 0; b.hidden = !ok; if (ok) n++; });
    const c = el.querySelector('#cate'); if (c) c.textContent = f ? n + ' din ' + its.length : its.length + ' în listă';
    const nm = el.querySelector('.nimic'); if (nm) nm.hidden = n > 0;
    el.querySelectorAll('.sel').forEach((b) => b.classList.remove('sel')); V.sel = -1;
    if (f && n) marcheaza(0);
  }
  function peCautare(e) { if (e.target && e.target.id === 'cauta') { filtreaza(e.target.value); const l = el.querySelector('#lista'); if (l) l.scrollTop = 0; } }
  function alege(b) {
    if (!b || b.classList.contains('facut')) return;
    const m = materie(V.materie), nume = b.dataset.n;
    if (m.fel === 'proba') { trimite({ t: 'proba', nume }); V.ecran = 'proba'; V.proba = nume; }
    else if (m.fel === 'medicament') { trimite({ t: 'rx', nume }); V.ecran = 'reteta'; V.trimisT = brutT; }
    else if (m.fel === 'concluzie') trimite({ t: 'concl', nume });
    cheie = '';
  }
  function fa(act, d, b) {
    if (act === 'materie') { V.ecran = 'lista'; V.materie = d.k; }
    else if (act === 'radacina') V.ecran = 'radacina';
    else if (act === 'vezi-proba') { V.ecran = 'proba'; V.proba = d.n; }
    else if (act === 'vezi-reteta') V.ecran = 'reteta';
    else if (act === 'cere-aparat') trimite({ t: 'cere', ce: 'aparat' });
    else if (act === 'cere-cutie') trimite({ t: 'cere', ce: 'cutie' });
    else if (act === 'iesi') trimite({ t: 'iesi' });
    else if (act === 'alege') { if (b.classList.contains('sel')) alege(b); else marcheaza(butoane().indexOf(b)); return; }
    cheie = '';
  }
  function peClick(e) { const b = e.target.closest('[data-act]'); if (!b || b.disabled || !V) return; e.preventDefault(); fa(b.dataset.act, b.dataset, b); }

  /* ---------- tastatura (pe PC totul merge din taste) ---------- */
  function tasta(e) {
    if (!deschis || !V) return false;
    const k = e.key, kk = k.toLowerCase();
    if (V.ecran === 'lista' && el.querySelector('#cauta')) {
      if (k === 'ArrowDown' || k === 'ArrowUp') { marcheaza(V.sel + (k === 'ArrowDown' ? 1 : -1)); e.preventDefault(); }
      else if (k === 'Enter') { const B = butoane(); if (V.sel < 0 && B.length) marcheaza(0); else alege(B[V.sel]); e.preventDefault(); }
      else if (k === 'Escape') { fa('radacina', {}); e.preventDefault(); }
      else if (k.length === 1 || k === 'Backspace') { const inp = el.querySelector('#cauta'); if (inp && document.activeElement !== inp) inp.focus({ preventScroll: true }); }
      return true;
    }
    if (/^[1-5]$/.test(k)) return false;
    if (kk === 'w' || k === 'ArrowUp') marcheaza(V.sel - 1);
    else if (kk === 's' || k === 'ArrowDown') marcheaza(V.sel + 1);
    else if (kk === 'e' || k === 'Enter' || k === ' ') { const B = butoane(), b = B[V.sel] || el.querySelector('[data-e]'); if (b) b.click(); }
    else if (kk === 'q' || k === 'Escape') { const b = el.querySelector('[data-q]'); if (b) b.click(); else fa('radacina', {}); }
    else return true;
    e.preventDefault(); return true;
  }

  /* ---------- la fiecare cadru ---------- */
  function sync(S, T) {
    ultimS = S; brutT = T;
    const P = S.juc[eu], q = P && P.consult != null && S.faza === 'joc' ? S.pac.find((x) => x.id === P.consult) : null;
    if (!q) { if (deschis) inchide(); return; }
    if (!deschis || V.pid !== q.id) deschide(S, q, T);
    if (q.st === 'bine' && V.ecran !== 'fisa') V.ecran = 'fisa';
    if (V.trimisT && (q.rx || T - V.trimisT > 2.5)) V.trimisT = 0;        // rețeta a ajuns (sau n-a fost primită)
    const k = cheieDe(S, q); if (k !== cheie) { cheie = k; randeaza(S, q); }
    const pg = el.querySelector('#prog'); if (pg && q.probe[V.proba]) { const p = q.probe[V.proba]; pg.style.width = Math.round(100 * (1 - p.ramas / p.total)) + '%'; }
    const cv = el.querySelector('#brut');
    if (cv) {
      const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (w > 10 && h > 10) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const def = (ctx.cazuri[q.caz].probe || {})[V.proba]; Raw.tipuri[cv.dataset.tip].deseneaza(cv.getContext('2d'), w, h, T, def && def.rezultat); }
    }
  }
  function eveniment(e, S, T) {
    if (!deschis || !V) return;
    if (e.pid === V.pid && e.t === 'gresit') { V.ecran = 'gresit'; cheie = ''; }
    if (e.pid === V.pid && e.t === 'tratat') { V.ecran = 'fisa'; cheie = ''; }
  }

  /* ---------- scena din dreapta (canvas) ---------- */
  function perdea(g) {
    g.save(); g.beginPath(); g.rect(796, 150, 1124, 700); g.clip();
    for (let i = 0; i < 16; i++) { const x = 800 + i * 72; g.fillStyle = i % 2 ? '#071B24' : '#0A242F'; g.beginPath(); g.moveTo(x, 156); g.lineTo(x + 72, 156); g.lineTo(x + 72, 780); g.quadraticCurveTo(x + 36, 806, x, 780); g.closePath(); g.fill(); g.strokeStyle = '#113B4B'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 156); g.lineTo(x, 782); g.stroke(); }
    g.restore();
    line(g, 800, 152, 1920, 152, C.gri2, 6); for (let i = 0; i < 16; i++) paint(g, CIRC(836 + i * 72, 152, 7), '#000', null, null, 3, C.gri2);
  }
  function patMare(g) {
    paint(g, RR(1896, 560, 40, 320, 12), C.obiect2, null, null, 6);
    paint(g, RR(1384, 742, 560, 140, 28), '#E9EDF4', '#BFC8D9', [1384, 742, 560, 140], 6);
    paint(g, RR(1744, 688, 170, 80, 30), '#FFFFFF', '#D3DAE8', [1744, 688, 170, 80], 5);
    paint(g, RR(1384, 798, 560, 100, 20), '#0C4A63', '#083446', [1384, 798, 560, 100], 6);
  }
  function dialog(g, tag, tagCol, text, T) {
    if (dlg.text !== text) dlg = { text, t0: T };
    const x = 800, y = 846, w = 1080, h = 194, n = Math.floor((T - dlg.t0) * 55), sz = text.length > 185 ? 26 : text.length > 120 ? 30 : 38;
    paint(g, RR(x, y, w, h, 28), '#0D0D0D', null, null, 5);
    pill(g, x + 34, y, tag, { al: 'left', size: 24, w: 800, fill: tagCol, c: '#000', ow: 4, ls: 2, h: 44 });
    let ramas = n; wrapLines(g, text, w - 110, { size: sz, w: 600 }).forEach((l, i) => { if (ramas <= 0) return; TX(g, l.slice(0, ramas), x + 46, y + 88 + i * (sz + 16), { size: sz, w: 600 }); ramas -= l.length + 1; });
    if (n > text.length && Math.sin(T * 5) > -0.3) paint(g, POLY([[x + w - 64, y + h - 48], [x + w - 34, y + h - 48], [x + w - 49, y + h - 28]]), C.alb, null, null, 0);
  }
  function fereastra(g, S, T) {
    if (!pip) { pip = document.createElement('canvas'); pip.width = 960; pip.height = 540; }
    if (pipN++ % 2 === 0) { const k = pip.getContext('2d'); k.setTransform(0.5, 0, 0, 0.5, 0, 0); k.globalAlpha = 1; Ward.deseneaza(k, S, ctx, T, { pip: true, eu }); }
    const x = 1530, y = 124, w = 350, h = 172;
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 16); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(pip, 28, 69, 904, 444, x, y, w, h); g.restore();
    paint(g, RR(x, y, w, h, 16), null, null, null, 4.5);
    pill(g, x + 10, y + h - 22, 'SECȚIA, ÎN DIRECT', { al: 'left', size: 15, w: 800, fill: '#000', c: C.alb, ow: 2.5, ls: 1.5, h: 26, padX: 10 });
  }
  function radio(g, xr, y, O, text, age) {
    const k = outBack(seg(age, 0, 0.22)); if (k <= 0) return;
    const ch = Look.mic(O.chip), w = TW(g, text, { size: 26, w: 700 }) + 150, h = 76, x = xr - w;
    g.save(); g.translate(xr, y + 38); g.scale(k, k); g.translate(-xr, -(y + 38));
    paint(g, POLY([[x + w - 4, y + 22], [x + w + 18, y + 38], [x + w - 4, y + 54]]), C.alb, null, null, 0);
    paint(g, RR(x, y, w, h, 22), C.alb, null, null, 0);
    g.save(); g.beginPath(); g.arc(x + 40, y + 38, 30, 0, 7); g.clip(); g.fillStyle = O.col; g.fillRect(x, y, 80, 80);
    person(g, { x: x + 40, y: y + 134, kind: 'doc', col: O.col, skin: ch.skin, hair: ch.hair, hs: ch.hs, fh: ch.fh, sc: 0.82, t: 0 }); g.restore();
    paint(g, CIRC(x + 40, y + 38, 30), null, null, null, 4, '#000');
    icoMic(g, x + 92, y + 38, 0.62, '#000'); TX(g, text, x + 112, y + 48, { size: 26, w: 700, c: '#000' });
    g.restore();
  }
  function scena(g, S, T, o = {}) {
    const P = S.juc[eu], q = pac(S); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (!q || !P) return;
    const caz = ctx.cazuri[q.caz], lk = Ward.lookPac(q, caz), pr = V.ecran === 'proba' ? q.probe[V.proba] : null, def = V.ecran === 'proba' ? (caz.probe || {})[V.proba] : null;
    const concl = caz.rezolvare.tip === 'concluzie', rz = (def && def.rezultat) || {};
    const brut = !!(pr && pr.st === 'gata' && pr.util && def), aparat = !!(pr && pr.ap === 'eeg' && (pr.st === 'merge' || pr.st === 'gata')), criza = brut && rz.tip === 'eeg' && (!rz.model || /varf/.test(rz.model)) && Raw.criza(T);
    const mod = V.ecran === 'fisa' ? 'bine' : V.ecran === 'gresit' ? 'rau' : 'vorba';
    const portret = document.body.classList.contains('portret');       // tabletă în picioare: panoul e dedesubt, scena se centrează
    g.save(); if (portret) g.translate(-398, 0);
    perdea(g); patMare(g);
    const Pp = { x: 1612, y: 520 + Math.sin(T * 1.5) * 3 }, D = { x: 1010, y: 480 + Math.sin(T * 1.3 + 1) * 3 }, clip = (T % 4.3) < 0.13;
    if (aparat) { g.save(); g.translate(1318, 852); g.scale(2.05, 2.05); cart(g, 0, 0, T, { on: true, spike: criza }); g.restore(); }
    const vorbeste = mod === 'vorba' && !brut && T - dlg.t0 < Math.min(3, dlg.text.length / 55) && Math.sin(T * 15) > -0.2;
    const pm = mod === 'bine' ? { eyes: 'happy', mouth: 'grin' } : mod === 'rau' ? { eyes: clip ? 'closed' : 'open', mouth: 'sad', brow: 0.8 }
      : criza ? { eyes: 'stare', mouth: 'o' } : { eyes: clip ? 'closed' : 'open', brow: 1, mouth: vorbeste && caz.pacient.replica ? 'talk' : 'neutral', gaze: -1 };
    const dm = mod === 'bine' ? { mouth: 'grin', eyes: 'happy' } : mod === 'rau' ? { mouth: 'sad', brow: -0.6 } : brut ? { mouth: 'neutral', brow: -0.3 } : { mouth: 'smile' };
    bust(g, { look: Look.bust(P.chip), kind: 'doc', col: P.col, x: D.x, y: D.y, turn: 0.7, gaze: 1, hold: 'tablet', ...dm });
    bust(g, { look: { skin: lk.skin, hair: lk.hair, brow: mix(lk.hair, '#000000', 0.35), browW: 7, wx: 0.97, par: Look.dinMic(lk.hs), fh: '' }, kind: 'pat', col: lk.col, x: Pp.x, y: Pp.y, turn: -0.7, eeg: aparat, ...pm });
    if (aparat) {
      const mxr = 1318 + 46 * 2.05, myr = 852 - 112 * 2.05;
      [[-60, -110, C.albastru], [0, -128, C.galben], [60, -110, C.verde]].forEach(([ax, ay, c], i) => {
        g.save(); g.lineCap = 'round'; g.beginPath(); g.moveTo(mxr, myr + (i - 1) * 16); g.bezierCurveTo(mxr + 90, myr - 210 - i * 26, Pp.x + ax - 50, Pp.y + ay - 150, Pp.x + ax, Pp.y + ay);
        g.strokeStyle = C.inl; g.lineWidth = 11; g.stroke(); g.strokeStyle = c; g.lineWidth = 6; g.stroke(); g.restore();
        paint(g, CIRC(Pp.x + ax, Pp.y + ay, 12), '#FFFFFF', null, null, 5, C.inl);
      });
    }
    pill(g, D.x, D.y - 204, Ward.nume(P, eu), { size: 26, w: 800, f: FT, fill: P.col, c: '#000', ow: 4, padX: 16, h: 40, ls: 0.5 });
    if (mod === 'bine') {
      const a = (T - dlg.t0) % 2.4; sparkles(g, Pp.x, Pp.y - 10, a, 12, 250, C.verde, 0.9); sparkles(g, Pp.x + 20, Pp.y + 30, a - 0.15, 9, 330, C.galben, 0.9);
      const k = outBack(seg(T - dlg.t0, 0.05, 0.4)); g.save(); g.translate(1316, 392); g.rotate(-0.1); g.scale(k, k); paint(g, RR(-170, -58, 340, 116, 22), '#000', null, null, 9, C.verde); TX(g, concl ? 'LĂMURIT' : 'TRATAT', 0, concl ? 24 : 30, { size: concl ? 64 : 84, w: 800, f: FT, al: 'center', c: C.verde, ls: 3 }); g.restore();
    }
    // replica de jos
    const semne = (caz.semne || []).join(' · ');
    if (mod === 'bine') dialog(g, 'PACIENTUL', lk.col, concl ? '„Acum știu ce am. Mulțumesc!”' : '„Mă simt bine. Mulțumesc!”', T);
    else if (mod === 'rau') dialog(g, 'CE VEZI', C.alb, (q.necaz && q.necaz.text) || (q.necaz && q.necaz.tip === 'concluzie' ? 'Pacientul încă așteaptă un răspuns.' : 'Nu s-a schimbat nimic.'), T);
    else if (brut && def.ce_vezi_la_pat) dialog(g, 'CE VEZI', C.alb, def.ce_vezi_la_pat, T);
    else if (caz.pacient.replica) dialog(g, 'PACIENTUL', lk.col, '„' + caz.pacient.replica + '”', T);
    else dialog(g, 'CE VEZI', C.alb, semne || caz.context || '…', T);
    g.restore();
    fereastra(g, S, T);
    const O = coleg(S); if (O && O.zice) { const age = S.t - O.zice.t; if (age >= 0 && age < 3) { g.save(); g.globalAlpha = clamp((3 - age) / 0.25); radio(g, 1496, 170 + (portret ? 0 : 50 * Math.min(2, S.cer.length)), O, O.zice.text, age); g.restore(); } }
    Ward.hud(g, S, ctx, T, Object.assign({}, o, { eu, xCereri: portret ? 40 : 812 }));
  }

  return { init, sync, tasta, eveniment, scena, inchide, get deschis() { return deschis; }, get eu() { return eu; }, set eu(v) { eu = v | 0; } };
})();
