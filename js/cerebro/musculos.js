// Los músculos que cuenta Gofio (R9). El orden es el de «Mi semana».
export const MUSCULOS = [
  ['pecho', 'Pecho'], ['dorsal', 'Espalda'], ['hombro-anterior', 'Hombro ant.'],
  ['hombro-lateral', 'Hombro lat.'], ['hombro-posterior', 'Hombro post.'],
  ['biceps', 'Bíceps'], ['triceps', 'Tríceps'], ['cuadriceps', 'Cuádriceps'],
  ['isquios', 'Isquios'], ['gluteo', 'Glúteo'], ['gemelos', 'Gemelos'], ['abdomen', 'Abdomen'],
];
export const NOMBRE_MUSCULO = Object.fromEntries(MUSCULOS);
export const IDS_MUSCULOS = MUSCULOS.map(([id]) => id);

// ── G178 · Las partes del dibujo del cuerpo ───────────────────────────────────────────────────────────────
// El dibujo tiene 23 partes; las reglas cuentan 12 músculos. El volumen se cuenta por músculo, nunca por parte: trapecio,
// lumbares, antebrazo, aductores y tibial se dibujan, pero aún no entran en las cuentas de la semana.
/** [parte, nombre, dónde se toca: 'frente' o 'espalda'] */
export const PARTES = [
  ['pecho-alto', 'Pecho alto', 'frente'], ['pecho', 'Pecho', 'frente'], ['hombro-anterior', 'Hombro de delante', 'frente'],
  ['hombro-lateral', 'Hombro de lado', 'frente'], ['biceps', 'Bíceps', 'frente'], ['antebrazo', 'Antebrazo', 'frente'],
  ['abdomen', 'Abdomen', 'frente'], ['oblicuos', 'Oblicuos', 'frente'], ['aductores', 'Aductores', 'frente'],
  ['recto-femoral', 'Recto femoral', 'frente'], ['vastos', 'Vastos', 'frente'], ['tibial', 'Tibial', 'frente'],
  ['trapecio', 'Trapecio', 'espalda'], ['hombro-posterior', 'Hombro de atrás', 'espalda'], ['espalda-alta', 'Espalda alta', 'espalda'],
  ['dorsal', 'Dorsal', 'espalda'], ['triceps', 'Tríceps', 'espalda'], ['lumbares', 'Lumbares', 'espalda'],
  ['gluteo-medio', 'Glúteo medio', 'espalda'], ['gluteo-mayor', 'Glúteo mayor', 'espalda'], ['isquios', 'Isquios', 'espalda'],
  ['gemelos', 'Gemelos', 'espalda'], ['soleo', 'Sóleo', 'espalda'],
];
export const NOMBRE_PARTE = Object.fromEntries(PARTES.map(([id, n]) => [id, n]));
/** Las partes del dibujo de cada músculo de las reglas (R9). */
export const PARTES_DE = {
  pecho: ['pecho', 'pecho-alto'], dorsal: ['dorsal', 'espalda-alta'], 'hombro-anterior': ['hombro-anterior'], 'hombro-lateral': ['hombro-lateral'],
  'hombro-posterior': ['hombro-posterior'], biceps: ['biceps'], triceps: ['triceps'], cuadriceps: ['recto-femoral', 'vastos'], isquios: ['isquios'],
  gluteo: ['gluteo-mayor', 'gluteo-medio'], gemelos: ['gemelos', 'soleo'], abdomen: ['abdomen', 'oblicuos'],
};
export const MUSCULO_DE = Object.fromEntries(Object.entries(PARTES_DE).flatMap(([m, ps]) => ps.map((p) => [p, m])));
/** De partes marcadas a la tabla de R9: 1 si alguna de sus partes es lo que más trabaja, 0,5 si solo ayuda. */
export function musculosDePartes({ principal = [], ayuda = [] } = {}) {
  const t = {};
  for (const p of ayuda) if (MUSCULO_DE[p]) t[MUSCULO_DE[p]] = 0.5;
  for (const p of principal) if (MUSCULO_DE[p]) t[MUSCULO_DE[p]] = 1;
  return t;
}
/** Qué partes se encienden con un ejercicio: lo que más trabaja (1 en la tabla de R9) y lo que ayuda (0,5). */
export function partesDe(ej) {
  if (ej.partes) return { principal: [...(ej.partes.principal ?? [])], ayuda: [...(ej.partes.ayuda ?? [])] };
  const principal = [], ayuda = [];
  for (const [m, f] of Object.entries(ej.musculos ?? {})) (f >= 1 ? principal : ayuda).push(...(PARTES_DE[m] ?? []));
  for (const [p, f] of Object.entries(ej.extra ?? {})) (f >= 1 ? principal : ayuda).push(p);
  // El press inclinado carga más la parte alta del pecho (un ensayo, en gente sin entrenar: Chaves 2020).
  if (ej.patron === 'empuje-inclinado' && principal.includes('pecho')) { principal.splice(principal.indexOf('pecho'), 1); ayuda.push('pecho'); }
  return { principal, ayuda };
}

/** Las partes que se dibujan y se cuentan, pero sin objetivo semanal: R9 no tiene estudios con los que ponérselo. */
export const PARTES_SIN_OBJETIVO = PARTES.map(([p]) => p).filter((p) => !MUSCULO_DE[p]);
/** Lo que un ejercicio da a esas partes por serie: { trapecio: 0.5 }. De su tabla (catálogo) o de las partes marcadas (los tuyos). */
export function extraDe(ej) {
  if (!ej.partes) return ej.extra ?? {};
  const t = {};
  for (const p of ej.partes.ayuda ?? []) if (!MUSCULO_DE[p]) t[p] = 0.5;
  for (const p of ej.partes.principal ?? []) if (!MUSCULO_DE[p]) t[p] = 1;
  return t;
}
