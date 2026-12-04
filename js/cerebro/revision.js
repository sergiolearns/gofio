// v0.4 · La revisión del domingo: cuándo sale y qué semana mira. No inventa números: junta R2, R12, R13, R16 y R18.
import { diaSemana, lunesDe, sumarDias } from './fechas.js';

export const HORA_REVISION = 20; // domingo a las 20:00 (lo eligió Sergio, G191)

/**
 * ¿Toca revisión? Desde el domingo a las 20:00 hasta el lunes por la noche, si esa semana aún no se ha revisado.
 * @returns {string|null} el lunes de la semana que se revisa
 */
export function semanaARevisar(fecha, hora, revisadas = []) {
  const d = diaSemana(fecha);
  let lunes = null;
  if (d === 6 && hora >= HORA_REVISION) lunes = lunesDe(fecha);
  else if (d === 0) lunes = sumarDias(fecha, -7);
  if (!lunes || revisadas.includes(lunes)) return null;
  return lunes;
}

/** Los siete días de una semana (lunes a domingo). */
export const diasDe = (lunes) => Array.from({ length: 7 }, (_, k) => sumarDias(lunes, k));

/** Lo que cambia, solo si cambia: [{que, antes, ahora}] sin los que se quedan igual (salvo los que se dicen igual). */
export function cambios(lista) {
  return lista.filter((c) => c.siempre || c.antes !== c.ahora);
}

/** R18 · Cuántas acierta Gofio: de las comprobadas, las que cayeron dentro. */
export function aciertos(predicciones) {
  const hechas = predicciones.filter((p) => p.resultado);
  return { de: hechas.length, dentro: hechas.filter((p) => p.resultado === 'dentro').length };
}

/**
 * v1.0 · El aviso del domingo (G199, G201): cuándo es el próximo domingo a las 20:00, en la hora del móvil.
 * Si ya ha pasado la de esta semana, el de la siguiente. Devuelve un Date.
 */
export function proximoDomingo(ahora = new Date()) {
  const d = new Date(ahora);
  d.setHours(HORA_REVISION, 0, 0, 0);
  const faltan = (7 - d.getDay()) % 7;   // getDay: 0 = domingo
  d.setDate(d.getDate() + faltan);
  if (d <= ahora) d.setDate(d.getDate() + 7);
  return d;
}
/** El texto del aviso: la semana y, si la copia tiene más de 7 días (o no hay), que la guardes. */
export function textoDomingo(diasCopia) {
  const titulo = 'Tu semana, en un vistazo.';
  if (diasCopia == null) return { titulo, cuerpo: 'Y guarda tu primera copia: tus datos solo viven en el móvil.' };
  if (diasCopia > 7) return { titulo, cuerpo: `Y guarda la copia: la última es de hace ${diasCopia} días.` };
  return { titulo, cuerpo: 'Lo que hiciste y lo que cambia para la siguiente.' };
}
