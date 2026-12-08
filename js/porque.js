// v1.2 (tablero 55, G225) · «Por qué»: en la pantalla, lo que es; el porqué, a un toque. Una píldora pequeña y una hoja
// con la explicación, lo que te falta en granos y, al final, el capítulo de «Cómo piensa Gofio».
import { esc, hoja, vibrar, escalonar, reduceMovimiento } from './ui.js';
import { capitulo as capituloDe } from './guia.js';

/** La píldora: un grano de millo y «Por qué». `clara` para fondos oscuros. */
export const botonPorQue = (attr = 'data-porque', { clara = false } = {}) =>
  `<button class="porque-pill${clara ? ' clara' : ''}" type="button" ${attr} data-son="0"><i aria-hidden="true"></i>Por qué</button>`;

// Los grupos que se enseñan en «Lo que te falta» (los mismos que entiende cualquiera).
const GRUPOS = [
  ['Pecho', ['pecho']], ['Espalda', ['dorsal']], ['Hombro', ['hombro-anterior', 'hombro-lateral', 'hombro-posterior']],
  ['Bíceps', ['biceps']], ['Tríceps', ['triceps']], ['Pierna', ['cuadriceps', 'isquios', 'gluteo']],
  ['Gemelos', ['gemelos']], ['Abdomen', ['abdomen']],
];

/** Lo que te falta en estos 7 días, por grupo: [{ nombre, falta, hasta }] (hasta: ts si aún se recupera). */
export function faltaPorGrupo(plan) {
  const deuda = plan?.deuda ?? {}, rec = plan?.recuperacion ?? {};
  return GRUPOS.map(([nombre, ms]) => {
    const falta = ms.reduce((n, m) => n + Math.max(0, deuda[m] ?? 0), 0);
    const hasta = Math.max(0, ...ms.map((m) => (rec[m]?.recuperando ? rec[m].hasta ?? 0 : 0)));
    return { nombre, falta: Math.round(falta * 2) / 2, hasta: hasta || null };
  }).filter((g) => g.falta >= 1 || g.hasta).sort((a, b) => (a.hasta ? 1 : 0) - (b.hasta ? 1 : 0) || b.falta - a.falta).slice(0, 6);
}

/** Las filas de granos: cada grano, una serie que falta (hasta 12). Lo que se recupera, en gris y con su día. */
export function htmlFalta(filas, cuando = () => '') {
  if (!filas.length) return '';
  const max = 12;
  return `<ul class="pq-falta">${filas.map((g) => {
    const n = Math.min(max, Math.max(1, Math.round(g.falta)));
    const granos = Array.from({ length: n }, () => '<i></i>').join('');
    if (g.hasta) return `<li class="se-recupera"><span class="pq-m">${esc(g.nombre)}</span><span class="pq-rec">se recupera</span><b>hasta ${esc(cuando(g.hasta))}</b></li>`;
    return `<li><span class="pq-m">${esc(g.nombre)}</span><span class="pq-g" aria-hidden="true">${granos}</span><b class="cifra num">${String(g.falta).replace('.', ',')}</b></li>`;
  }).join('')}</ul>`;
}

/**
 * La hoja del porqué. `sobre`: la etiqueta de arriba; `titulo`: grande; `texto`: una o dos frases (HTML ya escapado);
 * `bloques`: [{ titulo, html }]; `capitulo`: id del capítulo de la guía al que lleva el pie.
 */
export function hojaPorQue({ sobre = 'Por qué', titulo, texto = '', bloques = [], capitulo = null, nav = null }) {
  vibrar();
  const cap = capitulo ? capituloDe(capitulo) : null;
  const html = `<div class="pq">
    <span class="pq-sobre">${esc(sobre)}</span>
    <h2 class="pq-tit">${esc(titulo)}</h2>
    ${texto ? `<p class="pq-texto">${texto}</p>` : ''}
    ${bloques.map((b) => `<div class="pq-bloque">${b.titulo ? `<span class="pq-etq">${esc(b.titulo)}</span>` : ''}${b.html}</div>`).join('')}
    ${cap && nav ? `<button class="pq-guia" type="button" data-guia data-son="0"><span><small>Cómo piensa Gofio</small><b>${esc(cap.titulo)}</b></span><i aria-hidden="true">›</i></button>` : ''}
  </div>`;
  const { nodo, cerrar } = hoja(html);
  escalonar(nodo.querySelectorAll('.pq > *'), { desde: 60, retraso: 35 });
  // G258 · Dentro de cada bloque, las filas llegan una detrás de otra; en «Para variar», el «en vez de…» un poco después del
  // ejercicio de hoy, y en «Lo que te falta», los granos caen de uno en uno, como en la muela. Con «Reducir movimiento», ya están.
  if (!reduceMovimiento()) {
    const bloques = [...nodo.querySelectorAll('.pq > *')];
    nodo.querySelectorAll('.pq-lista, .pq-falta').forEach((lista) => {
      const base = 60 + bloques.indexOf(lista.closest('.pq-bloque')) * 35 + 120;
      [...lista.children].forEach((li, i) => {
        const t = base + i * 55;
        li.animate([{ transform: 'translateX(-10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: t, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        li.querySelector('small')?.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: t + 140, easing: 'ease-out', fill: 'backwards' });
        li.querySelectorAll('.pq-g i').forEach((g, k) => g.animate([{ transform: 'rotate(-14deg) scale(0)' }, { transform: 'rotate(-14deg) scale(1.25)', offset: .6 }, { transform: 'rotate(-14deg) scale(1)' }], { duration: 300, delay: t + 80 + k * 22, easing: 'ease-out', fill: 'backwards' }));
      });
    });
  }
  nodo.querySelector('[data-guia]')?.addEventListener('click', () => { cerrar(); setTimeout(() => nav.ir('guia', { cap: capitulo }), 180); });
  return { nodo, cerrar };
}

