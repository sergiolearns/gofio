// Piezas de interfaz: iconos dibujados (geometría de pintadera), granos, sierra, hojas, avisos y ajuste de títulos.
import { nombreCorto, materialDe, varianteDe } from './cerebro/ejercicios.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const kg = (x) => (x == null || Number.isNaN(x) ? '—' : (Math.round(x * 100) / 100).toLocaleString('es-ES', { maximumFractionDigits: 2 }));
/**
 * G259 · Peso y repeticiones de varias series. Con el mismo peso, «60 kg × 4, 5, 8, 6»; si cambió entre series, cada una con
 * el suyo: «60 × 4, 55 × 5, 50 × 8, 50 × 6». Antes salía solo el peso de la primera y parecía que todas eran con 60.
 */
export function pesoPorSerie(xs, { conKg = true } = {}) {
  const ps = xs.map((x) => x.peso ?? null);
  if (ps.every((p) => p === ps[0])) return `${ps[0] != null ? `${kg(ps[0])}${conKg ? ' kg' : ''} × ` : ''}${xs.map((x) => x.reps).join(', ')}`;
  return xs.map((x) => `${x.peso != null ? `${kg(x.peso)} × ` : ''}${x.reps}`).join(', ');
}
export const num = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('es-ES', { maximumFractionDigits: d });
export const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const reduceMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Crea un elemento a partir de HTML. */
export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

// Iconos propios de El alma (G86): formas llenas con vaciados, como un sello en barro, en rejilla de 24.
// Los `path` son los del tablero de iconos del lienzo (identidad/alma/lienzo/Iconos.dc.html), copiados tal cual.
const I = {
  calentar: '<path d="M12 2c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2.2-4.8c.2 1.8 1 2.8 2.3 3.3C11 8 11.4 4.6 12 2z"/>', // R26: la llama del fogal
  grano: '<path transform="rotate(-14 12 12)" d="M12 3c4.2 0 5.5 4.6 4.9 8c-.6 3.3-2.7 10-4.9 10s-4.3-6.7-4.9-10C6.5 7.6 7.8 3 12 3z"/>', // una serie más
  hoy: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM12 9a3 3 0 1 1 0 6a3 3 0 1 1 0-6zM17.4 13.4a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3z"/>',
  semana: '<path fill-rule="evenodd" d="M1 19.5L4.6 7l3.6 12.5zM3.6 17.5h2L4.6 14zM8.4 19.5L12 5l3.6 14.5zM15.8 19.5L19.4 7L23 19.5zM18.4 17.5h2l-1-3.5z"/>',
  progreso: '<path d="M3 9.5L12 3l9 6.5v2.6L12 5.6l-9 6.5zM3 14.7l9-6.5l9 6.5v2.6l-9-6.5l-9 6.5zM3 19.9l9-6.5l9 6.5V22.5l-9-6.5l-9 6.5z"/>',
  comida: '<path d="M2.5 5h19v2.2h-19zM4 8.4h16c0 4.2-3.6 7.4-8 7.4s-8-3.2-8-7.4zM6 17.5a2.2 2.2 0 1 1 0 4.4a2.2 2.2 0 1 1 0-4.4zM12 17.5a2.2 2.2 0 1 1 0 4.4a2.2 2.2 0 1 1 0-4.4zM18 17.5a2.2 2.2 0 1 1 0 4.4a2.2 2.2 0 1 1 0-4.4z"/>',
  ajustes: '<path d="M2 5h20v2H2zM5 9.5L8 3.5l3 6zM2 11h20v2H2zM13 15.5l3-6l3 6zM2 17h20v2H2zM7 21.5l3-6l3 6z"/>',
  cambiar: '<path d="M2.5 9L9 3.5v11zM8.5 7.5H21v3H8.5zM21.5 15L15 20.5v-11zM3 13.5h12.5v3H3z"/>',
  nota: '<path fill-rule="evenodd" d="M4 3h14l2 18H5zM8 7h8v2H8zM8 11h7v2H8zM8 15h5v2H8z"/>',
  lista: '<path d="M5 7.8a3 4.2 0 1 0 0 8.4a3 4.2 0 1 0 0-8.4zM12 7.8a3 4.2 0 1 0 0 8.4a3 4.2 0 1 0 0-8.4zM19 7.8a3 4.2 0 1 0 0 8.4a3 4.2 0 1 0 0-8.4z"/>',
  fin: '<path fill-rule="evenodd" d="M3 3h18v18H3zM5.5 18.5L18.5 5.5v13z"/>',
  pasos: '<path d="M7.2 2.5c2 0 3 2.2 3 4.6s-1 5-3 5s-3-2.6-3-5s1-4.6 3-4.6zM6.8 13.6c1.6 0 2.4 1.1 2.4 2.5s-.8 2.9-2.4 2.9s-2.4-1.5-2.4-2.9s.8-2.5 2.4-2.5zM16.8 5.5c2 0 3 2.2 3 4.6s-1 5-3 5s-3-2.6-3-5s1-4.6 3-4.6zM17.2 16.6c1.6 0 2.4 1.1 2.4 2.5s-.8 2.9-2.4 2.9s-2.4-1.5-2.4-2.9s.8-2.5 2.4-2.5z"/>',
  igual: '<path d="M4 8h16v3H4zm0 5h16v3H4z"/>',
  sube: '<path d="M12 4l8 14H4z"/>',
  baja: '<path d="M12 20L4 6h16z"/>', // «sube» al revés
  marca: '<path d="M12 9.5c3 0 4 3.3 3.6 5.7c-.4 2.3-1.9 4.3-3.6 4.3s-3.2-2-3.6-4.3C8 12.8 9 9.5 12 9.5zM4 9L6 3l2 6zM10 6.5L12 1l2 5.5zM16 9l2-6l2 6z"/>',
  malo: '<path fill-rule="evenodd" d="M12 2.5c5.5 0 7.2 6 6.4 10.4C17.6 17.2 14.9 21.5 12 21.5s-5.6-4.3-6.4-8.6C4.8 8.5 6.5 2.5 12 2.5zM12 4.6c-3.8 0-5.1 4.4-4.4 8c.6 3.3 2.6 6.8 4.4 6.8z"/>',
  otro: '<path fill-rule="evenodd" d="M1.5 20L7.5 6l6 14zM14.5 20l4-10l4 10zM16.8 18.2h3.4l-1.7-4.2z"/>',
  mas30: '<path fill-rule="evenodd" d="M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM12 10.4a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 1 1 0-3.2zM12 1.5a10.5 10.5 0 0 1 10.4 9h-2.2A8.4 8.4 0 0 0 12 3.6z"/>',
  zurron: '<path d="M8 3h8l-1.5 3H9.5zM6.5 7.5h11c2 2 3.5 5 3.5 8c0 3.3-2.7 5.5-6 5.5H9c-3.3 0-6-2.2-6-5.5c0-3 1.5-6 3.5-8z"/>',
  sonido: '<path d="M3 13l12-9c3 1.5 5.5 4 6 7.5l-3 1.5l1 3l-3 1l.5 3l-3.5.5L12 22l-2-3l-3 .5l-1-3.5z"/>',
  atras: '<path d="M15.5 3.5L7 12l8.5 8.5l1.8-1.8L10.6 12l6.7-6.7z"/>',
  mas: '<path d="M10.6 3h2.8v7.6H21v2.8h-7.6V21h-2.8v-7.6H3v-2.8h7.6z"/>',
  menos: '<path d="M3 10.6h18v2.8H3z"/>', // la barra gruesa de «+ / −»
  sigue: '<path d="M8.5 3.5L17 12l-8.5 8.5l-1.8-1.8L13.4 12L6.7 5.3z"/>', // «atrás» al revés (filas que abren algo)
  // Del sistema: se tienen que reconocer (G86: el botón de compartir de iOS no se toca).
  compartir: '<path d="M12 2l4.6 4.6l-1.4 1.4L13 5.8V15h-2V5.8L8.8 8L7.4 6.6zM5 10h3v2H7v8h10v-8h-1v-2h3v12H5z"/>',
  check: '<path d="M9.5 16.2L4.8 11.5l-1.6 1.6l6.3 6.3L21 7.9l-1.6-1.6z"/>',
  // G262 · La lupa y la cruz de los buscadores, del mismo sello que los demás (llenas, con vaciado): antes eran de trazo
  // fino (la lupa) y la cruz azul del sistema.
  lupa: '<path fill-rule="evenodd" d="M10 2.2a7.8 7.8 0 1 0 0 15.6a7.8 7.8 0 1 0 0-15.6zM10 5.6a4.4 4.4 0 1 1 0 8.8a4.4 4.4 0 1 1 0-8.8zM14.6 16.8l2.2-2.2l5.6 5.6l-2.2 2.2z"/>',
  cerrar: '<path transform="rotate(45 12 12)" d="M10.4 3h3.2v7.4H21v3.2h-7.4V21h-3.2v-7.4H3v-3.2h7.4z"/>',
  // La brega (G115): la piedra del levantamiento (Arrimar) y el tostador (Tostar).
  piedra: '<path d="M4.5 9.2C5.6 5.4 9.8 4.2 13.4 4.6c4.3.5 7.1 3.4 6.6 7.6c-.4 4.2-3.8 7.4-8.2 7.3C7.4 19.4 3.4 16.6 3.6 12.8c0-1.3.4-2.6.9-3.6z"/>',
  // La libreta: un cuaderno con goma (lo que se lee, no lo que se suda).
  libreta: '<path fill-rule="evenodd" d="M6.5 2.5h11a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2zM7.5 7h6.5v1.7H7.5zM7.5 10.6h6.5v1.7H7.5zM7.5 14.2h4.5v1.7H7.5zM15.6 2.5h1.5v19h-1.5z"/>',
  tostar: '<path d="M15.5 2.5l1.6 1.2l-4.6 6.6l-1.6-1.2zM2 12.5h20c-.6 4.4-4.7 7.5-10 7.5S2.6 16.9 2 12.5zM7 9.6a1.5 1.8 0 1 1 0 3.6a1.5 1.8 0 1 1 0-3.6zM11.5 10a1.5 1.8 0 1 1 0 3.6a1.5 1.8 0 1 1 0-3.6zM16.5 9.8a1.5 1.8 0 1 1 0 3.6a1.5 1.8 0 1 1 0-3.6z"/>',
};
// G137, G139 (tablero 23) · El material de cada ejercicio, a la vista: seis iconos del mismo trazo (llenos con vaciados).
I['m-mancuernas'] = '<path transform="rotate(-35 12 12)" d="M1.5 9.4h2.3V6.8h3.4v10.4H3.8v-2.6H1.5zM7.2 10.5h9.6v3H7.2zM16.8 6.8h3.4v2.6h2.3v5.2h-2.3v2.6h-3.4z"/>';
I['m-barra'] = '<path d="M0.5 11.1h23v1.8h-23zM2.4 8h2.2v8H2.4zM5.2 5H8v14H5.2zM16 5h2.8v14H16zM19.4 8h2.2v8h-2.2z"/>';
I['m-maquina'] = '<path d="M2 20h20v2H2zM7 15.6h2.4V20H7zM3.4 12.6h9.6v3H3.4zM2.8 3.2h3.2v9.4H2.8zM17.3 2.4h1.6v3.3h-1.6zM14.4 5.7h7.4v2.9h-7.4zM14.4 9.4h7.4v2.9h-7.4zM14.4 13.1h7.4V16h-7.4zM14.4 16.8h7.4V20h-7.4z"/>';
I['m-polea'] = '<path fill-rule="evenodd" d="M4 1.2h16v2H4zM12 2.6a4.4 4.4 0 1 0 0 8.8a4.4 4.4 0 1 0 0-8.8zM12 5.4a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 1 1 0-3.2zM11.1 10.6h1.8v5h-1.8zM12 14.4L19 22.8H5zM12 17.6l2.8 3.3H9.2z"/>';
I['m-smith'] = '<path d="M5.5 2h13v20h-2V4h-9v18h-2zM4 20.5h5V22H4zM15 20.5h5V22h-5zM0.5 11h23v2h-23zM1.6 7.5h2.6v9H1.6zM19.8 7.5h2.6v9h-2.6z"/>';
I['m-lastre'] = '<path fill-rule="evenodd" d="M12 2.4a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2zM12 4.3a1.7 1.7 0 1 1 0 3.4a1.7 1.7 0 1 1 0-3.4zM7.2 8.6h9.6L21 21.5H3zM11.2 12.4h1.6v2.4h2.4v1.6h-2.4v2.4h-1.6v-2.4H8.8v-1.6h2.4z"/>';
I.info = I.igual; I.vuelta = I.hoy; I.copia = I.zurron;
export const icono = (n, extra = '') => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" ${extra}>${I[n]}</svg>`;

/** Un grano de millo. estado: true = lleno (serie hecha), false = por llenar, 'ahora' = la serie de ahora (late). */
export const grano = (estado, clase = '') => {
  const st = estado === 'ahora' ? 'ahora' : estado ? 'lleno' : 'vacio';
  return `<svg class="grano ${clase}${st === 'ahora' ? ' late' : ''}" viewBox="-80 -92 160 184" aria-hidden="true"><path class="${st}" transform="rotate(-14)" d="M0 -82C55 -82 72 -22 64 22C56 64 29 82 0 82C-29 82 -56 64 -64 22C-72 -22 -55 -82 0 -82Z"/></svg>`;
};
/** Fila de granos: `hechas` llenos; con `ahora`, el siguiente late (la serie que toca). */
export const granos = (hechas, total, nueva = -1, { ahora = false, clase = '' } = {}) =>
  `<div class="granos ${clase}" role="img" aria-label="${hechas} de ${total} series">${Array.from({ length: total }, (_, i) => grano(i < hechas ? true : ahora && i === hechas ? 'ahora' : false, i === nueva ? 'cae' : '')).join('')}</div>`;

/** Separador de dientes de sierra (Cueva Pintada). */
export const sierra = () =>
  '<svg class="sierra" width="100%" height="10" aria-hidden="true"><defs><pattern id="ps" width="12" height="10" patternUnits="userSpaceOnUse"><path d="M0 10L6 2L12 10Z" fill="currentColor"/></pattern></defs><rect width="100%" height="10" fill="url(#ps)"/></svg>';

/** Triángulo de un día de la semana: lleno = entrenado, almagre = hoy, contorno = pendiente. */
export const triangulo = (estado) => estado === 'contorno'
  ? '<svg width="22" height="20" viewBox="0 0 22 20" aria-hidden="true"><path d="M3.6 17L11 3.9L18.4 17z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
  : `<svg width="22" height="20" viewBox="0 0 22 20" aria-hidden="true"><path d="M2 18L11 2l9 16z" fill="${estado === 'hoy' ? 'var(--almagre)' : 'currentColor'}"/></svg>`;

/**
 * Ajusta un título gigante para que quepa en `lineas` líneas sin partir palabras
 * (aguanta «Pierna B + brazo»). Mide con la letra ya cargada.
 */
export function ajustarTitulo(nodo, { max = 132, min = 48, lineas = 2, alto = 0.88 } = {}) {
  let t = max;
  nodo.style.fontSize = t + 'px';
  const cabe = () => nodo.scrollWidth <= nodo.clientWidth + 1 && nodo.offsetHeight <= t * alto * lineas + 4;
  while (t > min && !cabe()) { t -= 4; nodo.style.fontSize = t + 'px'; }
}

/**
 * G118 · Encoge una cifra hasta que quepa en una línea dentro de su caja (un «182,5» no puede saltar de línea ni
 * salirse). Parte del tamaño que le da el CSS.
 */
export function encajar(nodo, { min = 18, caja = nodo?.parentElement } = {}) {
  if (!nodo || !caja) return;
  nodo.style.whiteSpace = 'nowrap'; nodo.style.fontSize = '';
  let t = parseFloat(getComputedStyle(nodo).fontSize);
  const cs = getComputedStyle(caja);
  const ancho = caja.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  const mide = () => { const r = document.createRange(); r.selectNodeContents(nodo); return r.getBoundingClientRect().width; };
  while (t > min && mide() > ancho + 1) { t -= 2; nodo.style.fontSize = t + 'px'; }
}

/**
 * G121 · Los chips del pie: si caben, iguales y centrados (sin hueco a un lado); si no caben, desde la izquierda y
 * la fila se desplaza. Se mide al pintar y cada vez que la fila cambia de tamaño (también al aparecer, de un momento
 * de la serie a otro).
 */
export function medirChips(fila) {
  if (!fila || !fila.clientWidth) return;
  fila.classList.add('mide'); fila.classList.remove('desborda', 'apretada');
  let desborda = fila.scrollWidth > fila.clientWidth + 1;
  // G124 · Si por poco no caben (cuatro chips en el descanso), van apretados y sin iconos antes que desplazarse.
  if (desborda) { fila.classList.add('apretada'); desborda = fila.scrollWidth > fila.clientWidth + 1; if (desborda) fila.classList.remove('apretada'); }
  fila.classList.remove('mide'); fila.classList.toggle('desborda', desborda);
}
const vigiaChips = typeof ResizeObserver === 'function' ? new ResizeObserver((es) => es.forEach((e) => medirChips(e.target))) : null;
export function vigilarChips(raiz, si = true) {
  raiz.querySelectorAll('.pie-chips:not(.fila-pregunta)').forEach((f) => {
    if (si) { medirChips(f); vigiaChips?.observe(f); } else vigiaChips?.unobserve(f);
  });
}

/** Respuesta háptica: vibrate donde exista; en iOS 18+ el truco del interruptor (un clic en un <input switch>). */
let interruptor;
export function vibrar() {
  if (navigator.vibrate) { navigator.vibrate(12); return; }
  try {
    if (!interruptor) {
      const l = document.createElement('label');
      l.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0;pointer-events:none';
      l.innerHTML = '<input type="checkbox" switch tabindex="-1" aria-hidden="true">';
      document.body.append(l); interruptor = l;
    }
    interruptor.click();
  } catch { /* sin háptica: no pasa nada */ }
}

// ── Aviso flotante ─────────────────────────────────────────────
let tAviso;
export function avisar(texto, accion) {
  const a = document.getElementById('aviso');
  a.innerHTML = `<span>${esc(texto)}</span>${accion ? `<button type="button">${esc(accion.texto)}</button>` : ''}`;
  a.hidden = false;
  if (accion) a.querySelector('button').onclick = () => { ocultar(); accion.hacer(); };
  requestAnimationFrame(() => a.classList.add('visible'));
  clearTimeout(tAviso);
  const ocultar = () => { a.classList.remove('visible'); setTimeout(() => { a.hidden = true; }, 420); };
  if (!accion?.fijo) tAviso = setTimeout(ocultar, accion ? 8000 : 2800);
}

// ── Hojas que suben desde abajo (con arrastre para cerrar) ─────
export function hoja(contenido, { clara = false, alCerrar } = {}) {
  const capa = document.getElementById('capa-hojas');
  const fondo = el('<div class="hoja-fondo"></div>');
  const h = el(`<section class="hoja${clara ? ' clara' : ''}" role="dialog" aria-modal="true"><div class="asa" aria-hidden="true"></div></section>`);
  if (typeof contenido === 'string') h.insertAdjacentHTML('beforeend', contenido); else h.append(contenido);
  capa.append(fondo, h);
  requestAnimationFrame(() => requestAnimationFrame(() => { fondo.classList.add('visible'); h.classList.add('visible'); }));
  let cerrada = false;
  const cerrar = (dato) => {
    if (cerrada) return; cerrada = true;
    h.style.transition = ''; h.style.transform = '';
    fondo.classList.remove('visible'); h.classList.remove('visible');
    setTimeout(() => { fondo.remove(); h.remove(); }, 430);
    alCerrar?.(dato);
  };
  fondo.addEventListener('click', () => cerrar());
  // Arrastrar hacia abajo desde el asa o con la hoja arriba del todo: sigue al dedo 1:1 y respeta la velocidad al soltar.
  let y0 = null, t0 = 0, dy = 0;
  h.addEventListener('pointerdown', (e) => {
    if (e.target.closest('input,textarea,select,button,[data-reordenable]') && !e.target.closest('.asa')) return;
    if (h.scrollTop > 0 && !e.target.closest('.asa')) return;
    y0 = e.clientY; t0 = performance.now(); dy = 0; h.style.transition = 'none';
  });
  h.addEventListener('pointermove', (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.clientY - y0);
    if (dy > 4) h.style.transform = `translateY(${dy}px)`;
  });
  const soltar = () => {
    if (y0 == null) return;
    const v = dy / Math.max(1, performance.now() - t0);
    y0 = null; h.style.transition = '';
    if (dy > h.offsetHeight * 0.3 || v > 0.6) cerrar(); else h.style.transform = '';
  };
  h.addEventListener('pointerup', soltar); h.addEventListener('pointercancel', soltar);
  const foco = h.querySelector('input,textarea,button:not(.asa)');
  setTimeout(() => foco?.focus({ preventScroll: true }), 450);
  return { nodo: h, cerrar };
}

/** Pregunta un número en una hoja (teclado decimal del iPhone). */
export function pedirNumero({ titulo, sub = '', valor = '', unidad = 'kg', decimal = true }) {
  return new Promise((ok) => {
    const { nodo, cerrar } = hoja(`<h2>${esc(titulo)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}
      <form class="botones"><input class="campo ancho cifra" style="height:64px;font-size:40px;text-align:center" inputmode="${decimal ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" value="${valor === '' || valor == null ? '' : String(valor).replace('.', ',')}" aria-label="${esc(titulo)} (${unidad})">
      <button class="boton" type="submit">Listo</button></form>`, { alCerrar: (v) => ok(v ?? null) });
    nodo.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const v = parseFloat(nodo.querySelector('input').value.replace(',', '.'));
      cerrar(Number.isFinite(v) && v >= 0 ? v : null);
    };
  });
}

/**
 * G262 · La cruz para borrar lo escrito en un buscador (`label` con su `input[type=search]`): la del sistema, azul y fina,
 * no casaba. Sale solo con algo escrito; al tocarla, borra, avisa al buscador y deja el cursor ahí.
 */
export function cruzBuscar(label) {
  const input = label?.querySelector('input');
  if (!input || label.querySelector('.busca-borrar')) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'busca-borrar'; b.setAttribute('aria-label', 'Borrar lo escrito'); b.dataset.son = '-1'; b.hidden = !input.value;
  b.innerHTML = icono('cerrar');
  label.append(b);
  input.addEventListener('input', () => { b.hidden = !input.value; });
  b.addEventListener('click', (e) => { e.preventDefault(); input.value = ''; b.hidden = true; input.dispatchEvent(new Event('input', { bubbles: true })); input.focus(); });
}

/** Confirmación en una hoja. */
export function confirmar({ titulo, texto, si = 'Sí', no = 'Cancelar', peligro = false }) {
  return new Promise((ok) => {
    const { nodo, cerrar } = hoja(`<h2>${esc(titulo)}</h2><p class="sub">${esc(texto)}</p>
      <div class="botones"><button class="boton${peligro ? '' : ' millo'}" data-si>${esc(si)}</button><button class="boton plano" data-no>${esc(no)}</button></div>`,
    { alCerrar: (v) => ok(!!v) });
    nodo.querySelector('[data-si]').onclick = () => cerrar(true);
    nodo.querySelector('[data-no]').onclick = () => cerrar(false);
  });
}

/** Cuenta hacia arriba un número (resumen final). */
export function contar(nodo, hasta, ms = 700) {
  if (reduceMovimiento()) { nodo.textContent = hasta; return; }
  const t0 = performance.now();
  const paso = (t) => {
    const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
    nodo.textContent = Math.round(hasta * e);
    if (p < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

// ── Todo lo que se toca responde (G49) ─────────────────────────
// Onda que sale desde el dedo: como una piedra en el agua. Sin ella con «Reducir movimiento».
export const TOCABLES = '.boton, .chip, .redondo, .rir-botones button, .opciones button, .lista-sesiones button, .lista-ejercicios li, .pestanas a, .tarjeta-eleccion, .icono-boton, .fila.tocable, .tocable, .fila-fuerza, .opciones-como button';
document.addEventListener('pointerdown', (e) => {
  const t = e.target.closest(TOCABLES);
  if (!t || reduceMovimiento() || t.disabled) return;
  const r = t.getBoundingClientRect();
  const lado = Math.hypot(Math.max(e.clientX - r.left, r.right - e.clientX), Math.max(e.clientY - r.top, r.bottom - e.clientY)) * 2;
  const o = document.createElement('span');
  o.className = 'onda';
  o.style.cssText = `width:${lado}px;height:${lado}px;left:${e.clientX - r.left - lado / 2}px;top:${e.clientY - r.top - lado / 2}px`;
  t.append(o);
  const a = o.animate([{ transform: 'scale(0)', opacity: 0.32 }, { transform: 'scale(1)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.22,1,.36,1)' });
  a.onfinish = () => o.remove();
}, { passive: true });

/** Granos de millo que saltan desde un botón (al guardar una serie). */
export function estallidoGranos(boton, n = 9) {
  if (reduceMovimiento()) return;
  const r = boton.getBoundingClientRect();
  const capa = document.createElement('div');
  capa.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:70';
  document.body.append(capa);
  const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const g = document.createElement('div');
    g.innerHTML = grano(true);
    g.style.cssText = `position:absolute;left:${x0 - 8}px;top:${y0 - 11}px;width:16px;height:22px`;
    capa.append(g);
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.95;
    const dist = 70 + Math.random() * 90;
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
    const giro = (Math.random() - 0.5) * 540;
    g.animate([
      { transform: 'translate(0,0) rotate(0deg) scale(.4)', opacity: 1 },
      { transform: `translate(${dx * 0.7}px,${dy}px) rotate(${giro / 2}deg) scale(1.1)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px,${dy + 90}px) rotate(${giro}deg) scale(.8)`, opacity: 0 },
    ], { duration: 820 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
  }
  setTimeout(() => capa.remove(), 1200);
}

/** Entrada escalonada de una lista (filas que suben y aparecen). */
export function escalonar(nodos, { retraso = 40, desde = 60 } = {}) {
  if (reduceMovimiento()) return;
  [...nodos].forEach((n, i) => n.animate(
    [{ transform: 'translateY(12px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 420, delay: desde + i * retraso, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
}

/**
 * FLIP (v1.1.1): lo que se mueve al abrir o cerrar algo no salta, se desliza. Mide `nodos`, hace `cambio()` y anima cada
 * uno desde donde estaba (solo transform). Devuelve lo que devuelva `cambio`.
 */
export function deslizar(nodos, cambio, { duracion = 280 } = {}) {
  const lista = [...nodos].filter(Boolean);
  if (reduceMovimiento()) return cambio();
  const antes = new Map(lista.map((n) => [n, n.getBoundingClientRect()]));
  const r = cambio();
  for (const [n, a] of antes) {
    if (!n.isConnected) continue;
    const b = n.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
    n.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: duracion, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
  return r;
}
/** Lo que aparece entra (sube y se ve); lo que se va, sale. Solo transform y opacidad. */
export function aparecer(n, { y = -8, duracion = 260, retraso = 0 } = {}) {
  if (reduceMovimiento() || !n) return;
  n.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: duracion, delay: retraso, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
}
export function desaparecer(n, { y = -6, duracion = 160 } = {}) {
  if (reduceMovimiento() || !n) return Promise.resolve();
  return n.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${y}px)` }], { duration: duracion, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
}
/** Una cifra que cambia: la nueva entra desde arriba o desde abajo. */
export function cambiaCifra(n, dir = 1) {
  if (reduceMovimiento() || !n) return;
  n.animate([{ transform: `translateY(${dir * 10}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.22,1,.36,1)' });
}

/** Un «pop» corto (selección, pestaña nueva). */
export function pop(n, escala = 1.14) {
  if (reduceMovimiento() || !n) return;
  n.animate([{ transform: 'scale(1)' }, { transform: `scale(${escala})` }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' });
}

/** Ejecuta algo cuando la cortinilla ya se ha ido (para que las animaciones de entrada se vean, no detrás). */
export function cuandoRevelada(fn) {
  if (window.gofioRevelada) fn(); else window.addEventListener('gofio:revelada', fn, { once: true });
}

// ── Piezas canarias de La brega (G115-G117; tablero 16 del lienzo) ─────────────────────────────
/** El +30 del descanso: una pintadera de tiempo (círculo doble con corona de triángulos). Lenguaje de pintadera, no copia. */
export function pintadera(texto = '+30', n = 12) {
  const tri = [];
  for (let i = 0; i < n; i++) {
    const a = (i * 360 / n - 90) * Math.PI / 180, d = Math.PI / n * 0.78;
    const p = [[35 * Math.cos(a - d), 35 * Math.sin(a - d)], [35 * Math.cos(a + d), 35 * Math.sin(a + d)], [44 * Math.cos(a), 44 * Math.sin(a)]];
    tri.push(`<path d="M${p.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z"/>`);
  }
  return `<svg class="pintadera" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="49" class="pt-fondo"/><circle r="46" class="pt-aro"/><g class="pt-tri">${tri.join('')}</g><circle r="33" class="pt-aro fino"/><text y="7" text-anchor="middle">${texto}</text></svg>`;
}
/** La corona de granos del reloj del descanso: n granos en círculo; se van moliendo (de lleno a vacío). */
export function coronaGranos(n = 24) {
  const g = [];
  for (let i = 0; i < n; i++) {
    const a = -90 + i * 360 / n;
    g.push(`<g transform="rotate(${a + 90}) translate(0 -46) scale(.032)"><path class="cg" d="M0 -82C55 -82 72 -22 64 22C56 64 29 82 0 82C-29 82 -56 64 -64 22C-72 -22 -55 -82 0 -82Z" transform="rotate(-14)"/></g>`);
  }
  return `<svg class="corona-granos" viewBox="-50 -50 100 100" aria-hidden="true">${g.join('')}</svg>`;
}
/** Una piedra del levantamiento canario (Arrimar): forma irregular; estado hecha | ahora | luego | trabajo | saltada. */
export function piedra(arriba, abajo, estado = 'luego', escala = 1) {
  const w = Math.round(62 * escala), h = Math.round(46 * escala);
  const d = `M${w * .12} ${h * .30}C${w * .18} ${h * .06} ${w * .46} ${h * .02} ${w * .62} ${h * .05}C${w * .86} ${h * .09} ${w * .99} ${h * .30} ${w * .97} ${h * .55}C${w * .95} ${h * .86} ${w * .74} ${h * .98} ${w * .48} ${h * .97}C${w * .20} ${h * .96} ${w * .02} ${h * .82} ${w * .03} ${h * .58}C${w * .04} ${h * .46} ${w * .07} ${h * .38} ${w * .12} ${h * .30}Z`;
  return `<span class="piedra pd-${estado}" style="--w:${w}px;--h:${h}px"><svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}"/>${estado === 'saltada' ? `<line x1="${w * .18}" y1="${h * .82}" x2="${w * .82}" y2="${h * .2}"/>` : ''}</svg><span class="pd-txt"><b class="cifra">${arriba}</b><small>${abajo}</small></span></span>`;
}
/** Sello pequeño de pintadera (lo hecho en una lista): círculo con triángulo vaciado. */
export const selloTri = (clase = '') => `<svg class="sello-tri ${clase}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" class="st-c"/><path d="M12 5.5L18.2 16.5H5.8z" class="st-v"/><path d="M12 10L14.6 14.6H9.4z" class="st-c"/></svg>`;
/** Golpe de tambor en la mano: dos pulsos, el segundo más suave (donde el móvil deje vibrar). */
export function vibrarTambor() { vibrar(); setTimeout(vibrar, 110); }

// G137, G139 (tablero 23) · El material a la vista: el icono delante del nombre corto y el material debajo, en pequeño.
// Los nombres cortos y el material viven con el catálogo (cerebro/ejercicios.js), para poder probarlos.
export { nombreCorto, materialDe };
export const iconoMaterial = (ej) => `<span class="ej-mat" aria-hidden="true">${icono('m-' + ej.equipo)}</span>`;
/** Icono del material + nombre corto + el material en pequeño (o lo que le pases en `debajo`). */
/** En una línea, para el subtítulo de un solo ejercicio: icono + «Press inclinado · Mancuernas» (o lo que le pases en `texto`). */
export const ejEnLinea = (ej, texto = `${nombreCorto(ej)}, ${varianteDe(ej)}`) => `${iconoMaterial(ej)}<span>${esc(texto)}</span>`;
export const ejConMaterial = (ej, debajo = varianteDe(ej)) =>   // G187: con el lado y la postura
  `${iconoMaterial(ej)}<span class="ej-nom"><b>${esc(nombreCorto(ej))}</b>${debajo ? `<small>${esc(debajo)}</small>` : ''}</span>`;

/** G146 · Los tres puntos: todas las opciones de la pantalla, en una hoja (siempre en el mismo sitio). */
export const PUNTOS = '<button class="rd-puntos" type="button" data-opciones data-son="0" aria-label="Opciones"><i></i><i></i><i></i></button>';

/**
 * G146 · «···»: lo que se puede hacer en este momento, en una hoja y siempre detrás del mismo botón. Cada opción hace
 * lo mismo que su botón de antes (que sigue en la página, sin verse): se cierra la hoja y se pulsa ese botón.
 */
const OPCIONES = [
  ['arrimar', 'piedra', 'Arrimar', 'Calentar antes de la primera serie'],
  ['una-mas', 'grano', 'La ñapa', 'Una serie más de este ejercicio'], ['nyapa', 'grano', 'La ñapa', 'Una serie más de este ejercicio'],
  ['cambiar', 'cambiar', 'Otra maña', 'Cambiar este ejercicio por otro'], ['d-cambiar', 'cambiar', 'Otra maña', 'Cambiar el ejercicio que viene'],
  ['lista', 'lista', 'Ejercicios', 'Ver la molienda de hoy y cambiar el orden'], ['d-lista', 'lista', 'Ejercicios', 'Ver la molienda de hoy y cambiar el orden'],
  ['nota', 'nota', 'Nota', 'Asiento, agarre, máquina'],
  ['libreta', 'libreta', 'La libreta', 'El porqué, la otra vez y el molino'],
  ['molesta', 'malo', 'Me molesta', 'Cambiar, bajar el peso o dejarlo'],
  ['saltar-piedras', 'piedra', 'Saltar las piedras', 'Directo a la serie de trabajo'],
  ['aun-no-mol', 'atras', 'Aún no', 'Volver a preparar la serie'],
  ['hasta-aqui', 'check', 'Hasta aquí', 'Dejar este ejercicio y pasar al siguiente'],
  ['deshacer', 'menos', 'Borrar la última', 'Vuelves a la serie anterior'], ['d-borrar', 'menos', 'Borrar la última', 'Vuelves a la serie anterior'],
  ['terminar', 'fin', 'Terminar la molienda', 'Se guarda lo hecho'], ['d-terminar', 'fin', 'Terminar la molienda', 'Se guarda lo hecho'],
];
export function hojaOpciones(pie) {
  const chips = [...pie.querySelectorAll('.pie-chips .chip')];
  const filas = chips.map((c, k) => {
    const o = OPCIONES.find(([a]) => c.hasAttribute(`data-${a}`));
    const [, ico, t0, q0] = o ?? [null, 'igual', c.textContent.trim(), ''];
    const titulo = c.dataset.opTitulo ?? t0, que = c.dataset.opQue ?? q0;
    const fin = o && /terminar/.test(o[0]);
    return `<li><button type="button" data-k="${k}" data-son="0"${fin ? ' class="fin"' : ''}><span class="ej-mat" aria-hidden="true">${icono(ico)}</span><span class="ej-nom"><b>${esc(titulo)}</b>${que ? `<small>${esc(que)}</small>` : ''}</span></button></li>`;
  }).join('');
  // G167 · Volver, también aquí abajo: lo mismo que el «‹ Hoy» de arriba, que con una mano queda lejos.
  const arriba = pie.closest('section')?.querySelector('.volver');
  const volver = arriba ? `<li><button type="button" data-volver-op data-son="none"><span class="ej-mat" aria-hidden="true">${icono('hoy')}</span><span class="ej-nom"><b>Volver a ${esc(arriba.textContent.trim() || 'Hoy')}</b><small>La molienda se queda abierta</small></span></button></li>` : '';
  const { nodo: h, cerrar } = hoja(`<div class="rd-opciones"><h2>Opciones</h2><p class="sub">Lo que puedes hacer ahora.</p><ul>${volver}${filas}</ul></div>`);
  h.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { cerrar(); setTimeout(() => chips[Number(b.dataset.k)].click(), 260); }; });
  h.querySelector('[data-volver-op]')?.addEventListener('click', () => { cerrar(); setTimeout(() => arriba.click(), 260); });
  escalonar(h.querySelectorAll('.rd-opciones li'), { desde: 80, retraso: 30 });
}

/**
 * G145 · El grano grande se coloca midiendo el texto de arriba: su borde de abajo pasa por debajo de la última línea, de
 * modo que la tarjeta lo pisa. Con más texto (un aviso de dos líneas, «¿Te pesaste?»), baja con él. Mide 752 × 865 px:
 * tapa todo el ancho hasta en un iPhone de 430 y sube por encima de la barra de iOS, así que arriba solo se ve millo.
 */
// El borde de abajo del grano se calcula con su propia forma (no con medidas a ojo): así se sabe, para cada ancho de
// pantalla, por dónde pasa. Va en las coordenadas del dibujo (−80…80 × −92…92, girado −14°), sin mirar la pantalla,
// para que dé lo mismo aunque el grano se esté moviendo al entrar.
const FORMA_GRANO = 'M0 -82C55 -82 72 -22 64 22C56 64 29 82 0 82C-29 82 -56 64 -64 22C-72 -22 -55 -82 0 -82Z';
let lienzoGrano = null, formaGrano = null;
function dentroDelGrano(ux, uy) {
  if (!lienzoGrano) { lienzoGrano = document.createElement('canvas').getContext('2d'); formaGrano = new Path2D(FORMA_GRANO); }
  const a = 14 * Math.PI / 180;
  return lienzoGrano.isPointInPath(formaGrano, ux * Math.cos(a) - uy * Math.sin(a), ux * Math.sin(a) + uy * Math.cos(a));
}
/** A qué altura (px desde lo alto del grano) queda su borde de abajo en cada x de la pantalla. null si ahí no hay grano. */
function bordeGrano(grano, ancho, pasos = 16) {
  const w = grano.offsetWidth, h = grano.offsetHeight, x0 = grano.offsetLeft;
  return Array.from({ length: pasos + 1 }, (_, k) => {
    const ux = (ancho * k / pasos - x0) / w * 160 - 80;
    let si = null; for (let uy = 0; uy <= 80 && si == null; uy += 8) if (dentroDelGrano(ux, uy)) si = uy;
    if (si == null) return null;
    let no = 92; for (let i = 0; i < 12; i++) { const m = (si + no) / 2; if (dentroDelGrano(ux, m)) si = m; else no = m; }
    return (si + 92) / 184 * h;
  });
}
/**
 * G145 y G158 · Coloca el grano grande midiendo el texto de arriba.
 * - Con tarjeta (lo normal): el grano pasa por debajo del titular y la tarjeta lo pisa; si la tarjeta es baja, el grano
 *   sube lo justo para acabar dentro de ella y no asomar por debajo.
 * - `lista: true` (pantallas que siguen con una lista, sin tarjeta): el grano es más grande y más plano, cubre todo el
 *   encabezado y acaba antes de la lista. Deja en `--bajo-grano` cuánto hay que bajar la lista para que nada lo cruce.
 */
export function colocarGrano(nodo, cabeza = '.hoy-cabeza', { lista = false } = {}) {
  const grano = nodo.querySelector('.rd-grano'), cab = nodo.querySelector(cabeza);
  if (!grano || !cab) return;
  grano.classList.toggle('ancho', lista);
  const fin = cab.offsetTop + cab.offsetHeight;
  const borde = bordeGrano(grano, nodo.clientWidth).filter((y) => y != null);
  if (!borde.length) return;
  const alto = Math.max(...borde), bajo = Math.min(...borde);
  if (lista) {
    // Todo el encabezado, sobre el millo (con 14 px de aire); la lista empieza 22 px por debajo de donde acaba el grano.
    grano.style.top = `${fin + 14 - bajo}px`;
    nodo.style.setProperty('--bajo-grano', `${Math.round(alto - bajo + 14 + 22)}px`);
    return;
  }
  // El centro, 214 px por encima del final del texto.
  let top = fin - 214 - 432;
  const tarjeta = nodo.querySelector('.rd-tarjeta');
  if (tarjeta) {
    let y = 0; for (let e = tarjeta; e && e !== nodo; e = e.offsetParent) y += e.offsetTop;
    top = Math.min(top, y + tarjeta.offsetHeight - 18 - alto);
  }
  grano.style.top = `${top}px`;
}
/** G167 · Volver, abajo y al alcance del pulgar. Solo: `PIE_VOLVER` (un pie con el botón). Junto a un botón grande: `VOLVER_ABAJO` dentro de su pie (`con-atras`). */
export const VOLVER_ABAJO = `<button class="rd-atras" type="button" data-volver-abajo data-son="none" aria-label="Volver">${I.atras ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${I.atras}</svg>` : '‹'}</button>`;
export const PIE_VOLVER = `<div class="relleno"></div><div class="rd-pie-atras">${VOLVER_ABAJO}</div>`;
/** El grano grande de las pantallas de la casa. */
export const GRANO_GRANDE = '<div class="rd-grano-caja" aria-hidden="true"><div class="rd-grano"><svg viewBox="-80 -92 160 184" preserveAspectRatio="none"><path transform="rotate(-14)" d="M0 -82C55 -82 72 -22 64 22C56 64 29 82 0 82C-29 82 -56 64 -64 22C-72 -22 -55 -82 0 -82Z"/></svg></div></div>';
