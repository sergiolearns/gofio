// R9 · Volumen semanal por músculo (cuenta fraccional) y R10 · Volumen por sesión.
import { IDS_MUSCULOS, MENORES } from './musculos.js';
import { CATALOGO, ejercicio } from './ejercicios.js';

const vacio = () => Object.fromEntries(IDS_MUSCULOS.map((m) => [m, 0]));
const redondeo = (x) => Math.round(x * 2) / 2; // las cuentas fraccionales van de 0,5 en 0,5

// R9 · Mínimo eficaz y franja objetivo por defecto (series fraccionales por músculo y semana).
export const MINIMO_EFICAZ = 4;
export const FRANJA = { min: 10, max: 20 };
// R9 (v1.9) · Trapecio, lumbares, antebrazo, aductores y tibial: su objetivo es el mínimo eficaz. Pedirles la franja de 10 a 20
// serían decenas de series de más a la semana, y no hay estudios que lo respalden para ellos (criterio de Gofio).
export const FRANJA_MENOR = { min: MINIMO_EFICAZ, max: 20 };
export const franjaDe = (m) => (MENORES.includes(m) ? FRANJA_MENOR : FRANJA);
// R10 · Tope útil por músculo y sesión (series fraccionales).
export const TOPE_SESION = 11;

/** R9 · Series fraccionales que da `n` series de un ejercicio: 1 al principal, 0,5 a los que ayudan. */
export function aporte(ejercicioId, n = 1, catalogo = CATALOGO) {
  const v = vacio();
  for (const [m, f] of Object.entries(ejercicio(ejercicioId, catalogo).musculos)) v[m] += f * n;
  return v;
}

/** R9 · Suma la cuenta fraccional de una lista de {ej, series} (un día de plantilla) o de series sueltas {ejercicioId}. */
export function volumen(items, catalogo = CATALOGO) {
  const v = vacio();
  for (const it of items) {
    const id = it.ej ?? it.ejercicioId;
    // v1.13 (G215) · Una serie suelta ligera (4 o más en reserva) suma media. v1.1 (G214) · Una serie con bajadas (descendente)
    // suma media serie más, tenga una bajada o varias (Sødal y cols. 2023; el «media» es criterio de Gofio).
    const n = (it.series ?? 1) * (it.rir != null && it.rir >= 4 ? 0.5 : 1) + (it.bajadas?.length ? 0.5 : 0);
    for (const [m, f] of Object.entries(ejercicio(id, catalogo).musculos)) v[m] += f * n;
  }
  for (const m of IDS_MUSCULOS) v[m] = redondeo(v[m]);
  return v;
}

/** R9 · Volumen semanal de la plantilla entera: es el objetivo semanal por músculo que usa R15. */
export function volumenPlantilla(plantilla, catalogo = CATALOGO) {
  return volumen(plantilla.dias.flatMap((d) => d.ejercicios), catalogo);
}

/** R9 · Lectura de un volumen frente al mínimo y la franja (lo que pinta «Mi semana»). */
export function estadoVolumen(v, m = null) {
  const f = franjaDe(m);
  if (v < MINIMO_EFICAZ) return 'bajo-minimo';
  if (v < f.min) return 'bajo';
  if (v <= f.max) return 'en-franja';
  return 'alto';
}

/** R10 · Músculos que una sesión pasa del tope útil (~11 fraccionales). Vacío si todo está bien. */
export function excesosSesion(items, catalogo = CATALOGO) {
  const v = volumen(items, catalogo);
  return Object.entries(v).filter(([, x]) => x > TOPE_SESION).map(([m, x]) => ({ musculo: m, series: x }));
}
