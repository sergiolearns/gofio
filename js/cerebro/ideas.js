// v1.1 · Ideas de Gofio (tablero 52, G215, G216): de vez en cuando, cambiar algún ejercicio o una semana a tope. Las dos son
// opciones de Ajustes y siempre las decides tú.
//   · Variar con orden puede ayudar al músculo y a la fuerza, y cambiar demasiado a menudo estorba (Kassiano y cols. 2022,
//     revisión sistemática); variar subió las ganas de entrenar con el mismo resultado (Baz-Valle y cols. 2019).
//   · Ir al fallo no da más músculo que dejar 1-2 y cansa más (Refalo y cols. 2024): la semana a tope es para variar y medirte,
//     no un atajo, y va seguida de una semana de descarga (R13).
// Las 6 y las 8 semanas son criterio de Gofio (⚪). Solo se cambian los pequeños (lo grande cuenta repetirlo para ver si
// progresas) y por otro que trabaje el mismo músculo: una variante o un ejercicio distinto, mejor distinto (G216).
import { CATALOGO, EJERCICIOS, ejercicio, hermanos } from './ejercicios.js';
import { diasEntre, sumarDias, diaSemana } from './fechas.js';
import { zonasQueCarga } from './sustituciones.js';

export const SEMANAS_CAMBIO = 6;
export const SEMANAS_TOPE = 8;

const principales = (e) => Object.entries(e.musculos).filter(([, f]) => f === 1).map(([m]) => m).sort().join('|');

/** Con qué se podría cambiar un ejercicio pequeño: mismo músculo principal; primero los distintos, luego sus variantes. */
export function cambiosPara(id, { excluir = [], cuidar = [], lista = EJERCICIOS, catalogo = CATALOGO } = {}) {
  const e = ejercicio(id, catalogo), pr = principales(e);
  const her = new Set(hermanos(id, lista, catalogo).map((x) => x.id));
  return lista.filter((x) => !x.oculto && !x.propio && x.id !== id && !excluir.includes(x.id) && x.tipo === 'aislamiento' && principales(x) === pr
    && !zonasQueCarga(x.id, cuidar, catalogo).length)
    .map((x) => ({ x, distinto: !her.has(x.id) }))
    .sort((a, b) => b.distinto - a.distinto || (a.x.lastre ? 1 : 0) - (b.x.lastre ? 1 : 0) || (a.x.unilateral ? 1 : 0) - (b.x.unilateral ? 1 : 0))
    .map(({ x, distinto }) => ({ id: x.id, distinto }));
}

/**
 * ¿Toca proponer cambiar un ejercicio? Uno pequeño de tu rutina que llevas 6 semanas o más haciendo (y que has hecho en las
 * dos últimas). `ultima`: la fecha en que se propuso por última vez (con «Cambiar» o con «Ahora no»): no vuelve hasta 6
 * semanas después. `enHoy`: si se da, solo los ejercicios de la molienda de hoy (la tarjeta sale sobre ella).
 */
export function ideaCambio({ plantilla, series, hoy, ultima = null, cuidar = [], enHoy = null, lista = EJERCICIOS, catalogo = CATALOGO }) {
  if (ultima && diasEntre(ultima, hoy) < SEMANAS_CAMBIO * 7) return null;
  const enRutina = [...new Set(plantilla.dias.flatMap((d) => d.ejercicios.map((e) => e.ej)))];
  const fechas = new Map();
  for (const s of series) { const f = fechas.get(s.ejercicioId); if (!f) fechas.set(s.ejercicioId, [s.fecha, s.fecha]); else { if (s.fecha < f[0]) f[0] = s.fecha; if (s.fecha > f[1]) f[1] = s.fecha; } }
  const cands = enRutina.filter((id) => (!enHoy || enHoy.includes(id)) && catalogo[id] && !ejercicio(id, catalogo).propio && ejercicio(id, catalogo).tipo === 'aislamiento')
    .map((id) => ({ id, f: fechas.get(id) }))
    .filter(({ f }) => f && diasEntre(f[0], hoy) >= SEMANAS_CAMBIO * 7 && diasEntre(f[1], hoy) <= 14 && (!ultima || f[0] <= ultima || diasEntre(f[0], hoy) >= SEMANAS_CAMBIO * 7))
    .sort((a, b) => (a.f[0] < b.f[0] ? -1 : 1));
  for (const { id, f } of cands) {
    const nuevo = cambiosPara(id, { excluir: enRutina, cuidar, lista, catalogo })[0];
    if (nuevo) return { viejo: id, nuevo: nuevo.id, distinto: nuevo.distinto, semanas: Math.floor(diasEntre(f[0], hoy) / 7) };
  }
  return null;
}

/** El lunes desde el que empezaría algo «desde el lunes»: hoy si es lunes; si no, el que viene. */
export const proximoLunes = (hoy) => (diaSemana(hoy) === 0 ? hoy : sumarDias(hoy, 7 - diaSemana(hoy)));

/**
 * ¿Toca proponer una semana a tope? Si llevas 8 semanas moliendo desde tu primera molienda, la última semana a tope o la
 * última vez que se propuso, y has entrenado esta última semana. No con una semana a tope o una descarga en marcha.
 * Devuelve cuándo sería y la descarga de después (R13).
 */
export function ideaTope({ fechas, hoy, ultima = null, activa = false, descarga = false }) {
  if (activa || descarga || !fechas.length) return null;
  const primera = [...fechas].sort()[0];
  const base = ultima && ultima > primera ? ultima : primera;
  if (diasEntre(base, hoy) < SEMANAS_TOPE * 7 - 1) return null;
  if (!fechas.some((f) => f <= hoy && diasEntre(f, hoy) <= 6)) return null;
  const desde = proximoLunes(hoy);
  return { semanas: Math.floor((diasEntre(base, hoy) + 1) / 7), desde, hasta: sumarDias(desde, 6), descarga: { desde: sumarDias(desde, 7), hasta: sumarDias(desde, 13) } };
}
