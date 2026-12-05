// Gofio v1.0.1 · La puerta de entrada (G197, G201-G204; tableros 42-43). Solo en el navegador: instalada, se abre la app.
// Que se sienta cuidada (Sergio, 4 dic): los titulares salen de su máscara, los teléfonos se inclinan juntos como una
// sola pieza (no se cruzan nunca), la navegación se desliza hasta su parte y la cinta corre más si bajas rápido. Lo que se
// pulsa sube con su sombra dura, como en SergioLearns (sin brillos que siguen al ratón). Solo transform y opacity; con «Reducir movimiento», nada se mueve.
const web = document.getElementById('web');
web.hidden = false;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const conRaton = matchMedia('(hover: hover) and (pointer: fine)').matches;
const sal = 'cubic-bezier(.22,1,.36,1)', muelle = 'cubic-bezier(.34,1.56,.64,1)';
const $ = (q, n = web) => n.querySelector(q);
const $$ = (q, n = web) => [...n.querySelectorAll(q)];

// Las capturas se piden ahora (no antes: en la app esta parte no se ve) y entran fundidas al llegar.
$$('img[data-src]').forEach((img, k) => {
  if (k > 1) img.loading = 'lazy';
  const lista = () => img.classList.add('cargada');
  img.addEventListener('load', lista, { once: true });
  img.src = img.dataset.src;
  if (img.complete) lista();
});

// ── La cinta: las palabras de Gofio, separadas por granos ──
const GRANO = '<svg class="w-c-grano" viewBox="0 0 24 28" aria-hidden="true"><path transform="rotate(-14 12 14)" d="M12 2c5 0 7.5 4.4 7.5 9.4S16.6 26 12 26s-7.5-9.6-7.5-14.6S7 2 12 2z"/></svg>';
const PALABRAS = ['Molienda', '<em>Grano</em>', 'Tostar', 'Arrimar', '<em>A moler</em>', 'Otra maña', 'El zurrón', '<em>Jeito</em>', 'Sin cuenta', 'Sin anuncios'];
const pista = $('[data-cinta]');
const tira = PALABRAS.map((p) => `<span>${p}</span>${GRANO}`).join('');
pista.innerHTML = tira + tira;
let cinta = null;
if (!quieto) cinta = pista.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: 38000, iterations: Infinity });

// ── Al entrar: el grano baja y se posa, el titular sube de su máscara, los teléfonos llegan ──
if (!quieto) {
  $('.w-grano').animate([{ transform: 'translateY(-160px) rotate(-6deg) scale(.92)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 1300, easing: sal });
  $$('.w-hero .w-linea').forEach((x, k) => x.animate([{ transform: 'translateY(105%) rotate(3deg)' }, { transform: 'none' }], { duration: 1100, delay: 120 + k * 120, easing: sal, fill: 'backwards' }));
  $$('[data-entra]').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: (k ? 420 : 40) + k * 110, easing: sal, fill: 'backwards' }));
  $$('.w-escena .w-tel').forEach((t, k) => t.animate([{ opacity: 0, translate: '0 140px', scale: '.9' }, { opacity: 1, translate: '0 0', scale: '1' }], { duration: 1300, delay: 380 + k * 170, easing: sal, fill: 'backwards' }));
  $('.w-sombra').animate([{ opacity: 0, scale: '.6' }, { opacity: 1, scale: '1' }], { duration: 1300, delay: 500, easing: sal, fill: 'backwards' });
  $('.w-muela').animate([{ transform: 'rotate(-120deg) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 0.9 }], { duration: 1600, delay: 200, easing: sal, fill: 'backwards' });
  // La muela no para de girar, despacio, y los teléfonos flotan.
  setTimeout(() => {
    $('.w-muela').animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 70000, iterations: Infinity });
    $('[data-escena]').animate([{ translate: '0 0' }, { translate: '0 -12px' }], { duration: 3400, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  }, 1700);
}

// ── Al bajar: cuánto llevas, la barra (sólida solo cuando ya pasaste lo de arriba), el grano, el abanico y la cinta ──
const barra = $('[data-barra]'), grano = $('.w-grano'), hero = $('.w-hero'), progreso = $('[data-progreso]');
const abanico = $('[data-abanico]'), estrecho = matchMedia('(max-width: 899px)');
let pendiente = false, ultimaY = scrollY, prisa = 0, calma = 1;
const alBajar = () => {
  pendiente = false;
  const y = scrollY, alto = document.documentElement.scrollHeight - innerHeight;
  progreso.style.transform = `scaleX(${alto > 0 ? Math.min(1, y / alto) : 0})`;
  // Arriba del todo, sin fondo. Mientras pasas por lo de arriba, se aparta (así nunca hay un fondo claro encima del
  // grano, que era el fogonazo). Pasado lo de arriba, vuelve con su fondo.
  const limite = hero.offsetTop + hero.offsetHeight - barra.offsetHeight;
  barra.classList.toggle('solida', y > limite);
  // En el móvil, pasado lo de arriba, la barra se aparta al bajar (deja ver más) y vuelve en cuanto subes.
  const bajando = y > ultimaY + 4, subiendo = y < ultimaY - 4;
  if (y > 8 && y <= limite) barra.classList.add('oculta');
  else if (y <= 8 || !estrecho.matches || subiendo) barra.classList.remove('oculta');
  else if (bajando && y > limite + 200) barra.classList.add('oculta');
  if (!quieto && y < 1400) grano.style.translate = `0 ${Math.round(y * 0.18)}px`;
  if (!quieto) {
    const r = abanico.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.75)));
    abanico.style.setProperty('--abre', (1 - (1 - t) ** 3).toFixed(3));
    prisa = Math.min(5, prisa + Math.abs(y - ultimaY) / 40);
  }
  ultimaY = y;
};
addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(alBajar); } }, { passive: true });
addEventListener('resize', alBajar, { passive: true });
alBajar();
if (cinta) {
  // La cinta acelera con el scroll y vuelve poco a poco a su paso.
  const latir = () => { prisa *= 0.92; cinta.playbackRate = (1 + prisa) * calma; requestAnimationFrame(latir); };
  requestAnimationFrame(latir);
}
if (cinta && conRaton) {
  const caja = $('.w-cinta');
  caja.addEventListener('pointerenter', () => { calma = 0.25; });
  caja.addEventListener('pointerleave', () => { calma = 1; });
}

// ── Cada cosa aparece al llegar a ella, una detrás de otra dentro de su grupo; los títulos salen de su máscara ──
const ver = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); ver.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
$$('[data-aparece]').forEach((x) => {
  const hermanos = [...x.parentElement.children].filter((h) => h.hasAttribute('data-aparece'));
  x.style.setProperty('--retraso', `${Math.min(hermanos.indexOf(x), 6) * 0.09}s`);
  if (quieto) x.classList.add('visto'); else ver.observe(x);
});
$$('[data-linea]').forEach((l) => {
  const m = l.closest('.w-mascara');
  const hermanas = [...m.parentElement.querySelectorAll('.w-mascara')];
  l.style.setProperty('--retraso', `${hermanas.indexOf(m) * 0.1}s`);
  if (quieto) m.classList.add('visto'); else ver.observe(m);
});

// ── Navegar: los enlaces de arriba se deslizan hasta su parte (no saltan) y la ficha va con la parte que lees ──
const anclas = $$('.w-anclas a'), ficha = $('[data-ficha-ancla]');
let moviendo = 0;
const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
function irA(destino) {
  // Se llega al contenido de la parte (no a su margen de arriba), con aire bajo la barra.
  const pad = parseFloat(getComputedStyle(destino).paddingTop) || 0;
  const hasta = destino.id === 'arriba' ? 0 : Math.max(0, Math.round(destino.getBoundingClientRect().top + scrollY + pad - 112));
  const desde = scrollY, d = hasta - desde;
  cancelAnimationFrame(moviendo);
  if (quieto || Math.abs(d) < 4) { scrollTo(0, hasta); return; }
  const dura = Math.min(1300, 600 + Math.abs(d) * 0.12), t0 = performance.now();
  const paso = (ahora) => {
    const t = Math.min(1, (ahora - t0) / dura);
    scrollTo(0, desde + d * suave(t));
    if (t < 1) moviendo = requestAnimationFrame(paso);
  };
  moviendo = requestAnimationFrame(paso);
  const tit = destino.querySelector('.w-tit, .w-instalar');
  if (tit) setTimeout(() => { tit.classList.remove('w-llega'); void tit.offsetWidth; tit.classList.add('w-llega'); }, dura * 0.55);
}
// Si tocas la rueda o la pantalla mientras se desliza, mandas tú.
['wheel', 'touchstart', 'keydown'].forEach((ev) => addEventListener(ev, () => cancelAnimationFrame(moviendo), { passive: true }));
$$('[data-ancla]').forEach((a) => a.addEventListener('click', (e) => {
  if (a.hasAttribute('data-instalar') && aviso) return;   // lo maneja el aviso de instalar
  const id = a.getAttribute('href');
  const destino = id && id.startsWith('#') && document.querySelector(id);
  if (!destino) return;
  e.preventDefault();
  if (a.hasAttribute('data-cerrar')) cerrarHoja();
  irA(destino);
  history.replaceState(null, '', id === '#arriba' ? location.pathname + location.search : id);
  destino.setAttribute('tabindex', '-1'); destino.focus({ preventScroll: true });
}));

let activa = null;
function marcar(a) {
  if (a === activa) return;
  const antes = activa; activa = a;
  anclas.forEach((x) => x.classList.toggle('activa', x === a));
  if (!a) { ficha.style.opacity = '0'; return; }
  // La ficha se pone en su sitio y llega estirándose desde la anterior (FLIP: solo transform).
  const x = a.offsetLeft, w = a.offsetWidth;
  ficha.style.width = `${w}px`; ficha.style.transform = `translateX(${x}px)`; ficha.style.opacity = '1';
  if (antes && !quieto) {
    const x0 = antes.offsetLeft, w0 = antes.offsetWidth;
    ficha.animate([{ transform: `translateX(${x0}px) scaleX(${w0 / w})`, transformOrigin: 'left' }, { transform: `translateX(${x}px) scaleX(1)`, transformOrigin: 'left' }], { duration: 560, easing: muelle });
  }
}
// Al pasar el ratón por la navegación, una ficha clara va debajo del enlace (como los selectores de SergioLearns).
const fichaHover = $('[data-hover-ancla]');
let sobre = null;
anclas.forEach((a) => a.addEventListener('pointerenter', () => {
  const antes = sobre; sobre = a;
  const x = a.offsetLeft, w = a.offsetWidth;
  fichaHover.style.width = `${w}px`; fichaHover.style.transform = `translateX(${x}px)`; fichaHover.style.opacity = a === activa ? '0' : '1';
  if (antes && !quieto) fichaHover.animate([{ transform: `translateX(${antes.offsetLeft}px) scaleX(${antes.offsetWidth / w})`, transformOrigin: 'left' }, { transform: `translateX(${x}px) scaleX(1)`, transformOrigin: 'left' }], { duration: 380, easing: sal });
}));
$('.w-anclas').addEventListener('pointerleave', () => { sobre = null; fichaHover.style.opacity = '0'; });
const partes = anclas.map((a) => document.querySelector(a.getAttribute('href')));
const espiar = () => {
  const linea = innerHeight * 0.35;
  let cual = null;
  partes.forEach((p, i) => { const r = p.getBoundingClientRect(); if (r.top < linea && r.bottom > linea) cual = anclas[i]; });
  marcar(cual);
};
addEventListener('scroll', () => requestAnimationFrame(espiar), { passive: true });
espiar();

// ── El ratón ──
if (conRaton && !quieto) {
  // Los teléfonos: se inclina la escena entera (los dos a la vez, en el mismo plano), y cada uno se desliza un poco.
  const caja = $('[data-inclina]'), escena = $('[data-escena]');
  let raf = 0;
  caja.addEventListener('pointermove', (e) => {
    const r = caja.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      escena.style.transform = `rotateY(${(x * 16).toFixed(2)}deg) rotateX(${(-y * 12).toFixed(2)}deg)`;
      escena.style.setProperty('--px', `${(x * 22).toFixed(1)}px`);
      escena.style.setProperty('--py', `${(y * 14).toFixed(1)}px`);
    });
  });
  caja.addEventListener('pointerleave', () => {
    cancelAnimationFrame(raf);
    escena.style.transform = ''; escena.style.setProperty('--px', '0px'); escena.style.setProperty('--py', '0px');
  });

}

// ── Instálala: la pestaña de tu aparato va marcada; al cambiar, la ficha se desliza y el panel se funde ──
// Los tres paneles ocupan la misma celda: la tarjeta tiene siempre el alto del mayor y no da saltos.
const ua = navigator.userAgent;
const tuyo = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iphone' : /Android/.test(ua) ? 'android' : 'ordenador';
const pestanas = $$('[data-plat]');
function elegir(plat, animar = true) {
  pestanas.forEach((b, i) => {
    const si = b.dataset.plat === plat;
    b.setAttribute('aria-selected', String(si)); b.tabIndex = si ? 0 : -1;
    if (si) $('.w-ficha').style.setProperty('--i', i);
    const panel = document.getElementById(b.getAttribute('aria-controls'));
    panel.hidden = false;
    panel.classList.toggle('activo', si);
    panel.inert = !si;
    panel.setAttribute('aria-hidden', String(!si));
    if (si && animar && !quieto) [...panel.children].forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 80 + k * 70, easing: sal, fill: 'backwards' }));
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
  if (!aviso) { elegir(tuyo); return; }
  if (a.hasAttribute('data-cerrar')) cerrarHoja();
  e.preventDefault(); aviso.prompt();
  try { await aviso.userChoice; } catch { /* */ }
  aviso = null;
}));

// «Pruébala aquí sin instalar»: primero se dice dónde quedan los datos.
const velo = $('[data-velo]'), hojaP = $('[data-hoja]'), hojaF = $('[data-hoja-fuera]');
let abierta = null;
function abrirHoja(h = hojaP, foco = '[data-probar-si]') {
  abierta = h; velo.hidden = false; h.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => { velo.classList.add('visible'); h.classList.add('visible'); h.querySelector(foco)?.focus(); }));
}
function cerrarHoja() {
  const h = abierta; if (!h) return; abierta = null;
  velo.classList.remove('visible'); h.classList.remove('visible');
  setTimeout(() => { velo.hidden = true; h.hidden = true; }, quieto ? 0 : 520);
}
$$('[data-probar]').forEach((b) => b.addEventListener('click', () => abrirHoja()));
velo.addEventListener('click', cerrarHoja);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierta) cerrarHoja(); });

// G234 · Dentro de Instagram, TikTok y compañía (su navegador propio) no se puede instalar: se dice al llegar y al tocar
// «Instálala», con «Abrir» (Safari en iPhone desde iOS 17; Chrome en Android) y «Copiar enlace» por si no abre.
const RED = [[/Instagram/, 'Instagram'], [/musical_ly|Bytedance|TikTok/i, 'TikTok'], [/FBAN|FBAV|FB_IAB/, 'Facebook'], [/LinkedInApp/, 'LinkedIn'], [/Snapchat/, 'Snapchat'], [/ Line\//, 'LINE']];
const red = new URLSearchParams(location.search).get('prueba-red') ?? RED.find(([r]) => r.test(ua))?.[1];
if (red && !(navigator.standalone === true || matchMedia('(display-mode: standalone)').matches)) {
  const android = tuyo === 'android', nav = android ? 'Chrome' : 'Safari', dir = 'https://gofio.sergiolearns.com/';
  $$('[data-nav]', hojaF).forEach((x) => { x.textContent = nav; });
  $('[data-red]', hojaF).textContent = red;
  $('[data-abrir-fuera]', hojaF).href = android ? 'intent://gofio.sergiolearns.com/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(dir) + ';end' : 'x-safari-' + dir;
  $('[data-abrir-fuera] span', hojaF).textContent = 'Abrir en ' + nav;
  const copiar = $('[data-copiar]', hojaF);
  copiar.addEventListener('click', async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(dir); ok = true; } catch {
      try { const t = document.createElement('textarea'); t.value = dir; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); } catch { /* */ }
    }
    copiar.firstElementChild.textContent = ok ? 'Copiado' : dir.replace('https://', '');
  });
  $('[data-seguir]', hojaF).addEventListener('click', cerrarHoja);
  // «Instálala» abre esta hoja en vez de bajar a los pasos; y al llegar, una vez, cuando ya se ha visto la portada.
  // (en captura sobre el documento, para ir antes que el desplazamiento al ancla y la ventana de instalar de Chrome)
  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-instalar]')) return;
    e.preventDefault(); e.stopPropagation();
    const otra = abierta && abierta !== hojaF; if (otra) cerrarHoja();
    setTimeout(() => abrirHoja(hojaF, 'h2'), otra && !quieto ? 540 : 0);
  }, true);
  // Sin instalar, desde aquí lo apuntado se puede perder al cerrar la red: se dice en la hoja de probar.
  $('p', hojaP).textContent = 'Lo que apuntes aquí se puede perder al cerrar ' + red + '. Para el gimnasio, mejor ábrela en ' + nav + ' e instálala.';
  // La marca se pone al abrirla de verdad (la primera visita puede recargarse al estrenar el service worker).
  setTimeout(() => {
    try { if (abierta || sessionStorage.getItem('gofio-fuera')) return; sessionStorage.setItem('gofio-fuera', '1'); } catch { /* */ }
    abrirHoja(hojaF, 'h2');
  }, 1800);
}
$('[data-probar-si]').addEventListener('click', () => {
  try { localStorage.setItem('gofio-probar', '1'); } catch { /* */ }
  location.href = './?app';
});

// Abierta desde la app instalada (Ajustes, «Qué es Gofio»): en vez de instalar, volver a ella.
if (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) {
  $$('[data-instalar]').forEach((a) => {
    a.removeAttribute('data-instalar'); a.removeAttribute('data-ancla'); a.href = './';
    const t = a.classList.contains('w-pild') ? 'Volver' : 'Volver a la app';
    if (a.firstElementChild) a.firstElementChild.textContent = t; else a.textContent = t;
  });
  $$('[data-probar]').forEach((b) => { b.hidden = true; });
}

// La app se guarda ya para que, al instalarla, abra al momento y funcione sin conexión.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
