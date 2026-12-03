// Los músculos que cuenta Gofio (R9). El orden es el de «Mi semana».
export const MUSCULOS = [
  ['pecho', 'Pecho'], ['dorsal', 'Espalda'], ['hombro-anterior', 'Hombro ant.'],
  ['hombro-lateral', 'Hombro lat.'], ['hombro-posterior', 'Hombro post.'],
  ['biceps', 'Bíceps'], ['triceps', 'Tríceps'], ['cuadriceps', 'Cuádriceps'],
  ['isquios', 'Isquios'], ['gluteo', 'Glúteo'], ['gemelos', 'Gemelos'], ['abdomen', 'Abdomen'],
  // G183 (libro 1.9) · Los cinco que antes solo se dibujaban. Cuentan como los demás, con un objetivo más bajo (un mínimo de 4):
  // no hay estudios que digan cuántas series semanales necesitan, así que el número es criterio de Gofio.
  ['trapecio', 'Trapecio'], ['lumbares', 'Lumbares'], ['antebrazo', 'Antebrazo'], ['aductores', 'Aductores'], ['tibial', 'Tibial'],
];
export const NOMBRE_MUSCULO = Object.fromEntries(MUSCULOS);
export const IDS_MUSCULOS = MUSCULOS.map(([id]) => id);
export const MENORES = ['trapecio', 'lumbares', 'antebrazo', 'aductores', 'tibial'];

// ── G178 · Las partes del dibujo del cuerpo ───────────────────────────────────────────────────────────────
// El dibujo tiene 23 partes; las reglas cuentan 17 músculos. El volumen se cuenta por músculo, nunca por parte.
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
  trapecio: ['trapecio'], lumbares: ['lumbares'], antebrazo: ['antebrazo'], aductores: ['aductores'], tibial: ['tibial'],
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
  // G187 · Lo que sujeta (según el material y el lado) va aparte: se dibuja en su tono y no se mezcla con lo que ayuda.
  const sujetaCuenta = new Set(Object.keys(ej.sujetaCuenta ?? {}));
  const conSujeta = (r) => { const su = (ej.sujeta ?? []).filter((p) => !r.principal.includes(p)); if (!su.length) return r; return { principal: r.principal, ayuda: r.ayuda.filter((p) => !su.includes(p)), sujeta: su }; };
  if (ej.partes) return conSujeta({ principal: [...(ej.partes.principal ?? [])], ayuda: [...(ej.partes.ayuda ?? [])] });
  const principal = [], ayuda = [];
  for (const [m, f] of Object.entries(ej.musculos ?? {})) { if (sujetaCuenta.has(m)) continue; (f >= 1 ? principal : ayuda).push(...(PARTES_DE[m] ?? [])); }
  // El press inclinado carga más la parte alta del pecho (un ensayo, en gente sin entrenar: Chaves 2020).
  if (ej.patron === 'empuje-inclinado' && principal.includes('pecho')) { principal.splice(principal.indexOf('pecho'), 1); ayuda.push('pecho'); }
  return conSujeta({ principal, ayuda });
}

/** G188 · Las partes en una frase, con su artículo: «las lumbares», «el hombro de delante y la rodilla». */
const ARTICULO = { lumbares: 'las', aductores: 'los', isquios: 'los', gemelos: 'los', oblicuos: 'los', vastos: 'los' };
export function frasePartes(partes) {
  const t = partes.map((p) => `${ARTICULO[p] ?? 'el'} ${(NOMBRE_PARTE[p] ?? p).toLowerCase()}`);
  return t.length > 1 ? `${t.slice(0, -1).join(', ')} y ${t.at(-1)}` : t[0] ?? '';
}
