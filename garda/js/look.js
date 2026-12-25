'use strict';
/* „Gardă în haos” · ÎNFĂȚIȘAREA unui personaj: { piele, par, hs (coafura), fh (barbă și mustață), fata (forma feței), ochi, acc (accesoriul), halat (culoarea) }.
   Aceeași înfățișare se desenează mic (pe secție, actors.js) și mare (față în față și pe copertă, bust.js).
   Două presetări, fără nume: „ondulat” și „lateral”. Un text (numele unei presetări) e primit oriunde se cere o înfățișare. */
const Look = (() => {
  const PIELE = ['#FFE0C2', '#FBD3B6', '#FFD2A8', '#F2B88F', '#D99A6C', '#A56B43'];
  const PAR = ['#151515', '#3B2A20', '#4A2E20', '#5A4632', '#8A5A2B', '#A67C52', '#F0C75E', '#C96A2B', '#C9C9C9'];
  const COAFURI = [['ciufulit', 'ciufulit'], ['ondulat', 'ondulat'], ['lateral', 'într-o parte'], ['scurt', 'scurt'], ['tepi', 'țepi'], ['lung', 'lung'], ['coc', 'coc'], ['cret', 'creț']];
  const BARBI = [['', 'fără'], ['mustata', 'mustață'], ['fin', 'mustață fină, barbă abia crescută'], ['ondulat', 'mustață și barbă scurtă'], ['lateral', 'mustață și cioc']];
  const FETE = [['', 'rotundă'], ['ovala', 'ovală']], OCHI = [['', 'mari'], ['relaxati', 'relaxați']];
  const CULORI = ['#00B7FF', '#00E676', '#FFD600', '#FF8A00', '#B14DFF', '#FF4FA3'];
  const PRESETARI = { ondulat: { piele: '#FBD3B6', par: '#5A4632', hs: 'ciufulit', fh: 'fin', fata: 'ovala', ochi: 'relaxati' }, lateral: { piele: '#FFDCC2', par: '#A67C52', hs: 'lateral', fh: 'lateral', fata: '', ochi: '' } };
  const VECHI = { piele: '#FFD2A8', par: '#4A2E20', hs: 'ondulat', fh: 'ondulat' };        // prima presetare, cum era înainte: cine o avea neschimbată o primește pe cea nouă
  const HEX = /^#[0-9A-Fa-f]{6}$/, MIC = { ciufulit: 'ciufulit', ondulat: 'ondulat', lateral: 'lateral', scurt: 'short', tepi: 'teen', lung: 'long', coc: 'bun', cret: 'curly' };
  const tinut = new Map();
  function norm(x) {
    if (typeof x === 'string') return Object.assign({ acc: '', halat: '#FFFFFF' }, PRESETARI[x] || PRESETARI.ondulat);
    const p = PRESETARI.ondulat; x = x && typeof x === 'object' ? x : {};
    return { piele: HEX.test(x.piele) ? x.piele : p.piele, par: HEX.test(x.par) ? x.par : p.par, hs: COAFURI.some((c) => c[0] === x.hs) ? x.hs : p.hs, fh: BARBI.some((b) => b[0] === x.fh) ? x.fh : '', fata: FETE.some((f) => f[0] === x.fata) ? x.fata : '', ochi: OCHI.some((f) => f[0] === x.ochi) ? x.ochi : '',
      acc: Acc.LISTA.some((a) => a[0] === x.acc) ? x.acc : '', halat: Acc.HALATE.some((h) => h[0] === x.halat) ? x.halat : '#FFFFFF' };
  }
  function desen(x) {
    const k = typeof x === 'string' ? x : JSON.stringify(x || null); let d = tinut.get(k);
    if (!d) {
      const n = norm(x), inchis = n.hs === 'ondulat' ? 0.4 : n.hs === 'ciufulit' ? 0.28 : n.hs === 'lateral' ? 0.17 : 0.35;
      d = { mic: { skin: n.piele, hair: n.par, hs: MIC[n.hs] || 'short', fh: n.fh || null, ochi: n.ochi, acc: n.acc, halat: n.halat }, bust: { skin: n.piele, hair: n.par, brow: mix(n.par, '#000000', inchis), browW: n.hs === 'ondulat' ? 10 : 8, wx: n.hs === 'lateral' ? 0.95 : 1, par: n.hs, fh: n.fh || '', fata: n.fata, ochi: n.ochi, acc: n.acc, halat: n.halat } };
      if (tinut.size > 60) tinut.clear(); tinut.set(k, d);
    }
    return d;
  }
  // aceeași față (accesoriul și halatul nu contează: sunt haine)
  const eCa = (a, b) => { const x = norm(a), y = norm(b); return x.piele === y.piele && x.par === y.par && x.hs === y.hs && x.fh === y.fh && x.fata === y.fata && x.ochi === y.ochi; };
  const eVechi = (s) => !!s && typeof s === 'object' && s.fata == null && Object.keys(VECHI).every((k) => s[k] === VECHI[k]);
  // coafura unui pacient (cheile din actors.js) pentru desenul mare
  const dinMic = (hs) => ({ short: 'scurt', long: 'lung', bun: 'coc', curly: 'cret', teen: 'tepi' }[hs] || 'tepi');
  return { PIELE, PAR, COAFURI, BARBI, FETE, OCHI, CULORI, PRESETARI, norm, eCa, eVechi, dinMic, mic: (x) => desen(x).mic, bust: (x) => desen(x).bust };
})();
