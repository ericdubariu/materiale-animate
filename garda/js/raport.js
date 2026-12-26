'use strict';
/* „Gardă în haos” · RAPORTUL DE GARDĂ, după tură: spui un caz cu voce tare și se bifează noțiunile din material (spus / nespus).
   Singur: spui, apoi bifezi tu. În doi: unul spune, celălalt are noțiunile în față și le bifează pe loc; apoi se schimbă.
   Întâi vin cazurile greșite sau pierdute. Noțiunile nespuse duc la nivelul din material unde se învață.
   Starea (R) o ține un singur dispozitiv (cel care joacă singur sau gazda); oaspetele trimite comenzi și primește starea.
     R = { fel, doi, i, faza: 'spune' | 'bifeaza' | 'arata' | 'gata', L: [{ c: id caz, ok, g: greșeli, v: cine spune, b: [0/1], f: încheiat }], rest: [...] } */
const Raport = (() => {
  let el, M, cazuri, o = null, R = null, deschis = false, cheie = '', sel = 0, T = 0, T0 = 0;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const rosu = (s) => esc(cap(s)).replace(/!!(.+?)!!/g, '<b class="ro">$1</b>'), curat = (s) => String(s).replace(/!!/g, '');
  const kbd = (k) => `<kbd>${k}</kbd>`, PCT = (c) => (c.rezolvare.tip === 'lama' ? 10 : 20), cate = (n, unu, multe) => (n === 1 ? '1 ' + unu : n + ((n % 100 >= 20 || (n % 100 === 0 && n > 0)) ? ' de ' : ' ') + multe);

  function init(x) { el = x.el; M = x.materie; cazuri = x.cazuri; el.addEventListener('click', (e) => { if (e.target.closest('[data-brut]')) return mareste(); const b = e.target.closest('[data-r]'); if (!b || b.disabled) return; e.preventDefault(); apas(b.dataset.r, b.dataset.j); }); }

  /* ---------- starea ---------- */
  // cazurile turei, o dată fiecare: întâi cele pierdute sau greșite, apoi cele care n-au mai fost spuse
  function dinTura(S, album) {
    const v = {}; S.fise.forEach((f) => { const c = cazuri[f.caz]; if (!c || !(c.raport || []).length) return; const x = v[f.caz] || (v[f.caz] = { c: f.caz, ok: 0, g: 0, de: f.de == null ? null : f.de }); if (f.ok) x.ok = 1; x.g += f.gres || 0; });
    const nota = (x) => (x.ok ? 0 : 100) + Math.min(5, x.g) * 10 + ((album[x.c] || {}).s ? 0 : 3) + Math.random();
    return Object.values(v).map((x) => [nota(x), x]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  }
  // unele poze din deck-uri au margini albe: browserele care știu object-view-box nu le mai arată
  const taiat = (p) => { const t = p.taie; return t ? ` style="object-view-box:inset(${[t[1], 1 - t[2], 1 - t[3], t[0]].map((x) => (x * 100).toFixed(1) + '%').join(' ')})"` : ''; };
  const areCazuri = (S) => !!S && S.fise.some((f) => cazuri[f.caz] && (cazuri[f.caz].raport || []).length);
  function porneste(x) {                    // x = { S, album, doi, eu, nume(pid), col(pid), trimite(stare), peFinal(rezultat) }
    o = x; const T_ = dinTura(x.S, x.album || {}), L = [], rest = [], max = x.doi ? 4 : 3; let lame = 0; const altele = T_.some((y) => cazuri[y.c].rezolvare.tip !== 'lama');
    T_.forEach((y) => { const lm = cazuri[y.c].rezolvare.tip === 'lama'; if (L.length < max && !(lm && altele && lame)) { L.push(y); if (lm) lame++; } else rest.push(y); });
    const intai = x.doi && L[0] && L[0].g && L[0].de === 1 ? 1 : 0;             // începe cel care a greșit primul caz
    R = { doi: !!x.doi, i: 0, faza: 'spune', L: L.map((y, i) => intrare(y, x.doi ? (i + intai) % 2 : 0)), rest };
    if (R.doi) R.faza = 'bifeaza'; if (!R.L.length) return false; arata(); anunta(); return true;
  }
  const intrare = (y, v) => ({ c: y.c, ok: y.ok, g: y.g, v, b: cazuri[y.c].raport.map(() => 0), f: 0 });
  // oaspetele: primește starea de la gazdă
  function primeste(st, x) { o = x; const nou = !deschis; R = st; if (R.faza === 'gata') { inchide(); o.peFinal(rezultat()); return; } if (nou) arata(); else randeaza(); }
  function anunta() { if (o && o.trimite) o.trimite(R); }
  // comenzile, numai pe dispozitivul care ține starea; pid = cine a apăsat
  function fa(a, j, pid) {
    if (!R || R.faza === 'gata') return; const x = R.L[R.i];
    if (a === 'spus' && !R.doi && R.faza === 'spune') R.faza = 'bifeaza';
    else if (a === 'bifa' && R.faza === 'bifeaza' && x.b[j] != null && (!R.doi || pid !== x.v)) x.b[j] = x.b[j] ? 0 : 1;
    else if (a === 'gata' && R.faza === 'bifeaza' && (!R.doi || pid !== x.v)) { x.f = 1; if (R.doi) R.faza = 'arata'; else urmator(); }
    else if (a === 'urmator' && R.faza === 'arata') urmator();
    else if (a === 'sari' && R.faza !== 'arata') { x.b = x.b.map(() => 0); urmator(); }
    else if (a === 'ajunge') { if (R.faza === 'bifeaza' && x.b.some(Boolean)) x.f = 1; R.faza = 'gata'; }
    else return;
    anunta(); if (R.faza === 'gata') { inchide(); o.peFinal(rezultat()); } else randeaza();
  }
  function urmator() { if (R.i + 1 < R.L.length) { R.i++; R.faza = R.doi ? 'bifeaza' : 'spune'; } else R.faza = 'gata'; }
  // încă un caz, după ce raportul s-a încheiat (dacă au mai rămas din tură)
  function inca() { if (!R || !R.rest.length) return false; const y = R.rest.shift(), v = R.doi ? 1 - R.L[R.L.length - 1].v : 0; R.L.push(intrare(y, v)); R.i = R.L.length - 1; R.faza = R.doi ? 'bifeaza' : 'spune'; arata(); anunta(); return true; }
  function rezultat() {
    const r = { pct: 0, spuse: 0, total: 0, cazuri: 0, nespuse: [], rest: R.rest.length, spusePe: {} };
    R.L.forEach((x) => { if (!x.f) return; const c = cazuri[x.c], n = x.b.filter(Boolean).length; r.cazuri++; r.spuse += n; r.total += x.b.length; r.pct += n * PCT(c); r.spusePe[x.c] = n; x.b.forEach((b, j) => { if (!b) r.nespuse.push({ c: x.c, j }); }); });
    return r;
  }
  function apas(a, j) {
    if (a === 'bifa') { sel = +j; if (typeof Sfx !== 'undefined') Sfx.cant(R.L[R.i].b[j] ? 'sters' : 'bifa'); } else if (typeof Sfx !== 'undefined') Sfx.cant('clic');
    if (o.comanda) { o.comanda({ a, j: j == null ? null : +j }); if (a === 'bifa') { const x = R.L[R.i]; x.b[j] = x.b[j] ? 0 : 1; randeaza(); } } else fa(a, j == null ? null : +j, o.eu);
  }

  /* ---------- unde se învață: nivelurile din material ale unui caz ---------- */
  function legaturi(c) {
    const out = []; Object.keys(c.niv || {}).forEach((d) => { for (const m of M.materii) { const l = m.lp.find((x) => x.id === d); if (!l) continue; (c.niv[d] || []).forEach((id) => { const n = l.niveluri.find((x) => x.id === id); if (n) out.push({ materie: m.nume, lp: l.scurt, titlu: n.titlu, url: M.site + l.path + (n.link || '') }); }); } });
    return out;
  }
  const raspuns = (c) => (c.rezolvare.tip === 'lama' ? c.rezolvare.corect[0] + ' · ' + c.rezolvare.colorant[0] : c.rezolvare.corect.join(' sau '));

  /* ---------- ecranul ---------- */
  const DE_SPUS = {
    lama: ['Țesutul sau organul și colorația', 'Ce se vede la obiectivul mic', 'Ce se vede la obiectivul mare', 'Cu ce lamă o compari: ce au la fel, ce au diferit'],
    concluzie: ['Ce probă arată asta', 'Ce ai văzut pe ea', 'Ce înseamnă și de ce'], medicament: ['Ce are pacientul', 'Ce îi dai', 'De ce, după mecanism'],
  };
  function stanga(c, x) {
    let h = `<div class="ra-st">`; const lm = c.rezolvare.tip === 'lama', pr = Object.keys(c.probe || {}).find((n) => c.probe[n].rezultat && Raw.tipuri[c.probe[n].rezultat.tip]);
    if (lm) h += `<div class="ra-poze">${c.lama.poze.map((p) => `<figure data-mare="../../materiale-m2/${esc(p.src)}" data-nume="${p.ob === 'mic' ? 'Obiectivul mic' : 'Obiectivul mare'}"><img src="../../materiale-m2/${esc(p.src)}" alt=""${taiat(p)}><figcaption>${p.ob === 'mic' ? 'obiectivul mic' : 'obiectivul mare'}</figcaption></figure>`).join('')}</div>`;
    else {
      const spus = c.pacient.replica ? '„' + c.pacient.replica + '”' : '', sm = (c.semne || []).join(' · ');
      h += `<div class="ra-pac"><canvas id="ra-om" width="240" height="240"></canvas><div>${c.context ? `<p class="gri">${esc(c.context)}</p>` : ''}${spus ? `<p>${esc(spus)}</p>` : ''}${sm ? `<p>${esc(cap(sm))}</p>` : ''}</div></div>`;
      if (pr) h += `<div class="ra-brut"><canvas id="ra-brut" data-brut></canvas><small>${esc(pr)}</small></div>`;
    }
    return h + `<div class="ra-rasp ${x.ok ? '' : 'rau'}"><small>${x.ok ? (x.g ? (R.doi ? 'AȚI AJUNS LA' : 'AI AJUNS LA') : (R.doi ? 'AȚI HOTĂRÂT BINE' : 'AI HOTĂRÂT BINE')) : lm ? 'A RĂMAS NEIDENTIFICATĂ. ERA' : 'A PLECAT NETRATAT. ERA'}</small><b>${esc(cap(raspuns(c)))}</b></div></div>`;
  }
  function randeaza() {
    if (!deschis || !R) return; const x = R.L[R.i], c = cazuri[x.c], eu = o.eu, vorbesc = !R.doi || x.v === eu, bifez = R.faza === 'bifeaza' && (!R.doi || x.v !== eu), n = x.b.filter(Boolean).length, lm = c.rezolvare.tip === 'lama';
    const kN = [R.i, R.faza, bifez].join('|'), nou = kN !== cheie, dr = el.querySelector('.ra-dr'), sus = !nou && dr ? dr.scrollTop : 0; cheie = kN; if (nou) sel = 0;
    const cine = R.doi ? `<span class="ra-cine" style="--col:${o.col(x.v)}">${vorbesc ? 'Tu spui' : 'Spune ' + esc(o.nume(x.v))}</span>` : '';
    let h = `<div class="ra-cutie" role="dialog" aria-label="Raportul de gardă"><div class="ra-sus"><h1>Raportul de gardă</h1>${cine}<span class="cip">cazul ${R.i + 1} din ${R.L.length}</span></div><div class="ra-corp">${stanga(c, x)}<div class="ra-dr">`;
    if (R.faza === 'spune' || (R.faza === 'bifeaza' && !bifez)) {
      h += `<h2>${vorbesc ? 'Spune cazul cu voce tare' : 'Ascultă'}</h2><ol class="ra-ce">${DE_SPUS[c.rezolvare.tip].map((t) => `<li>${t}</li>`).join('')}</ol>`;
      h += R.doi ? `<p class="gri">${esc(o.nume(1 - x.v))} are noțiunile în față și le bifează pe măsură ce le spui.</p><div class="ra-buline">${x.b.map((b) => `<i class="${b ? 'da' : ''}"></i>`).join('')}</div>` : `<p class="gri">Apoi vezi noțiunile și le bifezi pe cele spuse.</p>`;
    } else {
      const ar = R.faza === 'arata'; let gr = null;
      h += `<h2>${ar ? n + ' din ' + x.b.length + ' spuse' : R.doi ? 'Bifează ce auzi' : 'Ce ai spus?'}</h2><div class="ra-lista">`;
      c.raport.forEach((t, j) => {
        const g = (c.raport_g || [])[j]; if (g && g !== gr) { gr = g; h += `<small class="ra-gr">${esc({ 'Ob. mic': 'OBIECTIVUL MIC', 'Ob. mare': 'OBIECTIVUL MARE', DD: 'CU CE LAMĂ SE COMPARĂ' }[g] || g.toUpperCase())}</small>`; }
        h += ar ? `<div class="ra-n ${x.b[j] ? 'da' : 'nu'}"><i></i><span>${rosu(t)}</span></div>` : `<button class="ra-n ${x.b[j] ? 'da' : ''} ${j === sel ? 'sel' : ''}" data-r="bifa" data-j="${j}" aria-pressed="${!!x.b[j]}"><i>${j < 9 && !lm ? j + 1 : ''}</i><span>${rosu(t)}</span></button>`;
      });
      h += `</div>${Abrev.linie(c.raport, (c.materii || [])[0])}`;
      if (ar && n < x.b.length) h += `<p class="ra-leg">Se învață la: ${legaturi(c).map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.materie + ' ' + l.lp)} · ${esc(l.titlu)}</a>`).join(' ')}</p>`;
    }
    h += `</div></div><div class="ra-jos">`;
    if (R.faza === 'spune') h += `<button class="btn-doi" data-r="sari">Sari peste el</button><button class="btn-mare" data-r="spus">Am spus ${kbd('E')}</button>`;
    else if (bifez) h += `<span class="ra-pct">${n} din ${x.b.length} · +${n * PCT(c)}</span><button class="btn-doi" data-r="sari">Sari peste el</button><button class="btn-mare" data-r="gata">Gata ${kbd('Enter')}</button>`;
    else if (R.faza === 'bifeaza') h += `<span class="ra-pct">${n} din ${x.b.length} bifate</span><button class="btn-doi" data-r="sari">Sari peste el</button>`;
    else h += `<span class="ra-pct">+${n * PCT(c)}</span><button class="btn-mare" data-r="urmator">${R.i + 1 < R.L.length ? 'Cazul următor' : 'Încheie raportul'} ${kbd('E')}</button>`;
    el.innerHTML = h + `<button class="btn-doi ra-ajunge" data-r="ajunge">Ajunge</button></div></div>`;
    const d2 = el.querySelector('.ra-dr'); if (d2) d2.scrollTop = sus; if (nou) { T0 = T; if (typeof Raw !== 'undefined') Raw.porneste(T); }
    if (bifez) { const b = el.querySelector('.ra-n.sel'); if (b && !nou && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); }
  }
  // desenele care se mișcă: pacientul și rezultatul brut
  function cadru(t) {
    T = t; if (!deschis || !R) return; const c = cazuri[R.L[R.i].c], om = el.querySelector('#ra-om'), br = el.querySelector('#ra-brut');
    if (om) {
      const g = om.getContext('2d'), L = Ward.lookPac({ chip: 100 + R.i * 7 + c.id.length }, c), vorb = c.pacient.replica && (t - T0) < 3 && Math.sin(t * 15) > -0.2;
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = mix(L.col, '#000000', 0.62); g.fillRect(0, 0, 240, 240);
      bust(g, { look: { skin: L.skin, hair: L.hair, brow: mix(L.hair, '#000000', 0.35), browW: 7, wx: 0.97, par: Look.dinMic(L.hs), fh: '' }, kind: 'pat', col: L.col, x: 120, y: 128, s: 0.78, turn: 0.4, gaze: 0.5, brow: 0.6, eyes: (t % 4.3) < 0.13 ? 'closed' : 'open', mouth: vorb ? 'talk' : 'neutral', bebe: L.bebe, t });
    }
    if (br) {
      const r = br.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (w < 10 || h < 10) return;
      if (br.width !== w || br.height !== h) { br.width = w; br.height = h; } const pr = Object.keys(c.probe).filter((n) => c.probe[n].rezultat && Raw.tipuri[c.probe[n].rezultat.tip]), n = pr[Math.floor((t - T0) / 5) % pr.length], sm = el.querySelector('.ra-brut small'); if (sm && sm.textContent !== n) sm.textContent = n;
      Raw.tipuri[c.probe[n].rezultat.tip].deseneaza(br.getContext('2d'), w, h, t, c.probe[n].rezultat);
    }
  }
  function mareste() { const c = cazuri[R.L[R.i].c], v = Object.keys(c.probe).filter((n) => c.probe[n].rezultat && Raw.tipuri[c.probe[n].rezultat.tip]); Lupa.deschide(v.map((n) => ({ nume: n, deseneaza: (g, w, h, t) => Raw.tipuri[c.probe[n].rezultat.tip].deseneaza(g, w, h, t, c.probe[n].rezultat) })), 0); }
  function arata() { deschis = true; cheie = ''; el.hidden = false; document.body.classList.add('in-raport'); randeaza(); }
  function inchide() { deschis = false; Lupa.inchide(); el.hidden = true; el.innerHTML = ''; document.body.classList.remove('in-raport'); }
  function tasta(e) {                       // W/S sau săgeți: muți · E: bifezi (sau mergi mai departe) · 1–9: bifezi direct · Enter: gata
    if (!deschis || !R) return false; const k = e.key.toLowerCase(), x = R.L[R.i], bifez = R.faza === 'bifeaza' && (!R.doi || x.v !== o.eu), ap = (a) => { const b = el.querySelector('[data-r="' + a + '"]'); if (b) b.click(); };
    if (e.repeat && k !== 'w' && k !== 's' && k !== 'arrowdown' && k !== 'arrowup') return true;
    if (bifez) {
      if (k === 's' || k === 'arrowdown') { sel = Math.min(x.b.length - 1, sel + 1); randeaza(); }
      else if (k === 'w' || k === 'arrowup') { sel = Math.max(0, sel - 1); randeaza(); }
      else if (k === 'e' || k === ' ') apas('bifa', sel);
      else if (/^[1-9]$/.test(k) && +k <= x.b.length) apas('bifa', +k - 1);
      else if (k === 'enter') ap('gata'); else return true;
    } else if (k === 'e' || k === 'enter' || k === ' ') ap(R.faza === 'spune' ? 'spus' : 'urmator');
    else return true;
    e.preventDefault(); return true;
  }
  return { init, porneste, primeste, fa, inca, areCazuri, legaturi, raspuns, curat, cate, cadru, tasta, inchide, gata() { R = null; o = null; if (deschis) inchide(); }, get deschis() { return deschis; }, get R() { return R; } };
})();
