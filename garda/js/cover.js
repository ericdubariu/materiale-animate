'use strict';
/* COPERTA: cei doi doctori, mari, cu titlul jocului (fundalul ecranului de start). Panoul stă la mijloc, ei de o parte și de alta;
   pe tabletă în picioare panoul e dedesubt, așa că stau unul lângă altul, cu aparatul între ei. */
function drawCover(g, T, o = {}) {
  const eu = o.eu || { look: 'ondulat', col: C.albastru }, al = o.coleg || { look: 'lateral', col: C.portocaliu };
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(960, 800); g.rotate(T * 0.03);
  for (let i = 0; i < 28; i++) { if (i % 2) continue; const a0 = i * Math.PI * 2 / 28 - 0.03, a1 = (i + 1) * Math.PI * 2 / 28 - 0.03; g.fillStyle = '#0F0F0F'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a0) * 1800, Math.sin(a0) * 1800); g.lineTo(Math.cos(a1) * 1800, Math.sin(a1) * 1800); g.closePath(); g.fill(); }
  g.restore();
  const b = (k) => Math.sin(T * 1.4 + k) * 8;
  const as = o.asezare || '', lat = as !== 'portret', xS = as === 'mic' ? 128 : lat ? 232 : 600, xD = W - xS, yB = as === 'mic' ? 640 : lat ? 640 : 650, sB = as === 'mic' ? 1 : lat ? 1.12 : 1.5;
  icoPill(g, 150, lat ? 360 + b(1) : 430 + b(1), 1.7, C.portocaliu, -0.6 + Math.sin(T * 0.7) * 0.1); icoPill(g, 1830, lat ? 330 + b(2) : 720 + b(2), 1.3, C.verde, 0.5);
  if (!lat) icoStar(g, 112, 880 + b(3), 40, C.galben, 5); icoStar(g, lat ? 1540 : 1790, lat ? 318 + b(4) : 250 + b(4), 26, C.galben, 4);
  if (!lat) { icoClock(g, 1778, 468 + b(5), 44, C.alb); icoSiren(g, 1800, 930, 1.5, T * 0.25); }
  g.save(); g.translate(lat ? 400 : 330, 318 + b(6)); g.rotate(-0.2); icoStetho(g, 0, 0, 1.5, C.roz); g.restore();
  const sz = 172, o1 = { size: sz, w: 800, f: FT }, w1 = TW(g, 'GARDĂ ÎN', o1), w2 = TW(g, 'HAOS', o1), gap = 64, x0 = (W - (w1 + gap + w2 + 56)) / 2, by = 214;
  TX(g, 'GARDĂ ÎN', x0, by, o1);
  g.save(); g.translate(x0 + w1 + gap + (w2 + 56) / 2, by - 58); g.rotate(-0.045 + Math.sin(T * 2) * 0.012); paint(g, RR(-(w2 + 56) / 2, -92, w2 + 56, 184, 30), C.galben, null, null, 8); TX(g, 'HAOS', 0, 60, { ...o1, al: 'center', c: '#000' }); g.restore();
  if (as !== 'mic') TX(g, 'joc co-op în doi  ·  gărzi cu materia de la facultate', W / 2, 322, { size: 40, w: 600, al: 'center', c: C.alb });
  if (!lat) { g.save(); g.translate(960, 1070); g.scale(2.5, 2.5); cart(g, 0, 0, T, { on: true }); g.restore(); }
  const clip = (T % 4.1) < 0.12, bun = (T % 9) > 7.6;
  bust(g, { look: Look.bust(eu.look), kind: 'doc', col: eu.col, x: xS, y: yB + b(7) * 0.5, s: sB, turn: 0.3, gaze: 0.6, mouth: 'grin', brow: -0.2, hold: lat ? 'tablet' : 'box', side: -1, boxCol: C.galben, eyes: bun ? 'happy' : clip ? 'closed' : 'open', t: T });
  bust(g, { look: Look.bust(al.look), kind: 'doc', col: al.col, x: xD, y: yB + b(8) * 0.5, s: sB, turn: -0.3, gaze: -0.6, mouth: 'grin', hold: lat ? '' : 'thumb', side: 1, eyes: (T % 5.3) < 0.12 ? 'closed' : 'open', t: T });
  const yN = lat ? yB - 238 * sB : 388;
  if (eu.nume) pill(g, xS, yN, eu.nume, { size: 30, w: 800, f: FT, fill: eu.col, c: '#000', ow: 5, padX: 18, h: 46, ls: 0.5 });
  if (al.nume) pill(g, xD, yN, al.nume, { size: 30, w: 800, f: FT, fill: al.col, c: '#000', ow: 5, padX: 18, h: 46, ls: 0.5 });
}
