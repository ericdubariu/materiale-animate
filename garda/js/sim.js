'use strict';
/* „Gardă în haos” · SIMULAREA
   Stare JSON simplă + pas fix (30 pe secundă). Fără DOM și fără desen: gazda o rulează, ceilalți primesc starea.
   ctx = { nivel, harta, cazuri (după id), liste } vine din fișierele de date și NU face parte din stare.
   Intrări pe jucător și pe pas: { mx, my, sprint, acts: [ {t:'E'} | {t:'arunca'} | comenzi de consult … ] }.
   Câmpurile stării: juc (jucători), pac (pacienți și, cu `lab`, lamele care așteaptă la laborator), ap (aparate), farm (coada și tava
   farmaciei), cutii (în zbor sau pe jos), cer (cereri către coleg), fise (cazurile închise), stat (seria fără greșeală, inimile),
   curent (siguranța, la nivelurile cu pană), ev (evenimentele pasului curent, pentru efecte, sunet și interfață).
   Ce știe un nivel (niveluri.json), pe lângă pacienți și timp: `urgente` (din câți în câți pacienți vine o urgență cu cronometru),
   `noapte`, `pana` (se oprește curentul), `lame` (comenzi la laborator), `infinit` (garda de 24 de ore: trei pacienți pierduți o încheie). */
const Sim = (() => {
  const DT = 1 / 30;
  const V = { mers: 380, fuga: 590, impins: 320, pacient: 215, targa: 330 };
  const RAZA = 26, CEL = 34;          // CEL = pasul grilei pe care se caută drumurile ocolite
  const CUL_CUTII = ['#FFD600', '#00E676', '#B14DFF', '#FF4FA3', '#00B7FF', '#FF8A00'];
  const SIG = 4;                       // de câte ori apeși ca să ridici siguranța
  const NIMIC = { mx: 0, my: 0, sprint: false, acts: null };
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const fold = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const hashStr = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
  function rnd(S) { S.seed = (S.seed + 0x6D2B79F5) | 0; let t = S.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

  /* ---------- geometria unei hărți (calculată o dată) ---------- */
  const GEO = new WeakMap();
  function geo(h) {
    let g = GEO.get(h); if (g) return g;
    const c = h.camera, f = h.farmacie, l = h.laborator, mica = !!(f && f.tip === 'mica');
    g = {
      x0: c.x + 38, x1: c.x + c.w - 38, y0: c.y + 56, y1: c.y + c.h - 16, obst: [], uda: h.uda || [], cuZid: !!(h.tejghele && h.tejghele.length),
      // sx,sy = unde stă pacientul · tx,ty = unde stă doctorul în consult · dx,dy = locul aparatului lângă pat · ax,ay = de unde îl pui
      paturi: h.paturi.map((b) => ({ x: b.x, top: b.top, sx: b.x, sy: b.top + 304, tx: b.x - 98, ty: b.top + 348, dx: b.x + 148, dy: b.top + 190, ax: b.x + 148, ay: b.top + 336 })),
      nPat: h.paturi.length, lab: -1,
      usa: { x: c.x + 24, y: h.usa.y },
      tava: f ? (mica ? { x: f.x + 165, y: f.y + 136 } : { x: f.x + 175, y: f.y + 398 }) : null,
      ghiseu: f ? (mica ? { x: f.x + 165, y: f.y + 248 } : { x: f.x + 175, y: f.y + 462 + 64 }) : null,
      tablou: h.tablou ? { x: h.tablou.x, y: c.y - 48, sx: h.tablou.x, sy: c.y + 78 } : null,      // cutia cu siguranțe, pe peretele de sus
    };
    h.paturi.forEach((b) => g.obst.push({ x: b.x - 106, y: b.top - 20, w: 212, h: 268 }));
    if (f) g.obst.push(mica ? { x: f.x, y: f.y, w: 330, h: 196 } : { x: f.x, y: f.y, w: 370, h: 462 });
    if (l) {      // laboratorul: obstacol, dar și un „pat” în plus, la care stau pe rând lamele de identificat
      g.obst.push({ x: l.x, y: l.y - 16, w: 330, h: 116 });
      g.lab = g.paturi.length; g.paturi.push({ lab: true, x: l.x + 90, top: l.y - 182, sx: l.x + 90, sy: l.y + 122, tx: l.x + 90, ty: l.y + 122, dx: l.x + 90, dy: l.y, ax: l.x + 90, ay: l.y + 122 });
    }
    (h.tejghele || []).forEach((t) => g.obst.push({ x: t.x, y: t.y, w: t.w, h: t.h }));
    GEO.set(h, g); return g;
  }
  function lovit(g, x, y) {
    if (x < g.x0 || x > g.x1 || y < g.y0 || y > g.y1) return true;
    for (const o of g.obst) if (x > o.x - RAZA && x < o.x + o.w + RAZA && y > o.y - 6 && y < o.y + o.h + RAZA * 0.6) return true;
    return false;
  }

  /* ---------- drumuri: pe ce hartă e un zid sau o tejghea la mijloc, boții și pacienții ocolesc ---------- */
  function liberDrept(g, x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 9));
    for (let i = 1; i <= n; i++) if (lovit(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
    return true;
  }
  function grila(g) {
    if (g.gr) return g.gr;
    const nx = Math.floor((g.x1 - g.x0) / CEL) + 1, ny = Math.floor((g.y1 - g.y0) / CEL) + 1, lib = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) lib[j * nx + i] = lovit(g, g.x0 + i * CEL + 0.01, g.y0 + j * CEL + 0.01) ? 0 : 1;
    return (g.gr = { nx, ny, lib, camp: new Map() });
  }
  function celLibera(g, G, x, y) {
    const i0 = clamp(Math.round((x - g.x0) / CEL), 0, G.nx - 1), j0 = clamp(Math.round((y - g.y0) / CEL), 0, G.ny - 1); if (G.lib[j0 * G.nx + i0]) return j0 * G.nx + i0;
    let best = -1, bd = 1e9;
    for (let j = Math.max(0, j0 - 5); j <= Math.min(G.ny - 1, j0 + 5); j++) for (let i = Math.max(0, i0 - 5); i <= Math.min(G.nx - 1, i0 + 5); i++) { if (!G.lib[j * G.nx + i]) continue; const d = dist(g.x0 + i * CEL, g.y0 + j * CEL, x, y); if (d < bd) { bd = d; best = j * G.nx + i; } }
    return best;
  }
  // cât e de mers până la (tx, ty) din fiecare celulă liberă (se ține minte pe țintă)
  function camp(g, tx, ty) {
    const G = grila(g), c0 = celLibera(g, G, tx, ty); let d = G.camp.get(c0); if (d) return d;
    d = new Float32Array(G.nx * G.ny).fill(1e9); G.camp.set(c0, d); if (c0 < 0) return d;
    const gal = [[c0]]; d[c0] = 0;
    for (let k = 0; k < gal.length; k++) for (const c of gal[k] || []) {
      if (d[c] !== k) continue; const ci = c % G.nx, cj = (c / G.nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= G.nx || j >= G.ny || !G.lib[j * G.nx + i]) continue;
        if (di && dj && (!G.lib[cj * G.nx + i] || !G.lib[j * G.nx + ci])) continue;       // nu taie colțurile
        const n = k + (di && dj ? 14 : 10), u = j * G.nx + i; if (n < d[u]) { d[u] = n; (gal[n] || (gal[n] = [])).push(u); }
      }
    }
    return d;
  }
  // încotro o iei acum din (x, y) ca să ajungi la (tx, ty): ținta însăși, dacă e drum drept, sau cel mai îndepărtat punct de pe drum care se vede
  function directie(g, x, y, tx, ty) {
    if (liberDrept(g, x, y, tx, ty)) return [tx, ty];
    const G = grila(g), d = camp(g, tx, ty); let c = celLibera(g, G, x, y), w = [tx, ty], gasit = false; if (c < 0) return w;
    for (let k = 0; k < 60; k++) {
      const ci = c % G.nx, cj = (c / G.nx) | 0; let b = -1, bd = d[c];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= G.nx || j >= G.ny) continue; const u = j * G.nx + i; if (!G.lib[u] || (di && dj && (!G.lib[cj * G.nx + i] || !G.lib[j * G.nx + ci]))) continue; if (d[u] < bd) { bd = d[u]; b = u; } }
      if (b < 0) break; c = b;
      const px = g.x0 + (c % G.nx) * CEL, py = g.y0 + ((c / G.nx) | 0) * CEL;
      if (!gasit || liberDrept(g, x, y, px, py)) { w = [px, py]; gasit = true; } else if (k > 6) break;
    }
    return w;
  }
  // cât e de mers între două puncte (px), ocolind; pentru cine hotărăște cine e mai aproape
  function catE(g, x, y, tx, ty) { if (!g.cuZid) return dist(x, y, tx, ty); const G = grila(g), c = celLibera(g, G, x, y); return c < 0 ? 1e9 : camp(g, tx, ty)[c] * CEL / 10; }
  function drumLaPat(g, pat) {
    const b = g.paturi[pat]; if (b.drum) return b.drum;
    const dr = [[g.usa.x + 110, g.usa.y]]; let x = dr[0][0], y = dr[0][1];
    for (let k = 0; k < 40 && (x !== b.sx || y !== b.sy); k++) { const w = directie(g, x, y, b.sx, b.sy); dr.push([w[0], w[1]]); x = w[0]; y = w[1]; }
    b.iesire = dr.slice(0, -1).reverse().concat([[g.usa.x - 80, g.usa.y]]);
    return (b.drum = dr);
  }
  // „la îndemână”: destul de aproape și fără o tejghea între voi (altfel ai da cutia peste ea)
  const laIndemana = (g, P, x, y, r) => dist(P.x, P.y, x, y) <= r && (!g.cuZid || liberDrept(g, P.x, P.y, x, y));

  const punctAparat = (g, d) => (d.pat != null ? [g.paturi[d.pat].ax, g.paturi[d.pat].ay] : [d.x, d.y + 20]);
  const pacLaPat = (S, pat) => S.pac.find((q) => q.pat === pat && (q.st === 'asteapta' || q.st === 'bine'));
  function aparatLaPat(S, g, tip, pat) { const b = g.paturi[pat]; return S.ap.some((d) => d.tip === tip && d.pat === pat && d.de == null && Math.abs(d.x - b.dx) < 36 && Math.abs(d.y - b.dy) < 36); }
  const eCorect = (caz, nume) => (caz.rezolvare.corect || []).some((c) => fold(c) === fold(nume));
  function urmare(caz, nume) { const u = caz.rezolvare.urmari || {}; for (const k in u) if (fold(k) === fold(nume)) return u[k]; return null; }
  // răspuns pe care LP-ul îl dă și el ca bun, fără să fie cel de elecție: întoarce nota din LP (sau null)
  function acceptat(caz, nume) { const u = caz.rezolvare.acceptat || {}; for (const k in u) if (fold(k) === fold(nume)) return u[k]; return null; }
  const felCaz = (c) => (c.rezolvare && c.rezolvare.tip === 'lama' ? 'lama' : c.fel === 'urgenta' ? 'urgenta' : 'obisnuit');
  const curentOn = (S) => !S.curent || S.curent.on;
  function rezolva(S, ctx, q, P, nume, tip) {
    const caz = ctx.cazuri[q.caz];
    if (caz.rezolvare.tip !== tip) return gresit(S, ctx, q, nume, P, tip, true);     // alt fel de răspuns decât cere cazul (medicament unde se cere concluzia sau invers)
    if (eCorect(caz, nume)) return tratat(S, ctx, q, P, nume, null);
    const nota = acceptat(caz, nume);
    if (nota != null) return tratat(S, ctx, q, P, nume, nota);
    gresit(S, ctx, q, nume, P, tip, false);
  }

  /* ---------- starea de început ---------- */
  function creeaza(ctx, opt = {}) {
    const n = ctx.nivel, h = ctx.harta;
    const S = {
      v: 1, tick: 0, t: 0, faza: 'joc', seed: (opt.seed == null ? 20261225 : opt.seed) | 0, nivel: n.id,
      ramas: n.durata_s, scor: 0, stele: 0, bonus: 0, urmId: 1,
      juc: [], pac: [], ap: [], farm: { coada: [], tava: [] }, cutii: [], cer: [], fise: [], ev: [],
      sosiri: { facute: 0, urm: n.pacienti.primul_la_s, ultim: null, sac: [], sacU: [], sacL: [], lame: 0, urmL: n.lame ? n.lame.prima_s : 0, revin: (n.revin || []).slice() },
      stat: { serie: 0, smax: 0, vieti: n.infinit ? 3 : null },
      curent: n.pana && h.tablou ? { on: true, urm: n.pana.prima_s, ap: 0, t: 0 } : null,
    };
    (opt.jucatori || [{ nume: 'TU' }, { nume: 'COLEG', bot: true }]).forEach((j, i) => {
      const st = h.start[i % h.start.length];
      S.juc.push({ id: i, nume: j.nume == null ? '' : String(j.nume).slice(0, 14), col: j.col || ['#00B7FF', '#FF8A00'][i % 2], chip: j.chip || ['ondulat', 'lateral'][i % 2], bot: !!j.bot, stagiar: j.stagiar ? 1 : undefined,
        x: st.x, y: st.y, vx: 0, vy: 0, face: i ? -1 : 1, dx: i ? -1 : 1, dy: 0, walk: 0, moving: false, run: false,
        carry: null, push: null, consult: null, arunc: -9, zice: null });
    });
    h.aparate.forEach((a) => S.ap.push({ id: a.id, tip: a.tip, nume: a.nume, scurt: a.scurt || a.nume, x: a.x, y: a.y, hx: a.x, hy: a.y, de: null, pat: null }));
    return S;
  }

  /* ---------- ce face tasta E acum, pentru jucătorul P (și ce scrie pe ecran) ---------- */
  function indemn(S, ctx, P) {
    if (!P || P.consult != null || S.faza !== 'joc') return null;
    const g = geo(ctx.harta); let best = null;
    const pune = (d, o) => { if (!best || d < best.d) { o.d = d; best = o; } };
    if (!curentOn(S) && g.tablou && laIndemana(g, P, g.tablou.sx, g.tablou.sy, 130)) return { d: 0, act: { t: 'siguranta' }, text: 'Ridică siguranța ' + S.curent.ap + '/' + SIG, x: g.tablou.x, y: g.tablou.y + 96 };
    if (P.carry) {
      S.pac.forEach((q) => { if (q.st !== 'asteapta' || q.lab) return; const b = g.paturi[q.pat], d = dist(P.x, P.y, b.sx, b.sy); if (d < 185 && laIndemana(g, P, b.sx, b.sy, 185)) pune(d, { act: { t: 'da', pat: q.pat }, text: 'Dă-i medicamentul', x: b.sx, y: b.sy - (q.urg ? 150 : 196) }); });
      return best;
    }
    if (P.push) {
      const dv = S.ap.find((x) => x.id === P.push); if (!dv) return null;
      g.paturi.forEach((b, i) => { if (b.lab) return; const alt = S.ap.find((x) => x.pat === i && x.id !== dv.id); const d = Math.min(dist(P.x, P.y, b.ax, b.ay), dist(dv.x, dv.y, b.ax, b.ay)); if (d < 150 && (!g.cuZid || liberDrept(g, P.x, P.y, b.ax, b.ay))) pune(d, { act: { t: 'pune', pat: i }, text: alt ? 'Schimbă cu ' + alt.scurt : 'Pune aparatul la pat', x: b.ax, y: b.ay - 250 }); });
      return best || { d: 0, act: { t: 'lasa' }, text: 'Lasă aparatul', x: P.x, y: P.y - 236, peJuc: true };
    }
    if (g.ghiseu && S.farm.tava.length) { const d = dist(P.x, P.y, g.ghiseu.x, g.ghiseu.y); if (d < 170 && laIndemana(g, P, g.ghiseu.x, g.ghiseu.y, 170)) pune(d * 0.5, { act: { t: 'ia' }, text: 'Ia medicamentul', x: g.tava.x, y: g.tava.y - 96 }); }
    S.cutii.forEach((c) => { if (c.st !== 'jos') return; const d = dist(P.x, P.y, c.x, c.y); if (d < 105 && laIndemana(g, P, c.x, c.y, 105)) pune(d * 0.5, { act: { t: 'ridica', id: c.id }, text: 'Ridică cutia', x: c.x, y: c.y - 70 }); });
    S.pac.forEach((q) => { if (q.st !== 'asteapta' || q.doc != null) return; const b = g.paturi[q.pat], d = dist(P.x, P.y, b.sx, b.sy); if (d < 175 && laIndemana(g, P, b.sx, b.sy, 175)) pune(d * 0.8, { act: { t: 'vorbeste', pat: q.pat }, text: q.lab ? 'Uită-te la microscop' : q.urg ? 'Vezi ce are' : 'Vorbește', x: b.sx, y: q.lab ? b.sy - 300 : b.sy - (q.urg ? 150 : 196) }); });
    S.ap.forEach((dv) => { if (dv.de != null) return; const [ax, ay] = punctAparat(g, dv); let d = dist(P.x, P.y, ax, ay); if (d > 125 || !laIndemana(g, P, ax, ay, 125)) return; d += 60; if (dv.pat != null && pacLaPat(S, dv.pat)) d += 70; pune(d, { act: { t: 'apuca', ap: dv.id }, text: 'Ia ' + dv.nume, x: dv.x, y: dv.y - 176 }); });
    return best;
  }

  /* ---------- acțiuni ---------- */
  function intraConsult(S, P, q) { P.consult = q.id; q.doc = P.id; P.vx = P.vy = 0; S.ev.push({ t: 'consult', by: P.id, pid: q.id, pat: q.pat }); }
  function iesiConsult(S, P) { const q = S.pac.find((x) => x.id === P.consult); if (q && q.doc === P.id) q.doc = null; P.consult = null; S.ev.push({ t: 'iesit', by: P.id }); }
  function tratat(S, ctx, q, P, cu, nota) {
    const b = geo(ctx.harta).paturi[q.pat], tip = ctx.cazuri[q.caz].rezolvare.tip, st = S.stat;
    const viteza = Math.round(10 * clamp(q.rab)) * 10, prima = q.gres === 0 && !nota ? 50 : 0, ultim = q.rab < 0.12 ? 40 : 0;
    if (q.gres === 0) { st.serie++; st.smax = Math.max(st.smax, st.serie); }
    const serie = q.gres === 0 ? Math.min(5, st.serie - 1) * 20 : 0, pts = 100 + viteza + prima + serie + ultim;      // seria: cazuri la rând fără greșeală, de la al doilea
    S.scor += pts; q.st = 'bine'; q.ok = true; q.ramas = 2.2; q.cu = cu; q.pts = pts; q.sec = Math.round(S.t - q.tAst);
    S.fise.push({ pid: q.id, caz: q.caz, pat: q.pat, ok: true, pts, viteza, prima, serie, ultim, gres: q.gres, gr: q.gr, sec: q.sec, probe: Object.keys(q.probe), cu, nota: nota || null, tip, de: P.id });
    S.cer = S.cer.filter((k) => k.pid !== q.id);
    S.ev.push({ t: 'tratat', pid: q.id, pat: q.pat, pts, x: b.sx, y: b.sy, by: P.id, prima: !!prima, tip, serie: q.gres === 0 ? st.serie : 0, ultim: !!ultim });
  }
  // tip = ce fel de alegere a fost ('medicament', 'concluzie' sau 'lama') · altfel = cazul cere celălalt fel de răspuns (costă mai puțin)
  function gresit(S, ctx, q, nume, P, tip, altfel, ce, bun) {
    const u = altfel ? null : urmare(ctx.cazuri[q.caz], nume), b = geo(ctx.harta).paturi[q.pat];
    const agr = !!(u && u.efect === 'agravare');
    q.gres++; q.rab = Math.max(0.04, q.rab - (altfel ? 0.06 : agr ? 0.22 : 0.12)); if (q.gr.length < 6) q.gr.push(nume); if (!altfel) S.stat.serie = 0;
    q.necaz = { nume, tip: tip || 'medicament', altfel: !!altfel, ce: ce || null, bun: bun || null, text: u ? u.text : null, efect: u ? u.efect : null, nota: u ? u.nota || null : null, t: S.t };
    S.ev.push({ t: 'gresit', pid: q.id, pat: q.pat, nume, tip: q.necaz.tip, altfel: !!altfel, text: u ? u.text : null, by: P.id, x: b.sx, y: b.sy });
  }
  // o lamă e bună când sunt bune și organul, și colorația; dacă doar una e greșită, spune care
  function rezolvaLama(S, ctx, q, P, nume, col) {
    const caz = ctx.cazuri[q.caz], R = caz.rezolvare, okN = eCorect(caz, nume), okC = (R.colorant || []).some((c) => fold(c) === fold(col));
    if (okN && okC) return tratat(S, ctx, q, P, nume + ' · ' + col, null);
    gresit(S, ctx, q, okN ? col : okC ? nume : nume + ' · ' + col, P, 'lama', false, okN ? 'colorant' : okC ? 'organ' : 'ambele', okN ? nume : okC ? col : null);
  }
  function pleaca(S, ctx, q) {
    const b = geo(ctx.harta).paturi[q.pat];
    q.st = q.lab ? 'dus' : 'pleaca'; q.drum = 0; q.ok = false; q.rab = 0;
    if (q.doc != null) { const D = S.juc[q.doc]; if (D) D.consult = null; q.doc = null; }
    S.farm.coada = S.farm.coada.filter((c) => c.pid !== q.id); S.farm.tava = S.farm.tava.filter((c) => c.pid !== q.id);
    S.stat.serie = 0; if (S.stat.vieti != null) S.stat.vieti = Math.max(0, S.stat.vieti - 1);
    S.fise.push({ pid: q.id, caz: q.caz, pat: q.pat, ok: false, pts: 0, gres: q.gres, gr: q.gr, sec: Math.round(S.t - q.tAst), probe: Object.keys(q.probe), cu: null, urg: q.urg || undefined });
    S.ev.push({ t: 'plecat', pid: q.id, pat: q.pat, x: b.sx, y: b.sy, lab: q.lab, urg: q.urg });
  }
  function daMed(S, ctx, P, q) {
    const c = P.carry; P.carry = null;
    const r = S.pac.find((x) => x.rx && x.rx.id === c.id); if (r) r.rx = null;
    S.cer = S.cer.filter((k) => !(k.tip === 'cutie' && k.rx === c.id));
    rezolva(S, ctx, q, P, c.nume, 'medicament');
    if (!P.bot && q.doc == null) intraConsult(S, P, q);     // rezultatul îl vezi față în față
  }
  function arunca(S, ctx, g, P) {
    if (!P.carry || P.consult != null) return;
    const c = P.carry; P.carry = null; P.arunc = S.t;
    let tx = P.x + P.dx * 430, ty = P.y + P.dy * 430, tinta = null;
    for (const O of S.juc) {
      if (O.id === P.id || O.consult != null || O.carry || O.push) continue;
      const ox = O.x - P.x, oy = O.y - P.y, d = Math.hypot(ox, oy); if (d < 70 || d > 950) continue;
      if ((ox * P.dx + oy * P.dy) / d > 0.55) { tx = O.x; ty = O.y; tinta = O.id; }
    }
    tx = clamp(tx, g.x0, g.x1); ty = clamp(ty, g.y0, g.y1);
    for (let k = 0; k < 12 && lovit(g, tx, ty); k++) { tx += (P.x - tx) * 0.2; ty += (P.y - ty) * 0.2; }
    const d = Math.hypot(tx - P.x, ty - P.y);
    S.cutii.push({ id: c.id, nume: c.nume, col: c.col, pid: c.pid, st: 'zbor', x0: P.x, y0: P.y - 90, x1: tx, y1: ty - 70, x: P.x, y: P.y - 90, z: 0, rot: 0, u: 0, dur: clamp(d / 900, 0.34, 0.8), de: P.id, tinta });
    S.ev.push({ t: 'aruncat', by: P.id });
  }

  function actiune(S, ctx, g, P, a) {
    if (!a) return;
    if (a.t === 'E') { const pr = indemn(S, ctx, P); if (pr) actiune(S, ctx, g, P, pr.act); return; }
    const p = P.consult != null ? S.pac.find((q) => q.id === P.consult) : null;
    switch (a.t) {
      case 'arunca': arunca(S, ctx, g, P); break;
      case 'zice': P.zice = { text: String(a.text).slice(0, 80), t: S.t }; S.ev.push({ t: 'zice', by: P.id, text: P.zice.text }); break;
      case 'vorbeste': {
        const q = pacLaPat(S, a.pat); if (!q || q.st !== 'asteapta' || q.doc != null || P.carry || P.push || P.consult != null) return;
        const b = g.paturi[a.pat]; if (!laIndemana(g, P, b.sx, b.sy, 200)) return; intraConsult(S, P, q); break;
      }
      case 'iesi': if (P.consult != null) iesiConsult(S, P); break;
      case 'proba': {
        if (!p || p.st !== 'asteapta' || p.lab || p.probe[a.nume]) return;
        const def = (ctx.cazuri[p.caz].probe || {})[a.nume];
        const ap = def && def.aparat && S.ap.some((d) => d.tip === def.aparat) ? def.aparat : null;
        p.probe[a.nume] = { st: ap && !aparatLaPat(S, g, ap, p.pat) ? 'cer' : 'merge', ap, util: !!def, ramas: ctx.nivel.proba_s || 3, total: ctx.nivel.proba_s || 3, de: P.id };
        if (!def) p.rab = Math.max(0.03, p.rab - 0.04);       // o probă care nu ajută costă răbdare
        S.ev.push({ t: 'proba-ceruta', pid: p.id, nume: a.nume, ap, by: P.id }); break;
      }
      case 'rx': {
        if (!p || p.st !== 'asteapta' || p.lab || p.rx) return;
        const id = S.urmId++, dur = ctx.nivel.farmacie_s || 3; p.rx = { id, nume: a.nume, st: 'farm', de: P.id };
        S.farm.coada.push({ id, nume: a.nume, pid: p.id, pat: p.pat, ramas: dur, total: dur, col: CUL_CUTII[hashStr(fold(a.nume)) % CUL_CUTII.length] });
        S.ev.push({ t: 'reteta', pid: p.id, nume: a.nume, by: P.id }); break;
      }
      case 'concl': {
        if (!p || p.st !== 'asteapta' || p.lab) return; rezolva(S, ctx, p, P, a.nume, 'concluzie'); break;
      }
      case 'lama': {
        if (!p || p.st !== 'asteapta' || !p.lab || !a.nume || !a.col) return; rezolvaLama(S, ctx, p, P, String(a.nume), String(a.col)); break;
      }
      case 'siguranta': {
        const c = S.curent; if (!c || c.on || P.consult != null || !g.tablou || !laIndemana(g, P, g.tablou.sx, g.tablou.sy, 150) || S.t - (c.ut || -9) < 0.1) return;
        c.ut = S.t; c.ap++; S.ev.push({ t: 'siguranta', by: P.id, ap: c.ap, x: g.tablou.x, y: g.tablou.y });
        if (c.ap >= SIG) { c.on = true; c.ap = 0; c.urm = (ctx.nivel.pana.la_s || 55) * (0.8 + 0.4 * rnd(S)); S.ev.push({ t: 'curent', by: P.id, x: g.tablou.x, y: g.tablou.y }); }
        break;
      }
      case 'cere': {
        if (!p || p.st !== 'asteapta') return;
        if (a.ce === 'aparat') {
          const pr = Object.values(p.probe).find((x) => x.st === 'cer'); if (!pr || S.cer.some((c) => c.tip === 'aparat' && c.pid === p.id)) return;
          if (S.ap.some((d) => d.tip === pr.ap && d.pat === p.pat && d.de == null)) return;      // e deja pus la pat, doar se așază
          S.cer.push({ id: S.urmId++, tip: 'aparat', ap: pr.ap, pat: p.pat, pid: p.id, de: P.id, luat: null, t: S.t });
        } else {
          if (!p.rx || S.cer.some((c) => c.tip === 'cutie' && c.rx === p.rx.id)) return;
          S.cer.push({ id: S.urmId++, tip: 'cutie', rx: p.rx.id, nume: p.rx.nume, pat: p.pat, pid: p.id, de: P.id, luat: null, t: S.t });
        }
        { const k = S.cer[S.cer.length - 1], d = k.tip === 'aparat' ? S.ap.find((x) => x.tip === k.ap) : null;      // cererea se și aude: colegul o vede deasupra capului tău
          P.zice = { text: 'Adu ' + (k.tip === 'aparat' ? (d ? d.scurt : 'aparatul') : 'cutia') + ' la patul ' + (p.pat + 1) + '!', t: S.t }; }
        S.ev.push({ t: 'cerere', de: P.id, ce: a.ce, pat: p.pat }); break;
      }
      case 'iau': { const k = S.cer.find((c) => c.id === a.id); if (k && k.luat == null) k.luat = P.id; break; }
      case 'ia': {
        if (P.carry || P.push || P.consult != null || !g.ghiseu || !laIndemana(g, P, g.ghiseu.x, g.ghiseu.y, 180)) return;
        const i = a.id != null ? S.farm.tava.findIndex((c) => c.id === a.id) : 0; if (i < 0 || !S.farm.tava[i]) return;
        const c = S.farm.tava.splice(i, 1)[0]; P.carry = { id: c.id, nume: c.nume, col: c.col, pid: c.pid };
        const q = S.pac.find((x) => x.rx && x.rx.id === c.id); if (q) q.rx.st = 'dus';
        S.ev.push({ t: 'luat', by: P.id, nume: c.nume }); break;
      }
      case 'ridica': {
        if (P.carry || P.push || P.consult != null) return; const i = S.cutii.findIndex((c) => c.id === a.id && c.st === 'jos'); if (i < 0) return;
        const c = S.cutii[i]; if (!laIndemana(g, P, c.x, c.y, 120)) return; S.cutii.splice(i, 1); P.carry = { id: c.id, nume: c.nume, col: c.col, pid: c.pid };
        S.ev.push({ t: 'luat', by: P.id, nume: c.nume }); break;
      }
      case 'da': {
        if (!P.carry || P.consult != null) return; const q = pacLaPat(S, a.pat); if (!q || q.st !== 'asteapta' || q.lab) return;
        const b = g.paturi[a.pat]; if (!laIndemana(g, P, b.sx, b.sy, 205)) return; daMed(S, ctx, P, q); break;
      }
      case 'apuca': {
        if (P.carry || P.push || P.consult != null) return; const d = S.ap.find((x) => x.id === a.ap); if (!d || d.de != null) return;
        const [ax, ay] = punctAparat(g, d); if (!laIndemana(g, P, ax, ay, 150)) return;
        d.de = P.id; d.pat = null; P.push = d.id; S.ev.push({ t: 'apucat', by: P.id, ap: d.id }); break;
      }
      case 'pune': {
        if (!P.push) return; const d = S.ap.find((x) => x.id === P.push), b = g.paturi[a.pat]; if (!d || !b) return;
        if (b.lab || Math.min(dist(P.x, P.y, b.ax, b.ay), dist(d.x, d.y, b.ax, b.ay)) > 175 || (g.cuZid && !liberDrept(g, P.x, P.y, b.ax, b.ay))) return;
        const alt = S.ap.find((x) => x.pat === a.pat && x.id !== d.id);       // e deja alt aparat la pat: se schimbă între ele
        d.de = null; d.pat = a.pat; P.push = null; if (alt) { alt.pat = null; alt.de = P.id; P.push = alt.id; }
        S.ev.push({ t: 'aparat-pus', ap: d.id, pat: a.pat, by: P.id }); if (alt) break;
        const q = pacLaPat(S, a.pat);     // cine a cerut proba și a adus singur aparatul intră direct la rezultat
        if (q && q.st === 'asteapta' && q.doc == null && !P.bot && Object.values(q.probe).some((x) => x.st === 'cer' && x.ap === d.tip && x.de === P.id)) intraConsult(S, P, q);
        break;
      }
      case 'lasa': { if (!P.push) return; const d = S.ap.find((x) => x.id === P.push); if (d) { d.de = null; undePoate(g, d, P); } P.push = null; break; }
    }
  }

  /* ---------- mișcare ---------- */
  function misca(S, ctx, g, P, I) {
    if (P.consult != null) {
      const q = S.pac.find((x) => x.id === P.consult);
      if (!q || (q.st !== 'asteapta' && q.st !== 'bine')) { P.consult = null; if (q && q.doc === P.id) q.doc = null; }
      else {
        const b = g.paturi[q.pat], dx = b.tx - P.x, dy = b.ty - P.y, d = Math.hypot(dx, dy);
        if (d > 4) { const s = Math.min(d, V.mers * DT); P.x += dx / d * s; P.y += dy / d * s; P.walk += s / 21; P.moving = true; if (Math.abs(dx) > 6) P.face = Math.sign(dx); }
        else { P.moving = false; P.face = 1; }
        P.vx = P.vy = 0; P.run = false; P.dx = 1; P.dy = 0; return;
      }
    }
    if (I.pos) return dinRetea(g, P, I.pos);        // jucător de pe alt dispozitiv: unde e hotărăște el (vezi session.js); aici doar se verifică
    if (I.tine) { if (I.opreste) { P.vx = P.vy = 0; P.moving = false; P.run = false; } return; }     // niciun raport la pasul acesta: rămâne unde era
    mers(g, P, I);
  }
  function dinRetea(g, P, p) {
    const n = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
    P.x = clamp(n(p[0], P.x), g.x0, g.x1); P.y = clamp(n(p[1], P.y), g.y0, g.y1); P.vx = n(p[2], 0); P.vy = n(p[3], 0); P.face = Math.sign(n(p[4], P.face));
    const dx = n(p[5], P.dx), dy = n(p[6], P.dy), m = Math.hypot(dx, dy); if (m > 0.01) { P.dx = dx / m; P.dy = dy / m; }
    P.walk = n(p[7], P.walk); P.moving = !!(p[8] & 1); P.run = !!(p[8] & 2);
  }
  // mersul liber al unui jucător, din intrarea lui; nu atinge nimic altceva din stare
  function mers(g, P, I) {
    let mx = clamp(+I.mx || 0, -1, 1), my = clamp(+I.my || 0, -1, 1); const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    const ud = g.uda.length > 0 && g.uda.some((u) => ((P.x - u.x) / u.rx) ** 2 + ((P.y - u.y) / u.ry) ** 2 < 1);
    const vmax = P.push ? V.impins : (I.sprint ? V.fuga : V.mers), k = Math.min(1, (ud ? 1.7 : 15) * DT);        // pe ud aluneci: viteza se schimbă greu
    P.vx += (mx * vmax - P.vx) * k; P.vy += (my * vmax - P.vy) * k;
    const sp = Math.hypot(P.vx, P.vy);
    if (sp < 10) { P.vx = P.vy = 0; P.moving = false; P.run = false; return; }
    let nx = P.x + P.vx * DT, ny = P.y;
    if (lovit(g, nx, ny)) { nx = P.x; P.vx = 0; }
    ny = P.y + P.vy * DT; if (lovit(g, nx, ny)) { ny = P.y; P.vy = 0; }
    P.walk += Math.hypot(nx - P.x, ny - P.y) / 21; P.x = nx; P.y = ny;
    P.moving = sp > 40; P.run = sp > V.mers + 70;
    if (m > 0.2) { P.dx = mx / m; P.dy = my / m; if (Math.abs(mx) > 0.25) P.face = Math.sign(mx); }
  }
  function mergiPe(p, dr, v) {
    const tx = dr[p.drum][0], ty = dr[p.drum][1], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), s = v * DT;
    if (d <= s) { p.x = tx; p.y = ty; p.drum++; if (p.drum >= dr.length) { p.moving = false; return true; } }
    else { p.x += dx / d * s; p.y += dy / d * s; p.walk += s / 21; if (Math.abs(dx) > 6) p.face = Math.sign(dx); }
    p.moving = true; return false;
  }

  /* ---------- pacienți, aparate, farmacie, cutii, cereri ---------- */
  const ora = (S, N) => (7 + 24 * clamp(1 - S.ramas / N.durata_s)) % 24;       // garda de 24 de ore: ceasul din joc, de la 7 la 7
  // la garda de 24 de ore, din ce în ce mai greu
  function greutate(S, ctx) {
    const N = ctx.nivel, n = N.pacienti; if (!N.infinit) return n;
    const u = clamp(1 - S.ramas / N.durata_s), I = N.infinit;
    return { total: n.total, deodata: Math.min(I.deodata_max, Math.floor(n.deodata + u * (I.deodata_max - n.deodata + 0.99))), pauza_s: n.pauza_s + (I.pauza_min_s - n.pauza_s) * u, rabdare_s: n.rabdare_s + (I.rabdare_min_s - n.rabdare_s) * u };
  }
  // sacul amestecat: niciun caz nu se repetă până nu au trecut toate cele alese; urgențele cu cronometru și lamele au sacii lor
  function dinSac(S, ctx, care) {
    const o = S.sosiri, U = !!ctx.nivel.urgente;
    if (!o[care] || !o[care].length) {
      const sac = ctx.nivel.cazuri.filter((id) => { const c = ctx.cazuri[id]; if (!c) return false; const f = felCaz(c); return care === 'sacL' ? f === 'lama' : care === 'sacU' ? f === 'urgenta' : f === 'obisnuit' || (f === 'urgenta' && !U); });
      if (!sac.length) return null;
      for (let i = sac.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)), x = sac[i]; sac[i] = sac[j]; sac[j] = x; }
      if (sac.length > 1 && sac[sac.length - 1] === o.ultim) sac.unshift(sac.pop());
      // cazurile greșite data trecută revin printre primii pacienți
      o.revin.filter((id) => sac.indexOf(id) >= 0).slice(0, 2).forEach((id, i) => { sac.splice(sac.indexOf(id), 1); sac.splice(Math.max(0, sac.length - 1 - i), 0, id); });
      o[care] = sac;
    }
    const caz = o[care].pop(); o.ultim = caz; return caz;
  }
  function pacientNou(S, g, caz, pat, rabS, plus) {
    const rv = S.sosiri.revin.indexOf(caz), p = Object.assign({ id: S.urmId++, caz, pat, st: 'vine', x: g.usa.x - 60, y: g.usa.y, face: 1, walk: 0, moving: true, drum: 0, rab: 1, rabS, doc: null, probe: {}, rx: null, gres: 0, gr: [], t0: S.t, tAst: S.t, chip: Math.floor(rnd(S) * 9973), ok: null, necaz: null }, plus);
    if (rv >= 0) { p.revine = 1; S.sosiri.revin.splice(rv, 1); }
    S.pac.push(p); return p;
  }
  function sosiri(S, ctx, g) {
    const N = ctx.nivel, n = greutate(S, ctx);
    if (N.lame && g.lab >= 0) comenziLab(S, ctx, g);
    if (S.sosiri.facute >= n.total) return;
    const ocupate = S.pac.filter((p) => p.st !== 'pleaca' && !p.lab);
    if (ocupate.length >= n.deodata) return;
    S.sosiri.urm -= DT; if (S.sosiri.urm > 0) return;
    const libere = g.paturi.map((_, i) => i).filter((i) => i < g.nPat && !ocupate.some((p) => p.pat === i)); if (!libere.length) return;
    const pat = libere[Math.floor(rnd(S) * libere.length)], U = N.urgente, randU = U && (S.sosiri.facute + 1) % U.la_fiecare === 0;
    const caz = (randU ? dinSac(S, ctx, 'sacU') : null) || dinSac(S, ctx, 'sac') || dinSac(S, ctx, 'sacU'); if (!caz) return;
    const urg = felCaz(ctx.cazuri[caz]) === 'urgenta', crono = !!(U && urg);
    const p = pacientNou(S, g, caz, pat, crono ? U.rabdare_s : n.rabdare_s, urg ? { urg: 1, crono: crono ? 1 : 0 } : null);
    S.sosiri.facute++; S.sosiri.urm = n.pauza_s; S.ev.push({ t: 'vine', pid: p.id, pat, urg: urg ? 1 : 0, crono: crono ? 1 : 0 });
  }
  // laboratorul: din când în când vine o lamă de identificat, câte una odată
  function comenziLab(S, ctx, g) {
    const L = ctx.nivel.lame, o = S.sosiri; if (o.lame >= L.total || S.pac.some((p) => p.lab)) return;
    o.urmL -= DT; if (o.urmL > 0) return;
    const caz = dinSac(S, ctx, 'sacL'); if (!caz) { o.lame = L.total; return; }
    const b = g.paturi[g.lab], p = pacientNou(S, g, caz, g.lab, L.rabdare_s, { lab: 1, st: 'asteapta', x: b.sx, y: b.sy, moving: false });
    o.lame++; o.urmL = L.pauza_s; S.ev.push({ t: 'lama-noua', pid: p.id, pat: g.lab, x: b.sx, y: b.sy });
  }
  function pacienti(S, ctx, g) {
    const on = curentOn(S);
    for (const p of S.pac) {
      const b = g.paturi[p.pat];
      if (p.st === 'vine') {
        if (mergiPe(p, drumLaPat(g, p.pat), p.urg ? V.targa : V.pacient)) { p.st = 'asteapta'; p.face = 0; p.tAst = S.t; S.ev.push({ t: 'asezat', pid: p.id, pat: p.pat, x: b.sx, y: b.sy, urg: p.urg ? 1 : 0 }); }
      } else if (p.st === 'asteapta') {
        p.rab -= DT / p.rabS * (p.doc != null && (p.crono || p.lab) ? 0.5 : 1);        // la urgențe și la microscop, cât stă cineva acolo timpul merge pe jumătate
        for (const nume in p.probe) {
          const pr = p.probe[nume];
          if (pr.st === 'cer') { if (aparatLaPat(S, g, pr.ap, p.pat)) { pr.st = 'merge'; pr.ramas = pr.total; S.ev.push({ t: 'proba-merge', pid: p.id, nume }); } }
          else if (pr.st === 'merge') {
            if (pr.ap && !aparatLaPat(S, g, pr.ap, p.pat)) { pr.st = 'cer'; continue; }
            if (pr.ap && !on) continue;                  // fără curent, aparatul stă
            pr.ramas -= DT; if (pr.ramas <= 0) { pr.st = 'gata'; S.ev.push({ t: 'proba-gata', pid: p.id, nume, util: pr.util, pat: p.pat }); }
          }
        }
        if (p.rab <= 0) pleaca(S, ctx, p);
      } else if (p.st === 'bine') {
        p.ramas -= DT;
        if (p.ramas < -14 && p.doc != null) { const D = S.juc[p.doc]; if (D) D.consult = null; p.doc = null; }
        if (p.ramas <= 0 && p.doc == null) { p.st = p.lab ? 'dus' : 'pleaca'; p.drum = 0; }
      } else if (p.st === 'pleaca') {
        drumLaPat(g, p.pat); if (mergiPe(p, b.iesire, p.urg && !p.ok ? V.targa : V.pacient * (p.ok ? 1.25 : 1.4))) p.st = 'dus';
      }
    }
    if (S.pac.some((p) => p.st === 'dus')) S.pac = S.pac.filter((p) => p.st !== 'dus');
  }
  function curentul(S, ctx) {
    const c = S.curent; if (!c || !c.on) return;
    c.urm -= DT; if (c.urm <= 0) { c.on = false; c.ap = 0; c.t = S.t; S.ev.push({ t: 'pana' }); }
  }
  // cât de întuneric e pe secție: 0 = lumină, 1 = beznă (ține de nivel, de ceasul din joc și de siguranță)
  function intuneric(S, ctx) {
    const N = ctx.nivel; let d = N.noapte ? 0.9 : 0;
    if (N.infinit) { const o = ora(S, N); d = o >= 20 ? clamp((o - 20) / 1.5) * 0.9 : o < 7 ? clamp((6.9 - o) / 1.2) * 0.9 : 0; }
    return curentOn(S) ? d : 0.965;
  }
  function aparate(S, g) {
    for (const d of S.ap) {
      let tx = d.x, ty = d.y, k = 0.2;
      if (d.de != null) { const P = S.juc[d.de]; if (!P || P.push !== d.id) { d.de = null; undePoate(g, d, P); tx = d.x; ty = d.y; } else { trage(d, P); continue; } }
      else if (d.pat != null) { tx = g.paturi[d.pat].dx; ty = g.paturi[d.pat].dy; }
      d.x += (tx - d.x) * k; d.y += (ty - d.y) * k;
    }
  }
  // un aparat lăsat rămâne unde se poate ajunge la el, nu intrat într-o tejghea sau într-un pat
  function undePoate(g, d, P) { if (P && lovit(g, d.x, d.y + 20)) { d.x = P.x; d.y = P.y - 20; } }
  function trage(d, P) { d.x += (P.x + P.dx * 80 - d.x) * 0.34; d.y += (P.y + P.dy * 46 + 4 - d.y) * 0.34; }
  function farmacie(S) {
    const c = S.farm.coada[0]; if (!c || !curentOn(S)) return;
    c.ramas -= DT; if (c.ramas > 0) return;
    S.farm.coada.shift(); S.farm.tava.push(c);
    const q = S.pac.find((x) => x.rx && x.rx.id === c.id); if (q) q.rx.st = 'gata';
    S.ev.push({ t: 'cutie-gata', nume: c.nume, id: c.id });
  }
  function cutii(S) {
    let prins = false;
    for (const c of S.cutii) {
      if (c.st === 'jos') {      // o cutie pe jos al cărei pacient nu mai așteaptă dispare singură
        if (S.pac.some((q) => q.id === c.pid && q.st === 'asteapta')) c.ttl = 4; else { c.ttl = (c.ttl == null ? 4 : c.ttl) - DT; if (c.ttl <= 0) { c.st = 'prins'; prins = true; S.ev.push({ t: 'cazut', x: c.x, y: c.y }); } }
        continue;
      }
      if (c.st !== 'zbor') continue;
      c.u += DT / c.dur; const u = Math.min(1, c.u);
      c.x = c.x0 + (c.x1 - c.x0) * u; c.y = c.y0 + (c.y1 - c.y0) * u; c.z = Math.sin(u * Math.PI) * 190; c.rot = u * 9;
      if (u < 1) continue;
      const O = S.juc.find((o) => o.id !== c.de && !o.carry && !o.push && o.consult == null && Math.hypot(o.x - c.x1, o.y - 70 - c.y1) < 135);
      if (O) { O.carry = { id: c.id, nume: c.nume, col: c.col, pid: c.pid }; c.st = 'prins'; prins = true; S.ev.push({ t: 'prins', by: O.id, x: O.x, y: O.y }); }
      else { c.st = 'jos'; c.z = 0; c.rot = 0.2; c.y = c.y1 + 62; S.ev.push({ t: 'cazut', x: c.x, y: c.y }); }
    }
    if (prins) S.cutii = S.cutii.filter((c) => c.st !== 'prins');
  }
  function cereri(S) {
    if (!S.cer.length) return;
    S.cer = S.cer.filter((k) => {
      const q = S.pac.find((x) => x.id === k.pid); if (!q || q.st !== 'asteapta') return false;
      if (k.tip === 'aparat') { if (S.ap.some((d) => d.tip === k.ap && d.pat === k.pat && d.de == null)) { S.ev.push({ t: 'cerere-gata', tip: 'aparat', pat: k.pat, de: k.de, luat: k.luat }); return false; } return true; }
      return !!(q.rx && q.rx.id === k.rx);
    });
  }
  function incheie(S, ctx, toti) {
    S.faza = 'final'; S.ramas = Math.max(0, S.ramas);
    S.bonus = toti && !ctx.nivel.infinit ? Math.floor(S.ramas) * 2 : 0; S.scor += S.bonus;
    S.stele = ctx.nivel.infinit ? ctx.nivel.infinit.stele_ore.filter((h) => 24 * (1 - S.ramas / ctx.nivel.durata_s) >= h - 0.01).length : (ctx.nivel.stele || []).filter((x) => S.scor >= x).length;
    S.juc.forEach((P) => { P.consult = null; P.moving = false; P.run = false; });
    S.ev.push({ t: 'final', scor: S.scor, stele: S.stele, bonus: S.bonus });
  }

  /* ---------- un pas ---------- */
  function pas(S, ctx, intrari) {
    S.ev = [];
    if (S.faza !== 'joc') return S;
    S.tick++; S.t = S.tick * DT;
    const g = geo(ctx.harta);
    curentul(S, ctx); sosiri(S, ctx, g);
    for (const P of S.juc) {
      const I = (intrari && intrari[P.id]) || NIMIC;
      if (I.acts) for (const a of I.acts) actiune(S, ctx, g, P, a);
      misca(S, ctx, g, P, I);
    }
    aparate(S, g); pacienti(S, ctx, g); farmacie(S); cutii(S); cereri(S);
    S.ramas -= DT;
    const L = ctx.nivel.lame && g.lab >= 0 ? ctx.nivel.lame.total : 0;
    const toti = S.sosiri.facute >= ctx.nivel.pacienti.total && S.sosiri.lame >= L && !S.pac.some((p) => p.st !== 'pleaca');
    if (S.ramas <= 0 || toti || S.stat.vieti === 0) incheie(S, ctx, toti);
    return S;
  }

  return { DT, V, SIG, creeaza, pas, indemn, geo, fold, punctAparat, pacLaPat, directie, catE, liberDrept, felCaz, curentOn, intuneric, ora, mers: (ctx, P, I) => mers(geo(ctx.harta), P, I), trage };
})();
if (typeof module !== 'undefined') module.exports = Sim;
