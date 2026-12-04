// Gofio v1.0 · La puerta de entrada (G197, G201; tableros 42-43). Solo en el navegador: instalada, se abre la app.
// Movimiento al entrar y al bajar, y todo reacciona al ratón (Sergio, 4 dic): los teléfonos se inclinan hacia él, los
// botones brillan donde está, las tarjetas suben. Solo transform y opacity; con «Reducir movimiento», nada se mueve.
const web = document.getElementById('web');
web.hidden = false;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const conRaton = matchMedia('(hover: hover) and (pointer: fine)').matches;
const sal = 'cubic-bezier(.22,1,.36,1)', muelle = 'cubic-bezier(.34,1.56,.64,1)';
const $ = (q, n = web) => n.querySelector(q);
const $$ = (q, n = web) => [...n.querySelectorAll(q)];

// Las capturas se piden ahora (no antes): en la app esta parte no se ve y no debe gastar nada.
$$('img[data-src]').forEach((img, k) => { if (k > 1) img.loading = 'lazy'; img.src = img.dataset.src; });

// ── Al entrar: el grano baja y se posa, el titular sube línea a línea, los teléfonos llegan girando ──
if (!quieto) {
  $('.w-grano').animate([{ transform: 'translateY(-160px) rotate(-6deg)', opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 1100, easing: sal });
  $$('.w-linea').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(40px) skewY(4deg)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 150 + k * 110, easing: sal, fill: 'backwards' }));
  [$('.w-lema'), $('.w-acciones')].forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 420 + k * 110, easing: sal, fill: 'backwards' }));
  $$('.w-telefonos .w-tel').forEach((t, k) => t.animate([{ opacity: 0, transform: `translateY(160px) rotate(${k ? -2 : -14}deg) scale(.9)` }, { opacity: 1, transform: `rotate(${getComputedStyle(t).getPropertyValue('--giro')})` }], { duration: 1100, delay: 380 + k * 160, easing: muelle, fill: 'backwards' }));
  $('.w-muela').animate([{ transform: 'rotate(-120deg) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 0.9 }], { duration: 1400, delay: 200, easing: sal, fill: 'backwards' });
  // La muela no para de girar, despacio, y los teléfonos flotan.
  setTimeout(() => {
    $('.w-muela').animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 60000, iterations: Infinity });
    $('.w-telefonos').animate([{ translate: '0 0' }, { translate: '0 -10px' }], { duration: 3200, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  }, 1500);
}

// ── Al bajar: la barra se vuelve sólida y el grano se queda un poco atrás ──
const barra = $('[data-barra]'), grano = $('.w-grano');
let pendiente = false;
const alBajar = () => {
  pendiente = false;
  const y = scrollY;
  barra.classList.toggle('solida', y > 24);
  if (!quieto && y < 1200) grano.style.translate = `0 ${Math.round(y * 0.28)}px`;
};
addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(alBajar); } }, { passive: true });
alBajar();

// ── Cada cosa aparece al llegar a ella, una detrás de otra dentro de su grupo ──
const ver = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); ver.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
$$('[data-aparece]').forEach((x) => {
  const hermanos = [...x.parentElement.children].filter((h) => h.hasAttribute('data-aparece'));
  x.style.setProperty('--retraso', `${Math.min(hermanos.indexOf(x), 6) * 0.09}s`);
  if (quieto) x.classList.add('visto'); else ver.observe(x);
});

// ── El ratón: los teléfonos se inclinan hacia él; los botones brillan donde está ──
if (conRaton && !quieto) {
  const caja = $('[data-inclina]'), tels = $$('.w-tel', caja);
  let raf = 0;
  caja.addEventListener('pointermove', (e) => {
    const r = caja.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => tels.forEach((t, k) => {
      const f = k ? 0.7 : 1;   // el de detrás se mueve menos: parece que está más lejos
      t.style.transform = `translate(${x * 16 * f}px, ${y * 12 * f}px) rotateY(${x * 18 * f}deg) rotateX(${-y * 14 * f}deg) rotate(${t.style.getPropertyValue('--giro') || getComputedStyle(t).getPropertyValue('--giro')})`;
    }));
  });
  caja.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); tels.forEach((t) => { t.style.transform = ''; }); });
  tels.forEach((t) => {
    t.addEventListener('pointerenter', () => t.animate([{ scale: 1 }, { scale: 1.04 }], { duration: 300, easing: muelle, fill: 'forwards' }));
    t.addEventListener('pointerleave', () => t.animate([{ scale: 1.04 }, { scale: 1 }], { duration: 300, easing: sal, fill: 'forwards' }));
  });
  $$('.w-boton').forEach((b) => b.addEventListener('pointermove', (e) => {
    const r = b.getBoundingClientRect();
    b.style.setProperty('--mx', `${e.clientX - r.left}px`); b.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));
}

// ── Instálala: la pestaña de tu aparato va marcada; al cambiar, la ficha se desliza y los pasos entran ──
const ua = navigator.userAgent;
const tuyo = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iphone' : /Android/.test(ua) ? 'android' : 'ordenador';
const pestanas = $$('[data-plat]');
function elegir(plat, animar = true) {
  pestanas.forEach((b, i) => {
    const si = b.dataset.plat === plat;
    b.setAttribute('aria-selected', String(si)); b.tabIndex = si ? 0 : -1;
    if (si) $('.w-ficha').style.setProperty('--i', i);
    const panel = document.getElementById(b.getAttribute('aria-controls'));
    panel.hidden = !si;
    if (si && animar && !quieto) [...panel.children].forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: k * 70, easing: sal, fill: 'backwards' }));
  });
}
elegir(tuyo, false);
pestanas.forEach((b, i) => {
  b.addEventListener('click', () => elegir(b.dataset.plat));
  b.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
    const n = pestanas[(i + d + pestanas.length) % pestanas.length]; n.focus(); elegir(n.dataset.plat);
  });
});

// En Android y en Chrome del ordenador, el navegador puede instalarla él mismo: «Instálala» abre su ventana.
let aviso = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); aviso = e; });
$$('[data-instalar]').forEach((a) => a.addEventListener('click', async (e) => {
  if (a.hasAttribute('data-cerrar')) cerrarHoja();
  if (aviso) { e.preventDefault(); aviso.prompt(); try { await aviso.userChoice; } catch { /* */ } aviso = null; return; }
  elegir(tuyo);
}));

// «Pruébala aquí sin instalar»: primero se dice dónde quedan los datos.
const velo = $('[data-velo]'), hojaP = $('[data-hoja]');
function abrirHoja() {
  velo.hidden = false; hojaP.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => { velo.classList.add('visible'); hojaP.classList.add('visible'); $('[data-probar-si]').focus(); }));
}
function cerrarHoja() {
  velo.classList.remove('visible'); hojaP.classList.remove('visible');
  setTimeout(() => { velo.hidden = true; hojaP.hidden = true; }, quieto ? 0 : 420);
}
$('[data-probar]').addEventListener('click', abrirHoja);
velo.addEventListener('click', cerrarHoja);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !hojaP.hidden) cerrarHoja(); });
$('[data-probar-si]').addEventListener('click', () => {
  try { localStorage.setItem('gofio-probar', '1'); } catch { /* */ }
  location.href = './?app';
});

// Abierta desde la app instalada (Ajustes, «Qué es Gofio»): en vez de instalar, volver a ella.
if (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) {
  $$('[data-instalar]').forEach((a) => { a.removeAttribute('data-instalar'); a.href = './'; a.textContent = a.classList.contains('w-pild') ? 'Volver' : 'Volver a la app'; });
  $('[data-probar]').hidden = true;
}

// La app se guarda ya para que, al instalarla, abra al momento y funcione sin conexión.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
