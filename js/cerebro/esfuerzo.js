// R11 · Repeticiones, esfuerzo (RIR) y fuerza estimada.

/** R11.2 · RIR objetivo: 1-2 en multiarticulares, 0-1 en aislamiento. */
export function rirObjetivo(tipo) {
  return tipo === 'multi' ? { min: 1, max: 2 } : { min: 0, max: 1 };
}

/** R11.3 · Botones del RIR: 0, 1, 2, 3 y 4+ (4 significa «4 o más»). */
export const BOTONES_RIR = [0, 1, 2, 3, 4];

/**
 * R11.4 · Fuerza estimada (e1RM) = peso × (1 + (reps + RIR) ÷ 30): Epley con el RIR sumado.
 * Solo para ver la tendencia de cada ejercicio; nunca para mandar a hacer un máximo.
 * Pierde precisión por encima de ~10-12 repeticiones (certeza 🟠).
 */
export function e1rm(peso, reps, rir = 0) {
  if (!(peso > 0) || !(reps > 0)) return 0;
  return peso * (1 + (reps + Math.max(0, rir)) / 30);
}

/** R11.4 · La mejor e1RM de una lista de series de un mismo ejercicio. */
export function mejorE1rm(series) {
  return series.reduce((m, s) => Math.max(m, e1rm(s.peso, s.reps, s.rir)), 0);
}

// ── G178 · Cómo aprietas (R27, libro 1.9) ────────────────────────────────────────────────────────────────
// Tres formas, a elegir. Ninguna es mejor que las otras para crecer: al fallo o dejando 1-2 el músculo crece parecido
// (Refalo 2024; Grgic 2022), y al fallo cansa más y salen menos repeticiones después. Por eso lo eliges tú.
export const MODOS_ESFUERZO = [
  ['margen', 'Con margen', 'Dejas 1 o 2 en cada serie. Es lo que menos cansa.'],
  ['tope', 'A tope y bajando', 'La primera, al fallo. En las siguientes Gofio baja el peso para que sigas en tu rango.'],
  ['ultima', 'La última, a tope', 'Con margen en todas menos en la última.'],
];
/** ¿Esta serie va al fallo por la forma elegida? n = índice de la serie (0 la primera). Nunca en descarga, vuelta ni día malo. */
export function alFalloPorModo(modo, n, series, { suave = false } = {}) {
  if (suave || !(series >= 1)) return false;
  if (modo === 'tope') return n === 0;
  if (modo === 'ultima') return n === series - 1;
  return false;
}
