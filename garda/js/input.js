'use strict';
/* „Gardă în haos” · COMENZI: tastatură (W A S D sau săgeți, E, Q, Spațiu, Shift, 1–5 strigări, Esc pauză) și atingere (manetă în stânga, butoane în dreapta).
   Tot ce apeși devine aceeași intrare pe care o produce un bot sau, mai târziu, un jucător din rețea: { mx, my, sprint, acts }. */
const Input = (() => {
  const taste = {}; let acts = [];
  const virt = { activ: false, fortat: false, mx: 0, my: 0, sprint: false };
  const MISCARE = [' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
  function init(o) {
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (o.peTasta && o.peTasta(e)) return;
      if (Consult.tasta(e)) { for (const k in taste) taste[k] = false; return; }
      const k = e.key.toLowerCase();
      if (MISCARE.includes(k)) e.preventDefault();
      if (e.repeat) return;
      if (/^[1-5]$/.test(k)) { if (o.peStrigat) o.peStrigat(+k - 1); return; }        // strigările rapide către coleg
      if (k === 'escape') { if (o.pePauza) o.pePauza(); return; }
      taste[k] = true;
      if (k === 'e' || k === 'enter') acts.push({ t: 'E' }); else if (k === ' ') acts.push({ t: 'arunca' });
    });
    window.addEventListener('keyup', (e) => { taste[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', () => { for (const k in taste) taste[k] = false; });
    atingere();
  }
  function atingere() {
    const zona = document.getElementById('maneta'), baza = document.getElementById('maneta-baza'), nod = document.getElementById('maneta-nod');
    const bAct = document.getElementById('b-act'), bAr = document.getElementById('b-arunca'), R = 56;
    let id = null, bx = 0, by = 0;
    const pune = (dx, dy) => { baza.style.display = 'block'; baza.style.left = bx + 'px'; baza.style.top = by + 'px'; nod.style.transform = `translate(${dx}px,${dy}px)`; };
    zona.addEventListener('pointerdown', (e) => { if (id != null) return; id = e.pointerId; bx = e.clientX; by = e.clientY; try { zona.setPointerCapture(id); } catch (er) {} virt.activ = true; virt.mx = virt.my = 0; pune(0, 0); e.preventDefault(); });
    zona.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return; let dx = e.clientX - bx, dy = e.clientY - by; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
      const m = Math.min(1, d / R); virt.mx = m < 0.18 ? 0 : dx / R; virt.my = m < 0.18 ? 0 : dy / R; virt.sprint = m > 0.93; pune(dx, dy);
    });
    const sus = (e) => { if (e.pointerId !== id) return; id = null; virt.activ = false; virt.mx = virt.my = 0; virt.sprint = false; baza.style.display = ''; nod.style.transform = ''; };
    zona.addEventListener('pointerup', sus); zona.addEventListener('pointercancel', sus);
    bAct.addEventListener('pointerdown', (e) => { acts.push({ t: 'E' }); e.preventDefault(); });
    bAr.addEventListener('pointerdown', (e) => { acts.push({ t: 'arunca' }); e.preventDefault(); });
    window.addEventListener('touchstart', () => document.body.classList.add('atingere'), { once: true, passive: true });
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches) document.body.classList.add('atingere');
    document.addEventListener('gesturestart', (e) => e.preventDefault());
  }
  function citeste() {
    let mx = (taste.d || taste.arrowright ? 1 : 0) - (taste.a || taste.arrowleft ? 1 : 0), my = (taste.s || taste.arrowdown ? 1 : 0) - (taste.w || taste.arrowup ? 1 : 0), sprint = !!taste.shift;
    if (virt.activ || virt.fortat) { mx = virt.mx; my = virt.my; sprint = virt.sprint; }
    const I = { mx, my, sprint, acts }; acts = []; return I;
  }
  return { init, citeste, act: (a) => acts.push(a), virt, golește: () => { acts = []; for (const k in taste) taste[k] = false; } };
})();
