// v1.0 · El nivel de quien empieza (G199-G201). No trae números nuevos: aplica los de R14 y R27 a quien empieza.
import { diasEntre, sumarDias } from './fechas.js';

/** Los tres niveles del primer arranque. */
export const NIVELES = {
  empiezo: { nombre: 'Empiezo', texto: 'Nunca he seguido una rutina, o casi.' },
  vuelvo: { nombre: 'Vuelvo', texto: 'He entrenado, pero llevo tiempo parado.' },
  tiempo: { nombre: 'Llevo tiempo', texto: 'Entreno con constancia y conozco los ejercicios.' },
};

/**
 * G201 · ¿Empieza suave? Con «Empiezo» y «Vuelvo», la primera semana es como la vuelta tras 21 días o más de R14
 * (dos tercios de las series, dejando 2 o 3, −10 % si ya hay pesos). Con «Vuelvo» sale de R14 tal cual (🔵/🟠);
 * con «Empiezo» es criterio de Gofio (⚪), para que la primera vez no acabe con agujetas fuertes.
 * Sin nivel (quien ya usaba Gofio antes de la 1.0) no cambia nada.
 */
export const empiezaSuave = (nivel) => nivel === 'empiezo' || nivel === 'vuelvo';

/** G201 · «Empiezo»: «Cómo aprietas» se queda en «con margen» el primer mes (⚪, sin estudio). */
export const DIAS_CON_MARGEN = 28;
export function esfuerzoFijo(nivel, inicio, hoy) {
  if (nivel !== 'empiezo' || !inicio) return false;
  return diasEntre(inicio, hoy) < DIAS_CON_MARGEN;
}
/** Desde qué día se puede elegir otra forma de apretar. */
export const libreDesde = (inicio) => (inicio ? sumarDias(inicio, DIAS_CON_MARGEN) : null);
