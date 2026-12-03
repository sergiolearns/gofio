// v0.4 · Las predicciones (tablero 40, G192): la mancha de millo que dice hasta dónde puede ir algo, siempre con margen
// (R18). Y la hoja «¿Cuándo llegas a…?». Nunca anima a ir más rápido (R8).
import * as G from '../cerebro/index.js';
import { hoy } from '../logica.js';
import { esc, num, hoja, vibrar, pop, reduceMovimiento, icono } from '../ui.js';
import * as S from '../sonidos.js';
import * as P from '../pasos.js';
import * as C from '../comida/cocina.js';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaHumana = (f) => `el ${Number(f.slice(8))} de ${MESES[Number(f.slice(5, 7)) - 1]}${f.slice(0, 4) !== hoy().slice(0, 4) ? ` de ${f.slice(0, 4)}` : ''}`;

/**
 * La gráfica: lo que fue (línea de harina) hasta hoy y, desde hoy, la recta de puntos con su mancha.
 * @param {{fecha:string, v:number}[]} pasado
 * @param {{hoy:{medio}, puntos:{semanas, fecha, medio, bajo, alto}[]}} pred
 */
export function cono(pasado, pred, { w = 340, h = 170, meta = null, unidad = 'kg', etiqueta = (s) => `${s} sem` } = {}) {
  const hoyF = hoy();
  const ult = pred.puntos.at(-1).fecha;
  const ini = pasado[0]?.fecha ?? hoyF;
  const dPas = Math.max(1, G.diasEntre(ini, hoyF)), dFut = Math.max(1, G.diasEntre(hoyF, ult));
  const xHoy = pasado.length > 1 ? Math.round(w * 0.42) : 24;
  const x = (f) => { const d = G.diasEntre(hoyF, f); return d <= 0 ? xHoy + d / dPas * (xHoy - 6) : xHoy + d / dFut * (w - 26 - xHoy); };
  const vals = [...pasado.map((p) => p.v), ...pred.puntos.flatMap((p) => [p.bajo, p.alto]), pred.hoy.medio, ...(meta != null ? [meta] : [])];
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.12 || 1;
  const y = (v) => 10 + (hi + pad - v) / (hi - lo + 2 * pad) * (h - 34);
  const f1 = (n) => n.toFixed(1);
  const arriba = pred.puntos.map((p) => `${f1(x(p.fecha))},${f1(y(p.alto))}`).join(' ');
  const abajo = [...pred.puntos].reverse().map((p) => `${f1(x(p.fecha))},${f1(y(p.bajo))}`).join(' ');
  const y0 = y(pred.hoy.medio);
  const linea = pasado.length > 1 ? `<polyline class="fu-pasado" points="${pasado.map((p) => `${f1(x(p.fecha))},${f1(y(p.v))}`).join(' ')}"/>` : '';
  const metaL = meta != null ? `<line class="fu-meta" x1="0" x2="${w}" y1="${f1(y(meta))}" y2="${f1(y(meta))}"/><text class="fu-txt" x="${w - 2}" y="${f1(y(meta) - 6)}" text-anchor="end">${num(meta, 1)} ${unidad}</text>` : '';
  const marcas = [`<text class="fu-txt" x="${xHoy}" y="${h - 4}" text-anchor="middle">hoy</text>`, ...pred.puntos.map((p) => `<text class="fu-txt" x="${f1(x(p.fecha))}" y="${h - 4}" text-anchor="middle">${etiqueta(p.semanas)}</text>`)].join('');
  return `<svg class="fu-cono" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <polygon class="fu-mancha" points="${xHoy},${f1(y0)} ${arriba} ${abajo}"/>
    ${linea}${metaL}
    <polyline class="fu-recta" points="${xHoy},${f1(y0)} ${pred.puntos.map((p) => `${f1(x(p.fecha))},${f1(y(p.medio))}`).join(' ')}"/>
    <circle class="fu-hoy" cx="${xHoy}" cy="${f1(y0)}" r="5"/>${marcas}</svg>`;
}
/** La línea se dibuja de izquierda a derecha y la mancha se abre desde hoy, con un roce de muela. */
export function abrirCono(raiz, desde = 300) {
  if (!raiz || reduceMovimiento()) return;
  const svg = raiz.querySelector('.fu-cono'); if (!svg) return;
  const hoyC = svg.querySelector('.fu-hoy');
  const ox = hoyC?.getAttribute('cx') ?? 0;
  svg.querySelector('.fu-pasado')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: desde, fill: 'backwards' });
  const m = svg.querySelector('.fu-mancha');
  if (m) { m.style.transformOrigin = `${ox}px 50%`; m.style.transformBox = 'view-box'; m.animate([{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: desde + 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); }
  svg.querySelector('.fu-recta')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: desde + 700, fill: 'backwards' });
  if (hoyC) { hoyC.style.transformBox = 'fill-box'; hoyC.style.transformOrigin = 'center'; hoyC.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.5)', offset: 0.6 }, { transform: 'none' }], { duration: 420, delay: desde + 200, fill: 'backwards' }); }
  S.suena('cono', (desde + 300) / 1000);
}

/** El bloque del peso: hacia dónde va, o qué falta. Devuelve el HTML de dentro de una tarjeta oscura. */
export function bloquePeso() {
  const p = P.prediccionPeso();
  if (!p.listo) {
    if (p.motivo === 'ancho') return `<span class="rd-sobre">Hacia dónde va</span><b class="titular fu-vacio">Aún no se puede decir.</b><p class="p-leyenda">Tus pesajes bailan mucho para tan pocos días: el margen a 8 semanas sale de ${num(p.ancho, 1)} kg. Con más días se estrecha.</p>`;
    const n = 10 - p.faltan;
    return `<span class="rd-sobre">Hacia dónde va</span><b class="titular fu-vacio">Aún no hay datos.</b><p class="p-leyenda">Con 10 pesajes en 3 semanas te digo hacia dónde vas. Llevas ${n}.</p><div class="fu-faltan" aria-hidden="true">${Array.from({ length: 10 }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</div>`;
  }
  const t = G.tendencia(C.pesajes()).filter((x) => x.fecha >= G.sumarDias(hoy(), -41)).map((x) => ({ fecha: x.fecha, v: x.tendencia }));
  const p8 = p.puntos[1];
  return `<span class="rd-sobre">Hacia dónde va</span><div class="fu-graf">${cono(t, p)}</div>
    <p class="fu-frase">En 8 semanas, entre <b>${num(p8.bajo, 1)}</b> y <b>${num(p8.alto, 1)}</b> kg.</p>
    <p class="p-leyenda">Lo más probable, ${num(p8.medio, 1)}. Si sigues como estas semanas; cuantos más días te peses, más estrecho.</p>`;
}

/** El bloque de la fuerza de un ejercicio (página del ejercicio, en Progreso). */
export function bloqueFuerza(ej, kg = (x) => num(x, 2)) {
  const f = P.prediccionFuerza(ej);
  if (!f.listo && f.motivo === 'ancho') return `<span class="rd-sobre">Lo que vas a mover × ${f.reps}</span><p class="fu-frase fu-poca">Aún no se puede decir: tus moliendas de estas semanas varían mucho. Con unas cuantas más parecidas, sale.</p>`;
  if (!f.listo) return `<span class="rd-sobre">Lo que vas a mover × ${f.reps}</span><p class="fu-frase fu-poca">Aún no hay datos: con 4 moliendas en 8 semanas sale. Llevas ${f.n}.</p>`;
  const p6 = f.puntos.at(-1);
  return `<span class="rd-sobre">Lo que vas a mover × ${f.reps}</span><div class="fu-graf">${cono(f.pasado, f, { unidad: 'kg' })}</div>
    <p class="fu-frase">En 6 semanas, entre <b>${kg(p6.bajo)}</b> y <b>${kg(p6.alto)}</b> kg.</p>
    <p class="p-leyenda">Redondeado a lo que se monta. Lo más probable, ${kg(p6.medio)}. La fuerza no sube recta mucho tiempo: Gofio no mira más lejos.</p>`;
}

/** «¿Cuándo llegas a…?»: un peso con − y +, y dos fechas. */
export function hojaCuando() {
  const ahora = C.pesoAhora();
  let meta = Math.round(((ahora ?? 70) - 2) * 2) / 2;
  const { nodo } = hoja(`<h2>¿Cuándo llegas a…?</h2><p class="sub">A tu ritmo de ahora. Si cambia el ritmo, cambian las fechas.</p>
    <div class="fu-meta-elegir"><button class="redondo" type="button" data-d="-0.5" data-son="-1" aria-label="Medio kilo menos">${icono('menos')}</button><b class="cifra" data-v aria-live="polite"></b><button class="redondo" type="button" data-d="0.5" data-son="1" aria-label="Medio kilo más">${icono('mas')}</button></div>
    <div class="rd-tarjeta fu-cuando" data-res></div>`);
  const pintar = (animar) => {
    nodo.querySelector('[data-v]').textContent = `${num(meta, 1)} kg`;
    const c = P.cuandoLlegas(meta);
    const res = nodo.querySelector('[data-res]');
    let frase, sub = '';
    switch (c.estado) {
      case 'sin-datos': frase = 'Aún no hay datos.'; sub = `Con 10 pesajes en 3 semanas sale. Te faltan ${c.faltan}.`; break;
      case 'ya': frase = 'Ya estás ahí.'; sub = 'Tu peso de verdad anda por ese número.'; break;
      case 'ritmo': frase = 'Con tu ritmo de ahora, no se puede decir.'; sub = 'O vas hacia el otro lado, o tan plano que no se ve hacia dónde.'; break;
      case 'lejos': frase = 'Más lejos de lo que Gofio mira.'; sub = 'Más de medio año a tu ritmo de ahora. A tu ritmo, más tarde. Y está bien.'; break;
      default: frase = c.hasta ? `Entre ${fechaHumana(c.desde)} y ${fechaHumana(c.hasta)}.` : `A partir d${fechaHumana(c.desde)}.`; sub = 'Gofio no te empuja a ir más rápido: a tu ritmo, y está bien.';
    }
    let graf = '';
    if (c.estado === 'fechas') {
      const p = G.predecirPeso(C.pesajes(), hoy(), { semanas: [4, 8, 12, 16] });
      const pr = p.listo ? p : null;
      if (pr) graf = `<div class="fu-graf">${cono(G.tendencia(C.pesajes()).filter((x) => x.fecha >= G.sumarDias(hoy(), -41)).map((x) => ({ fecha: x.fecha, v: x.tendencia })), pr, { meta, h: 150, etiqueta: (s) => (s === 16 ? '16 sem' : String(s)) })}</div>`;
    }
    res.innerHTML = `${graf}<p class="fu-frase">${esc(frase)}</p><p class="p-leyenda">${esc(sub)}</p>`;
    if (animar && !reduceMovimiento()) res.querySelector('.fu-frase').animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' });
  };
  pintar(false);
  abrirCono(nodo, 260);
  nodo.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => {
    meta = Math.max(30, Math.min(250, meta + Number(b.dataset.d)));
    vibrar(); pop(nodo.querySelector('[data-v]'), 1.06); pintar(true);
  }));
}
