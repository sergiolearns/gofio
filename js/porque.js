// v1.2 (tablero 55, G225) · «Por qué»: en la pantalla, lo que es; el porqué, a un toque. Una píldora pequeña y una hoja
// con la explicación, lo que te falta en granos y, al final, el capítulo de «Cómo piensa Gofio».
import { esc, hoja, vibrar, escalonar } from './ui.js';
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
  nodo.querySelector('[data-guia]')?.addEventListener('click', () => { cerrar(); setTimeout(() => nav.ir('guia', { cap: capitulo }), 180); });
  return { nodo, cerrar };
}

