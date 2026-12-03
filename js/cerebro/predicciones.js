// v0.4 · R18 · Las predicciones, siempre con margen (libro 1.11; Hall y Chow 2011). Si no hay datos, se dice.
import { sumarDias, diasEntre } from './fechas.js';
import { t95 } from './comida.js';
import { redondearAEscalon } from './progresion.js';

const r1 = (x) => Math.round(x * 10) / 10;
export const VENTANA_PREDICCION = 42;  // R18: días de pesajes para la recta (6 semanas)
export const MIN_PESAJES_PREDICCION = 10; // R18 = R17: pesajes en los últimos 21 días
export const ANCHO_MAX_8_SEMANAS = 3;  // R18: kg; más ancho a 8 semanas → «aún no se puede decir»
export const SEMANAS_PESO = [4, 8, 12];// R18: nunca más de 12 semanas (el ritmo se frena con el tiempo)
export const SEMANAS_CUANDO = 26;      // R18: más allá de medio año, «más lejos de lo que Gofio mira»
export const VENTANA_FUERZA = 56;      // R18: 8 semanas de sesiones
export const MIN_SESIONES_FUERZA = 4;  // R18
export const SEMANAS_FUERZA = [3, 6];  // R18: nunca más de 6 semanas (la fuerza no sube recta mucho tiempo)
export const ANCHO_MAX_FUERZA = 0.25;  // R18: si a 6 semanas el margen pasa del 25 % del peso de hoy → «aún no se puede decir»

/**
 * Recta de mínimos cuadrados con lo necesario para su banda al 95 %: el margen de la línea (no de un pesaje suelto)
 * en un punto x es t · s · √(1/n + (x − x̄)² / Sxx).
 */
export function rectaBanda(puntos) {
  const n = puntos.length;
  if (n < 3) return null;
  const mx = puntos.reduce((s, p) => s + p.x, 0) / n, my = puntos.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0, sxy = 0;
  for (const p of puntos) { sxx += (p.x - mx) ** 2; sxy += (p.x - mx) * (p.y - my); }
  if (sxx === 0) return null;
  const pendiente = sxy / sxx, corte = my - pendiente * mx;
  let sse = 0;
  for (const p of puntos) sse += (p.y - corte - pendiente * p.x) ** 2;
  const s = Math.sqrt(sse / (n - 2));
  const t = t95(n - 2);
  return { pendiente, corte, s, n, mx, my, sxx, t, ee: s / Math.sqrt(sxx),
    en: (x) => corte + pendiente * x,
    margen: (x) => t * s * Math.sqrt(1 / n + (x - mx) ** 2 / sxx) };
}

/**
 * R18 · Hacia dónde va tu peso: la recta de los pesajes de las últimas 6 semanas, a 4, 8 y 12 semanas, con su banda.
 * Con menos de 10 pesajes en 21 días: aún no hay datos. Si a 8 semanas la banda pasa de 3 kg: aún no se puede decir.
 * @param {{fecha:string,kg:number}[]} pesajes uno por día
 */
export function predecirPeso(pesajes, hoy, { semanas = SEMANAS_PESO } = {}) {
  const desde21 = sumarDias(hoy, -20), desde = sumarDias(hoy, -VENTANA_PREDICCION + 1);
  const n21 = pesajes.filter((p) => p.fecha >= desde21 && p.fecha <= hoy).length;
  if (n21 < MIN_PESAJES_PREDICCION) return { listo: false, motivo: 'datos', faltan: MIN_PESAJES_PREDICCION - n21, n: n21 };
  const v = pesajes.filter((p) => p.fecha >= desde && p.fecha <= hoy);
  const r = rectaBanda(v.map((p) => ({ x: diasEntre(hoy, p.fecha), y: p.kg })));
  if (!r) return { listo: false, motivo: 'datos', faltan: 1, n: n21 };
  const punto = (sem) => { const x = sem * 7, m = r.en(x), e = r.margen(x); return { semanas: sem, fecha: sumarDias(hoy, x), medio: r1(m), bajo: r1(m - e), alto: r1(m + e) }; };
  const ancho8 = 2 * r.margen(56);
  if (ancho8 > ANCHO_MAX_8_SEMANAS) return { listo: false, motivo: 'ancho', ancho: r1(ancho8), n: v.length };
  return { listo: true, hoy: punto(0), puntos: semanas.map(punto), kgSemana: Math.round(r.pendiente * 700) / 100, n: v.length, recta: r };
}

/**
 * R18 · ¿Cuándo llegas a un peso? Las fechas en que la recta lo cruza con la pendiente al 95 % (la de abajo y la de
 * arriba). Si el ritmo puede ser cero o del otro lado, no se puede decir. Nunca sugiere ir más rápido (R8).
 * @returns {{estado:'ya'|'ritmo'|'lejos'|'fechas'|'sin-datos', desde?, hasta?}}
 */
export function cuandoLlegas(pesajes, hoy, meta) {
  const p = predecirPeso(pesajes, hoy, { semanas: [] });
  if (!p.recta && !p.listo) {
    // Sin banda estrecha a 8 semanas aún se puede mirar la fecha, pero con menos de 10 pesajes no.
    if (p.motivo === 'datos') return { estado: 'sin-datos', faltan: p.faltan };
  }
  const desde = sumarDias(hoy, -VENTANA_PREDICCION + 1);
  const v = pesajes.filter((x) => x.fecha >= desde && x.fecha <= hoy);
  const r = rectaBanda(v.map((x) => ({ x: diasEntre(hoy, x.fecha), y: x.kg })));
  if (!r) return { estado: 'sin-datos', faltan: 1 };
  const ahora = r.en(0);
  const dif = meta - ahora;
  if (Math.abs(dif) < 0.15) return { estado: 'ya' };
  const lo = r.pendiente - r.t * r.ee, hi = r.pendiente + r.t * r.ee;
  // Las dos pendientes tienen que ir hacia la meta.
  if (!(dif < 0 ? hi < 0 : lo > 0)) return { estado: 'ritmo' };
  // La recta pivota en su centro (x̄, ȳ): cruza la meta en x̄ + (meta − ȳ) / pendiente.
  const cruza = (m) => r.mx + (meta - r.my) / m;
  const xs = [cruza(dif < 0 ? lo : hi), cruza(dif < 0 ? hi : lo)].map((x) => Math.max(1, Math.round(x)));
  const [x1, x2] = xs.sort((a, b) => a - b);
  if (x1 > SEMANAS_CUANDO * 7) return { estado: 'lejos' };
  return { estado: 'fechas', desde: sumarDias(hoy, x1), hasta: x2 > SEMANAS_CUANDO * 7 ? null : sumarDias(hoy, x2), medio: sumarDias(hoy, Math.max(1, Math.round(r.mx + (meta - r.my) / r.pendiente))) };
}

/** R11 (inversa) · El peso que da una fuerza estimada para unas repeticiones y una reserva: e1RM ÷ (1 + (reps + RIR) ÷ 30). */
export const pesoPara = (e1rm, reps, rir = 0) => e1rm / (1 + (reps + rir) / 30);

/**
 * R18 · Lo que vas a mover: la recta de la fuerza estimada (R11) de tus sesiones de las últimas 8 semanas, a 3 y 6
 * semanas, pasada a peso para la parte baja de tu rango y redondeada a tus discos. Con menos de 4 sesiones, aún no.
 * @param {{fecha:string,e1rm:number}[]} sesiones de la más antigua a la más reciente (sin las de descarga)
 */
export function predecirFuerza(sesiones, hoy, { reps, rir = 2, escalon = 2.5, semanas = SEMANAS_FUERZA } = {}) {
  const desde = sumarDias(hoy, -VENTANA_FUERZA + 1);
  const v = sesiones.filter((s) => s.fecha >= desde && s.fecha <= hoy);
  if (v.length < MIN_SESIONES_FUERZA) return { listo: false, faltan: MIN_SESIONES_FUERZA - v.length, n: v.length };
  const r = rectaBanda(v.map((s) => ({ x: diasEntre(hoy, s.fecha), y: s.e1rm })));
  if (!r) return { listo: false, faltan: 1, n: v.length };
  const kg = (e) => pesoPara(e, reps, rir);
  const punto = (sem) => {
    const x = sem * 7, m = r.en(x), e = r.margen(x);
    const bajo = redondearAEscalon(kg(m - e), escalon, 'abajo'), alto = redondearAEscalon(kg(m + e), escalon, 'arriba');
    return { semanas: sem, fecha: sumarDias(hoy, x), medio: Math.min(alto, Math.max(bajo, cercano(kg(m), escalon))), bajo, alto };
  };
  const ultimo = punto(semanas.at(-1) ?? 6), ahora = punto(0);
  if (ahora.medio > 0 && (ultimo.alto - ultimo.bajo) > ANCHO_MAX_FUERZA * ahora.medio) return { listo: false, motivo: 'ancho', n: v.length };
  return { listo: true, hoy: ahora, puntos: semanas.map(punto), n: v.length, reps };
}

/** El escalón más cercano (de los dos que lo rodean). */
export function cercano(peso, escalon) {
  const a = redondearAEscalon(peso, escalon, 'abajo'), b = redondearAEscalon(peso, escalon, 'arriba');
  return peso - a <= b - peso ? a : b;
}

/** R18 · ¿Acertó? Dentro si el dato real cae en el margen. */
export function comprobar(pred, real) {
  if (real == null) return null;
  return real < pred.bajo - 1e-9 ? 'debajo' : real > pred.alto + 1e-9 ? 'encima' : 'dentro';
}
