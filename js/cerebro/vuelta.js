// R14 · Vuelta tras días sin ir.
import { diasEntre, sumarDias } from './fechas.js';
import { redondearAEscalon } from './progresion.js';

/**
 * R14 · Qué tipo de sesión toca según los días desde el último entreno.
 *  ≤7 días: normal · 8-20: primera sesión con RIR +1 · ≥21: primera semana con cargas −10 %,
 *  dos tercios de las series y RIR 2-3; la segunda semana, normal.
 * @param {string[]} fechas fechas de las sesiones ya hechas ('AAAA-MM-DD'), sin la de hoy.
 * @param {string} hoy
 * @param {{inicioSuave?: boolean}} [o] G201 · empieza suave (nivel «Empiezo» o «Vuelvo»)
 */
export function vuelta(fechas, hoy, { inicioSuave = false } = {}) {
  const f = [...new Set(fechas)].filter((x) => x < hoy).sort();
  // G201 · Con «Empiezo» o «Vuelvo», la primera semana desde la primera molienda es como una vuelta larga (inicio: true).
  if (inicioSuave && (!f.length || diasEntre(f[0], hoy) <= 6)) {
    const desde = f[0] ?? hoy;
    return { tipo: 'larga', inicio: true, dias: null, desde, factorCarga: 0.9, factorSeries: 2 / 3, rir: { min: 2, max: 3 }, hasta: sumarDias(desde, 6) };
  }
  if (!f.length) return { tipo: 'primera', dias: null };
  const dias = diasEntre(f[f.length - 1], hoy);
  if (dias >= 21) return { tipo: 'larga', dias, factorCarga: 0.9, factorSeries: 2 / 3, rir: { min: 2, max: 3 }, hasta: sumarDias(hoy, 6) };
  if (dias >= 8) return { tipo: 'media', dias, rirExtra: 1 };
  // ¿Seguimos dentro de la primera semana de una vuelta larga? Se busca el último parón de 21+ días.
  for (let i = f.length - 1; i > 0; i--) {
    if (diasEntre(f[i - 1], f[i]) >= 21) {
      const inicio = f[i];
      if (diasEntre(inicio, hoy) <= 6) {
        return { tipo: 'larga', dias, desde: inicio, factorCarga: 0.9, factorSeries: 2 / 3, rir: { min: 2, max: 3 }, hasta: sumarDias(inicio, 6) };
      }
      break;
    }
  }
  return { tipo: 'normal', dias };
}

/**
 * R14 · Aplica la vuelta a la prescripción de un ejercicio.
 * @param {{peso:number, series:number, rir:{min,max}}} p
 * @param {*} v resultado de vuelta()
 * @param {number|number[]} escalon escalones del material (R12)
 */
export function aplicarVuelta(p, v, escalon) {
  if (v.tipo === 'larga') {
    return {
      ...p,
      peso: p.peso ? redondearAEscalon(p.peso * v.factorCarga, escalon, 'abajo') : p.peso,
      series: Math.max(1, Math.round(p.series * v.factorSeries)),
      rir: { ...v.rir },
    };
  }
  if (v.tipo === 'media') return { ...p, rir: { min: p.rir.min + 1, max: p.rir.max + 1 } };
  // v1.13 · Solo este ejercicio vuelve tras 21 días o más: −10 % y una más de margen, con todas sus series.
  if (v.tipo === 'larga-ej') return { ...p, peso: p.peso ? redondearAEscalon(p.peso * v.factorCarga, escalon, 'abajo') : p.peso, rir: { min: p.rir.min + 1, max: p.rir.max + 1 } };
  return { ...p };
}

/**
 * R14 (v1.13, G215) · La vuelta de UN ejercicio: si hace mucho que no lo haces (aunque sigas yendo al gimnasio), vuelve
 * con los tramos de R14 mirando solo ese ejercicio: 8-20 días, una repetición más de margen; 21 o más, −10 % de carga.
 * Fuente: Bosquet y cols. (2013), metaanálisis de 103 estudios: dejar de entrenar baja la fuerza, más cuanto más dura el
 * parón; Ogasawara y cols. (2013): un parón de 3 semanas cuesta poco. Los tramos y el −10 % son los de R14 (🟠).
 * @param {string|null} ultima fecha de la última vez que hiciste ese ejercicio ('AAAA-MM-DD')
 */
export function vueltaEjercicio(ultima, hoy) {
  if (!ultima) return { tipo: 'normal', dias: null };
  const dias = diasEntre(ultima, hoy);
  if (dias >= 21) return { tipo: 'larga-ej', dias, factorCarga: 0.9, rirExtra: 1 };
  if (dias >= 8) return { tipo: 'media', dias, rirExtra: 1 };
  return { tipo: 'normal', dias };
}
