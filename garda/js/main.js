'use strict';
/* „Gardă în haos” · BUCLA PRINCIPALĂ
   Încarcă datele, desenează la fiecare cadru și schimbă ecranele (start, joc, final, pauză).
   Singur: dispozitivul acesta rulează simularea, cu botul pe post de coleg.
   În doi: GAZDA rulează simularea și trimite starea; OASPETELE își trimite rapoartele și desenează ce primește (js/session.js).
   Cine e în cameră și cum se ține legătura e în js/camera.js; aici se leagă mesajele de joc de sesiune și de ecrane. */
(async function () {
  const VER = 'p5b';
  const STAGIAR = { piele: '#FFD2A8', par: '#C96A2B', hs: 'cret', fh: '', acc: 'ochelari', halat: '#BDF5D3' };
  const $ = (s) => document.querySelector(s);
  const canvas = $('#c'), g = canvas.getContext('2d'), scenaEl = $('#scena');
  const Q = new URLSearchParams(location.search);
  const demo = Q.get('demo') === '1', viteza = Math.min(8, +Q.get('viteza') || 1);   // ?demo=1: joacă singur · ?viteza=3: pentru teste
  const acum = () => performance.now() / 1000;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let eu = 0;                   // jucătorul de pe dispozitivul acesta: 0 singur sau gazdă, 1 oaspete
  let S = null, Vz = null, ctx = null, mod = 'start', tPrev = 0, gata = false;
  let pauza = null, inDoi = false, turaNr = 0, turaO = -1, inAsteptare = [], vreaIar = false, colegVreaIar = false, gazdaAscunsa = false, ceasAnunt = 0, singurInapoi = false, Fin = null;

  /* salvarea jocului: numai sub cheia lui */
  function citeste() { try { const o = JSON.parse(localStorage.getItem('garda.v1') || 'null'); if (o && o.v === 1) return o; } catch (e) { /* fără stocare */ } return { v: 1, niveluri: {}, sunet: true }; }
  const salvat = citeste();
  function salveaza() { try { localStorage.setItem('garda.v1', JSON.stringify(salvat)); } catch (e) { /* fără stocare */ } }

  function potriveste() {
    const vw = window.innerWidth, vh = window.innerHeight, sc = Math.min(vw / W, vh / H);
    const portret = vh > vw * 1.08, w = Math.round(W * sc), h = Math.round(H * sc), ox = Math.floor((vw - w) / 2), oy = portret ? 0 : Math.floor((vh - h) / 2);
    scenaEl.style.left = ox + 'px'; scenaEl.style.top = oy + 'px'; scenaEl.style.width = w + 'px'; scenaEl.style.height = h + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const rs = document.documentElement.style; rs.setProperty('--u', sc + 'px'); rs.setProperty('--ox', ox + 'px'); rs.setProperty('--oy', oy + 'px');
    document.body.classList.toggle('compact', sc < 0.5); document.body.classList.toggle('portret', portret); document.body.classList.toggle('ingust', sc < 0.5 && !portret && ox + 776 * sc - 12 < 300);        // telefon 16:9: panoul consultului e îngust, materiile stau una sub alta
  }
  window.addEventListener('resize', potriveste); window.addEventListener('orientationchange', () => setTimeout(potriveste, 250)); potriveste();

  function eroare(msg) { const e = $('#eroare'); e.hidden = false; e.textContent = msg; }
  const J = (f) => fetch('data/' + f + '?v=' + VER).then((r) => { if (!r.ok) throw new Error(f + ': ' + r.status); return r.json(); });
  let niv, caz, liste, materie, abrev;
  try { [niv, caz, liste, materie, abrev] = await Promise.all([J('niveluri.json'), J('cazuri.json'), J('liste.json'), J('materie.json'), J('abrev.json')]); }
  catch (e) { eroare('Nu s-au putut încărca datele jocului (' + e.message + '). Reîncarcă pagina.'); return; }
  try { await Promise.all([document.fonts.load('800 40px "Bricolage Grotesque"'), document.fonts.load('600 20px Inter'), document.fonts.load('700 20px Inter'), document.fonts.load('500 20px Inter')]); } catch (e) { /* merge și cu fontul sistemului */ }

  // nivelul ales: se ține minte; un nivel se deschide când cel dinaintea lui are măcar o stea (singur sau în doi); ?nivel=n2 și ?toate=1 sunt pentru probe
  // după ele, pe linia nivelurilor, stă garda zilei (se deschide cu prima stea)
  Progres.init({ salvat, salveaza, materie: { materii: materie.materii.map((m) => Object.assign({ culoare: (liste.materii.find((x) => x.k === m.k) || {}).culoare }, m)) }, cazuri: caz.cazuri, el: $('#album') });
  const nrNiv = niv.niveluri.length, nivele = niv.niveluri.concat(Progres.zilnica(niv, Progres.ziua())), toateDeschise = Q.get('toate') === '1';
  const steleLa = (id) => Math.max((salvat.niveluri[id] || {}).stele || 0, (salvat.niveluri[id + '+2'] || {}).stele || 0);
  const eDeschis = (i) => i <= 0 || toateDeschise || nivele[i].id === Q.get('nivel') || steleLa(nivele[nivele[i].zi ? 0 : i - 1].id) > 0;
  const nivelDupa = (id, zi) => (id === 'zi' && zi ? Progres.zilnica(niv, zi) : nivele.find((n) => n.id === id)) || nivele[0], hartaDe = (n) => n.harta_ || niv.harti[n.harta];
  let nivel = nivele.find((n, i) => n.id === (Q.get('nivel') || salvat.nivel) && eDeschis(i)) || nivele[0];
  ctx = { nivel, harta: hartaDe(nivel), cazuri: Object.fromEntries(caz.cazuri.map((c) => [c.id, c])), liste };
  // ?caz=id1,id2 (pentru probe): pacienții vin doar din cazurile acestea, chiar dacă nu sunt gata, cu listele întregi
  const fortat = (Q.get('caz') || '').split(',').filter((id) => ctx.cazuri[id]);
  // nivelul unei ture; când cei doi jucători sunt amândoi oameni, peste el se pun câmpurile din `in_doi`
  function nivelPentru(nv, doi, cazuri) {
    const d = doi && nv.in_doi ? nv.in_doi : null, n = Object.assign({}, nv, d || {}, { cazuri });
    n.pacienti = Object.assign({}, nv.pacienti, (d && d.pacienti) || {});
    // lamele vin numai dacă s-a ales Histologie; la nivelurile fără laborator în centru vin câteva; dacă s-a ales doar Histologie, ele sunt toată tura
    const nL = cazuri.filter((id) => Sim.felCaz(ctx.cazuri[id]) === 'lama').length, nP = cazuri.length - nL, areLab = !!niv.harti[nv.harta].laborator;
    if (!nL || !areLab) n.lame = undefined;
    else if (!nP) { n.lame = { total: n.infinit ? 9999 : n.pacienti.total, prima_s: 1.5, pauza_s: n.infinit ? 3 : 4, rabdare_s: 100 }; n.pacienti.total = 0; }
    else if (!n.lame && nv.nr > 1) n.lame = { total: doi ? 3 : 2, prima_s: 35, pauza_s: 50, rabdare_s: 110 };
    // pragurile de stele sunt socotite pentru câți vin de obicei; dacă din ce s-a ales vin mai puțini (sau și lame), se potrivesc
    if (n.stele && n.stele.length && !n.infinit) { const L0 = (d && d.lame) || nv.lame, P0 = ((d && d.pacienti) || {}).total || nv.pacienti.total, r = (n.pacienti.total + (n.lame ? n.lame.total : 0)) / (P0 + (L0 ? L0.total : 0)), k = r > 1 ? 1 + (r - 1) * 0.6 : r; if (k !== 1) n.stele = n.stele.map((x) => Math.round(x * k / 50) * 50); }
    return n;
  }
  // culorile celor doi: a gazdei rămâne; a colegului se mută pe următoarea din paletă dacă ar fi aceeași
  function culori(a, b) { const P = Look.CULORI; if (b == null) b = a === P[3] ? P[0] : P[3]; if (b === a) b = P[(P.indexOf(a) + 1) % P.length]; return [a, b]; }

  // aceeași față la amândoi (nimeni n-a umblat la personaj): oaspetele o primește pe cealaltă presetare, ca să nu fie doi gemeni pe secție
  const altaFata = (l) => { const n = Look.norm(l); return Object.assign(Look.norm(Look.eCa(l, 'lateral') ? 'ondulat' : 'lateral'), { acc: n.acc, halat: n.halat }); }, faraGemeni = (gazda, oaspete) => (Look.eCa(gazda, oaspete) ? altaFata(oaspete) : oaspete);
  Abrev.init(abrev); Lupa.init($('#lupa')); Ajutor.init({ el: $('#ajutor'), profil: () => Personaj.profil() });
  Raport.init({ el: $('#raport'), materie, cazuri: ctx.cazuri });
  Statie.init({ el: $('#statie'), ver: VER, materie, salvat, salveaza, alese: () => Alegere.sel.niv, doi: () => !!(Camera.rol && Camera.legat), eu: () => (Camera.rol === 'oaspete' ? 1 : 0), comanda: () => Camera.rol === 'oaspete',
    trimite: (R) => Camera.trimite({ t: 'sta', R }), trimiteComanda: (c) => Camera.trimite({ t: 'stac', a: c.a, j: c.j }), culoare: (k) => (liste.materii.find((m) => m.k === k) || {}).culoare || '#FFFFFF', anunt: (t) => anunt(t, 3000),
    nume: (pid) => { const meu = pid === (Camera.rol === 'oaspete' ? 1 : 0); return meu ? Personaj.profil().nume || 'Tu' : numeColeg(); }, col: (pid) => { const p = Personaj.profil(), c = Camera.coleg, cc = Camera.rol === 'oaspete' ? culori(c ? c.col : p.col, p.col) : culori(p.col, c ? c.col : null); return cc[pid]; } });
  Personaj.init({ el: $('#personaj'), salvat, salveaza, peSchimbare: () => { arataStart(); Camera.profilSchimbat(); } });
  Alegere.init({ el: $('#alegere'), materie, cazuri: caz.cazuri, liste, salvat, salveaza, peSchimbare: () => { arataStart(); Camera.anuntaLobby(); }, coleg: () => (Camera.rol === 'gazda' && Camera.coleg ? Camera.coleg : null) });
  Consult.init({ el: $('#panou'), ctx, trimite: (a) => Input.act(a), eu });
  Camera.init({ el: $('#retea'), ver: VER, salvat, salveaza, profil: () => Personaj.profil(), site: () => Alegere.terminatPeSite(), lobby, peSchimbare: arataStart, peColeg, peLegatura, peMesaj });
  Input.init({ peTasta, peStrigat: striga, pePauza: () => punePauza(true) });

  const bs = $('#b-start'), bal = $('#b-alegere'), bDoi = $('#b-doi'), bPers = $('#b-personaj'), bIar = $('#b-iar'), bRap = $('#b-raport'), bAlb = $('#b-album'), bSta = $('#b-statie'), bCum = $('#b-cum');
  bs.addEventListener('click', incepe); bIar.addEventListener('click', incepe); bRap.addEventListener('click', () => { bRap.blur(); cereRaport(); }); bAlb.addEventListener('click', () => { Progres.deschide(); bAlb.blur(); }); bSta.addEventListener('click', () => { bSta.blur(); deschideStatia(); });
  bal.addEventListener('click', () => { Alegere.deschide(); bal.blur(); });
  bDoi.disabled = bPers.disabled = bAlb.disabled = bSta.disabled = bCum.disabled = false; [bCum, $('#b-pa-cum')].forEach((b) => b.addEventListener('click', () => { Ajutor.deschide(); b.blur(); }));
  function altNivel(pas) { if (Camera.rol === 'oaspete' || mod !== 'start') return; const i = nivele.indexOf(nivel) + pas; if (i < 0 || i >= nivele.length) return; nivel = nivele[i]; if (eDeschis(i)) { salvat.nivel = nivel.id; salveaza(); } arataStart(); Camera.anuntaLobby(); }
  $('#niv-linie').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b || b.disabled) return; altNivel(+b.dataset.i - nivele.indexOf(nivel)); if (b.blur) b.blur(); });
  $('#b-niv-st').addEventListener('click', (e) => { altNivel(-1); e.currentTarget.blur(); }); $('#b-niv-dr').addEventListener('click', (e) => { altNivel(1); e.currentTarget.blur(); });
  bDoi.addEventListener('click', () => { Camera.deschide(); bDoi.blur(); }); bPers.addEventListener('click', () => { Personaj.deschide(); bPers.blur(); });
  $('#b-materie').addEventListener('click', () => { acasa(); Alegere.deschide(); });
  $('#b-acasa').addEventListener('click', acasa);
  $('#b-continua').addEventListener('click', () => punePauza(false)); $('#b-paraseste').addEventListener('click', ieseDinTura);
  $('#b-pauza').addEventListener('click', (e) => { punePauza(true); e.currentTarget.blur(); });
  // sunetul: muzică și efecte → doar efecte → nimic
  const bsn = $('#b-sunet'), SUN = ['Muzică și sunete', 'Doar sunete, fără muzică', 'Fără sunet'];
  Sfx.treapta = salvat.sunet === false ? 2 : salvat.sunet === 'efecte' ? 1 : 0;
  const arataSunet = () => { bsn.dataset.t = Sfx.treapta; bsn.title = bsn.ariaLabel = SUN[Sfx.treapta]; }; arataSunet();
  bsn.addEventListener('click', () => { Sfx.treapta = (Sfx.treapta + 1) % 3; salvat.sunet = [true, 'efecte', false][Sfx.treapta]; salveaza(); arataSunet(); Sfx.porneste(); if (Sfx.treapta < 2) Sfx.cant('clic'); anunt(SUN[Sfx.treapta], 1600); bsn.blur(); });
  // pe tot ecranul, doar pe telefoanele care știu (Android; pe iPhone browserul nu lasă): bara browserului mănâncă o bucată bună din înălțime
  const bEc = $('#b-ecran'), peTot = () => !!(document.fullscreenElement || document.webkitFullscreenElement), D_ = document.documentElement;
  const arataEcran = () => { bEc.hidden = !(document.fullscreenEnabled || document.webkitFullscreenEnabled) || !document.body.classList.contains('atingere') || !document.body.classList.contains('compact') || document.body.classList.contains('portret') || peTot() || (window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches); };
  bEc.addEventListener('click', () => { try { const r = (D_.requestFullscreen || D_.webkitRequestFullscreen).call(D_); if (r && r.then) r.then(() => { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); }, () => {}); } catch (e) { /* rămâne în fereastră */ } bEc.blur(); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((e) => document.addEventListener(e, () => { arataEcran(); setTimeout(potriveste, 120); })); window.addEventListener('resize', arataEcran); window.addEventListener('touchstart', () => setTimeout(arataEcran, 0), { once: true, passive: true }); arataEcran();
  document.addEventListener('visibilitychange', () => { if (Camera.rol === 'gazda' && Camera.legat && mod === 'joc') Camera.trimite({ t: 'ascuns', on: document.hidden }); });

  function deschideStatia() { if (mod !== 'start') return; if (Camera.rol === 'oaspete') { anunt('Stația o deschide gazda, de pe ecranul ei', 3200); return; } Statie.deschide(); }

  /* ---------- ecranul de start ---------- */
  function lobby() { const R = Alegere.rezumat(); return { text: fortat.length ? 'cazuri de probă' : R.text + ' · ' + R.cazuriTxt, faza: mod, nivel: nivel.id, zi: nivel.zi }; }
  const numeColeg = () => { const c = Camera.coleg; return (c && c.nume) || (Camera.rol === 'oaspete' ? 'Gazda' : 'Colegul'); };
  const alese = () => (fortat.length ? fortat : Alegere.cazuriAlese());
  function arataStart() {
    const R = Alegere.rezumat(), n = fortat.length || R.cazuri, rol = Camera.rol, leg = Camera.legat, c = Camera.coleg, oasp = rol === 'oaspete', lb = Camera.lobby, p = Personaj.profil();
    $('#alegere-eticheta').textContent = oasp ? 'GAZDA A ALES' : 'PACIENȚII VIN DIN';
    $('#alegere-rezumat').textContent = oasp ? ((leg && lb && lb.text) || '…') : fortat.length ? 'cazuri de probă: ' + fortat.join(', ') : R.text + ' · ' + R.cazuriTxt;
    bal.classList.toggle('zero', !oasp && !n); bal.classList.toggle('citit', oasp); bal.disabled = oasp;
    document.body.classList.toggle('in-camera', !!rol);
    if (oasp) { bs.disabled = true; bs.textContent = Camera.stare === 'legat' ? (document.body.classList.contains('compact') && !document.body.classList.contains('portret') ? 'Aștepți gazda' : 'Gazda pornește tura') : Camera.stare === 'caut' ? 'Caut camera…' : 'Legătura a căzut…'; }
    else { bs.disabled = !n || !eDeschis(nivele.indexOf(nivel)); bs.innerHTML = (rol === 'gazda' && leg ? 'Începe tura în doi' : 'Începe tura') + ' <kbd>E</kbd>'; }
    bDoi.innerHTML = rol ? '<span>Camera<span class="lg"> <b>' + esc(Camera.cod) + '</b></span></span> <kbd>O</kbd>' : '<span>În doi<span class="lg">, online</span></span> <kbd>O</kbd>';
    const cr = $('#cam-rand'), nota = $('#start-nota'); cr.hidden = !rol;
    if (rol) {
      const cc = oasp ? culori(c ? c.col : p.col, p.col).reverse() : culori(p.col, c ? c.col : null);
      let h = `<span class="cip plin cam-cod">CAMERA ${esc(Camera.cod)}</span><span class="cam-juc" style="--col:${cc[0]}">${esc(p.nume || 'TU')}</span>`;
      if (leg && c) h += `<i class="cam-si">+</i><span class="cam-juc" style="--col:${cc[1]}">${esc(c.nume || (oasp ? 'GAZDA' : 'COLEG'))}</span>` + (Camera.ping != null ? `<span class="cam-ping">${Math.round(Camera.ping)} ms</span>` : '');
      else h += `<span class="cam-astept"><i class="rot"></i>${Camera.stare === 'deschid' ? 'deschid camera…' : Camera.stare === 'caut' ? 'caut camera…' : Camera.stare === 'reiau' ? 'legătura a căzut, reîncerc…' : Camera.stare === 'pierdut' ? 'nu mai găsesc camera' : c ? esc(numeColeg()) + ' a pierdut legătura' : 'aștept colegul…'}</span>`;
      cr.innerHTML = h;
    }
    // nivelul: la oaspete e cel ales de gazdă; se schimbă de pe linia nivelurilor sau cu tastele ← →
    const nv = oasp ? nivelDupa(leg && lb && lb.nivel, leg && lb && lb.zi) : nivel, iN = oasp ? nivele.findIndex((x) => x.id === nv.id) : nivele.indexOf(nv), des = oasp || eDeschis(iN), st = steleLa(nv.id), doi = rol && leg && nv.in_doi;
    const stea = (pl) => `<svg viewBox="0 0 40 40" class="${pl ? 'plina' : ''}"><path d="M20 3l5.2 10.9 12 1.6-8.8 8.3 2.2 11.9L20 30.9 9.4 36.7l2.2-11.9-8.8-8.3 12-1.6z"/></svg>`;
    $('#niv-linie').innerHTML = nivele.map((x, i) => {
      const d = oasp || eDeschis(i), s3 = steleLa(x.id), facuta = x.zi && salvat.zile.indexOf(x.zi) >= 0;
      return `<button class="niv-p ${i === iN ? 'ales' : ''} ${d ? '' : 'inchis'} ${x.zi ? 'zi' : ''} ${facuta ? 'facuta' : ''}" data-i="${i}" ${oasp ? 'disabled' : ''} aria-label="${x.zi ? 'Garda zilei' : 'Nivelul ' + x.nr}${d ? '' : ', închis'}"><i>${x.zi ? '<svg viewBox="0 0 40 40"><rect x="6" y="9" width="28" height="25" rx="4" fill="none" stroke="currentColor" stroke-width="4"/><path d="M6 17h28M13 5v7M27 5v7" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>' : d ? x.nr : '<svg viewBox="0 0 40 40"><rect x="9" y="18" width="22" height="16" rx="3" fill="currentColor"/><path d="M13 18v-5a7 7 0 0 1 14 0v5" fill="none" stroke="currentColor" stroke-width="4"/></svg>'}</i><span>${x.zi ? (facuta ? '✓' : 'azi') : [0, 1, 2].map((k) => stea(k < s3)).join('')}</span></button>`;
    }).join('');
    $('#nivel-nume').innerHTML = '<span><b>' + (nv.zi ? 'Garda zilei' : 'Nivelul ' + nv.nr) + '</b>' + (nv.zi ? '' : ' · ' + esc(nv.nume)) + '</span>' + (des ? '' : '<span class="niv-inchis">se deschide cu o stea la nivelul ' + (nv.zi ? 1 : nivele[iN - 1].nr) + '</span>');
    $('#nivel-idee').textContent = doi && nv.in_doi.idee ? nv.in_doi.idee : nv.idee;
    const sSt = $('#b-niv-st'), sDr = $('#b-niv-dr'); sSt.hidden = sDr.hidden = oasp || nivele.length < 2; sSt.disabled = iN <= 0; sDr.disabled = iN >= nivele.length - 1;
    // un nivel a cărui idee are nevoie de o materie nealeasă o spune înainte
    const al = oasp ? [] : alese(), fel = (f) => al.some((id) => Sim.felCaz(ctx.cazuri[id]) === f);
    const nt = rol === 'gazda' && !leg ? 'Poți porni și acum: până intră colegul, îi ține locul botul.' : oasp || !al.length ? '' : nv.urgente && !nv.infinit && !fel('urgenta') ? 'În ce ai ales nu e nicio urgență: pacienții vin fără cronometru.' : nv.lame && !nv.infinit && !fel('lama') ? 'Fără Histologie aleasă nu vin lame la laborator.' : '';
    nota.hidden = !nt; nota.textContent = nt;
    arataIar();
  }
  function arataIar() {
    const rol = Camera.rol, oasp = rol === 'oaspete', n = fortat.length || Alegere.rezumat().cazuri, f = $('#f-doi'), rap = !!(Fin && Fin.arePe && !Fin.rap) || !!(Fin && Fin.rap && Fin.rap.rest && !inDoi);
    // întâi raportul (cât e de făcut), apoi încă o tură; butonul mare e mereu cel cu E
    bRap.hidden = !rap; bRap.disabled = oasp && !Camera.legat; bRap.className = Fin && Fin.rap ? 'btn-doi' : 'btn-mare'; bRap.innerHTML = Fin && Fin.rap ? 'Încă un caz la raport' : 'Raportul de gardă <kbd>E</kbd>';
    const mare = !rap || !!(Fin && Fin.rap); bIar.className = mare ? 'btn-mare' : 'btn-doi'; const tI = 'Încă o tură <kbd>' + (mare ? 'E' : 'R') + '</kbd>';
    if (oasp) { bIar.disabled = vreaIar || !Camera.legat; bIar.innerHTML = vreaIar ? 'Aștepți gazda…' : tI; } else { bIar.disabled = !n; bIar.innerHTML = tI; }
    $('#b-materie').hidden = oasp;
    const t = oasp ? (vreaIar ? 'I-ai spus gazdei că mai vrei o tură. Ea o pornește.' : Camera.legat ? 'Tura următoare o pornește gazda.' : '') : rol === 'gazda' && colegVreaIar ? numeColeg() + ' mai vrea o tură.' : '';
    f.hidden = !t; f.textContent = t;
  }
  function coperta() {
    const p = Personaj.profil(), c = Camera.legat ? Camera.coleg : null, oasp = Camera.rol === 'oaspete';
    const cc = oasp && c ? culori(c.col, p.col).reverse() : culori(p.col, c ? c.col : null);
    const b = document.body.classList, eu_ = oasp && c ? faraGemeni(c.look, p.look) : p.look; return { asezare: b.contains('portret') ? 'portret' : b.contains('compact') ? 'mic' : '', eu: { look: eu_, col: cc[0], nume: Camera.rol ? p.nume || 'TU' : p.nume }, coleg: c ? { look: oasp ? c.look : faraGemeni(p.look, c.look), col: cc[1], nume: c.nume || (oasp ? 'GAZDA' : 'COLEG') } : { look: Look.eCa(p.look, 'lateral') ? 'ondulat' : 'lateral', col: cc[1] } };
  }
  arataStart();
  gata = true;

  /* ---------- anunțuri scurte și banda de legătură ---------- */
  function anunt(text, ms) { const e = $('#anunt'); e.textContent = text; e.hidden = false; e.classList.remove('iese'); void e.offsetWidth; e.classList.add('iese'); clearTimeout(ceasAnunt); ceasAnunt = setTimeout(() => { e.hidden = true; }, ms || 3600); }
  function banda() {
    const e = $('#legatura'), st = Camera.stare, inJoc = mod === 'joc' || mod === 'final';
    const t = !inJoc ? '' : Camera.rol === 'oaspete' && st === 'reiau' ? 'Legătura cu gazda a căzut. Reîncerc…' : Camera.rol === 'oaspete' && gazdaAscunsa && Camera.legat ? 'Gazda a ieșit din fereastra jocului. Tura stă pe loc până se întoarce.' : '';
    e.hidden = !t; if (t !== e.dataset.t) { e.dataset.t = t; e.innerHTML = t ? '<span>' + esc(t) + '</span>' + (st === 'reiau' ? '<button id="b-leg-iesi">Ieși</button>' : '') : ''; }
  }
  $('#legatura').addEventListener('click', (e) => { if (e.target.id === 'b-leg-iesi') Camera.iesi(); });
  // sunetul are voie să pornească doar dintr-o apăsare: orice primă apăsare îl trezește (la oaspete tura pornește fără apăsarea lui)
  const trezeste = () => Sfx.porneste(); window.addEventListener('pointerdown', trezeste, { passive: true }); window.addEventListener('keydown', trezeste);

  /* ---------- începutul unei ture ---------- */
  function ecran(m) {
    mod = m; const b = document.body.classList; b.toggle('in-start', m === 'start'); b.toggle('in-joc', m === 'joc'); b.toggle('in-final', m === 'final');
    $('#start').hidden = m !== 'start'; $('#final').hidden = m !== 'final'; $('#b-pauza').hidden = m !== 'joc'; if (m !== 'joc') { $('#zi-lista').hidden = true; } if (m !== 'final') { Raport.gata(); Fin = null; }
    arataPauza(); banda();
  }
  function incepe() {
    if (!gata || Alegere.deschis || Camera.deschis || Personaj.deschis || Raport.deschis || Progres.deschis || Statie.deschis || Ajutor.deschis) return;
    if (Camera.rol === 'oaspete') { if (mod === 'final' && Camera.legat && !vreaIar) { vreaIar = true; Camera.trimite({ t: 'iar' }); arataIar(); } return; }
    const caz_ = alese();
    if (!caz_.length) { if (mod !== 'start') ecran('start'); Alegere.deschide(); return; }
    if (!eDeschis(nivele.indexOf(nivel))) return;
    const gazda = Camera.rol === 'gazda', c = gazda && Camera.legat ? Camera.coleg : null, p = Personaj.profil(), cc = culori(p.col, c ? c.col : null);
    // tura pornește cu cazurile alese și cu listele care țin de LP-urile alese (ctx e același obiect pe care îl citesc Consult și Sesiune)
    inDoi = !!c; ctx.nivel = nivelPentru(nivel, inDoi, caz_); ctx.harta = hartaDe(nivel); ctx.nivel.revin = (salvat.revin || []).filter((id) => caz_.indexOf(id) >= 0);
    ctx.liste = Object.assign({}, liste, { liste: fortat.length ? Alegere.listeIntregi() : Alegere.listeFiltrate() });
    Sfx.porneste(); Input.golește(); pauza = null; vreaIar = false; colegVreaIar = false; turaNr = Math.max(turaNr + 1, Date.now());       // numărul turei nu se repetă nici după o reîncărcare a paginii gazdei
    const jucatori = [{ nume: p.nume, col: cc[0], chip: p.look }, c ? { nume: c.nume, col: cc[1], chip: faraGemeni(p.look, c.look) } : { nume: '', col: cc[1], chip: Look.eCa(p.look, 'lateral') ? 'ondulat' : 'lateral', bot: true }];
    const boti = []; if (!c) boti.push(Bot.coleg(1)); if (demo) boti.push(Bot.doctor(0));
    if (ctx.nivel.stagiar) { jucatori.push({ nume: 'STAGIARUL', col: ['#00E676', '#FF4FA3', '#B14DFF'].find((x) => x !== cc[0] && x !== cc[1]), chip: STAGIAR, bot: true, stagiar: true }); boti.push(Bot.stagiar(2)); }
    eu = 0; Consult.eu = 0;
    S = Sesiune.porneste(ctx, { seed: nivel.zi ? nivel.seed : (Date.now() % 2147483647) | 0, jucatori, boti, retea: gazda, departe: c ? [1] : [], tura: turaNr });
    if (gazda && Camera.legat) trimiteStart();
    ecran('joc'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  // gazda → oaspete: din ce e făcută tura (nivelul, cazurile, ce s-a ales, cine joacă); după el vine starea întreagă
  function trimiteStart() {
    Camera.trimite({ t: 'start', tura: turaNr, nivel: ctx.nivel.id, zi: ctx.nivel.zi, doi: inDoi, cazuri: ctx.nivel.cazuri, toate: !!fortat.length, sel: Alegere.sel, juc: Sesiune.cineSunt(), pid: 1, pauza: pauza ? pauza.de : null });
    Sesiune.cereTot();
  }
  function startOaspete(m) {
    const nv = nivelDupa(m.nivel, m.zi), reluare = m.tura === turaO && Sesiune.rol === 'oaspete' && !!Sesiune.S;
    inDoi = !!m.doi; ctx.nivel = nivelPentru(nv, inDoi, (m.cazuri || []).filter((id) => ctx.cazuri[id])); ctx.harta = hartaDe(nv);
    ctx.liste = Object.assign({}, liste, { liste: m.toate ? Alegere.listeIntregi() : Alegere.pentru(m.sel).liste });
    eu = 1; Consult.eu = 1;
    if (reluare) { Sesiune.cineE(m.juc); Sesiune.deLaGazda(); }                 // aceeași tură, după o legătură căzută: starea rămâne, se pune la zi
    else { Sesiune.oaspete(ctx, { pid: 1, juc: m.juc || [] }); S = null; Input.golește(); }
    turaO = m.tura; pauza = m.pauza != null ? { de: m.pauza } : null; Sesiune.opreste(!!pauza); vreaIar = false; gazdaAscunsa = false;
    Sfx.porneste(); if (Alegere.deschis) Alegere.inchide(); if (Camera.deschis) Camera.inchide(); if (Personaj.deschis) Personaj.inchide(); Ajutor.inchide();
    ecran('joc'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const v = inAsteptare.filter((x) => x.u === turaO); inAsteptare = []; v.forEach((x) => Sesiune.primeste(x, acum(), peEv));
  }
  function acasa() { pauza = null; Sesiune.opreste(false); S = null; Vz = null; Sesiune.gata(); if (Consult.deschis) Consult.inchide(); ecran('start'); arataStart(); }

  /* ---------- camera: cine a intrat, ce mesaje vin ---------- */
  function peColeg(leg, motiv) {
    arataStart(); banda(); if (!leg && motiv !== 'profil') Statie.colegPlecat();
    if (motiv === 'profil') return;                           // un personaj schimbat în așteptare se vede de la tura următoare
    if (motiv === 'camera-inchisa') { colegVreaIar = false; arataIar(); if (S && mod === 'joc' && S.faza === 'joc' && !S.juc[1].bot) Sesiune.botPentru(1, true); if (pauza && pauza.de === 1) punePauza(false); return; }      // am închis eu camera: tura merge mai departe cu botul
    if (leg) {
      anunt(numeColeg() + ' a intrat în cameră'); if (mod === 'start') Statie.colegIntors();
      if (S && mod !== 'start') {                             // tura e în mers (sau la final): intră direct în ea, pe locul ținut de bot
        const c = Camera.coleg, P = S.juc[1]; if (P) { P.nume = c.nume; P.col = culori(S.juc[0].col, c.col)[1]; P.chip = faraGemeni(S.juc[0].chip, c.look); }
        if (S.faza === 'joc') Sesiune.botPentru(1, false);
        trimiteStart(); if (Raport.deschis && inDoi) setTimeout(() => { if (Camera.legat && Raport.deschis) Camera.trimite({ t: 'rap', R: Raport.R }); }, 700);       // revenit în mijlocul raportului
      }
    } else {
      colegVreaIar = false; arataIar();
      const inTura = S && mod === 'joc' && S.faza === 'joc'; if (inTura) Sesiune.botPentru(1, true);
      anunt(numeColeg() + (motiv === 'plecat' ? ' a ieșit din cameră' : ' a pierdut legătura') + (inTura ? '. Îi ține locul botul.' : ''), 5000);
      if (pauza && pauza.de === 1) punePauza(false);
    }
  }
  function peLegatura(st) {
    arataStart(); banda();
    const inapoi = () => { if (mod !== 'start') acasa(); }; if (Statie.activ && (st === 'pierdut' || st === 'iesit' || st === 'inchis' || st === 'refuzat')) Statie.inchide();
    if (st === 'legat') anunt('Ești în cameră cu ' + numeColeg());
    else if (st === 'reluat') { anunt('Legătura a revenit'); if (Camera.lobby && Camera.lobby.faza === 'start') inapoi(); }
    else if (st === 'pierdut') { if (!Camera.deschis) Camera.deschide(); }
    else if (st === 'iesit') inapoi();
    else if (st === 'esec' && singurInapoi) anunt('Camera în care erai nu mai e deschisă', 4500);         // reintratul de după reîncărcare n-a găsit camera: fără fereastră, doar o vorbă
    else if (st === 'inchis' || st === 'refuzat' || st === 'esec') { inapoi(); if (!Camera.deschis) Camera.deschide(); }
    if (st !== 'reiau') singurInapoi = false;
  }
  function peMesaj(m) {
    if (Camera.rol === 'gazda') {
      if (m.t === 'in') { if (S && mod === 'joc') Sesiune.raport(1, m); }
      else if (m.t === 'pauza') punePauza(!!m.on, 1);
      else if (m.t === 'iar') { colegVreaIar = true; arataIar(); }
      else if (m.t === 'stac' && Statie.activ) Statie.fa(String(m.a), m.j == null ? null : +m.j, 1);
      else if (m.t === 'rapa' && mod === 'final') { if (m.a === 'start') cereRaport(); else if (Raport.deschis && inDoi) Raport.fa(String(m.a), m.j == null ? null : +m.j, 1); }
    } else if (Camera.rol === 'oaspete') {
      if (m.t === 's') { if (m.u === turaO && Sesiune.rol === 'oaspete') Sesiune.primeste(m, acum(), peEv); else if (m.u !== turaO) { inAsteptare.push(m); if (inAsteptare.length > 40) inAsteptare.shift(); } }
      else if (m.t === 'start') startOaspete(m);
      else if (m.t === 'pauza') { pauza = m.on ? { de: m.de } : null; Sesiune.opreste(!!m.on); arataPauza(); }
      else if (m.t === 'lobby') { if (m.inapoi && mod !== 'start') acasa(); else arataStart(); }
      else if (m.t === 'ascuns') { gazdaAscunsa = !!m.on; banda(); }
      else if (m.t === 'sta' && mod === 'start') { if (m.R) { if (Alegere.deschis) Alegere.inchide(); if (Camera.deschis) Camera.inchide(); if (Personaj.deschis) Personaj.inchide(); if (Progres.deschis) Progres.inchide(); Ajutor.inchide(); } Statie.primeste(m.R || null); }
      else if (m.t === 'rap' && mod === 'final' && Fin) { if (m.R) Raport.primeste(m.R, optRaport()); else Raport.gata(); }
    }
  }

  /* ---------- pauza și ieșitul din tură ---------- */
  function punePauza(on, de) {
    if (mod !== 'joc' || !S || S.faza !== 'joc' || !!pauza === !!on) return;
    if (Camera.rol === 'oaspete') { if (Camera.legat) Camera.trimite({ t: 'pauza', on: !!on }); return; }        // gazda hotărăște; răspunsul ei pune pauza și aici
    pauza = on ? { de: de == null ? eu : de } : null; Sesiune.opreste(!!on);
    if (Camera.legat) Camera.trimite({ t: 'pauza', on: !!on, de: pauza ? pauza.de : null });
    arataPauza();
  }
  function arataPauza() {
    const da = !!pauza && mod === 'joc'; $('#pauza').hidden = !da; if (da) Lupa.inchide(); else Ajutor.inchide(); document.body.classList.toggle('in-pauza', da);
    if (!da) return;
    $('#pa-cine').textContent = Camera.rol && Camera.legat ? (pauza.de === eu ? 'Ai pus pauză. Tura stă pe loc la amândoi.' : numeColeg() + ' a pus pauză.') : 'Tura stă pe loc.';
    $('#b-paraseste').textContent = Camera.rol === 'oaspete' ? 'Ieși din cameră' : Camera.rol === 'gazda' && Camera.legat ? 'Încheie tura pentru amândoi' : 'Ieși din tură';
    const b = $('#b-continua'); if (!document.body.classList.contains('atingere')) b.focus({ preventScroll: true });
  }
  function ieseDinTura() {
    if (Camera.rol === 'oaspete') { Camera.iesi(); return; }  // oaspetele care pleacă iese din cameră (și ajunge la început); gazda merge mai departe cu botul
    acasa();
    if (Camera.rol === 'gazda') Camera.anuntaLobby({ inapoi: true });
  }

  /* ---------- strigările rapide ---------- */
  function striga(i) {
    if (mod !== 'joc' || !Vz || pauza || Vz.faza !== 'joc') return;
    Strigari.zi(i, Vz, ctx, eu, (a) => Input.act(a));
  }
  const bZi = $('#b-zi'), ziLista = $('#zi-lista');
  bZi.addEventListener('pointerdown', (e) => {
    e.preventDefault(); if (!ziLista.hidden) { ziLista.hidden = true; return; } if (!Vz) return;
    ziLista.innerHTML = Strigari.lista(Vz, ctx, eu).map((s, i) => `<button data-i="${i}">${esc(s.text)}</button>`).join(''); ziLista.hidden = false;
  });
  ziLista.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; e.preventDefault(); striga(+b.dataset.i); ziLista.hidden = true; });

  /* ---------- tastele din afara jocului ---------- */
  function peTasta(e) {
    if (Ajutor.deschis) { Ajutor.tasta(e); return true; }
    if (Lupa.deschis && !Consult.deschis) return Lupa.tasta(e);
    if (Camera.deschis) { Camera.tasta(e); return true; }
    if (Personaj.deschis) { Personaj.tasta(e); return true; }
    if (Raport.deschis) { Raport.tasta(e); return true; }
    if (Progres.deschis) { Progres.tasta(e); return true; }
    if (Statie.deschis) { Statie.tasta(e); return true; }
    const k = e.key.toLowerCase();
    if (mod === 'joc') {
      if (!pauza) return false;
      if (!e.repeat && k === 'h') { e.preventDefault(); Ajutor.deschide(); }
      else if (!e.repeat && (k === 'e' || k === 'enter' || k === 'escape' || k === ' ' || k === 'p')) { e.preventDefault(); punePauza(false); }
      return true;
    }
    if (Alegere.deschis) { Alegere.tasta(e); return true; }
    if (!gata || e.repeat) return true;
    if (k === 'm' && Camera.rol !== 'oaspete') { e.preventDefault(); if (mod !== 'start') acasa(); Alegere.deschide(); }
    else if (k === 'o' && mod === 'start') { e.preventDefault(); Camera.deschide(); }
    else if ((k === 'arrowleft' || k === 'arrowright') && mod === 'start') { e.preventDefault(); altNivel(k === 'arrowleft' ? -1 : 1); }
    else if (k === 'p' && mod === 'start') { e.preventDefault(); Personaj.deschide(); }
    else if (k === 'a' && mod === 'start') { e.preventDefault(); Progres.deschide(); }
    else if (k === 's' && mod === 'start') { e.preventDefault(); deschideStatia(); }
    else if (k === 'h' && mod === 'start') { e.preventDefault(); Ajutor.deschide(); }
    else if (k === 'r' && mod === 'final') { e.preventDefault(); incepe(); }
    else if (k === 'escape' && mod === 'final' && Camera.rol !== 'oaspete') { e.preventDefault(); acasa(); }
    else if (k === 'e' || k === 'enter' || (k === ' ' && mod === 'start')) { e.preventDefault(); if (mod === 'final' && !bRap.hidden && bRap.className === 'btn-mare') cereRaport(); else incepe(); }
    return true;
  }

  /* ---------- finalul: stelele, fișele, ce s-a deblocat; apoi raportul de gardă, care mai aduce puncte ---------- */
  const nr = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const STEA = (plina) => `<svg viewBox="0 0 40 40" class="${plina ? 'plina' : ''}"><path d="M20 3l5.2 10.9 12 1.6-8.8 8.3 2.2 11.9L20 30.9 9.4 36.7l2.2-11.9-8.8-8.3 12-1.6z"/></svg>`;
  // Fin = { cheie, scor, stele, vechi, fise, bonus, ramasi, rap (rezultatul raportului), noi (ce s-a deblocat) }
  function tineScor() {           // recordul și stelele turei; întoarce ce s-a deblocat cu ele
    const inainte = Progres.stele(); if (Fin.zi) Progres.ziFacuta(Fin.zi, Fin.scor);
    else { const v = salvat.niveluri[Fin.cheie] || { scor: 0, stele: 0 }; salvat.niveluri[Fin.cheie] = { scor: Math.max(v.scor, Fin.scor), stele: Math.max(v.stele, Fin.stele), ture: v.ture || 0 }; }
    salveaza(); return Progres.noi(inainte, Progres.stele());
  }
  function arataFinal() {
    if (mod === 'final' || !S) return;
    const N = ctx.nivel, iN = nivele.findIndex((n) => n.id === N.id), cheie = N.id + (inDoi ? '+2' : ''), total = N.pacienti.total + (N.lame ? N.lame.total : 0);
    const vechi = N.zi ? { scor: salvat.zi && salvat.zi.d === N.zi ? salvat.zi.scor : 0, stele: 0 } : Object.assign({ scor: 0, stele: 0 }, salvat.niveluri[cheie]);
    const F = { cheie, zi: N.zi || null, iN, scor: S.scor, stele: S.stele, vechi, fise: S.fise.slice(), bonus: S.bonus, ramasi: N.infinit ? 0 : Math.max(0, total - S.fise.length), infinit: !!N.infinit, ore: N.infinit ? Math.floor(24 * (1 - S.ramas / N.durata_s) + 1e-6) : 0, smax: (S.stat || {}).smax || 0,
      eraDeschis: iN >= 0 && iN + 1 < nrNiv ? eDeschis(iN + 1) : true, arePe: Raport.areCazuri(S), rap: null };
    ecran('final'); Fin = F; Progres.dupaTura(Fin.fise); if (!Fin.zi) { const v = salvat.niveluri[cheie] || (salvat.niveluri[cheie] = { scor: 0, stele: 0, ture: 0 }); v.ture = (v.ture || 0) + 1; }
    Fin.noi = tineScor(); pauza = null; randFinal(true); arataIar();
  }
  function randFinal(prima) {
    const F = Fin, tratati = F.fise.filter((f) => f.ok).length;
    $('#f-titlu').textContent = F.rap ? 'Raport încheiat' : F.infinit ? (F.ore >= 24 ? 'Ați dus garda până la capăt!' : 'Garda s-a oprit după ' + F.ore + (F.ore === 1 ? ' oră' : F.ore >= 20 ? ' de ore' : ' ore')) : tratati === F.fise.length && !F.ramasi ? 'Toți pacienții tratați!' : F.zi ? 'Garda zilei, gata' : 'Tura s-a terminat';
    const e = $('#f-stele'); e.hidden = !!F.zi; e.innerHTML = [0, 1, 2].map((i) => STEA(i < F.stele)).join('');
    if (prima && !F.zi) for (let i = 0; i < F.stele; i++) setTimeout(() => { if (Fin === F) Sfx.cant('stea', { i }); }, 700 + i * 190);
    $('#f-scor').textContent = nr(F.scor);
    const alCui = F.zi ? 'Cel mai bun azi' : inDoi ? 'Recordul vostru în doi' : 'Recordul tău', record = F.scor > F.vechi.scor;
    $('#f-record').textContent = [F.rap ? 'raportul: +' + F.rap.pct : '', record && F.vechi.scor > 0 ? 'Record nou! Înainte: ' + nr(F.vechi.scor) : F.vechi.scor > 0 ? alCui + ': ' + nr(Math.max(F.vechi.scor, F.scor)) : F.smax >= 3 ? 'Cea mai lungă serie fără greșeală: ' + F.smax : ''].filter(Boolean).join(' · ');
    const leg = (id) => Raport.legaturi(ctx.cazuri[id])[0], inMat = (id, text) => { const l = leg(id); return l ? `<a class="f-mat" href="${esc(l.url)}" target="_blank" rel="noopener">${text || 'în material'} ›</a>` : ''; };
    let h = '';
    if (F.rap) {                  // după raport: noțiunile nespuse, cu locul lor din material
      h += `<div class="f-rand"><span class="f-pat">✓</span><span class="f-ce">${F.rap.spuse} din ${Raport.cate(F.rap.total, 'noțiune spusă', 'noțiuni spuse')}</span><b>+${F.rap.pct}</b></div>`;
      const pe = {}; F.rap.nespuse.forEach((x) => { (pe[x.c] || (pe[x.c] = [])).push(ctx.cazuri[x.c].raport[x.j]); });
      Object.keys(pe).forEach((id) => { h += `<div class="f-relua"><small>DE RELUAT · ${esc(Ward.cap(Raport.raspuns(ctx.cazuri[id])))}</small><ul>${pe[id].slice(0, 5).map((t) => `<li>${esc(Ward.cap(Raport.curat(t)))}</li>`).join('')}${pe[id].length > 5 ? `<li>și încă ${pe[id].length - 5}</li>` : ''}</ul>${inMat(id, 'Deschide nivelul din material')}</div>`; });
    } else {
      const F2 = F.fise.length > 14 ? F.fise.filter((f) => !f.ok || f.gres) : F.fise, bune = F.fise.length - F2.length;       // la garda de 24 de ore, doar ce n-a mers
      if (bune > 0) h += `<div class="f-rand"><span class="f-pat">✓</span><span class="f-ce">${Raport.cate(bune, 'caz rezolvat din prima', 'cazuri rezolvate din prima')}</span><b></b></div>`;
      h += F2.map((f) => `<div class="f-rand ${f.ok ? '' : 'rau'}"><span class="f-pat">${f.tip === 'lama' || ctx.cazuri[f.caz].rezolvare.tip === 'lama' ? 'L' : f.pat + 1}</span><span class="f-ce">${f.ok ? esc(Ward.cap(f.cu || '')) + (f.gres ? ' <i>(după ' + f.gres + (f.gres === 1 ? ' greșeală' : ' greșeli') + ')</i>' : f.nota ? ' <i>(merge, dar nu e cel de elecție)</i>' : ' <i>din prima</i>') : ctx.cazuri[f.caz].rezolvare.tip === 'lama' ? 'lamă neidentificată' : 'a plecat netratat'}${!f.ok || f.gres ? ' ' + inMat(f.caz) : ''}</span><b>${f.ok ? '+' + f.pts : '0'}</b></div>`).join('');
      if (F.bonus) h += `<div class="f-rand"><span class="f-pat">◷</span><span class="f-ce">timp rămas</span><b>+${F.bonus}</b></div>`;
      if (F.ramasi > 0) h += `<div class="f-rand gol"><span class="f-pat">·</span><span class="f-ce">${F.ramasi === 1 ? 'un pacient n-a mai apucat' : Raport.cate(F.ramasi, '', 'pacienți') + ' n-au mai apucat'} să fie văzut${F.ramasi === 1 ? '' : 'i'}</span><b></b></div>`;
    }
    $('#f-fise').innerHTML = h;
    // ce s-a deschis și ce s-a deblocat
    let d = ''; if (F.iN >= 0 && F.iN + 1 < nrNiv && !F.eraDeschis && eDeschis(F.iN + 1)) d += `<p class="f-deschis">S-a deschis nivelul ${nivele[F.iN + 1].nr}: ${esc(nivele[F.iN + 1].nume)}</p>`;
    if (F.noi && F.noi.length) d += F.noi.map((x) => `<div class="f-debl"><canvas width="150" height="150" data-fel="${x.fel}" data-id="${esc(x.id)}"></canvas><span><small>AI DEBLOCAT</small><b>${esc(Ward.cap(x.nume))}</b></span><button class="btn-doi" data-pune="${x.fel}" data-id="${esc(x.id)}">Pune ${x.fel === 'acc' ? 'pe tine' : 'halatul'}</button></div>`).join('');
    const n = $('#f-nou'); n.hidden = !d; n.innerHTML = d;
    n.querySelectorAll('canvas').forEach((c) => { const k = c.getContext('2d'), p = Personaj.profil(), lk = Object.assign({}, p.look, { [c.dataset.fel]: c.dataset.id }); k.fillStyle = '#000'; k.fillRect(0, 0, 150, 150); bust(k, { look: Look.bust(lk), kind: 'doc', col: p.col, x: 75, y: 92, s: 0.47, turn: 0.2, mouth: 'grin', eyes: 'happy', hold: 'tablet' }); });
    if (F.noi && F.noi.length) setTimeout(() => { if (Fin === F) Sfx.cant('deblocat'); }, prima ? 1500 : 500);
  }
  $('#f-nou').addEventListener('click', (e) => { const b = e.target.closest('[data-pune]'); if (!b) return; Personaj.pune(b.dataset.pune, b.dataset.id); b.textContent = 'Pus'; b.disabled = true; Sfx.cant('bifa'); });

  /* ---------- raportul de gardă ---------- */
  function optRaport() {
    const oasp = Camera.rol === 'oaspete', cu = inDoi && Camera.legat, num = (pid) => (S && S.juc[pid] && S.juc[pid].nume) || (pid === eu ? 'Tu' : 'Colegul');
    return { S, album: salvat.album, doi: cu, eu, nume: num, col: (pid) => (S && S.juc[pid] ? S.juc[pid].col : '#FFFFFF'), comanda: oasp ? (c) => Camera.trimite({ t: 'rapa', a: c.a, j: c.j }) : null,
      trimite: cu && !oasp ? (R) => Camera.trimite({ t: 'rap', R }) : null, peFinal: raportGata };
  }
  function cereRaport() {
    if (mod !== 'final' || !Fin || Raport.deschis) return;
    if (Camera.rol === 'oaspete') { if (Camera.legat) Camera.trimite({ t: 'rapa', a: 'start' }); return; }
    Sfx.cant('clic'); if (Fin.rap) { if (Fin.rap.rest) Raport.inca(); } else Raport.porneste(optRaport());
  }
  function raportGata(r) {        // punctele raportului intră în scorul turei; stelele se socotesc din nou
    if (!Fin) return; if (!r.cazuri) { randFinal(false); arataIar(); return; }        // „Ajunge” înainte de primul caz: raportul poate fi luat de la capăt
    const inainte = Fin.rap ? Fin.rap.pct : 0; Fin.scor += r.pct - inainte; Fin.rap = r;
    if (!Fin.infinit && !Fin.zi) Fin.stele = Math.max(Fin.stele, (ctx.nivel.stele || []).filter((x) => Fin.scor >= x).length);
    Progres.dupaRaport(r.spusePe); Fin.noi = tineScor(); randFinal(false); arataIar(); if (r.spuse) Sfx.cant('final');
  }

  /* ---------- un cadru ---------- */
  // sunetele celuilalt jucător care doar ar încurca (intratul lui în consult, ce ia el în mână) nu se cântă
  const suna = (e) => !(e.by != null && e.by !== eu && (e.t === 'consult' || e.t === 'iesit' || e.t === 'luat' || e.t === 'apucat'));
  function peEv(e) { const T = acum(); Ward.eveniment(e, T); Consult.eveniment(e, S, T); if (suna(e)) Sfx.cant(e.t, e); if (e.t === 'final' && Sesiune.rol !== 'oaspete') arataFinal(); }
  // muzica după ce se întâmplă pe secție; un ticăit când cronometrul unei urgențe e pe terminate
  let ticUrm = 0;
  function sunetul(T) {
    const j = mod === 'joc' && Vz, cr = j ? Vz.pac.filter((q) => q.crono && q.st === 'asteapta').reduce((m, q) => Math.min(m, q.rab), 1) : 1;
    Sfx.stare({ ecran: mod === 'joc' ? 'joc' : mod, liniste: Raport.deschis || Statie.activ, pauza: !!pauza, consult: !!j && Consult.deschis, pana: !!j && !Sim.curentOn(Vz), noapte: !!j && Sim.intuneric(Vz, ctx) > 0.5, grabit: !!j && ((!ctx.nivel.infinit && Vz.ramas < 40) || cr < 0.35) });
    if (cr < 0.35 && !pauza && T > ticUrm) { ticUrm = T + (cr < 0.15 ? 0.28 : 0.55); Sfx.cant('tic'); }
  }
  const bAct = $('#b-act'), bAr = $('#b-arunca'); let etich = '', pingVazut = null;
  function cadru(ts) {
    const T = ts / 1000, dt = Math.min(0.1, Math.max(0, T - tPrev)); tPrev = T;
    if (mod === 'joc') {
      if (Sesiune.rol === 'oaspete') {
        Sesiune.pasOaspete(dt, Input.citeste(), (text) => Camera.trimite(text));
        S = Sesiune.S; if (S && S.faza === 'final') arataFinal();
      } else {
        if (!demo) Sesiune.intrare(eu, Input.citeste()); else Input.citeste();
        for (let k = 0; k < viteza; k++) Sesiune.ruleaza(dt, peEv);
        S = Sesiune.S;
        const m = Sesiune.instantaneu(); if (m && Camera.legat) Camera.trimite(m);
      }
    }
    Vz = S && mod !== 'start' ? Sesiune.vedere(T) : null;
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    const ating = document.body.classList.contains('atingere');
    if (mod === 'start' || !Vz || !Vz.juc[eu]) drawCover(g, T, coperta());
    else {
      Consult.sync(Vz, T);
      const o = { eu, atingere: ating, retea: Camera.rol ? { stare: Camera.stare, ping: Camera.ping } : null };
      if (Consult.deschis) Consult.scena(g, Vz, T, o); else Ward.deseneaza(g, Vz, ctx, T, o);
      if (ating && mod === 'joc') {
        const P = Vz.juc[eu], pr = Sim.indemn(Vz, ctx, P), t = pr ? pr.text : ''; if (t !== etich) { etich = t; bAct.textContent = t || 'E'; bAct.classList.toggle('gol', !t); }
        bAr.hidden = !P.carry; bZi.hidden = !Vz.juc.some((x) => x.id !== eu && !x.bot); bZi.classList.toggle('cerut', Vz.cer.some((c) => c.de !== eu && c.luat == null));
      }
    }
    if (Personaj.deschis) Personaj.cadru(T); if (Raport.deschis) Raport.cadru(T); if (Statie.deschis) Statie.cadru(T); if (Ajutor.deschis) Ajutor.cadru(T); if (Lupa.deschis) Lupa.cadru(T);
    sunetul(T);
    if (mod === 'start' && Camera.rol && Camera.ping !== pingVazut) { pingVazut = Camera.ping; const e = document.querySelector('.cam-ping'); if (e && pingVazut != null) e.textContent = Math.round(pingVazut) + ' ms'; }
    requestAnimationFrame(cadru);
  }
  requestAnimationFrame(cadru);

  // ?cam=ABCD în adresă: intră direct în camera aceea
  const camLink = Retea.codBun(Q.get('cam')), cv = salvat.retea;
  if (camLink.length === 4) { Camera.deschide(); Camera.intra(camLink); }
  // pagina s-a reîncărcat cât eram într-o cameră (și telefoanele o fac singure): reintru, fără să mai întreb
  else if (cv && cv.cod && Date.now() - cv.t < 5 * 60e3) { singurInapoi = true; if (cv.rol === 'gazda') Camera.faCamera(cv.cod); else Camera.intra(cv.cod); }

  /* pentru teste: conduce jucătorul spre un punct prin aceeași cale ca maneta de pe ecran */
  function mergiLa(x, y, tol = 30) {
    return new Promise((res) => { const v = Input.virt; v.fortat = true; const pas = () => { const P = Vz && Vz.juc[eu]; if (!P) { v.mx = v.my = 0; v.fortat = false; return res(-1); } const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy); if (d < tol || mod !== 'joc' || P.consult != null) { v.mx = v.my = 0; v.sprint = false; v.fortat = false; res(d); return; } v.mx = dx / d; v.my = dy / d; v.sprint = d > 220; requestAnimationFrame(pas); }; pas(); });
  }
  window.GARDA = { get S() { return S; }, get V() { return Vz; }, get mod() { return mod; }, get eu() { return eu; }, get pauza() { return pauza; }, ctx, incepe, Input, mergiLa, Alegere, Camera, Sesiune, Personaj, ver: VER };
})();
