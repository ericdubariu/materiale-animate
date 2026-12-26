'use strict';
/* „Gardă în haos” · ABREVIERILE: caută singur în textul afișat prescurtările din LP-uri și le scrie dedesubt, în gri, cu înțelesul lor
   („SERT = transportorul serotoninei”). Înțelesurile vin din glosarele slide-urilor (data/abrev.json). Cele lungi se caută întâi (GABA-A, apoi GABA). */
const Abrev = (() => {
  let L = [], doar = {}; const lit = /[\p{L}\p{N}]/u;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function init(d) { L = Object.entries((d && d.abrev) || {}).sort((a, b) => b[0].length - a[0].length); doar = (d && d.doar) || {}; }
  // textele → [[prescurtarea, înțelesul]], în ordinea în care apar
  function gaseste(texte, materie) {
    let t = (Array.isArray(texte) ? texte : [texte]).filter(Boolean).join(' \n ').replace(/!!|\*\*|==/g, ''); const out = [], plin = t;
    L.concat(Object.entries(doar[materie] || {})).forEach(([k, v]) => {
      let i = 0, prim = -1; while ((i = t.indexOf(k, i)) >= 0) { const a = t[i - 1] || ' ', b = t[i + k.length] || ' '; if (lit.test(a) || lit.test(b)) { i++; continue; } if (prim < 0) prim = i; t = t.slice(0, i) + ' '.repeat(k.length) + t.slice(i + k.length); i += k.length; }
      if (prim >= 0 && plin.toLowerCase().indexOf(v.toLowerCase()) < 0) out.push([prim, k, v]);          // dacă înțelesul e deja scris în text, nu se mai repetă
    });
    return out.sort((a, b) => a[0] - b[0]).map((x) => [x[1], x[2]]);
  }
  const linie = (texte, materie) => { const v = gaseste(texte, materie); return v.length ? `<p class="abr">${v.map(([k, x]) => `<span><b>${esc(k)}</b> = ${esc(x)}</span>`).join(' ')}</p>` : ''; };
  return { init, gaseste, linie };
})();
