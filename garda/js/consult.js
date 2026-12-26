'use strict';
/* „Gardă în haos” · CONSULTUL FAȚĂ ÎN FAȚĂ
   Stânga: panoul (HTML: meniul pe materii, listele întregi cu căutare, rezultatul brut, rețeta, fișa).
   Dreapta: tu și pacientul, desenați pe canvas, cu replica jos și secția în direct într-un colț.
   La laborator (o lamă în loc de pacient): stânga lista țesuturilor, apoi a colorațiilor; dreapta, poza reală a lamei prin ocular.
   Panoul nu schimbă starea direct: trimite comenzi (proba, rx, concl, lama, cere, iesi) prin `trimite`, la fel ca tastele.
   Pe ecran atins, „înapoi” e un buton rotund lângă titlu, iar rezultatele și pozele se deschid mari la o atingere (js/lupa.js). */
const Consult = (() => {
  let el, ctx, trimite, eu = 0, deschis = false, V = null, cheie = '', ultimS = null, T0 = 0;
  const vazute = {}; let dlg = { text: '', t0: 0 }, pip = null, pipN = 0, brutT = 0, mon = null, monN = 0, monC = '', bLupa = null, locMare = null, locC = '';
  const areClasa = (c) => document.body.classList.contains(c);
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

  const LAB = { lama: { lista: 'histo_lame', intreb: 'Ce țesut sau organ?', pas: 1 }, 'lama-col': { lista: 'histo_col', intreb: 'Ce colorație are?', pas: 2 } }, CUL_LAB = '#FF4FA3';
  const LUPA = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="17" cy="17" r="11" fill="none" stroke="currentColor" stroke-width="4"/><path d="M25.500 25.500L35 35M17 12v10M12 17h10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
  const eLista = () => !!V && (V.ecran === 'lista' || !!LAB[V.ecran]);
  // pozele lamelor stau în deck-urile publice de histologie, pe același site; se iau de acolo, nu se copiază în joc
  const BAZA_POZE = '../../materiale-m2/', FOTO = {};
  function foto(src) { let i = FOTO[src]; if (!i || i.cazut) { i = FOTO[src] = new Image(); i.onerror = () => { i.rau = true; setTimeout(() => { i.cazut = true; }, 4000); }; i.src = BAZA_POZE + src; } return i; }
  const preincarca = (id) => { const c = ctx.cazuri[id]; if (c && c.lama) c.lama.poze.forEach((p) => foto(p.src)); };

  function init(o) {
    el = o.el; ctx = o.ctx; trimite = o.trimite; eu = o.eu || 0; el.addEventListener('click', peClick); el.addEventListener('input', peCautare);
    const sc = document.getElementById('scena');       // la microscop, lama se mișcă sub ocular după mouse sau deget
    if (sc) window.addEventListener('pointermove', (e) => { if (!V || !V.lab) return; const r = sc.getBoundingClientRect(); V.pan = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H, t: brutT }; }, { passive: true });
    if (sc) sc.addEventListener('click', (e) => { if (!V || !locMare) return; const r = sc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, L = locMare; if (x >= L.x && x <= L.x + L.w && y >= L.y && y <= L.y + L.h) mareste(); });
    bLupa = document.getElementById('b-lupa'); if (bLupa) bLupa.addEventListener('click', () => { bLupa.blur(); mareste(); });
  }
  /* ---------- rezultatul sau lama, cât tot ecranul ---------- */
  function mareste(nume) {
    const q = ultimS && pac(ultimS), caz = q && ctx.cazuri[q.caz]; if (!caz) return;
    if (q.lab) { const v = caz.lama.poze; Lupa.deschide(v.map((p) => ({ nume: p.ob === 'mare' ? 'Obiectivul mare' : 'Obiectivul mic', deseneaza: (g, w, h) => pozaIntreaga(g, w, h, p) })), Math.max(0, v.findIndex((p) => p.ob === V.ob))); return; }
    const RZ = rezultate(q, caz); if (!RZ.length) return; const n = nume || (V.ecran === 'proba' ? V.proba : (locMare && locMare.nume)) || RZ[0];
    Lupa.deschide(RZ.map((k) => ({ nume: k, deseneaza: (g, w, h, T) => Raw.tipuri[caz.probe[k].rezultat.tip].deseneaza(g, w, h, T, caz.probe[k].rezultat) })), RZ.indexOf(n));
  }
  const taietura = (p, im) => { const t = p.taie || [0, 0, 1, 1]; return [t[0] * im.naturalWidth, t[1] * im.naturalHeight, (t[2] - t[0]) * im.naturalWidth, (t[3] - t[1]) * im.naturalHeight]; };      // unele poze din deck-uri au margini albe
  function pozaIntreaga(g, w, h, p) { const im = foto(p.src); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); if (!im.complete || !im.naturalWidth || im.rau) return; const [sx, sy, sw, sh] = taietura(p, im), k = Math.min(w / sw, h / sh); g.imageSmoothingQuality = 'high'; g.drawImage(im, sx, sy, sw, sh, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k); }
  // butonul „mărește” stă în colțul rezultatului de pe scenă; se mută doar când se schimbă ceva
  function punButonul() {
    if (!bLupa) return; const L = locMare, c = L ? [L.x, L.y, L.w, L.h].map(Math.round).join() + innerWidth + 'x' + innerHeight : ''; if (c === locC) return; locC = c; bLupa.hidden = !L; if (!L) return;
    const r = document.getElementById('scena').getBoundingClientRect(), k = r.width / W; bLupa.style.left = Math.round(r.left + (L.x + L.w) * k) + 'px'; bLupa.style.top = Math.round(r.top + (L.y + L.h) * k) + 'px';
  }
  const pac = (S) => (V ? S.pac.find((x) => x.id === V.pid) : null);
  const coleg = (S) => S.juc.find((p) => p.id !== eu);
  const materie = (k) => ctx.liste.materii.find((m) => m.k === k);

  function deschide(S, q, T) {
    deschis = true; el.hidden = false; document.body.classList.add('in-consult'); T0 = T;
    V = { pid: q.id, ecran: 'radacina', sel: -1, materie: null, proba: null };
    if (q.lab) { V.lab = true; V.ob = 'mic'; V.obT = -9; V.ecran = 'lama'; preincarca(q.caz); }
    if (q.st === 'bine') V.ecran = 'fisa';
    else if (q.necaz && S.t - q.necaz.t < 1.5) V.ecran = 'gresit';
    else if (q.lab) { if (q.necaz) dupaGreseala(q); }
    else {
      const act = Object.keys(q.probe).find((n) => q.probe[n].st !== 'gata' || (q.probe[n].util && !vazute[q.id + '|' + n]));
      if (act) { V.ecran = 'proba'; V.proba = act; } else if (q.rx) V.ecran = 'reteta';
    }
    cheie = ''; dlg = { text: '', t0: T };
  }
  // la o lamă greșită pe jumătate, jumătatea bună rămâne aleasă
  function dupaGreseala(q) { const ce = q.necaz && q.necaz.ce, bun = q.necaz && q.necaz.bun; V.nume = V.col = null; V.ecran = 'lama'; if (ce === 'colorant' && bun) { V.nume = bun; V.ecran = 'lama-col'; } else if (ce === 'organ' && bun) V.col = bun; }
  function inchide() { deschis = false; locMare = null; punButonul(); Lupa.inchide(); el.hidden = true; el.innerHTML = ''; document.body.classList.remove('in-consult'); V = null; cheie = ''; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }

  function cheieDe(S, q) {
    const pr = Object.keys(q.probe).map((n) => n + ':' + q.probe[n].st).join(','), cer = S.cer.filter((c) => c.pid === q.id).map((c) => c.tip + (c.luat != null ? 'L' : '')).join(',');
    return [V.ecran, V.materie, V.proba, V.nume, V.col, V.ob, q.st, q.gres, pr, q.rx ? q.rx.id + q.rx.st : V.trimisT ? 'pe-drum' : '-', cer].join('|');
  }

  /* ---------- panoul ---------- */
  const CAUTA = '<label class="cauta"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><input id="cauta" type="text" placeholder="scrie numele ca să cauți" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label>';
  const bonusuri = (f, med) => ['100 pentru caz', 'viteză +' + (f.viteza || 0), f.prima ? 'din prima +' + f.prima : '', f.serie ? 'serie +' + f.serie : '', f.ultim ? 'în ultima clipă +' + f.ultim : '', f.nota ? (med ? 'nu e cel de elecție' : 'se acceptă și așa') : ''].filter(Boolean).join(' · ');
  const cip = (q) => `<span class="cip pat">PATUL ${q.pat + 1}</span>`;
  const kbd = (k) => `<kbd>${k}</kbd>`;
  // capul panoului: „‹ înapoi” deasupra titlului (cu taste) sau buton rotund lângă titlu (pe ecran atins)
  const capul = (act, text, corp, atr) => `<div class="p-cap"><button class="inapoi" data-act="${act}" ${atr || ''} aria-label="${text}"><i>‹</i><span>${text}</span></button><div class="p-sus">${corp}</div></div>`;
  const inLP = (nota) => 'În LP: ' + String(nota).trim().replace(/[.…\s]+$/, '') + '.';
  function randeaza(S, q) {
    const caz = ctx.cazuri[q.caz]; let h = '';
    const C_ = coleg(S), numeColeg = C_ && C_.nume ? esc(C_.nume[0] + C_.nume.slice(1).toLowerCase()) : 'Colegul', luiColeg = C_ && C_.nume ? 'lui ' + numeColeg : 'colegului';
    if (V.ecran === 'radacina') {
      const semneR = (caz.semne || []).join(' · '), areRep = !!(caz.pacient && caz.pacient.replica);
      h += capul('iesi', 'pleci de la pat', `<h2>Ce faci?</h2><span class="cipuri">${q.revine ? '<span class="cip rev" title="L-ai greșit tura trecută">REVINE</span>' : ''}${caz.fel === 'urgenta' ? '<span class="cip urg">URGENȚĂ</span>' : ''}${cip(q)}</span>`).replace('p-cap', 'p-cap de-plecat');
      // ce scrie în enunțul cazului (context) și, când pacientul vorbește, ce se vede la el; la urgență semnele sunt în replica de jos
      if (caz.context || (semneR && areRep)) h += `<div class="card fisa-pac">${caz.context ? `<small>DIN FIȘĂ</small><p>${esc(caz.context)}</p>` : ''}${semneR && areRep ? `<small>CE VEZI</small><p>${esc(semneR)}</p>` : ''}</div>`;
      else if (!ctx.nivel.ghid) h += `<p class="p-sub">Alege materia</p>`;
      h += Abrev.linie([caz.context, semneR, caz.pacient && caz.pacient.replica], (caz.materii || [])[0]);
      if (ctx.nivel.ghid) h += `<p class="ghid">${indrumare(q)}</p>`;
      h += `<div class="randuri">`;
      Object.keys(q.probe).forEach((n) => {
        const p = q.probe[n];
        if (p.st === 'gata' && !p.util) return;
        const txt = p.st === 'gata' ? 'rezultatul e gata' : p.st === 'merge' ? 'se face acum' : 'aștepți aparatul la pat';
        h += `<button class="rand stare ${p.st === 'gata' ? 'gata' : ''}" data-act="vezi-proba" data-n="${esc(n)}"><i class="pct"></i><span><b>${esc(n)}</b><small>${txt}</small></span><em>›</em></button>`;
      });
      if (q.rx) h += `<button class="rand stare" data-act="vezi-reteta"><i class="pct port"></i><span><b>Rp/ ${esc(cap(q.rx.nume))}</b><small>${q.rx.st === 'farm' ? 'farmacia o pregătește' : q.rx.st === 'gata' ? 'cutia e pe tejghea' : 'cutia e pe drum'}</small></span><em>›</em></button>`;
      const areL = (m) => !!(m.lista && (ctx.liste.liste[m.lista] || []).length);
      ctx.liste.materii.filter(areL).concat(ctx.liste.materii.filter((m) => !areL(m))).forEach((m) => {        // întâi ce se poate deschide acum
        const L = m.lista ? ctx.liste.liste[m.lista] : null, are = areL(m);       // o listă goală = materia nu e în ce s-a ales înainte de tură
        h += `<button class="rand mat ${are ? '' : 'stins'}" ${are ? '' : 'disabled'} data-act="materie" data-k="${m.k}" style="--col:${m.culoare}"><i class="ico"><svg viewBox="0 0 40 40">${ICO[m.k] || ''}</svg></i><span><b>${esc(m.nume)}</b><small>${are ? esc(cate(L.length, m.unitate)) : m.nota ? esc(m.nota) : L ? 'nu e în ce ai ales' : 'în curând'}</small></span><em>›</em></button>`;
      });
      h += `</div><div class="indicii"><span>${kbd('W')}${kbd('S')} alegi</span><span>${kbd('E')} deschizi</span><span data-act="iesi" data-q class="lnk">${kbd('Q')} pleci de la pat</span></div>`;
    } else if (V.ecran === 'lista') {
      const m = materie(V.materie), L = ctx.liste.liste[m.lista], blocat = m.fel === 'medicament' && q.rx;
      h += capul('radacina', 'materii', `<h2>${esc(m.nume)}</h2><span class="cip plin" style="--col:${m.culoare}" id="cate">${L.length} în listă</span>`, 'data-q');
      if (blocat) h += `<div class="card"><p class="mare">Ai deja o rețetă la farmacie: ${esc(cap(q.rx.nume))}.</p><p class="gri">Întâi ajunge cutia la pat, apoi poți prescrie altceva.</p></div><button class="btn plin" data-act="vezi-reteta" data-e>${kbd('E')} vezi rețeta</button>`;
      else {
        h += CAUTA;
        h += `<div class="lista" id="lista" style="--col:${m.culoare}">`;
        L.forEach((n) => { const facut = m.fel === 'proba' && q.probe[n]; h += `<button class="it ${facut ? 'facut' : ''}" data-act="alege" data-n="${esc(n)}" data-f="${esc(fold(n))}"><span>${esc(cap(n))}</span><em class="verb">${facut ? 'cerută deja' : kbd('Enter') + ' ' + esc(m.verb)}</em></button>`; });
        h += `<p class="nimic" hidden>Nimic cu numele acesta în listă.</p></div><div class="indicii"><span>${kbd('↑')}${kbd('↓')} sus, jos</span><span>${kbd('Enter')} ${esc(m.verb)}</span><span>${kbd('Esc')} înapoi</span></div>`;
      }
    } else if (V.ecran === 'proba') {
      const p = q.probe[V.proba] || { st: 'merge' }, def = (caz.probe || {})[V.proba], ap = p.ap ? S.ap.find((d) => d.tip === p.ap) : null, cer = S.cer.find((c) => c.pid === q.id && c.tip === 'aparat');
      h += capul('radacina', 'materii', `<h2 class="mic">${esc(V.proba)}</h2>${p.st === 'gata' && p.util && def && def.rezultat && Raw.tipuri[def.rezultat.tip] ? `<button class="cap-lupa doar-atingere" data-act="mareste" aria-label="Mărește rezultatul">${LUPA}</button>` : ''}`, p.st === 'cer' ? '' : 'data-q');
      if (p.st === 'cer') {
        h += `<div class="card"><p class="mare">Îți trebuie ${esc(ap ? ap.nume : 'aparatul')} la pat.</p><p class="gri">E unul singur pe secție.</p></div>`;
        h += cer ? `<div class="astept"><i class="rot"></i>${cer.luat != null ? numeColeg + ' îl aduce…' : 'I-ai cerut ' + luiColeg + '. Aștepți să răspundă…'}</div>` : `<button class="btn plin" data-act="cere-aparat" data-e>${kbd('E')} Cere-i ${luiColeg} să-l aducă</button>`;
        h += `<button class="btn" data-act="iesi" data-q>${kbd('Q')} Mă duc eu după el</button>`;
      } else if (p.st === 'merge') {
        h += `<div class="card"><p class="mare">Se face proba…</p><div class="bara"><i id="prog"></i></div></div>`;
      } else if (p.util && def && def.rezultat && Raw.tipuri[def.rezultat.tip]) {
        const RT = Raw.tipuri[def.rezultat.tip], sub = (RT.subsol && RT.subsol(def.rezultat)) || ['rezultatul probei', ''];
        if (RT.mare) h += `<div class="card"><p class="mare">Rezultatul e pe ecranul ${areClasa('portret') ? 'de sus' : 'din dreapta'}.</p><p class="gri">Rămâne acolo și cât alegi din liste.</p></div><div class="rec"><span><i class="pct rosu"></i>${esc(sub[0])}</span><em>${esc(sub[1])}</em></div><p class="gri">Rezultat brut. Ce înseamnă, hotărăști tu.</p><button class="btn plin" data-act="radacina" data-e data-q>${kbd('E')} înapoi la materii</button>`;
        else h += `<div class="brut" data-act="mareste"><canvas id="brut" data-tip="${def.rezultat.tip}"></canvas></div><div class="rec"><span><i class="pct rosu"></i>${esc(sub[0])}</span><em>${esc(sub[1])}</em></div><p class="gri">Rezultat brut. Ce înseamnă, hotărăști tu.</p><button class="btn" data-act="radacina" data-e data-q>${kbd('Q')} înapoi la materii</button>`;
      } else if (p.util && def && def.rezultat) {     // un rezultat pe care jocul nu știe încă să-l deseneze: îl spune în cuvinte, tot neutru
        h += `<div class="card"><small>REZULTATUL PROBEI</small><p class="mare">${esc(def.rezultat.desen || 'Rezultatul e gata.')}</p></div><p class="gri">Rezultat brut. Ce înseamnă, hotărăști tu.</p><button class="btn" data-act="radacina" data-e data-q>${kbd('Q')} înapoi la materii</button>`;
      } else {
        h += `<div class="card"><p class="mare">Proba asta nu ți-a arătat nimic nou.</p><p class="gri">Timpul a mers, răbdarea a scăzut puțin.</p></div><button class="btn plin" data-act="radacina" data-e data-q>${kbd('E')} înapoi la materii</button>`;
      }
    } else if (V.ecran === 'reteta') {
      const cer = q.rx ? S.cer.find((c) => c.pid === q.id && c.tip === 'cutie') : null;
      h += capul('radacina', 'materii', `<h2>Rețeta</h2>${cip(q)}`);
      if (!q.rx && V.trimisT) h += `<div class="card"><p class="mare">Rețeta pleacă la farmacie…</p></div>`;        // comanda e pe drum spre gazdă
      else if (!q.rx) h += `<div class="card"><p class="mare">Nu ai nicio rețetă în lucru.</p></div><button class="btn plin" data-act="radacina" data-e data-q>${kbd('E')} înapoi la materii</button>`;
      else {
        h += `<div class="rp"><small>Rp/</small><b>${esc(cap(q.rx.nume))}</b></div><div class="card"><p class="mare">${q.rx.st === 'farm' ? 'Farmacia pregătește cutia.' : q.rx.st === 'gata' ? 'Cutia e pe tejghea, la farmacie.' : 'Cutia e pe drum.'}</p><p class="gri">Pacientul o primește când ajunge cutia la pat.</p></div>`;
        h += cer ? `<div class="astept"><i class="rot"></i>${cer.luat != null ? numeColeg + ' o aduce…' : 'I-ai cerut ' + luiColeg + '. Aștepți să răspundă…'}</div>` : (q.rx.st === 'dus' ? '' : `<button class="btn plin" data-act="cere-cutie" data-e>${kbd('E')} Cere-i ${luiColeg} s-o aducă</button>`);
        h += `<button class="btn" data-act="iesi" data-q>${kbd('Q')} ${cer ? 'Înapoi pe secție' : 'Mă duc eu după ea'}</button>`;
      }
    } else if (LAB[V.ecran]) {
      const D = LAB[V.ecran], L = ctx.liste.liste[D.lista] || [], alt = V.ecran === 'lama' ? V.col : V.nume;
      h += capul(D.pas === 2 ? 'schimba-tesut' : 'iesi', D.pas === 2 ? 'alt țesut' : 'pleci de la microscop', `<h2 class="mic">${D.intreb}</h2><span class="cip plin" style="--col:${CUL_LAB}" id="cate">${L.length} în listă</span>`);
      const obs = `<div class="ob-rand" role="group" aria-label="Obiectivul"><button class="ob ${V.ob === 'mic' ? 'da' : ''}" data-act="ob" data-o="mic" aria-label="Obiectivul mic"><span class="lg">Obiectivul</span> mic</button><button class="ob ${V.ob === 'mare' ? 'da' : ''}" data-act="ob" data-o="mare" aria-label="Obiectivul mare"><span class="lg">Obiectivul</span> mare</button>${kbd('Tab')}</div>`;
      if (alt) { const bun = !!(q.necaz && q.necaz.bun && fold(q.necaz.bun) === fold(alt)); h += `<p class="ales-deja">${bun ? '<i class="bifa mica"></i>' : 'Ai ales:'} <b>${esc(cap(alt))}</b>${bun ? ' <span>e bun</span>' : ''}</p>`; }
      h += L.length > 12 ? `<div class="p-unelte">${obs}${CAUTA}</div>` : obs;
      h += `<div class="lista" id="lista" style="--col:${CUL_LAB}">` + L.map((n) => `<button class="it" data-act="alege" data-n="${esc(n)}" data-f="${esc(fold(n))}"><span>${esc(cap(n))}</span><em class="verb">${kbd('Enter')} alegi</em></button>`).join('') + `<p class="nimic" hidden>Nimic cu numele acesta în listă.</p></div>`;
      h += `<div class="indicii"><span>${kbd('↑')}${kbd('↓')} sus, jos</span><span>${kbd('Enter')} alegi</span><span>${kbd('Esc')} înapoi</span></div>`;
    } else if (V.ecran === 'lama-trimis') {
      h += `<div class="p-sus"><h2>Se verifică…</h2></div><div class="card"><p class="mare">${esc(cap(V.nume || ''))}</p><p>${esc(V.col || '')}</p></div>`;
    } else if (V.ecran === 'fisa' && q.lab) {
      const f = S.fise.find((x) => x.pid === q.id) || { cu: q.cu, pts: q.pts || 0, viteza: 0, prima: 0 }, pp = String(f.cu || '').split(' · '), prim = (g) => { const i = (caz.raport_g || []).indexOf(g); return i >= 0 ? caz.raport[i] : null; };
      h += `<div class="p-sus"><h2>Lama identificată</h2><span class="cip plin" style="--col:${CUL_LAB}">LAMA</span></div>`;
      h += `<div class="p-corp"><div class="fisa"><small>ȚESUTUL SAU ORGANUL</small><b>${esc(cap(pp[0] || ''))}</b><i class="bifa"></i></div><div class="fisa"><small>COLORAȚIA</small><b>${esc(cap(pp[1] || ''))}</b><i class="bifa"></i></div>`;
      const spui = [['OBIECTIVUL MIC', prim('Ob. mic')], ['OBIECTIVUL MARE', prim('Ob. mare')]].filter((x) => x[1]);
      if (spui.length) h += `<div class="card fisa-pac">` + spui.map((x) => `<small>${x[0]}</small><p>${esc(cap(x[1]))}</p>`).join('') + `</div>`;
      h += `<div class="puncte">${STEA}<b>+${f.pts}</b></div><p class="gri centru">${bonusuri(f, false)}</p></div><button class="btn plin" data-act="iesi" data-e data-q>${kbd('E')} înapoi pe secție</button>`;
    } else if (V.ecran === 'gresit' && q.lab) {
      const nz = q.necaz || {}, t = nz.ce === 'organ' ? ['Colorația e bună.', 'Țesutul sau organul nu e acesta.'] : nz.ce === 'colorant' ? ['Țesutul e bun.', 'Colorația nu e aceasta.'] : ['Nici țesutul, nici colorația.', 'Schimbă obiectivul și mai uită-te o dată.'];
      h += `<div class="p-sus"><h2>Nu e asta</h2><span class="cip plin" style="--col:${CUL_LAB}">LAMA</span></div><div class="p-corp"><div class="card rosu"><small>AI SPUS</small><p class="mare">${esc(cap(nz.nume || ''))}</p><p>${t[0]} ${t[1]}</p></div><p class="gri">Lama se usucă mai repede.${nz.bun ? ' Ce ai nimerit rămâne ales.' : ''}</p></div><button class="btn plin" data-act="la-lama" data-e data-q>${kbd('E')} înapoi la microscop</button>`;
    } else if (V.ecran === 'fisa') {
      const f = S.fise.find((x) => x.pid === q.id) || { probe: [], cu: q.cu, pts: q.pts || 0, sec: 0, viteza: 0, prima: 0 };
      const util = f.probe.filter((n) => q.probe[n] && q.probe[n].util);
      h += `<div class="p-sus"><h2>Fișa cazului</h2>${cip(q)}</div>`;
      h += `<div class="p-corp"><div class="fisa"><small>PROBA ALEASĂ</small><b>${esc(util.join(', ') || (f.probe.length ? f.probe.join(', ') : 'fără probă'))}</b>${util.length ? '<i class="bifa"></i>' : ''}</div>`;
      h += `<div class="fisa"><small>${caz.rezolvare.tip === 'medicament' ? 'TRATAMENTUL' : 'CONCLUZIA'}</small><b>${esc(cap(f.cu || ''))}</b><i class="bifa ${f.nota ? 'slab' : ''}"></i></div>`;
      if (f.nota) h += `<div class="card galben"><small>ÎN LP</small><p>${esc(f.nota)}</p>${Abrev.linie(f.nota)}</div>`;
      h += `<div class="fisa timp"><small>TIMP LA PAT</small><b>${Math.floor(f.sec / 60)}:${String(f.sec % 60).padStart(2, '0')}</b></div>`;
      h += `<div class="puncte">${STEA}<b>+${f.pts}</b></div><p class="gri centru">${bonusuri(f, caz.rezolvare.tip === 'medicament')}</p></div>`;
      h += `<button class="btn plin" data-act="iesi" data-e data-q>${kbd('E')} înapoi pe secție</button>`;
    } else if (V.ecran === 'gresit') {
      const nz = q.necaz || {}, concl = nz.tip === 'concluzie';
      // „altfel” = cazul cere celălalt fel de răspuns (o concluzie unde ai dat un medicament sau invers)
      const corp = nz.altfel ? (concl ? '<p>O concluzie nu îl ajută aici: pacientul are nevoie de un medicament.</p>' : '<p>Aici nu ajută un medicament. Uită-te la probă și pune concluzia.</p>')
        : (nz.text ? `<p>${esc(nz.text)}</p>` : '') + (nz.nota ? `<p class="gri">${esc(inLP(nz.nota))}</p>${Abrev.linie(nz.nota)}` : '');
      h += `<div class="p-sus"><h2>${concl ? (nz.altfel ? 'Nu ajunge' : 'Nu e asta') : 'Nu și-a revenit'}</h2>${cip(q)}</div><div class="p-corp"><div class="card rosu"><small>${concl ? 'AI SPUS' : 'I-AI DAT'}</small><p class="mare">${esc(cap(nz.nume || ''))}</p>${corp}</div><p class="gri">Răbdarea a scăzut. ${concl && !nz.altfel ? 'Uită-te din nou la rezultat și alege iar.' : 'Alege din nou.'}</p></div><button class="btn plin" data-act="radacina" data-e data-q>${kbd('E')} înapoi la materii</button>`;
    }
    el.innerHTML = h; V.sel = -1; const ating = areClasa('atingere');
    if (ating && !eLista()) { /* pe ecran atins nimic nu e ales dinainte */ }
    else if (eLista()) { const inp = el.querySelector('#cauta'); if (inp && !ating) inp.focus({ preventScroll: true }); if (el.querySelector('#lista')) filtreaza(''); if (!inp && el.querySelector('#lista') && !ating) marcheaza(0); else if (!el.querySelector('#lista')) { const d = el.querySelector('[data-e]'); if (d && !ating) marcheaza(butoane().indexOf(d)); } }
    else { const d = el.querySelector('[data-e]'); if (d) marcheaza(butoane().indexOf(d)); else if (V.ecran === 'radacina') marcheaza(0); }
    if (V.ecran === 'proba' && q.probe[V.proba] && q.probe[V.proba].st === 'gata' && q.probe[V.proba].util && !vazute[q.id + '|' + V.proba]) { vazute[q.id + '|' + V.proba] = true; Raw.porneste(brutT); }
  }
  // nivelul 1: ce ai de făcut la pat, într-un rând
  function indrumare(q) {
    const pr = Object.values(q.probe);
    if (q.rx) return 'Rețeta e în lucru. Pacientul are nevoie de cutie la pat.';
    if (pr.some((p) => p.st === 'gata' && p.util)) return 'Ai un rezultat. Acum hotărăști: un medicament din <b>Farmacologie</b> sau <b>Concluzia</b>.';
    if (pr.some((p) => p.st === 'merge' || p.st === 'cer')) return 'Aștepți rezultatul probei.';
    return 'Ceri o probă (<b>Fiziologie</b>, <b>Genetică</b>), dai un medicament (<b>Farmacologie</b>) sau pui <b>Concluzia</b>.';
  }
  const butoane = () => Array.from(el.querySelectorAll(eLista() && el.querySelector('#lista') ? '.it:not([hidden])' : '.rand:not([disabled]), .btn:not(.doar-atingere)'));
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
    if (V.lab) {
      if (V.ecran === 'lama') { V.nume = b.dataset.n; if (V.col) trimiteLama(); else V.ecran = 'lama-col'; } else { V.col = b.dataset.n; trimiteLama(); }
      cheie = ''; return;
    }
    const m = materie(V.materie), nume = b.dataset.n;
    if (m.fel === 'proba') { trimite({ t: 'proba', nume }); V.ecran = 'proba'; V.proba = nume; }
    else if (m.fel === 'medicament') { trimite({ t: 'rx', nume }); V.ecran = 'reteta'; V.trimisT = brutT; }
    else if (m.fel === 'concluzie') trimite({ t: 'concl', nume });
    cheie = '';
  }
  function trimiteLama() { trimite({ t: 'lama', nume: V.nume, col: V.col }); V.ecran = 'lama-trimis'; V.trimisT = brutT; }
  function schimbaOb(o) { const n = o || (V.ob === 'mic' ? 'mare' : 'mic'); if (n === V.ob) return; V.ob = n; V.obT = brutT; el.querySelectorAll('.ob').forEach((b) => b.classList.toggle('da', b.dataset.o === n)); cheie = cheieDe(ultimS, pac(ultimS)); }
  function fa(act, d, b) {
    if (act === 'ob') { schimbaOb(d.o); if (b && b.blur) b.blur(); return; }
    if (act === 'mareste') { mareste(V.proba); return; }
    if (V.lab && act === 'radacina') act = V.ecran === 'lama-col' ? 'schimba-tesut' : 'iesi';
    if (act === 'schimba-tesut') { V.nume = null; V.ecran = 'lama'; }
    else if (act === 'la-lama') dupaGreseala(pac(ultimS) || {});
    else if (act === 'materie') { V.ecran = 'lista'; V.materie = d.k; }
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
    if (!deschis || !V) return false; if (Lupa.deschis) return Lupa.tasta(e);
    const k = e.key, kk = k.toLowerCase();
    if (V.lab && k === 'Tab') { schimbaOb(); e.preventDefault(); return true; }
    if (eLista() && el.querySelector('#cauta')) {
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
    else if (V.ecran === 'lama-col' && (kk === 'q' || k === 'Escape')) fa('schimba-tesut', {});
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
    if (V.trimisT && (q.rx || T - V.trimisT > 2.5)) { V.trimisT = 0; if (V.ecran === 'lama-trimis') V.ecran = 'lama-col'; }        // rețeta a ajuns (sau n-a fost primită)
    const k = cheieDe(S, q); if (k !== cheie) { cheie = k; randeaza(S, q); }
    const pg = el.querySelector('#prog'); if (pg && q.probe[V.proba]) { const p = q.probe[V.proba]; pg.style.width = Math.round(100 * (1 - p.ramas / p.total)) + '%'; }
    const cv = el.querySelector('#brut');
    if (cv) {
      const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (w > 10 && h > 10) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const def = (ctx.cazuri[q.caz].probe || {})[V.proba]; Raw.tipuri[cv.dataset.tip].deseneaza(cv.getContext('2d'), w, h, T, def && def.rezultat); }
    }
  }
  function eveniment(e, S, T) {
    if (e.t === 'lama-noua' && S) { const q = S.pac.find((x) => x.id === e.pid); if (q) preincarca(q.caz); }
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
  // replica de jos: litera e cea mai mare cu care textul încape; pe telefon, caseta e mai înaltă și litera mai mare
  function dialog(g, tag, tagCol, text, T) {
    const mic = areClasa('compact'), x = 800, w = 1080, y = mic ? 772 : 846, h = mic ? 268 : 194, loc = h - 56;
    if (dlg.text !== text) dlg = { text, t0: T }; if (!dlg.L || dlg.mic !== mic) { let sz = mic ? 50 : 38, L; for (;; sz -= 1) { L = wrapLines(g, text, w - 100, { size: sz, w: 600 }); if (L.length * sz * 1.3 <= loc || sz <= 22) break; } dlg.L = L; dlg.sz = sz; dlg.mic = mic; }
    const { L, sz } = dlg, lh = Math.min(sz + 16, loc / L.length), y0 = y + 34 + (loc - lh * L.length) / 2 + lh / 2 + sz * 0.36, n = Math.floor((T - dlg.t0) * 55);
    paint(g, RR(x, y, w, h, 28), '#0D0D0D', null, null, 5);
    pill(g, x + 34, y, tag, { al: 'left', size: mic ? 30 : 24, w: 800, fill: tagCol, c: '#000', ow: 4, ls: 2, h: mic ? 52 : 44 });
    let ramas = n; L.forEach((l, i) => { if (ramas <= 0) return; TX(g, l.slice(0, ramas), x + 46, y0 + i * lh, { size: sz, w: 600 }); ramas -= l.length + 1; });
    if (n > text.length && Math.sin(T * 5) > -0.3) paint(g, POLY([[x + w - 50, y + h - 40], [x + w - 24, y + h - 40], [x + w - 37, y + h - 22]]), C.alb, null, null, 0);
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
    person(g, { x: x + 40, y: y + 134, kind: 'doc', col: O.col, skin: ch.skin, hair: ch.hair, hs: ch.hs, fh: ch.fh, ochi: ch.ochi, sc: 0.82, t: 0 }); g.restore();
    paint(g, CIRC(x + 40, y + 38, 30), null, null, null, 4, '#000');
    icoMic(g, x + 92, y + 38, 0.62, '#000'); TX(g, text, x + 112, y + 48, { size: 26, w: 700, c: '#000' });
    g.restore();
  }
  /* ---------- rezultatul rămâne la vedere cât alegi din liste ---------- */
  const rezultate = (q, caz) => Object.keys(q.probe).filter((n) => { const d = (caz.probe || {})[n]; return q.probe[n].st === 'gata' && q.probe[n].util && d && d.rezultat && Raw.tipuri[d.rezultat.tip]; });
  const eMare = (d) => !!(d && d.rezultat && Raw.tipuri[d.rezultat.tip] && Raw.tipuri[d.rezultat.tip].mare);
  // desenul brut pe un ecran din scenă; când sunt mai multe rezultate, trec pe rând
  function peEcran(g, caz, nume, T, x, y, w, h, o = {}) {
    const rz = caz.probe[nume].rezultat, k = o.k || 1.7, cw = Math.round(w * k), ch = Math.round(h * k), c = nume + '|' + V.pid;
    if (!mon) mon = document.createElement('canvas'); if (mon.width !== cw || mon.height !== ch) { mon.width = cw; mon.height = ch; monC = ''; }
    if (monC !== c || monN++ % 2 === 0) { monC = c; Raw.tipuri[rz.tip].deseneaza(mon.getContext('2d'), cw, ch, T, rz); }
    paint(g, RR(x - 14, y - 14, w + 28, h + 28, 22), o.cadru || '#1b1b1b', null, null, 6);
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 12); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(mon, x, y, w, h); g.restore(); paint(g, RR(x, y, w, h, 12), null, null, null, 4, '#000');
    const [ex, ey] = o.la || [x + 16, y + h + 14]; pill(g, ex, ey, nume, { al: 'left', size: o.eticheta || 20, w: 800, f: FT, fill: '#111', c: C.alb, ow: 3.5, h: (o.eticheta || 20) + 16, padX: 14 });
    if (o.cate > 1) for (let i = 0; i < o.cate; i++) paint(g, CIRC(x + w - 24 - (o.cate - 1 - i) * 22, y + h + 14, 6), i === o.i ? C.alb : '#111', null, null, 3);
  }
  // cum arată un pacient adus de urgență, după semnele lui
  const stareUrg = (caz) => { const s = fold((caz.semne || []).join(' ') + ' ' + (caz.context || '')); return /inconstient|coma|sedare|somnolent|deprimare|suxametoniu/.test(s) ? 'stins' : /convulsi|criz/.test(s) ? 'tremura' : 'treaz'; };

  /* ---------- laboratorul: poza reală a lamei, prin ocular ---------- */
  function scenaLab(g, S, T, q, caz, P) {
    const cx = 1168, cy = 476, r = 296, poze = caz.lama.poze, p = poze.find((x) => x.ob === V.ob) || poze[0], im = foto(p.src), mod = V.ecran === 'fisa' ? 'bine' : V.ecran === 'gresit' ? 'rau' : 'vorba';
    for (let i = 0; i < 9; i++) line(g, 796, 190 + i * 78, 1920, 190 + i * 78, '#141414', 3);
    // masa, tubul și ocularul
    paint(g, RR(780, 806, 1180, 90, 20), '#232323', '#141414', [780, 806, 1180, 90], 6);
    paint(g, CIRC(cx, cy, r + 40), '#26262b', '#121216', [cx - r - 40, cy - r - 40, 2 * r + 80, 2 * r + 80], 7); paint(g, CIRC(cx, cy, r + 16), '#08080a', null, null, 5, '#5E5E5E');
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); g.fillStyle = '#F4ECF1'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    if (im.complete && im.naturalWidth && !im.rau) {
      const z = 1 + 0.28 * (1 - outCubic(seg(T - V.obT, 0, 0.35))), [sx, sy, sw, sh] = taietura(p, im), k = Math.max(2 * r / sw, 2 * r / sh) * 1.1 * z, w = sw * k, h = sh * k, mx = w / 2 - r, my = h / 2 - r;
      const m = V.pan && T - V.pan.t < 3 ? { x: clamp((cx - V.pan.x) / r, -1, 1), y: clamp((cy - V.pan.y) / r, -1, 1) } : { x: Math.sin(T * 0.33), y: Math.sin(T * 0.21 + 1) }, d = clamp(1 - Math.pow(0.02, 1 / 60)); V.px = V.px == null ? 0 : V.px + (m.x - V.px) * d; V.py = V.py == null ? 0 : V.py + (m.y - V.py) * d;
      g.imageSmoothingQuality = 'high'; g.drawImage(im, sx, sy, sw, sh, cx - w / 2 + V.px * mx, cy - h / 2 + V.py * my, w, h); if (mod === 'vorba') locMare = { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r };
    } else { TX(g, im.rau ? 'Poza nu s-a încărcat. Mai încearcă o dată.' : 'se pune la punct…', cx, cy + 10, { size: 30, w: 700, al: 'center', c: '#3b1023' }); }
    const gr = g.createRadialGradient(cx, cy, r * 0.7, cx, cy, r); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = gr; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); g.restore();
    paint(g, CIRC(cx, cy, r), null, null, null, 6, '#000');
    pill(g, cx, areClasa('compact') ? cy - r + 4 : cy + r + 8, V.ob === 'mare' ? 'Obiectivul mare' : 'Obiectivul mic', { size: 26, w: 800, f: FT, fill: CUL_LAB, c: '#000', ow: 5, h: 46 });
    // tu, lângă microscop
    const clip = (T % 4.3) < 0.13, dm = mod === 'bine' ? { mouth: 'grin', eyes: 'happy', hold: 'thumb', side: -1 } : mod === 'rau' ? { mouth: 'sad', brow: -0.6, eyes: clip ? 'closed' : 'open' } : { mouth: 'neutral', brow: 0.4, eyes: clip ? 'closed' : 'open' };
    bust(g, { look: Look.bust(P.chip), kind: 'doc', col: P.col, x: 1712, y: 560 + Math.sin(T * 1.3) * 3, turn: -0.7, gaze: -1, t: T, ...dm });
    pill(g, 1712, 372, Ward.nume(P, eu), { size: 24, w: 800, f: FT, fill: P.col, c: '#000', ow: 4, padX: 16, h: 38, ls: 0.5 });
    if (mod === 'bine') { const a = (T - dlg.t0) % 2.4, k = outBack(seg(T - dlg.t0, 0.05, 0.4)); sparkles(g, cx, cy, a, 14, 400, C.verde, 0.9); g.save(); g.translate(cx, cy); g.rotate(-0.12); g.scale(k, k); paint(g, RR(-290, -58, 580, 116, 24), '#000', null, null, 9, C.verde); TX(g, 'IDENTIFICATĂ', 0, 25, { size: 70, w: 800, f: FT, al: 'center', c: C.verde, ls: 2 }); g.restore(); }
    const sec = Math.max(0, Math.ceil(q.rab * q.rabS)); if (mod === 'vorba') { ring(g, 868, 226, 44, q.rab, q.rab < 0.25 ? C.rosu : CUL_LAB, 9, '#3b1023'); TX(g, String(sec), 868, 239, { size: 36, w: 800, f: FT, al: 'center', c: q.rab < 0.25 ? C.rosu : C.alb }); }
    dialog(g, 'LABORATORUL', CUL_LAB, mod === 'bine' ? 'Lama pleacă cu eticheta bună.' : mod === 'rau' ? 'Eticheta nu se potrivește. Mai uită-te o dată.' : 'Lamă fără etichetă. Ce țesut sau organ e și ce colorație are?', T);
  }

  function scena(g, S, T, o = {}) {
    const P = S.juc[eu], q = pac(S); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); locMare = null;
    if (!q || !P) return;
    const portret = document.body.classList.contains('portret');       // tabletă în picioare: panoul e dedesubt, scena se centrează
    const caz = ctx.cazuri[q.caz], lk = Ward.lookPac(q, caz), pr = V.ecran === 'proba' ? q.probe[V.proba] : null, def = V.ecran === 'proba' ? (caz.probe || {})[V.proba] : null;
    const concl = caz.rezolvare.tip === 'concluzie', rz = (def && def.rezultat) || {}, on = Sim.curentOn(S), urg = caz.fel === 'urgenta', cum = urg ? stareUrg(caz) : '';
    const brut = !!(pr && pr.st === 'gata' && pr.util && def), apT = pr && (pr.st === 'merge' || pr.st === 'gata') && /^(eeg|emg|audiometru)$/.test(pr.ap || '') ? pr.ap : null, criza = brut && rz.tip === 'eeg' && (!rz.model || /varf/.test(rz.model)) && Raw.criza(T);
    const mod = V.ecran === 'fisa' ? 'bine' : V.ecran === 'gresit' ? 'rau' : 'vorba';
    const RZ = mod === 'vorba' ? rezultate(q, caz) : [], cuEcran = RZ.length && (V.ecran === 'lista' || V.ecran === 'radacina' || V.ecran === 'reteta'), iR = RZ.length ? Math.floor(T / 5) % RZ.length : 0;
    const mare = brut && eMare(def) ? V.proba : cuEcran && RZ.some((n) => eMare(caz.probe[n])) ? RZ[iR] : null, alege = !!cuEcran && !mare && (V.ecran === 'lista' || areClasa('compact'));
    g.save(); if (portret) g.translate(-398, 0);
    if (q.lab) scenaLab(g, S, T, q, caz, P);
    else {
      perdea(g); patMare(g);
      const Pp = urg && mod !== 'bine' ? { x: 1712, y: 622 + Math.sin(T * (q.rab < 0.35 ? 5 : 2.4)) * 3 } : { x: 1612, y: 520 + Math.sin(T * 1.5) * 3 }, D = { x: 1010, y: (alege ? 668 : 480) + Math.sin(T * 1.3 + 1) * 3 }, clip = (T % 4.3) < 0.13;
      if (cum === 'tremura' && mod !== 'bine') Pp.x += Math.sin(T * 47) * 5;
      if (apT) { g.save(); g.translate(1318, 852); g.scale(2.05, 2.05); cart(g, 0, 0, T, { tip: apT, on, stins: !on, spike: criza }); g.restore(); }
      const vorbeste = mod === 'vorba' && !brut && T - dlg.t0 < Math.min(3, dlg.text.length / 55) && Math.sin(T * 15) > -0.2;
      const pm = mod === 'bine' ? { eyes: 'happy', mouth: 'grin' } : urg ? (cum === 'stins' ? { eyes: 'closed', mouth: 'o', brow: 0.4 } : cum === 'tremura' ? { eyes: 'stare', mouth: 'o', brow: 1 } : { eyes: 'open', mouth: 'o', brow: 1, gaze: Math.sin(T * 3) }) : mod === 'rau' ? { eyes: clip ? 'closed' : 'open', mouth: 'sad', brow: 0.8 }
        : criza ? { eyes: 'stare', mouth: 'o' } : { eyes: clip ? 'closed' : 'open', brow: 1, mouth: vorbeste && caz.pacient.replica ? 'talk' : 'neutral', gaze: -1 };
      const dm = mod === 'bine' ? { mouth: 'grin', eyes: 'happy' } : mod === 'rau' ? { mouth: 'sad', brow: -0.6 } : urg ? { mouth: 'o', brow: 0.7 } : brut ? { mouth: 'neutral', brow: -0.3 } : { mouth: 'smile' };
      g.save(); g.beginPath(); g.rect(-60, 0, 2100, 900); g.clip();
      bust(g, { look: Look.bust(P.chip), kind: 'doc', col: P.col, x: D.x, y: D.y, turn: 0.7, gaze: 1, hold: 'tablet', t: T, ...dm }); g.restore();
      const lp = { look: { skin: lk.skin, hair: lk.hair, brow: mix(lk.hair, '#000000', 0.35), browW: 7, wx: 0.97, par: Look.dinMic(lk.hs), fh: '' }, kind: 'pat', col: lk.col, eeg: apT === 'eeg', casti: apT === 'audiometru', bebe: lk.bebe, t: T, ...pm };
      if (urg && mod !== 'bine') {       // adus pe targă: stă întins, cu capul pe pernă și pătura peste el
        g.save(); g.translate(Pp.x, Pp.y); g.rotate(1.16); bust(g, { ...lp, x: 0, y: 0, s: 0.94, turn: 0 }); g.restore();
        paint(g, RR(1360, 640 + (Pp.y - 622) * 0.8, 214, 260, 40), '#0C4A63', '#083446', [1360, 640, 214, 260], 6); paint(g, RR(1536, 634 + (Pp.y - 622) * 0.8, 44, 262, 22), '#9EC6D6', null, null, 5);
        const sec = Math.max(0, Math.ceil(q.rab * q.rabS)), rosu = q.rab < 0.35, pu = rosu ? 0.5 + 0.5 * Math.sin(T * 11) : 0;
        icoSiren(g, 1240, 262, 1.5, T); if (q.crono) { ring(g, 1390, 260, 58, q.rab, rosu ? C.rosu : q.rab < 0.6 ? C.galben : C.alb, 13, '#3a1212'); TX(g, String(sec), 1390, 279, { size: 54 + pu * 8, w: 800, f: FT, al: 'center', c: rosu ? C.rosu : C.alb }); }
      } else bust(g, { ...lp, x: Pp.x, y: Pp.y, turn: -0.7 });
      if (apT && !mare) {
        const mxr = 1318 + 46 * 2.05, myr = 852 - 112 * 2.05, fire = apT === 'eeg' ? [[-60, -110, C.albastru], [0, -128, C.galben], [60, -110, C.verde]] : apT === 'emg' ? [[-126, 214, C.albastru], [-122, 268, C.verde]] : [[-116, 8, C.gri]];
        fire.forEach(([ax, ay, c], i) => {
          g.save(); g.lineCap = 'round'; g.beginPath(); g.moveTo(mxr, myr + (i - 1) * 16); if (apT === 'eeg') g.bezierCurveTo(mxr + 90, myr - 210 - i * 26, Pp.x + ax - 50, Pp.y + ay - 150, Pp.x + ax, Pp.y + ay); else g.bezierCurveTo(mxr + 60, myr - 30, Pp.x + ax - 70, Pp.y + ay - 40, Pp.x + ax, Pp.y + ay);
          g.strokeStyle = C.inl; g.lineWidth = 11; g.stroke(); g.strokeStyle = c; g.lineWidth = 6; g.stroke(); g.restore();
          if (apT !== 'audiometru') paint(g, CIRC(Pp.x + ax, Pp.y + ay, 12), '#FFFFFF', null, null, 5, C.inl);
        });
      }
      if (mare) {                          // cariotip, FISH, arbore: pe negatoscop, cât toată scena
        g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(780, 140, 1160, 720); locMare = { x: 820, y: 322, w: 1060, h: areClasa('compact') ? 440 : 500, nume: mare }; peEcran(g, caz, mare, T, 820, 322, 1060, locMare.h, { k: 1.3, cadru: '#3a3a3a', eticheta: 24, cate: brut ? 0 : RZ.length, i: iR, la: [974, 262] });
        g.save(); g.beginPath(); g.arc(884, 226, 66, 0, 7); g.clip(); g.fillStyle = mix(lk.col, '#000000', 0.55); g.fillRect(800, 150, 170, 160); bust(g, { ...lp, x: 884, y: 244, s: 0.5, turn: 0.4, gaze: 0.6, t: T }); g.restore(); paint(g, CIRC(884, 226, 66), null, null, null, 6);
      } else {
        pill(g, D.x, D.y - 204, Ward.nume(P, eu), { size: 26, w: 800, f: FT, fill: P.col, c: '#000', ow: 4, padX: 16, h: 40, ls: 0.5 });
        if (cuEcran) { if (alege || areClasa('compact')) { locMare = { x: 832, y: 170, w: 590, h: 339, nume: RZ[iR] }; peEcran(g, caz, RZ[iR], T, 832, 170, 590, 339, { cate: RZ.length, i: iR, k: 1.5 }); } else { locMare = { x: 1146, y: 172, w: 344, h: 198, nume: RZ[iR] }; peEcran(g, caz, RZ[iR], T, 1146, 172, 344, 198, { cate: RZ.length, i: iR, k: 2, eticheta: 17 }); } }
      }
      if (mod === 'bine') {
        const a = (T - dlg.t0) % 2.4; sparkles(g, Pp.x, Pp.y - 10, a, 12, 250, C.verde, 0.9); sparkles(g, Pp.x + 20, Pp.y + 30, a - 0.15, 9, 330, C.galben, 0.9);
        const k = outBack(seg(T - dlg.t0, 0.05, 0.4)); g.save(); g.translate(1316, 392); g.rotate(-0.1); g.scale(k, k); paint(g, RR(-170, -58, 340, 116, 22), '#000', null, null, 9, C.verde); TX(g, concl ? 'LĂMURIT' : 'TRATAT', 0, concl ? 24 : 30, { size: concl ? 64 : 84, w: 800, f: FT, al: 'center', c: C.verde, ls: 3 }); g.restore();
      }
      // replica de jos
      const semne = (caz.semne || []).join(' · ');
      if (mod === 'bine') dialog(g, 'PACIENTUL', lk.col, concl ? (lk.bebe ? '„Acum știu ce are. Mulțumesc!”' : /arbore|valori/.test(Object.values(caz.probe || {}).map((p) => (p.rezultat || {}).tip).join()) ? '„Acum am înțeles. Mulțumesc!”' : '„Acum știu ce am. Mulțumesc!”') : '„Mă simt bine. Mulțumesc!”', T);
      else if (mod === 'rau') dialog(g, 'CE VEZI', C.alb, (q.necaz && q.necaz.text) || (q.necaz && q.necaz.tip === 'concluzie' ? 'Pacientul încă așteaptă un răspuns.' : 'Nu s-a schimbat nimic.'), T);
      else if (brut && def.ce_vezi_la_pat) dialog(g, 'CE VEZI', C.alb, def.ce_vezi_la_pat, T);
      else if (caz.pacient.replica) dialog(g, 'PACIENTUL', lk.col, '„' + caz.pacient.replica + '”', T);
      else dialog(g, 'CE VEZI', C.alb, semne || caz.context || '…', T);
    }
    g.restore(); if (locMare && portret) locMare.x -= 398; punButonul();
    fereastra(g, S, T);
    const O = coleg(S); if (O && O.zice) { const age = S.t - O.zice.t; if (age >= 0 && age < 3) { g.save(); g.globalAlpha = clamp((3 - age) / 0.25); radio(g, 1496, 170 + (portret ? 0 : 50 * Math.min(2, S.cer.length)), O, O.zice.text, age); g.restore(); } }
    Ward.hud(g, S, ctx, T, Object.assign({}, o, { eu, xCereri: portret ? 40 : 812 }));
  }

  return { init, sync, tasta, eveniment, scena, inchide, get deschis() { return deschis; }, get eu() { return eu; }, set eu(v) { eu = v | 0; } };
})();
