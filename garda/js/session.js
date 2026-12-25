'use strict';
/* „Gardă în haos” · SESIUNEA: cine rulează simularea și cum ajunge ea pe celălalt dispozitiv
   Un singur dispozitiv rulează simularea: cel care joacă singur sau, în doi, GAZDA. Fiecare jucător îi dă intrările lui:
   · jucătorul de pe dispozitivul gazdei și boții: Sesiune.intrare(pid, I), ca până acum;
   · jucătorul de pe celălalt dispozitiv (OASPETELE): un raport la fiecare pas al lui, Sesiune.raport(pid, r), cu
     r = { n: numărul raportului, c: 1 dacă își conduce el personajul, p: [x, y, vx, vy, face, dx, dy, walk, steaguri], a: [acțiuni] }.
     Mersul propriu îl calculează oaspetele la el (cu aceeași funcție, Sim.mers), ca să nu simtă drumul prin rețea; gazda îi ia
     poziția din raport. Tot restul (pacienți, aparate, cutii, consult, scor) îl hotărăște numai gazda.
   Gazda trimite starea de câte ori s-a schimbat ceva și altfel o dată la doi pași: Sesiune.instantaneu() dă textul JSON, cu numai
   acele părți din stare care s-au schimbat de la ultimul trimis și cu evenimentele pașilor. Mesajele pot sosi în altă ordine:
   fiecare parte se ia doar dacă e mai nouă decât ce are oaspetele.
   La oaspete: Sesiune.oaspete(ctx, info), apoi Sesiune.primeste(mesaj, acum, peEveniment) și, la fiecare cadru,
   Sesiune.pasOaspete(dt, intrare, trimite). Desenul nu citește starea direct, ci Sesiune.vedere(acum): la gazdă, pozițiile dintre
   doi pași (30 de pași pe secundă, desen la 60); la oaspete, ultima stare primită, cu pozițiile celor care se mișcă duse lin
   între ultimele stări (cu o mică întârziere), cu personajul propriu acolo unde l-a dus el și cu cutiile aruncate pe arcul lor. */
const Sesiune = (() => {
  const DT = Sim.DT, CHEI = ['juc', 'pac', 'ap', 'farm', 'cutii', 'cer', 'fise', 'stat', 'curent'], FIX = ['nume', 'col', 'chip'];
  const MISC = ['x', 'y', 'vx', 'vy', 'face', 'dx', 'dy', 'walk', 'moving', 'run'];
  const rot = (k, v) => (typeof v === 'number' && v % 1 !== 0 ? Math.round(v * 100) / 100 : v);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  let S = null, ctx = null, boti = [], acc = 0, coada = {}, rol = 'local', oprit = false, inainte = null, Vultim = null;
  // gazdă
  let departe = {}, trimis = {}, evNet = [], inRetea = false, deDat = false, tura = 0;
  // oaspete
  let eu = 0, cine = [], tk = {}, tkX = -1, buf = [], rt = null, tDesen = 0, intarz = 0.1, Me = null, stapan = false, sec = 0, accO = 0;
  let apMeu = null, nasc = {}, actePend = [], ultimRap = '', bA = null, bB = null, alfa = 0, meInainte = null, apInainte = null;

  /* ---------- gazda (sau jocul de unul singur) ---------- */
  function porneste(c, opt = {}) {
    ctx = c; S = Sim.creeaza(ctx, opt); boti = (opt.boti || []).slice(); acc = 0; coada = {}; rol = 'local'; oprit = false; inainte = null; Vultim = null;
    departe = {}; trimis = {}; evNet = []; inRetea = !!opt.retea; deDat = inRetea; tura = +opt.tura || 0;
    (opt.departe || []).forEach((pid) => { departe[pid] = coadaNoua(); });
    return S;
  }
  const coadaNoua = () => ({ q: [], ultim: -1, gol: 0, acte: null, tinta: 1, umple: false, mers: false, lin: 0 });
  function intrare(pid, I) {
    const q = coada[pid] || (coada[pid] = { mx: 0, my: 0, sprint: false, acts: [] });
    q.mx = I.mx; q.my = I.my; q.sprint = !!I.sprint; if (I.acts && I.acts.length) q.acts.push.apply(q.acts, I.acts);      // acțiunile nu se pierd între pași
  }
  // raportul unui jucător de pe alt dispozitiv; rapoartele stau la coadă și se consumă câte unul pe pas, în ordinea lor
  function raport(pid, r) {
    const D = departe[pid]; if (!D || !r || typeof r.n !== 'number') return;
    const acte = Array.isArray(r.a) && r.a.length ? r.a.filter((a) => a && typeof a.t === 'string').slice(0, 12) : null;
    if (r.n <= D.ultim) { if (acte) D.acte = (D.acte || []).concat(acte); return; }      // a sosit târziu: poziția nu mai contează, acțiunile da
    const e = { n: r.n, c: !!r.c, p: Array.isArray(r.p) ? r.p : null, a: acte };
    let i = D.q.length; while (i > 0 && D.q[i - 1].n > e.n) i--; D.q.splice(i, 0, e);
    while (D.q.length > D.tinta + 3) { const v = D.q.shift(); D.ultim = v.n; if (v.a) D.acte = (D.acte || []).concat(v.a); }    // a rămas în urmă: sare la cele mai noi
  }
  // coada se consumă câte un raport pe pas; după un gol în plin mers (rețea cu tremur) o lasă întâi să se refacă puțin, ca mersul să nu sacadeze
  function dinRaport(D) {
    let acts = D.acte; D.acte = null;
    if (D.umple && D.q.length < D.tinta && D.gol < 6) { D.gol++; return { tine: true, acts }; }
    D.umple = false;
    const r = D.q.shift();
    if (!r) { D.gol++; if (D.mers && D.gol === 1) { D.tinta = Math.min(4, D.tinta + 1); D.umple = true; D.lin = 0; } return { tine: true, opreste: D.gol > 9, acts }; }
    D.gol = 0; D.ultim = r.n; D.mers = !!(r.c && r.p && (r.p[8] & 1)); if (r.a) acts = acts ? acts.concat(r.a) : r.a;
    if (++D.lin > 450) { D.lin = 0; if (D.tinta > 1) D.tinta--; }
    return r.c && r.p ? { pos: r.p, acts } : { tine: true, acts };
  }
  // locul unui jucător îl ține botul (cât timp celălalt dispozitiv nu e legat) sau îl ia înapoi omul
  function botPentru(pid, pus) {
    if (!S || !S.juc[pid] || rol !== 'local') return;
    boti = boti.filter((b) => b.pid !== pid); delete departe[pid];
    if (pus) boti.push(Bot.coleg(pid)); else departe[pid] = coadaNoua();
    S.juc[pid].bot = !!pus; deDat = inRetea;
  }
  function tine() {
    const m = {};
    for (const P of S.juc) m['j' + P.id] = [P.x, P.y, P.walk]; for (const q of S.pac) m['p' + q.id] = [q.x, q.y, q.walk];
    for (const d of S.ap) m['a' + d.id] = [d.x, d.y]; for (const c of S.cutii) if (c.st === 'zbor') m['c' + c.id] = [c.x, c.y, c.z, c.rot];
    inainte = m;
  }
  function ruleaza(dt, peEveniment) {
    if (!S || rol !== 'local') return; if (oprit) { acc = 0; return; }
    acc += dt; let n = 0;
    while (acc >= DT && S.faza === 'joc') {
      if (++n > 15) { acc = 0; break; }            // după o pauză lungă (filă ascunsă) nu recuperăm tot
      acc -= DT; tine();
      const I = {}; for (const pid in coada) { const q = coada[pid]; I[pid] = { mx: q.mx, my: q.my, sprint: q.sprint, acts: q.acts }; q.acts = []; }
      for (const pid in departe) I[pid] = dinRaport(departe[pid]);
      for (const b of boti) I[b.pid] = b.gandeste(S, ctx);
      Sim.pas(S, ctx, I);
      if (inRetea) { for (const e of S.ev) evNet.push(e); if (S.tick % 2 === 0 || S.ev.length) deDat = true; }
      if (peEveniment) for (const e of S.ev) peEveniment(e);
    }
    if (S.faza !== 'joc') acc = 0;
  }
  const pentruNet = (c) => (c ? { on: c.on, ap: c.ap, t: c.t } : null);        // cronometrul până la următoarea pană rămâne la gazdă
  const faraFix = (P) => { const o = {}; for (const k in P) if (FIX.indexOf(k) < 0) o[k] = P[k]; return o; };
  // starea de trimis celuilalt dispozitiv (text JSON) sau null dacă nu e nimic nou; tot = toate părțile, pentru cine abia a intrat
  function instantaneu(tot) {
    if (!S || !inRetea || rol !== 'local' || (!tot && !deDat)) return null; deDat = false;
    let s = '{"t":"s","u":' + tura + ',"k":' + S.tick + ',"x":' + JSON.stringify([S.ramas, S.scor, S.stele, S.bonus, S.faza], rot);
    for (const k of CHEI) {
      const js = JSON.stringify(k === 'juc' ? S.juc.map(faraFix) : k === 'curent' ? pentruNet(S.curent) : S[k] === undefined ? null : S[k], rot);
      if (tot || js !== trimis[k]) { s += ',"' + k + '":' + js; trimis[k] = js; }
    }
    if (evNet.length) { s += ',"ev":' + JSON.stringify(evNet, rot); evNet = []; }
    return s + '}';
  }
  const cineSunt = () => (S ? S.juc.map((P) => ({ nume: P.nume, col: P.col, chip: P.chip })) : []);
  function vedereLocala() {
    if (!inainte || S.faza !== 'joc' || oprit) return S;
    const a = clamp(acc / DT, 0, 1);
    const mut = (E, k) => {
      const p = inainte[k]; if (!p) return E; const dx = E.x - p[0], dy = E.y - p[1]; if ((dx === 0 && dy === 0) || dx * dx + dy * dy > 22500) return E;
      const o = Object.assign({}, E); o.x = p[0] + dx * a; o.y = p[1] + dy * a; if (p.length > 2 && E.walk != null) o.walk = p[2] + (E.walk - p[2]) * a; return o;
    };
    const V = Object.assign({}, S);
    V.juc = S.juc.map((P) => mut(P, 'j' + P.id)); V.pac = S.pac.map((q) => mut(q, 'p' + q.id)); V.ap = S.ap.map((d) => mut(d, 'a' + d.id));
    V.cutii = S.cutii.map((c) => { const p = c.st === 'zbor' ? inainte['c' + c.id] : null; return p ? Object.assign({}, c, { x: p[0] + (c.x - p[0]) * a, y: p[1] + (c.y - p[1]) * a, z: p[2] + (c.z - p[2]) * a, rot: p[3] + (c.rot - p[3]) * a }) : c; });
    return V;
  }

  /* ---------- oaspetele ---------- */
  function oaspete(c, info) {
    ctx = c; rol = 'oaspete'; S = null; boti = []; coada = {}; departe = {}; inRetea = false; oprit = false; inainte = null; Vultim = null; acc = 0;
    eu = info.pid; cine = info.juc || []; tk = {}; tkX = -1; buf = []; rt = null; tDesen = 0; intarz = 0.1; Me = null; stapan = false; sec = 0; accO = 0;
    apMeu = null; nasc = {}; actePend = []; ultimRap = ''; meInainte = null; apInainte = null;
  }
  const gol = () => ({ v: 1, tick: 0, t: 0, faza: 'joc', nivel: ctx.nivel.id, ramas: ctx.nivel.durata_s, scor: 0, stele: 0, bonus: 0, juc: [], pac: [], ap: [], farm: { coada: [], tava: [] }, cutii: [], cer: [], fise: [], ev: [], stat: { serie: 0, smax: 0, vieti: null }, curent: null });
  function pozitii() {
    const m = {};
    for (const P of S.juc) m['j' + P.id] = [P.x, P.y, P.walk, P.face, P.moving ? 1 : 0, P.run ? 1 : 0];
    for (const q of S.pac) if (q.st === 'vine' || q.st === 'pleaca') m['p' + q.id] = [q.x, q.y, q.walk, q.face, 1, 0];
    for (const d of S.ap) m['a' + d.id] = [d.x, d.y];
    return m;
  }
  // ce ține de personajul meu: mersul e al meu cât timp îl conduc eu; restul (ce am în mână, ce împing, consultul) vine de la gazdă
  function meu() {
    const Pn = S.juc[eu]; if (!Pn) return;
    const liber = Pn.consult == null && S.faza === 'joc';
    if (!Me) { Me = Object.assign({}, Pn); stapan = liber; meInainte = null; }
    else if (!liber) { stapan = false; Object.assign(Me, Pn); meInainte = null; }
    else if (!stapan) { Object.assign(Me, Pn); stapan = true; meInainte = null; }        // am ieșit din consult: pornesc din locul în care m-a lăsat gazda
    else { const tin = {}; for (const k of MISC) tin[k] = Me[k]; Object.assign(Me, Pn, tin); }
    const d = S.ap.find((x) => x.de === eu);
    if (d && stapan) { if (!apMeu || apMeu.id !== d.id) { const v = Vultim && Vultim.ap.find((x) => x.id === d.id); apMeu = { id: d.id, x: v ? v.x : d.x, y: v ? v.y : d.y, lasat: 0 }; } apMeu.lasat = 0; }
    else if (apMeu && !apMeu.lasat) apMeu.lasat = 0.001;
  }
  function primeste(m, acum, peEveniment) {
    if (rol !== 'oaspete' || !m || typeof m.k !== 'number') return;
    if (!S) S = gol();
    for (const k of CHEI) if (m[k] !== undefined && m.k >= (tk[k] == null ? -1 : tk[k])) { tk[k] = m.k; S[k] = k === 'juc' ? m.juc.map((d, i) => Object.assign({}, cine[i], d)) : m[k]; }
    if (m.k >= tkX) {
      tkX = m.k; S.tick = m.k; S.t = m.k * DT; const x = m.x || []; S.ramas = +x[0] || 0; S.scor = +x[1] || 0; S.stele = +x[2] || 0; S.bonus = +x[3] || 0; S.faza = x[4] === 'final' ? 'final' : 'joc';
      const u = buf[buf.length - 1]; if (u && u.t === S.t) u.p = pozitii(); else { buf.push({ t: S.t, p: pozitii() }); if (buf.length > 16) buf.shift(); }
      for (const id in nasc) if (!S.cutii.some((c) => String(c.id) === id && c.st === 'zbor')) delete nasc[id];
      meu();
    }
    if (m.ev && peEveniment) for (const e of m.ev) peEveniment(e);
  }
  // numele și înfățișările s-au schimbat (cineva a reintrat cu alt personaj)
  function cineE(juc) { cine = juc || cine; if (S) S.juc = S.juc.map((P, i) => Object.assign({}, P, cine[i])); }
  // un cadru la oaspete: mersul propriu, pas cu pas, și raportul către gazdă
  function pasOaspete(dt, I, trimite) {
    if (rol !== 'oaspete' || !S || !Me) return;
    if (I.acts) for (const a of I.acts) {
      if (a.t !== 'E') { actePend.push(a); continue; }
      const V = Vultim || S, pr = Sim.indemn(V, ctx, V.juc[eu]); if (pr) actePend.push(pr.act);      // E face ce scrie pe ecranul meu, nu ce ar ieși la gazdă peste o clipă
    }
    accO += Math.min(dt, 0.25); let n = 0;
    while (accO >= DT) {
      accO -= DT; if (++n > 6) { accO = 0; break; }
      const merg = stapan && !oprit && S.faza === 'joc';
      meInainte = merg ? [Me.x, Me.y, Me.walk] : null; apInainte = apMeu ? [apMeu.x, apMeu.y] : null;        // pentru desenul dintre doi pași
      if (merg) { Sim.mers(ctx, Me, I); if (apMeu && !apMeu.lasat) Sim.trage(apMeu, Me); }
      if (apMeu && apMeu.lasat) { apMeu.lasat += DT; if (apMeu.lasat > 0.3) apMeu = null; }
      sec++;
      const p = merg ? [Me.x, Me.y, Me.vx, Me.vy, Me.face, Me.dx, Me.dy, Me.walk, (Me.moving ? 1 : 0) | (Me.run ? 2 : 0)] : null;
      const cheie = p ? p[0].toFixed(1) + '|' + p[1].toFixed(1) + '|' + p[4] + '|' + p[5].toFixed(2) + '|' + p[6].toFixed(2) + '|' + p[8] : '-';
      if (cheie === ultimRap && !actePend.length && sec % 8) continue;         // stă pe loc și nu face nimic: un raport rar ajunge
      ultimRap = cheie;
      trimite(JSON.stringify({ t: 'in', n: sec, c: p ? 1 : 0, p: p || undefined, a: actePend.length ? actePend : undefined }, rot)); actePend = [];
    }
  }
  function interp(k, E) {
    const A = bA.p[k], B = bB.p[k]; if (!A && !B) return E;
    const a = A || B, b = B || A, dx = b[0] - a[0], dy = b[1] - a[1], u = dx * dx + dy * dy > 40000 ? 1 : alfa;        // un salt mare nu se face alunecând
    const o = Object.assign({}, E); o.x = a[0] + dx * u; o.y = a[1] + dy * u;
    if (a.length > 2) { o.walk = a[2] + (b[2] - a[2]) * u; o.face = u < 0.5 ? a[3] : b[3]; o.moving = !!(a[4] || b[4]); o.run = !!(u < 0.5 ? a[5] : b[5]); }
    return o;
  }
  function vedereOaspete(acum) {
    if (!S || !buf.length) return S;
    // timpul desenat merge lin, cu puțin în urma ultimei stări primite, ca între două stări să fie mereu ce duce de la una la alta
    const dt = clamp(acum - tDesen, 0, 0.1), tinta = buf[buf.length - 1].t - intarz; tDesen = acum;
    if (rt == null || Math.abs(tinta - rt) > 0.6) rt = tinta; else rt += dt * (1 + clamp((tinta - rt) * 1.5, -0.25, 0.25));
    let i = buf.length - 1; while (i > 0 && buf[i].t > rt) i--;
    bA = buf[i]; bB = buf[Math.min(buf.length - 1, i + 1)]; alfa = bB.t > bA.t ? clamp((rt - bA.t) / (bB.t - bA.t), 0, 1) : 0;
    const V = Object.assign({}, S);
    const aO = clamp(accO / DT, 0, 1);
    V.juc = S.juc.map((P) => {
      if (P.id !== eu || !stapan || !Me) return interp('j' + P.id, P);
      const o = Object.assign({}, P); for (const k of MISC) o[k] = Me[k];
      if (meInainte) { o.x = meInainte[0] + (Me.x - meInainte[0]) * aO; o.y = meInainte[1] + (Me.y - meInainte[1]) * aO; o.walk = meInainte[2] + (Me.walk - meInainte[2]) * aO; }
      return o;
    });
    V.pac = S.pac.map((q) => (q.st === 'vine' || q.st === 'pleaca' ? interp('p' + q.id, q) : q));
    V.ap = S.ap.map((d) => {
      const o = interp('a' + d.id, d); if (!apMeu || apMeu.id !== d.id) return o;
      const u = apMeu.lasat ? clamp(apMeu.lasat / 0.3, 0, 1) : 0, ax = apInainte ? apInainte[0] + (apMeu.x - apInainte[0]) * aO : apMeu.x, ay = apInainte ? apInainte[1] + (apMeu.y - apInainte[1]) * aO : apMeu.y;
      o.x = ax + (o.x - ax) * u; o.y = ay + (o.y - ay) * u; return o;       // aparatul pe care îl împing eu merge cu mine
    });
    V.cutii = S.cutii.map((c) => {
      if (c.st !== 'zbor') return c;
      const t0 = nasc[c.id] != null ? nasc[c.id] : (nasc[c.id] = acum - c.u * c.dur), u = clamp((acum - t0) / c.dur, 0, 1);
      return Object.assign({}, c, { u, x: c.x0 + (c.x1 - c.x0) * u, y: c.y0 + (c.y1 - c.y0) * u, z: Math.sin(u * Math.PI) * 190, rot: u * 9 });
    });
    return V;
  }

  /* ---------- comune ---------- */
  function vedere(acum) { if (!S) return null; return (Vultim = rol === 'oaspete' ? vedereOaspete(acum) : vedereLocala()); }
  function opreste(da) { oprit = !!da; if (!oprit) { acc = 0; accO = 0; } }
  function gata() { S = null; rol = 'local'; boti = []; departe = {}; inRetea = false; Me = null; buf = []; Vultim = null; oprit = false; }
  return { porneste, intrare, ruleaza, raport, botPentru, instantaneu, cineSunt, oaspete, primeste, cineE, pasOaspete, vedere, opreste, gata,
    cereTot() { trimis = {}; deDat = inRetea; }, deLaGazda() { stapan = false; },
    get S() { return S; }, get ctx() { return ctx; }, get rol() { return rol; }, get oprit() { return oprit; }, get inRetea() { return inRetea; },
    get stare() { return rol === 'oaspete' ? { stapan, sec, tampon: buf.length, intarziere: buf.length && rt != null ? buf[buf.length - 1].t - rt : null } : { departe: Object.keys(departe).map((k) => ({ pid: +k, coada: departe[k].q.length, ultim: departe[k].ultim, gol: departe[k].gol })) }; } };
})();
if (typeof module !== 'undefined') module.exports = Sesiune;
