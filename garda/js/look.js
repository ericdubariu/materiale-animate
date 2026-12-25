'use strict';
/* „Gardă în haos” · ÎNFĂȚIȘAREA unui personaj: { piele, par, hs (coafura), fh (barbă și mustață), acc (accesoriul), halat (culoarea) }.
   Aceeași înfățișare se desenează mic (pe secție, actors.js) și mare (față în față și pe copertă, bust.js).
   Două presetări, fără nume: „ondulat” și „lateral”. Un text (numele unei presetări) e primit oriunde se cere o înfățișare. */
const Look = (() => {
  const PIELE = ['#FFE0C2', '#FFD2A8', '#F2B88F', '#D99A6C', '#A56B43'];
  const PAR = ['#151515', '#3B2A20', '#4A2E20', '#8A5A2B', '#A67C52', '#F0C75E', '#C96A2B', '#C9C9C9'];
  const COAFURI = [['ondulat', 'ondulat'], ['lateral', 'într-o parte'], ['scurt', 'scurt'], ['tepi', 'țepi'], ['lung', 'lung'], ['coc', 'coc'], ['cret', 'creț']];
  const BARBI = [['', 'fără'], ['mustata', 'mustață'], ['ondulat', 'mustață și barbă scurtă'], ['lateral', 'mustață și cioc']];
  const CULORI = ['#00B7FF', '#00E676', '#FFD600', '#FF8A00', '#B14DFF', '#FF4FA3'];
  const PRESETARI = { ondulat: { piele: '#FFD2A8', par: '#4A2E20', hs: 'ondulat', fh: 'ondulat' }, lateral: { piele: '#FFDCC2', par: '#A67C52', hs: 'lateral', fh: 'lateral' } };
  const HEX = /^#[0-9A-Fa-f]{6}$/, MIC = { ondulat: 'ondulat', lateral: 'lateral', scurt: 'short', tepi: 'teen', lung: 'long', coc: 'bun', cret: 'curly' };
  const tinut = new Map();
  function norm(x) {
    if (typeof x === 'string') return Object.assign({ acc: '', halat: '#FFFFFF' }, PRESETARI[x] || PRESETARI.ondulat);
    const p = PRESETARI.ondulat; x = x && typeof x === 'object' ? x : {};
    return { piele: HEX.test(x.piele) ? x.piele : p.piele, par: HEX.test(x.par) ? x.par : p.par, hs: COAFURI.some((c) => c[0] === x.hs) ? x.hs : p.hs, fh: BARBI.some((b) => b[0] === x.fh) ? x.fh : '',
      acc: Acc.LISTA.some((a) => a[0] === x.acc) ? x.acc : '', halat: Acc.HALATE.some((h) => h[0] === x.halat) ? x.halat : '#FFFFFF' };
  }
  function desen(x) {
    const k = typeof x === 'string' ? x : JSON.stringify(x || null); let d = tinut.get(k);
    if (!d) {
      const n = norm(x), inchis = n.hs === 'ondulat' ? 0.4 : n.hs === 'lateral' ? 0.17 : 0.35;
      d = { mic: { skin: n.piele, hair: n.par, hs: MIC[n.hs] || 'short', fh: n.fh || null, acc: n.acc, halat: n.halat }, bust: { skin: n.piele, hair: n.par, brow: mix(n.par, '#000000', inchis), browW: n.hs === 'ondulat' ? 10 : 8, wx: n.hs === 'lateral' ? 0.95 : 1, par: n.hs, fh: n.fh || '', acc: n.acc, halat: n.halat } };
      if (tinut.size > 60) tinut.clear(); tinut.set(k, d);
    }
    return d;
  }
  // aceeași față (accesoriul și halatul nu contează: sunt haine)
  const eCa = (a, b) => { const x = norm(a), y = norm(b); return x.piele === y.piele && x.par === y.par && x.hs === y.hs && x.fh === y.fh; };
  // coafura unui pacient (cheile din actors.js) pentru desenul mare
  const dinMic = (hs) => ({ short: 'scurt', long: 'lung', bun: 'coc', curly: 'cret', teen: 'tepi' }[hs] || 'tepi');
  return { PIELE, PAR, COAFURI, BARBI, CULORI, PRESETARI, norm, eCa, dinMic, mic: (x) => desen(x).mic, bust: (x) => desen(x).bust };
})();
