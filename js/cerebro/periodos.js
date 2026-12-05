// v1.2 (tablero 54, G223) · Tus moliendas: lo que suma un mes o un año. Funciones puras (pruebas en pruebas/v12.test.js).
// Sin rachas que se rompan (R23): las semanas cuentan si tienen al menos una molienda; un hueco no borra nada.
import { lunesDe, sumarDias, diasEntre } from './fechas.js';
import { e1rm } from './esfuerzo.js';

/** Las marcas nuevas de cada molienda: ejercicios cuya fuerza estimada pasó la mejor de antes. { sesionId: n } */
export function marcasPorSesion(sesiones, series) {
  const porSesion = new Map();
  for (const x of series) { if (!porSesion.has(x.sesionId)) porSesion.set(x.sesionId, []); porSesion.get(x.sesionId).push(x); }
  const mejor = new Map(), out = {};
  for (const s of [...sesiones].sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : (a.inicio ?? 0) - (b.inicio ?? 0)))) {
    const hoyE = new Map();
    for (const x of porSesion.get(s.id) ?? []) hoyE.set(x.ejercicioId, Math.max(hoyE.get(x.ejercicioId) ?? 0, e1rm(x.peso ?? 0, x.reps, x.rir)));
    let n = 0;
    for (const [ej, v] of hoyE) { const antes = mejor.get(ej); if (antes > 0 && v > antes + 0.01) n += 1; mejor.set(ej, Math.max(antes ?? 0, v)); }
    out[s.id] = n;
  }
  return out;
}

/**
 * Lo que suma un periodo [desde, hasta] (fechas AAAA-MM-DD, `hasta` como mucho hoy).
 * Devuelve { moliendas, dias (Set de fechas), granos, kilos, marcas, semanas: { con, total }, subio: { ej, kg } | null }.
 */
export function resumenPeriodo({ sesiones, series, desde, hasta, hoy, marcas = null }) {
  const fin = hasta < hoy ? hasta : hoy;
  const ses = sesiones.filter((s) => s.fecha >= desde && s.fecha <= fin);
  const ids = new Set(ses.map((s) => s.id));
  const ss = series.filter((x) => ids.has(x.sesionId));
  const m = marcas ?? marcasPorSesion(sesiones, series);
  // Las semanas (lunes a domingo) que tocan el periodo hasta hoy, y cuántas tienen al menos una molienda.
  const dias = new Set(ses.map((s) => s.fecha));
  let total = 0, con = 0;
  // Las semanas se cuentan desde tu primera molienda (si empezaste en octubre, el año no te pide desde enero).
  const primera = sesiones.map((s) => s.fecha).sort()[0];
  const inicio = primera && primera > desde ? primera : desde;
  if (primera && inicio <= fin) {
    for (let l = lunesDe(inicio); l <= fin; l = sumarDias(l, 7)) {
      total += 1;
      for (let k = 0; k < 7; k++) { const f = sumarDias(l, k); if (f >= inicio && f <= fin && dias.has(f)) { con += 1; break; } }
    }
  }
  // Lo que más subió: la mejor fuerza estimada del final del periodo frente a la del principio, por ejercicio.
  const porEj = new Map();
  for (const x of ss) { if (!porEj.has(x.ejercicioId)) porEj.set(x.ejercicioId, []); porEj.get(x.ejercicioId).push(x); }
  let subio = null;
  for (const [ej, xs] of porEj) {
    const fechas = [...new Set(xs.map((x) => x.fecha))].sort();
    if (fechas.length < 2 || diasEntre(fechas[0], fechas.at(-1)) < 14) continue;
    const mejorDe = (f) => Math.max(...xs.filter((x) => x.fecha === f).map((x) => e1rm(x.peso ?? 0, x.reps, x.rir)));
    const kg = Math.round(mejorDe(fechas.at(-1)) - mejorDe(fechas[0]));
    if (kg > 0 && (!subio || kg > subio.kg)) subio = { ej, kg };
  }
  return {
    moliendas: ses.length, dias, granos: ss.length, kilos: Math.round(ss.reduce((n, x) => n + (x.peso ?? 0) * x.reps, 0)),
    marcas: ses.reduce((n, s) => n + (m[s.id] ?? 0), 0), semanas: { con, total }, subio,
  };
}

/** El mes con más moliendas de un año: { mes: 1-12, n } o null. */
export function mejorMes(sesiones, anio) {
  const n = Array(12).fill(0);
  for (const s of sesiones) if (s.fecha.startsWith(`${anio}-`)) n[Number(s.fecha.slice(5, 7)) - 1] += 1;
  const max = Math.max(...n);
  return max ? { mes: n.indexOf(max) + 1, n: max } : null;
}
