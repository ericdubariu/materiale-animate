'use strict';
/* „Gardă în haos” · REȚEAUA (transportul pentru jocul în doi)
   O cameră are un cod de 4 litere. Gazda ia pe serverul de semnalizare identitatea „gih1-<cod>”, oaspetele o caută acolo.
   Două feluri de legătură, cu aceeași formă { trimite(text), inchide(), deschisa, peMesaj, peInchis }:
   · peer  = PeerJS: semnalizarea lor gratuită (0.peerjs.com), apoi WebRTC direct între cele două dispozitive
             (STUN public și TURN-ul implicit al PeerJS, din configurația bibliotecii).
   · local = BroadcastChannel între două file ale aceluiași browser, pentru probe fără internet: ?net=local
   Mesajele sunt texte JSON trimise neordonat: unul întârziat pe drum nu le ține pe loc pe următoarele, deci protocolul
   de deasupra (session.js, camera.js) nu se bazează pe ordinea lor.
   Pentru probe: ?lag=120&jit=40 întârzie fiecare mesaj trimis (ms, plus un tremur la întâmplare).
   Loc pentru un TURN propriu, dacă două rețele nu se pot lega direct: lista TURN_IN_PLUS de mai jos. */
const Retea = (() => {
  const PREFIX = 'gih1-', LITERE = 'BCDFGHJKLMNPRSTVXZ', MARE = 12000;
  const TURN_IN_PLUS = [];      // de pus aici la nevoie: { urls: 'turn:server:3478', username: '…', credential: '…' }
  const q = new URLSearchParams(location.search);
  const fel = q.get('net') === 'local' ? 'local' : 'peer';
  const LAG = Math.max(0, +q.get('lag') || 0), JIT = Math.max(0, +q.get('jit') || 0);
  let lib = null;

  const codNou = () => { let s = ''; for (let i = 0; i < 4; i++) s += LITERE[Math.floor(Math.random() * LITERE.length)]; return s; };
  const codBun = (s) => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  function biblioteca() {
    if (window.Peer) return Promise.resolve();
    return lib || (lib = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'js/vendor/peerjs.min.js?v=1.5.5'; s.async = true;
      s.onload = () => (window.Peer ? res() : rej(new Error('biblioteca'))); s.onerror = () => { lib = null; s.remove(); rej(new Error('biblioteca')); };
      document.head.appendChild(s);
    }));
  }
  function optiuni() {
    const baza = (window.peerjs && peerjs.util && peerjs.util.defaultConfig) || {};
    const ice = (baza.iceServers || []).concat([{ urls: ['stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], TURN_IN_PLUS);
    return { debug: 0, config: Object.assign({}, baza, { iceServers: ice }) };
  }

  /* o legătură deschisă: mesajele mari merg pe bucăți; la probe, cu întârziere */
  function legatura(brut) {
    const parti = {}; let nrMare = 0;
    const L = {
      deschisa: true, mut: false, peMesaj: null, peInchis: null, primit: 0, trimis: 0,
      trimite(text) {
        if (!L.deschisa || L.mut) return false;
        const da = (s) => { if (!L.deschisa || L.mut) return; try { brut.send(s); L.trimis += s.length; } catch (e) { /* canalul s-a închis între timp */ } };
        const tot = () => {
          if (text.length <= MARE) return da(text);
          const id = ++nrMare, n = Math.ceil(text.length / MARE);
          for (let i = 0; i < n; i++) da('#' + id + ':' + i + ':' + n + ':' + text.slice(i * MARE, (i + 1) * MARE));
        };
        if (LAG || JIT) setTimeout(tot, LAG + Math.random() * JIT); else tot();
        return true;
      },
      inchide() { if (!L.deschisa) return; L.deschisa = false; try { brut.close(); } catch (e) { /* era deja închis */ } },
      _primit(d) {
        if (!L.deschisa || L.mut || typeof d !== 'string') return; L.primit += d.length;
        if (d[0] === '#') {
          const m = /^#(\d+):(\d+):(\d+):/.exec(d); if (!m) return;
          const p = parti[m[1]] || (parti[m[1]] = { n: +m[3], v: [], cate: 0 });
          if (p.v[+m[2]] == null) { p.v[+m[2]] = d.slice(m[0].length); p.cate++; }
          if (p.cate < p.n) return; delete parti[m[1]]; d = p.v.join('');
        }
        if (L.peMesaj) L.peMesaj(d);
      },
      _inchis() { if (!L.deschisa) return; L.deschisa = false; if (L.peInchis) L.peInchis(); },
    };
    return L;
  }
  const dinPeer = (c) => { const L = legatura({ send: (s) => c.send(s), close: () => c.close() }); c.on('data', (d) => L._primit(d)); c.on('close', () => L._inchis()); c.on('error', () => { /* urmează „close” */ }); return L; };
  const eServer = (t) => t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed' || t === 'ssl-unavailable';

  /* ---------- PeerJS ---------- */
  function gazdaPeer(cod, cb) {
    let peer = null, oprit = false, reia = 0;
    biblioteca().then(() => {
      if (oprit) return;
      try { peer = new Peer(PREFIX + cod, optiuni()); } catch (e) { cb.peEroare('browser'); return; }
      peer.on('open', () => { reia = 0; cb.peDeschis(); });
      peer.on('connection', (c) => { const L = dinPeer(c); if (c.open) cb.peOaspete(L); else c.on('open', () => cb.peOaspete(L)); });
      peer.on('disconnected', () => {          // semnalizarea a căzut: legăturile directe merg mai departe, dar nimeni nou nu poate intra până nu revine
        if (oprit || !peer || peer.destroyed) return; cb.peSemnal(false);
        setTimeout(() => { if (!oprit && peer && !peer.destroyed && peer.disconnected) { try { peer.reconnect(); } catch (e) { /* se reîncearcă la următorul „disconnected” */ } } }, Math.min(8000, 1000 * Math.pow(1.6, reia++)));
      });
      peer.on('error', (e) => { const t = e && e.type; if (oprit) return; if (t === 'unavailable-id') cb.peEroare('cod-luat'); else if (t === 'browser-incompatible') cb.peEroare('browser'); else if (eServer(t)) cb.peEroare('server'); });
    }, () => { if (!oprit) cb.peEroare('biblioteca'); });
    return { inchide() { oprit = true; if (peer) { try { peer.destroy(); } catch (e) { /* era deja închis */ } } } };
  }
  function oaspetePeer(cod, cb) {
    let peer = null, oprit = false, ceas = 0, anul = null;
    function leaga() {
      if (oprit) return; clearTimeout(ceas);
      if (!peer || peer.destroyed) return porneste();
      if (peer.disconnected || !peer.open) {             // întâi înapoi la serverul de semnalizare; la „open” se leagă singur
        if (peer.disconnected) { try { peer.reconnect(); } catch (e) { return porneste(); } }
        ceas = setTimeout(() => { if (!oprit) cb.peEroare('server'); }, 9000); return;
      }
      const c = peer.connect(PREFIX + cod, { serialization: 'raw', reliable: false }); let gata = false;
      ceas = setTimeout(() => { if (gata || oprit) return; gata = true; try { c.close(); } catch (e) { /* nimic de închis */ } cb.peEroare('fara-legatura'); }, 14000);
      c.on('open', () => { if (gata || oprit) { try { c.close(); } catch (e) { /* nimic */ } return; } gata = true; clearTimeout(ceas); cb.peLegat(dinPeer(c)); });
      c.on('error', () => { /* răspunsul vine prin „error” de pe peer sau prin ceas */ });
      anul = () => { gata = true; };
    }
    function porneste() {
      biblioteca().then(() => {
        if (oprit) return; if (peer) { try { peer.destroy(); } catch (e) { /* era deja închis */ } }
        try { peer = new Peer(optiuni()); } catch (e) { cb.peEroare('browser'); return; }
        const p = peer;
        p.on('open', () => { if (p === peer) leaga(); });
        p.on('error', (e) => {
          const t = e && e.type; if (oprit || p !== peer) return;
          if (t === 'peer-unavailable') { clearTimeout(ceas); if (anul) anul(); cb.peEroare('fara-camera'); }
          else if (t === 'browser-incompatible') cb.peEroare('browser');
          else if (eServer(t)) { clearTimeout(ceas); cb.peEroare('server'); }
        });
      }, () => { if (!oprit) cb.peEroare('biblioteca'); });
    }
    porneste();
    return { reincearca: leaga, inchide() { oprit = true; clearTimeout(ceas); if (peer) { try { peer.destroy(); } catch (e) { /* era deja închis */ } } } };
  }

  /* ---------- BroadcastChannel (probe, fără internet) ---------- */
  function gazdaLocal(cod, cb) {
    const bc = new BroadcastChannel('garda-' + cod), leg = {};
    bc.onmessage = (e) => {
      const m = e.data; if (!m || m.catre !== 'gazda') return;
      if (m.c === 'salut') {
        if (leg[m.de]) leg[m.de]._inchis();
        const L = leg[m.de] = legatura({ send: (s) => bc.postMessage({ catre: m.de, d: s }), close: () => { bc.postMessage({ catre: m.de, c: 'pa' }); delete leg[m.de]; } });
        bc.postMessage({ catre: m.de, c: 'bun' }); cb.peOaspete(L); return;
      }
      const L = leg[m.de]; if (!L) return;
      if (m.c === 'pa') { delete leg[m.de]; L._inchis(); } else if (m.d != null) L._primit(m.d);
    };
    setTimeout(() => cb.peDeschis(), 0);
    return { inchide() { for (const k in leg) leg[k].inchide(); bc.close(); } };
  }
  function oaspeteLocal(cod, cb) {
    const bc = new BroadcastChannel('garda-' + cod), eu = 'o' + Math.random().toString(36).slice(2, 8); let L = null, ceas = 0, oprit = false;
    bc.onmessage = (e) => {
      const m = e.data; if (!m || m.catre !== eu) return;
      if (m.c === 'bun') { clearTimeout(ceas); L = legatura({ send: (s) => bc.postMessage({ catre: 'gazda', de: eu, d: s }), close: () => bc.postMessage({ catre: 'gazda', de: eu, c: 'pa' }) }); cb.peLegat(L); }
      else if (m.c === 'pa') { if (L) L._inchis(); }
      else if (m.d != null && L) L._primit(m.d);
    };
    const leaga = () => { if (oprit) return; clearTimeout(ceas); bc.postMessage({ catre: 'gazda', de: eu, c: 'salut' }); ceas = setTimeout(() => { if (!oprit) cb.peEroare('fara-camera'); }, 1500); };
    setTimeout(leaga, 0);
    return { reincearca: leaga, inchide() { oprit = true; clearTimeout(ceas); if (L) L.inchide(); bc.close(); } };
  }

  /* cb pentru gazdă: peDeschis(), peOaspete(legătură), peSemnal(merge), peEroare(fel) · pentru oaspete: peLegat(legătură), peEroare(fel)
     feluri de eroare: cod-luat, fara-camera, fara-legatura, server, biblioteca, browser */
  const gazda = (cod, cb) => (fel === 'local' ? gazdaLocal(cod, cb) : gazdaPeer(cod, cb));
  const oaspete = (cod, cb) => (fel === 'local' ? oaspeteLocal(cod, cb) : oaspetePeer(cod, cb));
  return { gazda, oaspete, codNou, codBun, fel, LAG, JIT };
})();
