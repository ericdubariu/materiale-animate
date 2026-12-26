'use strict';
/* „Gardă în haos” · CAMERA: cine cu cine joacă
   Ține camera (codul de 4 litere), intratul, pulsul legăturii, reluarea ei când pică, și fereastra „În doi, online”.
   Gazda rămâne cu camera deschisă cât ține pagina; oaspetele care pierde legătura reîncearcă singur, cu același cod.
   Mesajele de joc (start, stări, rapoarte, pauză) nu se înțeleg aici: trec la bucla principală prin o.peMesaj.
   Protocolul de intrare: oaspetele trimite „salut” (versiunea, un jeton al lui, personajul), gazda răspunde „bun” (personajul ei,
   ce a ales) sau „refuz” (altă versiune a jocului, camera plină). Pulsul: „p” la o secundă, cu răspuns „q”; 5 secunde de tăcere = legătură căzută. */
const Camera = (() => {
  let o, rol = null, cod = '', transport = null, L = null, stare = 'nimic', coleg = null, legat = false, lobby = null, eroare = '', deschis = false;
  let ultimPrimit = 0, ceasReia = 0, ceasBun = 0, panaLa = 0, ping = null, semnal = true, refacere = 0, codScris = '', cheie = '', codVechi = null, nrReluari = 0, nrPuls = 0;
  const acum = () => performance.now();
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ERORI = {
    'fara-camera': 'Nu găsesc nicio cameră cu codul acesta. Verifică literele și dacă gazda mai are jocul deschis.',
    'fara-legatura': 'Camera există, dar cele două dispozitive nu s-au putut lega direct. Schimbați între voi cine face camera; dacă tot nu merge, treceți unul pe altă rețea (de pe date mobile pe Wi-Fi sau invers).',
    server: 'Serverul prin care se găsesc camerele nu răspunde acum. Mai încearcă peste puțin.',
    biblioteca: 'Partea de rețea a jocului nu s-a putut încărca. Verifică internetul și reîncarcă pagina.',
    browser: 'Browserul acesta nu poate face legătura directă între dispozitive. Încearcă din Chrome, Edge, Firefox sau Safari, aduse la zi.',
    plin: 'În camera asta sunt deja doi jucători.',
    versiune: 'Tu și gazda aveți versiuni diferite ale jocului. Reîncărcați amândoi pagina și intrați din nou.',
    'cod-luat': 'Nu am putut deschide camera. Mai încearcă o dată.',
  };

  function init(opt) {
    o = opt; o.el.addEventListener('click', peClick); o.el.addEventListener('input', peInput);
    setInterval(puls, 1000);
  }
  const schimbat = () => { randeaza(); if (o.peSchimbare) o.peSchimbare(); };
  function jeton() { if (!o.salvat.jeton) { o.salvat.jeton = Math.random().toString(36).slice(2, 10); o.salveaza(); } return o.salvat.jeton; }
  function tineMinte() { o.salvat.retea = rol ? { cod, rol, t: Date.now() } : null; o.salveaza(); }
  function profilBun(m) {
    m = m || {};
    return { nume: String(m.nume == null ? '' : m.nume).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12), col: /^#[0-9A-Fa-f]{6}$/.test(m.col) ? m.col : '#FF8A00', look: Look.norm(m.look),
      site: m.site && typeof m.site === 'object' && m.site.niv && typeof m.site.niv === 'object' ? { niv: m.site.niv } : null, jeton: String(m.jeton || '') };
  }
  const numeColeg = () => (coleg && coleg.nume) || (rol === 'gazda' ? 'Colegul' : 'Gazda');
  function inchideLegatura() { const v = L; L = null; legat = false; ping = null; if (v) { v.peInchis = null; v.peMesaj = null; v.inchide(); } }
  function curata() {
    clearTimeout(ceasReia); clearTimeout(ceasBun); inchideLegatura(); if (transport) { const t = transport; transport = null; t.inchide(); }
    rol = null; cod = ''; coleg = null; lobby = null; stare = 'nimic'; semnal = true;
  }

  /* ---------- gazda ---------- */
  function faCamera(vechi) {
    curata(); rol = 'gazda'; cod = vechi || Retea.codNou(); codVechi = vechi || null; stare = 'deschid'; eroare = ''; refacere = 0; schimbat(); deschideGazda();
  }
  function deschideGazda() {
    if (transport) { const t = transport; transport = null; t.inchide(); }
    const codMeu = cod;
    transport = Retea.gazda(cod, {
      peDeschis() { if (rol !== 'gazda' || cod !== codMeu) return; semnal = true; if (stare === 'deschid') { stare = 'astept'; tineMinte(); } schimbat(); },
      peSemnal(ok) { if (rol !== 'gazda' || cod !== codMeu) return; semnal = !!ok; schimbat(); },
      peOaspete(Ln) { if (rol !== 'gazda' || cod !== codMeu) { Ln.inchide(); return; } primire(Ln); },
      peEroare(fel) {
        if (rol !== 'gazda' || cod !== codMeu) return;
        if (stare !== 'deschid') { if (fel === 'server') { semnal = false; schimbat(); } return; }        // camera merge deja: doar intratul celor noi are de suferit
        if ((fel === 'cod-luat' || fel === 'server') && ++refacere <= 7) {
          if (fel === 'cod-luat' && (!codVechi || refacere > 4)) { cod = Retea.codNou(); codVechi = null; }     // cod luat de altcineva: altul; la redeschidere mai aștept câteva secunde să se elibereze cel vechi
          setTimeout(() => { if (rol === 'gazda' && stare === 'deschid') deschideGazda(); }, fel === 'server' ? 2500 : codVechi ? 1500 : 60); schimbat(); return;
        }
        const e = ERORI[fel] || ERORI.server; curata(); eroare = e; tineMinte(); schimbat();
      },
    });
  }
  function primire(Ln) {
    const t = setTimeout(() => Ln.inchide(), 6000);
    Ln.peInchis = () => clearTimeout(t);
    Ln.peMesaj = (text) => {
      let m; try { m = JSON.parse(text); } catch (e) { return; }
      if (!m || m.t !== 'salut') return; clearTimeout(t);
      const refuz = (motiv) => { Ln.trimite(JSON.stringify({ t: 'refuz', motiv, v: o.ver })); setTimeout(() => Ln.inchide(), 600); };
      if (m.v !== o.ver) return refuz('versiune');
      if (L && L.deschisa && coleg && coleg.jeton !== String(m.jeton || '') && acum() - ultimPrimit < 3000) return refuz('plin');
      inchideLegatura();
      L = Ln; coleg = profilBun(m); legat = true; stare = 'legat'; ultimPrimit = acum();
      Ln.peMesaj = primit; Ln.peInchis = () => { if (L === Ln) cazut(); };
      Ln.trimite(JSON.stringify({ t: 'bun', v: o.ver, pid: 1, cod, gazda: o.profil(), lobby: o.lobby() }));
      schimbat(); o.peColeg(true, 'intrat');
    };
  }

  /* ---------- oaspetele ---------- */
  function intra(c) {
    c = Retea.codBun(c); codScris = c;
    if (c.length !== 4) { eroare = 'Codul camerei are 4 litere.'; cheie = ''; return schimbat(); }
    curata(); rol = 'oaspete'; cod = c; stare = 'caut'; eroare = ''; refacere = 0; schimbat();
    transport = Retea.oaspete(cod, { peLegat, peEroare: eroareOaspete });
  }
  function peLegat(Ln) {
    if (rol !== 'oaspete') { Ln.inchide(); return; }
    inchideLegatura(); L = Ln; ultimPrimit = acum();
    Ln.peMesaj = primit; Ln.peInchis = () => { if (L === Ln) cazut(); };
    const p = o.profil(); Ln.trimite(JSON.stringify({ t: 'salut', v: o.ver, jeton: jeton(), nume: p.nume, col: p.col, look: p.look, site: o.site ? o.site() : null }));
    clearTimeout(ceasBun); ceasBun = setTimeout(() => { if (L === Ln && !legat) cazut(); }, 6000);       // gazda n-a răspuns la salut
  }
  function eroareOaspete(fel) {
    if (rol !== 'oaspete') return;
    if (stare === 'caut') {
      if (fel === 'server' && ++refacere <= 2) { setTimeout(() => { if (rol === 'oaspete' && stare === 'caut' && transport) transport.reincearca(); }, 2000); return; }
      const c = cod; curata(); eroare = ERORI[fel] || ERORI.server; codScris = c; tineMinte(); schimbat(); if (o.peLegatura) o.peLegatura('esec');
    } else if (stare === 'reiau') { clearTimeout(ceasReia); ceasReia = setTimeout(reia, 1500); }
  }
  function reia() {
    clearTimeout(ceasReia); if (rol !== 'oaspete' || stare !== 'reiau') return;
    if (acum() > panaLa) { stare = 'pierdut'; schimbat(); o.peLegatura('pierdut'); return; }
    nrReluari++; if (transport) transport.reincearca();
    ceasReia = setTimeout(() => { if (stare === 'reiau' && !L) reia(); }, 16000);       // dacă încercarea nu spune nimic
  }

  /* ---------- comune ---------- */
  function cazut() {
    clearTimeout(ceasBun); const era = legat; inchideLegatura();
    if (rol === 'gazda') { stare = 'astept'; schimbat(); o.peColeg(false, 'cazut'); }
    else if (rol === 'oaspete') {
      if (stare === 'caut') { const c = cod; curata(); eroare = ERORI['fara-legatura']; codScris = c; schimbat(); return; }
      if (stare !== 'reiau') { stare = 'reiau'; panaLa = acum() + 75000; schimbat(); if (era) o.peLegatura('reiau'); }
      clearTimeout(ceasReia); ceasReia = setTimeout(reia, 400);
    }
  }
  function primit(text) {
    ultimPrimit = acum();
    let m; try { m = JSON.parse(text); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    switch (m.t) {
      case 'p': if (L) L.trimite('{"t":"q","c":' + (+m.c || 0) + '}'); return;
      case 'q': { const d = acum() - (+m.c || 0); if (d >= 0 && d < 20000) ping = ping == null ? d : ping * 0.7 + d * 0.3; return; }
      case 'bun': {
        if (rol !== 'oaspete') return; clearTimeout(ceasBun); clearTimeout(ceasReia);
        const reluat = stare === 'reiau' || stare === 'pierdut'; legat = true; coleg = profilBun(m.gazda); lobby = m.lobby || null; stare = 'legat'; eroare = ''; tineMinte(); schimbat();
        o.peLegatura(reluat ? 'reluat' : 'legat'); return;
      }
      case 'refuz': { if (rol !== 'oaspete') return; const c = cod, e = m.motiv === 'versiune' ? ERORI.versiune : ERORI.plin; curata(); eroare = e; codScris = c; tineMinte(); schimbat(); o.peLegatura('refuzat'); return; }
      case 'pa': {
        if (rol === 'gazda') { inchideLegatura(); coleg = null; stare = 'astept'; schimbat(); o.peColeg(false, 'plecat'); }
        else if (rol === 'oaspete') { curata(); eroare = 'Gazda a închis camera.'; tineMinte(); schimbat(); o.peLegatura('inchis'); }
        return;
      }
      case 'profil': { if (!coleg) return; const j = coleg.jeton, s = coleg.site; coleg = profilBun(m); coleg.jeton = j; if (!coleg.site) coleg.site = s; schimbat(); if (rol === 'gazda') o.peColeg(true, 'profil'); return; }
      case 'lobby': { if (rol !== 'oaspete') return; lobby = m.lobby || lobby; schimbat(); o.peMesaj(m); return; }
      default: o.peMesaj(m);
    }
  }
  function puls() {
    if (rol && (stare === 'legat' || stare === 'astept') && ++nrPuls % 20 === 0) tineMinte();        // camera e „proaspătă”: după o reîncărcare a paginii se reintră singur (vezi main.js)
    if (!L || !L.deschisa) return;
    L.trimite('{"t":"p","c":' + Math.round(acum()) + '}');
    if (legat && acum() - ultimPrimit > 5000) cazut();
  }
  function trimite(x) { if (!L || !legat) return false; return L.trimite(typeof x === 'string' ? x : JSON.stringify(x)); }
  function iesi() {
    if (!rol) return;
    if (L && L.deschisa) L.trimite('{"t":"pa"}');
    const t = transport, v = L; transport = null; L = null; legat = false; if (v) { v.peInchis = null; v.peMesaj = null; }
    setTimeout(() => { if (v) v.inchide(); if (t) t.inchide(); }, 250);            // lasă „pa” să plece
    const era = rol; curata(); eroare = ''; tineMinte(); schimbat();
    if (era === 'gazda') o.peColeg(false, 'camera-inchisa'); else o.peLegatura('iesit');
  }
  // personajul meu s-a schimbat (în camera de așteptare): îl află și celălalt
  function profilSchimbat() { if (legat) { const p = o.profil(); trimite({ t: 'profil', nume: p.nume, col: p.col, look: p.look }); } }
  function anuntaLobby(inPlus) { if (rol === 'gazda' && legat) trimite(Object.assign({ t: 'lobby', lobby: o.lobby() }, inPlus || {})); }

  /* ---------- fereastra ---------- */
  function randeaza() {
    if (!deschis) return;
    const k = [rol, stare, legat, cod, eroare, semnal, coleg && coleg.nume].join('|'); if (k === cheie) return; cheie = k;
    let h = `<div class="re-cutie" role="dialog" aria-label="În doi, online"><button class="re-x" data-a="inchide" aria-label="Închide">×</button>`;
    if (!rol) {
      const r = o.salvat.retea, vechi = r && r.cod && Date.now() - r.t < 3 * 3600e3 ? r : null;
      h += `<h1>În doi, online</h1><p class="re-sub">Fiecare pe dispozitivul lui. Unul face camera și îi spune celuilalt codul de 4 litere.</p><div class="re-doua">`;
      h += `<button class="re-mare" data-a="fa"><b>Fac eu camera</b><small>primești un cod pe care i-l spui colegului</small></button>`;
      h += `<div class="re-mare re-am"><b>Am un cod</b><div class="re-rand"><input id="re-cod" type="text" maxlength="4" value="${esc(codScris)}" placeholder="····" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Codul camerei"><button class="btn-mare" data-a="intra">Intră</button></div></div></div>`;
      if (vechi) h += `<button class="btn-doi re-vechi" data-a="${vechi.rol === 'gazda' ? 'refa' : 'reintra'}">${vechi.rol === 'gazda' ? 'Redeschide camera' : 'Reintră în camera'} <b>${esc(vechi.cod)}</b></button>`;
      if (eroare) h += `<p class="re-msg rau">${esc(eroare)}</p>`;
      h += `<p class="re-mic">Jocul leagă cele două dispozitive direct între ele: fără cont și fără nimic ținut pe vreun server. Numele pe care vi le puneți rămân între voi doi.</p>`;
    } else if (rol === 'gazda') {
      h += `<h1>Camera ta</h1><div class="re-codmare" aria-label="Codul camerei: ${esc(cod)}">${cod.split('').map((c) => `<b>${c}</b>`).join('')}</div>`;
      if (stare === 'deschid') h += `<div class="re-stare"><i class="rot"></i>Deschid camera…</div>`;
      else if (legat) h += `<div class="re-stare bun"><i class="re-da"></i>${esc(numeColeg())} e în cameră.</div>`;
      else h += `<p class="re-sub">Spune-i colegului codul. El apasă „În doi” și scrie codul la „Am un cod”.</p><div class="re-stare"><i class="rot"></i>${coleg ? esc(numeColeg()) + ' a pierdut legătura. Îl aștept înapoi…' : 'Aștept colegul…'}</div>`;
      if (!semnal && stare !== 'deschid') h += `<p class="re-msg">Serverul prin care se găsesc camerele nu răspunde acum. Cine e deja în cameră rămâne; cine vrea să intre mai așteaptă puțin.</p>`;
      h += `<div class="re-but"><button class="btn-mare" data-a="inchide">Gata</button><button class="btn-doi" data-a="copiaza">Copiază linkul camerei</button><button class="btn-doi" data-a="iesi">Închide camera</button></div>`;
      h += `<p class="re-mic">Camera ține cât ții pagina asta deschisă. Poți porni tura și până intră colegul: îi ține locul botul, iar el intră pe parcurs.</p>`;
    } else {
      h += `<h1>Camera ${esc(cod)}</h1>`;
      if (stare === 'caut') h += `<div class="re-stare"><i class="rot"></i>Caut camera…</div>`;
      else if (stare === 'legat') h += `<div class="re-stare bun"><i class="re-da"></i>Ești în cameră cu ${esc(numeColeg())}.</div><p class="re-sub">Gazda alege din ce vin pacienții și pornește tura.</p>`;
      else if (stare === 'reiau') h += `<div class="re-stare"><i class="rot"></i>Legătura a căzut. Reîncerc…</div>`;
      else if (stare === 'pierdut') h += `<p class="re-msg rau">Nu mai găsesc camera. Poate gazda a închis jocul sau unuia dintre voi i-a picat internetul.</p>`;
      h += `<div class="re-but">${stare === 'pierdut' ? '<button class="btn-mare" data-a="iar">Încearcă din nou</button>' : '<button class="btn-mare" data-a="inchide">Gata</button>'}<button class="btn-doi" data-a="iesi">Ieși din cameră</button></div>`;
    }
    o.el.innerHTML = h + `</div>`;
    const f = o.el.querySelector(rol ? '.btn-mare' : '#re-cod'); if (f && !document.body.classList.contains('atingere')) f.focus({ preventScroll: true });
  }
  function fa(a) {
    if (a === 'inchide') return inchide();
    if (a === 'fa') return faCamera(null);
    if (a === 'refa') return faCamera(o.salvat.retea && o.salvat.retea.cod);
    if (a === 'reintra') return intra(o.salvat.retea && o.salvat.retea.cod);
    if (a === 'intra') { const i = o.el.querySelector('#re-cod'); return intra(i ? i.value : codScris); }
    if (a === 'iesi') { iesi(); return; }
    if (a === 'iar') { if (rol === 'oaspete') { stare = 'reiau'; panaLa = acum() + 75000; schimbat(); reia(); } return; }
    if (a === 'copiaza') {
      const link = location.origin + location.pathname + '?cam=' + cod, b = o.el.querySelector('[data-a="copiaza"]'), gata = (ok) => { if (b) b.textContent = ok ? 'Link copiat' : link; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(() => gata(true), () => gata(false)); else gata(false);
    }
  }
  function peClick(e) { const b = e.target.closest('[data-a]'); if (!b || b.disabled) { if (e.target === o.el) inchide(); return; } e.preventDefault(); fa(b.dataset.a); }
  function peInput(e) { if (e.target && e.target.id === 're-cod') { const v = Retea.codBun(e.target.value); if (v !== e.target.value) e.target.value = v; codScris = v; } }
  function deschide() { deschis = true; cheie = ''; if (!rol) eroare = eroare || ''; o.el.hidden = false; document.body.classList.add('in-retea'); randeaza(); }
  function inchide() { deschis = false; o.el.hidden = true; o.el.innerHTML = ''; document.body.classList.remove('in-retea'); if (!rol) eroare = ''; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (o.peSchimbare) o.peSchimbare(); }
  function tasta(e) {
    if (!deschis) return false;
    if (e.key === 'Escape') { inchide(); e.preventDefault(); }
    else if (e.key === 'Enter' && e.target && e.target.id === 're-cod') { fa('intra'); e.preventDefault(); }
    return true;
  }

  return { init, deschide, inchide, tasta, trimite, iesi, intra, faCamera, profilSchimbat, anuntaLobby,
    get deschis() { return deschis; }, get rol() { return rol; }, get cod() { return cod; }, get legat() { return legat; }, get coleg() { return coleg; }, get stare() { return stare; },
    get lobby() { return lobby; }, get ping() { return ping; }, get semnal() { return semnal; }, get eroare() { return eroare; }, get reluari() { return nrReluari; },
    // pentru probe: taie legătura (curat = se închide, celălalt află pe loc; mut = tace fără să se închidă, ca un internet picat)
    proba: { taie(felul) { if (!L) return false; if (felul === 'mut') L.mut = true; else { const v = L; v.inchide(); if (v.peInchis) v.peInchis(); else cazut(); } return true; } } };
})();
