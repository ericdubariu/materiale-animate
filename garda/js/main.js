'use strict';
/* „Gardă în haos” · BUCLA PRINCIPALĂ
   Încarcă datele, ține o „gazdă” locală (simularea + boții), desenează la fiecare cadru și schimbă ecranele (start, joc, final).
   Pentru jocul în doi (pasul 3): gazda rămâne cea care cheamă Sim.pas; ceilalți îi trimit intrările lor și primesc starea S. */
(async function () {
  const VER = 'p2a';
  const $ = (s) => document.querySelector(s);
  const canvas = $('#c'), g = canvas.getContext('2d'), scenaEl = $('#scena');
  const demo = /[?&]demo=1/.test(location.search), viteza = Math.min(8, +(new URLSearchParams(location.search).get('viteza')) || 1);   // ?demo=1: joacă singur · ?viteza=3: pentru teste
  const eu = 0;                 // jucătorul de pe dispozitivul acesta (în doi, al doilea va fi 1)
  let S = null, ctx = null, mod = 'start', tPrev = 0, gata = false;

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
    document.body.classList.toggle('compact', sc < 0.5); document.body.classList.toggle('portret', portret);
  }
  window.addEventListener('resize', potriveste); window.addEventListener('orientationchange', () => setTimeout(potriveste, 250)); potriveste();

  function eroare(msg) { const e = $('#eroare'); e.hidden = false; e.textContent = msg; }
  const J = (f) => fetch('data/' + f + '?v=' + VER).then((r) => { if (!r.ok) throw new Error(f + ': ' + r.status); return r.json(); });
  let niv, caz, liste, materie;
  try { [niv, caz, liste, materie] = await Promise.all([J('niveluri.json'), J('cazuri.json'), J('liste.json'), J('materie.json')]); }
  catch (e) { eroare('Nu s-au putut încărca datele jocului (' + e.message + '). Reîncarcă pagina.'); return; }
  try { await Promise.all([document.fonts.load('800 40px "Bricolage Grotesque"'), document.fonts.load('600 20px Inter'), document.fonts.load('700 20px Inter'), document.fonts.load('500 20px Inter')]); } catch (e) { /* merge și cu fontul sistemului */ }

  const nivel = niv.niveluri[0];
  ctx = { nivel, harta: niv.harti[nivel.harta], cazuri: Object.fromEntries(caz.cazuri.map((c) => [c.id, c])), liste };
  // ?caz=id1,id2 (pentru probe): pacienții vin doar din cazurile acestea, chiar dacă nu sunt gata, cu listele întregi
  const fortat = (new URLSearchParams(location.search).get('caz') || '').split(',').filter((id) => ctx.cazuri[id]);
  Alegere.init({ el: $('#alegere'), materie, cazuri: caz.cazuri, liste, salvat, salveaza, peSchimbare: arataAlegerea });
  Consult.init({ el: $('#panou'), ctx, trimite: (a) => Input.act(a), eu });
  Input.init({ peTasta });
  $('#nivel-nume').innerHTML = '<b>Nivelul ' + nivel.nr + '</b> · ' + nivel.nume; $('#nivel-idee').textContent = nivel.idee;
  const bs = $('#b-start'); bs.innerHTML = 'Începe tura <kbd>E</kbd>';
  bs.addEventListener('click', incepe); $('#b-iar').addEventListener('click', incepe);
  const bal = $('#b-alegere'); bal.disabled = false; bal.addEventListener('click', () => { Alegere.deschide(); bal.blur(); });
  $('#b-materie').addEventListener('click', () => { ecran('start'); Alegere.deschide(); });
  // ce e ales acum, pe ecranul de start; fără niciun caz, tura nu pornește
  function arataAlegerea() {
    const R = Alegere.rezumat(), n = fortat.length || R.cazuri;
    $('#alegere-rezumat').textContent = fortat.length ? 'cazuri de probă: ' + fortat.join(', ') : R.text + ' · ' + R.cazuriTxt;
    bal.classList.toggle('zero', !n); bs.disabled = !n; $('#b-iar').disabled = !n;
  }
  arataAlegerea();
  const bsn = $('#b-sunet'); Sfx.mut = salvat.sunet === false; bsn.classList.toggle('mut', Sfx.mut);
  bsn.addEventListener('click', () => { Sfx.mut = !Sfx.mut; salvat.sunet = !Sfx.mut; salveaza(); bsn.classList.toggle('mut', Sfx.mut); Sfx.porneste(); bsn.blur(); });
  gata = true;

  function ecran(m) { mod = m; document.body.classList.toggle('in-start', m === 'start'); document.body.classList.toggle('in-joc', m === 'joc'); document.body.classList.toggle('in-final', m === 'final'); $('#start').hidden = m !== 'start'; $('#final').hidden = m !== 'final'; }
  function incepe() {
    if (!gata || Alegere.deschis) return;
    const alese = fortat.length ? fortat : Alegere.cazuriAlese();
    if (!alese.length) { if (mod !== 'start') ecran('start'); Alegere.deschide(); return; }
    // tura pornește cu cazurile alese și cu listele care țin de LP-urile alese (ctx e același obiect pe care îl citesc Consult și Sesiune)
    ctx.nivel = Object.assign({}, nivel, { cazuri: alese });
    ctx.liste = Object.assign({}, liste, { liste: fortat.length ? liste.liste : Alegere.listeFiltrate() });
    Sfx.porneste(); Input.golește();
    const boti = [Bot.coleg(1)]; if (demo) boti.push(Bot.doctor(eu));
    S = Sesiune.porneste(ctx, { seed: (Date.now() % 2147483647) | 0, jucatori: [{ nume: 'TU' }, { nume: 'COLEG', bot: true }], boti });
    ecran('joc'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function peTasta(e) {
    if (mod === 'joc') return false;
    if (Alegere.deschis) { Alegere.tasta(e); return true; }
    const k = e.key.toLowerCase();
    if (gata && !e.repeat && k === 'm') { e.preventDefault(); if (mod !== 'start') ecran('start'); Alegere.deschide(); return true; }
    if (gata && !e.repeat && (k === 'e' || k === 'enter' || (k === ' ' && mod === 'start'))) { e.preventDefault(); incepe(); }
    return true;
  }
  const nr = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const STEA = (plina) => `<svg viewBox="0 0 40 40" class="${plina ? 'plina' : ''}"><path d="M20 3l5.2 10.9 12 1.6-8.8 8.3 2.2 11.9L20 30.9 9.4 36.7l2.2-11.9-8.8-8.3 12-1.6z"/></svg>`;
  function arataFinal() {
    const vechi = salvat.niveluri[nivel.id] || { scor: 0, stele: 0 }, record = S.scor > vechi.scor;
    salvat.niveluri[nivel.id] = { scor: Math.max(vechi.scor, S.scor), stele: Math.max(vechi.stele, S.stele), ture: (vechi.ture || 0) + 1 }; salveaza();
    const tratati = S.fise.filter((f) => f.ok).length;
    $('#f-titlu').textContent = tratati === nivel.pacienti.total ? 'Toți pacienții tratați!' : 'Tura s-a terminat';
    $('#f-stele').innerHTML = [0, 1, 2].map((i) => STEA(i < S.stele)).join('');
    $('#f-scor').textContent = nr(S.scor);
    $('#f-record').textContent = record && vechi.scor > 0 ? 'Record nou! Înainte: ' + nr(vechi.scor) : vechi.scor > 0 ? 'Recordul tău: ' + nr(Math.max(vechi.scor, S.scor)) : '';
    let h = S.fise.map((f) => `<div class="f-rand ${f.ok ? '' : 'rau'}"><span class="f-pat">${f.pat + 1}</span><span class="f-ce">${f.ok ? esc(Ward.cap(f.cu || '')) + (f.gres ? ' <i>(după ' + f.gres + (f.gres === 1 ? ' greșeală' : ' greșeli') + ')</i>' : f.nota ? ' <i>(merge, dar nu e cel de elecție)</i>' : ' <i>din prima</i>') : 'a plecat netratat'}</span><b>${f.ok ? '+' + f.pts : '0'}</b></div>`).join('');
    if (S.bonus) h += `<div class="f-rand"><span class="f-pat">◷</span><span class="f-ce">timp rămas</span><b>+${S.bonus}</b></div>`;
    const ramasi = nivel.pacienti.total - S.fise.length; if (ramasi > 0) h += `<div class="f-rand gol"><span class="f-pat">·</span><span class="f-ce">${ramasi === 1 ? 'un pacient n-a mai apucat' : ramasi + ' pacienți n-au mai apucat'} să fie văzut${ramasi === 1 ? '' : 'i'}</span><b></b></div>`;
    $('#f-fise').innerHTML = h;
    ecran('final');
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const bAct = $('#b-act'), bAr = $('#b-arunca'); let etich = '';
  function cadru(ts) {
    const T = ts / 1000, dt = Math.min(0.1, Math.max(0, T - tPrev)); tPrev = T;
    if (mod === 'joc') {
      if (!demo) Sesiune.intrare(eu, Input.citeste()); else Input.citeste();
      for (let k = 0; k < viteza; k++) Sesiune.ruleaza(dt, (e) => { Ward.eveniment(e, T); Consult.eveniment(e, S, T); Sfx.cant(e.t); if (e.t === 'final') arataFinal(); });
      S = Sesiune.S;
    }
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    const ating = document.body.classList.contains('atingere');
    if (mod === 'start' || !S) drawCover(g, T);
    else {
      Consult.sync(S, T);
      if (Consult.deschis) Consult.scena(g, S, T); else Ward.deseneaza(g, S, ctx, T, { eu, atingere: ating });
      if (ating && mod === 'joc') { const P = S.juc[eu], pr = Sim.indemn(S, ctx, P), t = pr ? pr.text : ''; if (t !== etich) { etich = t; bAct.textContent = t || 'E'; bAct.classList.toggle('gol', !t); } bAr.hidden = !P.carry; }
    }
    requestAnimationFrame(cadru);
  }
  requestAnimationFrame(cadru);
  /* pentru teste: conduce jucătorul spre un punct prin aceeași cale ca maneta de pe ecran */
  function mergiLa(x, y, tol = 30) {
    return new Promise((res) => { const v = Input.virt; v.fortat = true; const pas = () => { const P = S && S.juc[eu]; if (!P) return res(-1); const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy); if (d < tol || mod !== 'joc' || P.consult != null) { v.mx = v.my = 0; v.sprint = false; v.fortat = false; res(d); return; } v.mx = dx / d; v.my = dy / d; v.sprint = d > 220; requestAnimationFrame(pas); }; pas(); });
  }
  window.GARDA = { get S() { return S; }, get mod() { return mod; }, ctx, incepe, Input, mergiLa, Alegere, ver: VER };
})();
