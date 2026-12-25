'use strict';
/* „Gardă în haos” · STRIGĂRILE rapide către coleg (tastele 1–5 sau butonul „Zi-i” la atingere), pentru când cei doi nu sunt pe voce.
   Textul se face din ce e pe secție acum (ce pat, ce aparat), ca să nu trebuiască scris nimic. Prima strigare răspunde și la
   cererea deschisă a colegului: cererea apare ca „luată” la el. Totul pleacă prin aceleași acțiuni ca restul jocului (zice, iau, cere). */
const Strigari = (() => {
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const scurt = (S, tip) => { const d = S.ap.find((x) => x.tip === tip) || S.ap[0]; return d ? d.scurt : 'aparatul'; };
  function lista(S, ctx, eu) {
    const P = S.juc[eu], O = S.juc.find((x) => x.id !== eu), g = Sim.geo(ctx.harta), out = [];
    if (!P) return out;
    // 1 · răspunsul la cererea colegului, sau un simplu „Vin!”
    const c = S.cer.find((x) => x.de !== eu && x.luat == null);
    if (c) { const ce = c.tip === 'aparat' ? scurt(S, c.ap) : 'cutia'; out.push({ scurt: 'Aduc eu ' + ce, text: 'Aduc eu ' + ce + ' la patul ' + (c.pat + 1) + '!', acts: [{ t: 'iau', id: c.id }] }); }
    else out.push({ scurt: 'Vin!', text: 'Vin!' });
    // 2 · cine ia pacientul care așteaptă
    let best = null;
    S.pac.forEach((q) => { if ((q.st !== 'asteapta' && q.st !== 'vine') || q.doc != null) return; const b = g.paturi[q.pat], d = Math.hypot(P.x - b.sx, P.y - b.sy); if (!best || d < best.d) best = { d, pat: q.pat, lab: q.lab }; });
    out.push(best && best.lab ? { scurt: 'Iau eu lama', text: 'Iau eu lama de la laborator!' } : best ? { scurt: 'Iau eu patul ' + (best.pat + 1), text: 'Iau eu patul ' + (best.pat + 1) + '!' } : { scurt: 'Iau eu următorul', text: 'Iau eu următorul pacient!' });
    // 3 · aparatul (dacă sunt în consult și proba îl așteaptă, se face și cererea propriu-zisă)
    const cuProba = (q, numaiAMea) => q.st === 'asteapta' && Object.values(q.probe).some((p) => p.st === 'cer' && (!numaiAMea || p.de === eu));
    const q = S.pac.find((x) => cuProba(x, true)) || S.pac.find((x) => cuProba(x, false));
    if (q) { const pr = Object.values(q.probe).find((p) => p.st === 'cer'), ce = scurt(S, pr.ap); out.push({ scurt: 'Adu ' + ce, text: 'Adu ' + ce + ' la patul ' + (q.pat + 1) + '!', acts: P.consult === q.id ? [{ t: 'cere', ce: 'aparat' }] : [] }); }
    else out.push({ scurt: 'Adu ' + scurt(S), text: 'Adu ' + scurt(S) + '!' });
    // 4 · cutia
    if (P.carry) out.push({ scurt: 'Prinde!', text: 'Prinde ' + cap(P.carry.nume) + '!' });
    else if (O && O.carry) out.push({ scurt: 'Aruncă-mi cutia', text: 'Aruncă-mi cutia!' });
    else out.push({ scurt: 'Ajutor!', text: 'Am nevoie de ajutor!' });
    out.push({ scurt: 'Mersi!', text: 'Mersi!' });
    return out;
  }
  // i = 0…4; trimite(acțiune) e același drum ca al tastelor
  function zi(i, S, ctx, eu, trimite) {
    const s = lista(S, ctx, eu)[i]; if (!s) return null;
    (s.acts || []).forEach(trimite);
    if (!(s.acts || []).some((a) => a.t === 'cere')) trimite({ t: 'zice', text: s.text });      // cererea își spune singură textul
    return s;
  }
  return { lista, zi };
})();
