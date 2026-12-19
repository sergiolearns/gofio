// R21 · Modo «día malo» (libro v1.1): una sesión corta para no dejar el día en blanco.
import { CATALOGO, ejercicio } from './ejercicios.js';
import { rirObjetivo } from './esfuerzo.js';

/**
 * R21 · Los ejercicios clave del día (los multiarticulares, hasta 3, en su orden), 2 series cada uno
 * y 2 repeticiones más de margen (RIR objetivo +2, como mucho 4). El peso no baja: el margen ya hace la sesión más llevadera.
 * Si el día tiene menos de 2 multiarticulares, se completan con los primeros ejercicios del día.
 */
export function diaMalo(ejercicios, catalogo = CATALOGO, { maxEjercicios = 3, series = 2, margen = 2 } = {}) {
  const multi = ejercicios.filter((e) => ejercicio(e.ej, catalogo).tipo === 'multi');
  const clave = [...multi];
  for (const e of ejercicios) if (clave.length < 2 && !clave.includes(e)) clave.push(e);
  return clave.slice(0, maxEjercicios).map((e) => {
    const r = rirObjetivo(ejercicio(e.ej, catalogo).tipo);
    return { ...e, series: Math.min(series, e.series), rir: { min: Math.min(4, r.min + margen), max: Math.min(4, r.max + margen) }, diaMalo: true };
  });
}

/**
 * R21 · Minutos aproximados de una lista de ejercicios (≈ 3 min por serie con descanso, R15.7). G187 (⚪): a una mano (o pierna)
 * la serie son los dos lados, así que su trabajo dura el doble: 4 min por serie en vez de 3.
 */
// v1.1 (G214, ⚪) · En superserie, el segundo del par va sin descanso propio (el descanso es tras el par): cuenta la mitad.
// G268 · `porSerie`: tus minutos por serie de verdad (`ritmoPorSerie`), con la serie, el descanso, las piedras y los cambios de
// máquina dentro; sin historial, 3. A una mano, un tercio más.
export const minutosDe = (ejercicios, catalogo = CATALOGO, porSerie = 3) => ejercicios.reduce((s, e, k) => s + e.series * porSerie * (catalogo[e.ej]?.unilateral ? 4 / 3 : 1) * (ejercicios[k - 1]?.conSiguiente ? 0.5 : 1), 0);
/**
 * G268 · Tu ritmo: minutos por serie de trabajo en tus últimas moliendas de verdad (de «Empezar» a la última serie o a
 * «Terminar»), la mediana de las 5 últimas (tu ritmo de ahora: si cambias de rutina, cambia), entre 2,5 y 6. Así cuentan el tiempo de hacer la serie, las piedras y los paseos entre
 * máquinas, que los 3 min de antes (solo el descanso) no veían. Se descartan las apuntadas a mano (su tiempo es inventado),
 * las de menos de 10 series (te fuiste antes: el calentamiento pesa de más) y las de menos de 15 min o más de 3 h (se quedaron abiertas). Con menos de 2, 3 min.
 */
export function ritmoPorSerie(sesiones = [], series = [], { cuantas = 5, porDefecto = 3 } = {}) {
  const n = {}; for (const x of series) n[x.sesionId] = (n[x.sesionId] ?? 0) + 1;
  const xs = sesiones.filter((s) => s.estado === 'hecha' && !s.apuntada && s.inicio && s.fin && (n[s.id] ?? 0) >= 10)
    .map((s) => ({ t: s.inicio, min: (s.fin - s.inicio) / 60000, n: n[s.id] }))
    .filter((x) => x.min >= 15 && x.min <= 180).sort((a, b) => b.t - a.t).slice(0, cuantas).map((x) => x.min / x.n).sort((a, b) => a - b);
  if (xs.length < 2) return porDefecto;
  const m = xs.length % 2 ? xs[(xs.length - 1) / 2] : (xs[xs.length / 2 - 1] + xs[xs.length / 2]) / 2;
  return Math.round(Math.min(6, Math.max(2.5, m)) * 10) / 10;
}
