// Catálogo de ejercicios: la tabla de músculos de cada uno (R9), su patrón de movimiento (R22),
// si es multiarticular o de aislamiento (R11, R21) y el material, que decide el escalón de carga (R12).
// R9: 1 = músculo principal (serie directa); 0,5 = músculo que ayuda (serie indirecta).
// carga (máquinas, G123): 'discos' si se carga con discos a los dos lados; si no, placas. Se cambia en la libreta
// («Se carga con»), así una misma máquina vale para los dos tipos y no se duplican ejercicios.
import { musculosDePartes } from './musculos.js';

const E = (id, nombre, patron, tipo, equipo, musculos, extra = {}) =>
  ({ id, nombre, patron, tipo, equipo, musculos, ...extra });

export const EJERCICIOS = [
  // Tirón vertical
  E('dominadas-lastradas', 'Dominadas lastradas', 'tiron-vertical', 'multi', 'lastre', { dorsal: 1, biceps: 0.5 }, { lastre: true }),
  E('jalon-pecho', 'Jalón en polea', 'tiron-vertical', 'multi', 'polea', { dorsal: 1, biceps: 0.5 }),
  E('jalon-maquina', 'Jalón en máquina', 'tiron-vertical', 'multi', 'maquina', { dorsal: 1, biceps: 0.5 }),
  E('jalon-unilateral', 'Jalón a una mano', 'tiron-vertical', 'multi', 'polea', { dorsal: 1, biceps: 0.5 }, { unilateral: true }),
  // Tirón horizontal
  E('remo-maquina-pecho', 'Remo en máquina con apoyo', 'tiron-horizontal', 'multi', 'maquina', { dorsal: 1, biceps: 0.5, 'hombro-posterior': 0.5 }, { carga: 'discos' }),
  E('remo-t-apoyo', 'Remo en T con apoyo en el pecho', 'tiron-horizontal', 'multi', 'maquina', { dorsal: 1, biceps: 0.5, 'hombro-posterior': 0.5 }, { carga: 'discos' }),
  E('remo-barra', 'Remo con barra', 'tiron-horizontal', 'multi', 'barra', { dorsal: 1, biceps: 0.5, 'hombro-posterior': 0.5 }),
  E('remo-polea-sentado', 'Remo Gironda, sentado en polea baja', 'tiron-horizontal', 'multi', 'polea', { dorsal: 1, biceps: 0.5, 'hombro-posterior': 0.5 }),
  E('remo-mancuerna', 'Remo con mancuerna', 'tiron-horizontal', 'multi', 'mancuernas', { dorsal: 1, biceps: 0.5, 'hombro-posterior': 0.5 }),
  E('remo-polea-unilateral', 'Remo en polea a una mano', 'tiron-horizontal', 'multi', 'polea', { dorsal: 1, biceps: 0.5, 'hombro-posterior': 0.5 }, { unilateral: true }),
  // Empujes
  E('press-inclinado-mancuernas', 'Press inclinado con mancuernas', 'empuje-inclinado', 'multi', 'mancuernas', { pecho: 1, triceps: 0.5, 'hombro-anterior': 0.5 }),
  E('press-convergente', 'Press en máquina convergente', 'empuje-inclinado', 'multi', 'maquina', { pecho: 1, triceps: 0.5, 'hombro-anterior': 0.5 }),
  E('press-smith-inclinado', 'Press inclinado en Smith', 'empuje-inclinado', 'multi', 'smith', { pecho: 1, triceps: 0.5, 'hombro-anterior': 0.5 }),
  E('press-inclinado-barra', 'Press inclinado con barra', 'empuje-inclinado', 'multi', 'barra', { pecho: 1, triceps: 0.5, 'hombro-anterior': 0.5 }),
  E('fondos-lastrados', 'Fondos lastrados', 'empuje-horizontal', 'multi', 'lastre', { pecho: 1, triceps: 0.5, 'hombro-anterior': 0.5 }, { lastre: true }),
  E('press-plano-mancuernas', 'Press plano con mancuernas', 'empuje-horizontal', 'multi', 'mancuernas', { pecho: 1, triceps: 0.5, 'hombro-anterior': 0.5 }),
  E('press-banca', 'Press de banca', 'empuje-horizontal', 'multi', 'barra', { pecho: 1, triceps: 0.5, 'hombro-anterior': 0.5 }),
  E('press-banca-smith', 'Press de banca en Smith', 'empuje-horizontal', 'multi', 'smith', { pecho: 1, triceps: 0.5, 'hombro-anterior': 0.5 }),
  E('press-pecho-maquina', 'Press de pecho en máquina', 'empuje-horizontal', 'multi', 'maquina', { pecho: 1, triceps: 0.5, 'hombro-anterior': 0.5 }),
  E('press-militar-maquina', 'Press militar en máquina', 'empuje-vertical', 'multi', 'maquina', { 'hombro-anterior': 1, 'hombro-lateral': 0.5, triceps: 0.5 }),
  E('press-militar-mancuernas', 'Press militar con mancuernas', 'empuje-vertical', 'multi', 'mancuernas', { 'hombro-anterior': 1, 'hombro-lateral': 0.5, triceps: 0.5 }),
  E('press-militar-barra', 'Press militar con barra', 'empuje-vertical', 'multi', 'barra', { 'hombro-anterior': 1, 'hombro-lateral': 0.5, triceps: 0.5 }),
  E('press-militar-smith', 'Press militar en Smith', 'empuje-vertical', 'multi', 'smith', { 'hombro-anterior': 1, 'hombro-lateral': 0.5, triceps: 0.5 }),
  // Pierna
  E('sentadilla-hack', 'Sentadilla hack', 'sentadilla', 'multi', 'maquina', { cuadriceps: 1, gluteo: 0.5 }, { carga: 'discos' }),
  E('sentadilla-smith', 'Sentadilla en Smith', 'sentadilla', 'multi', 'smith', { cuadriceps: 1, gluteo: 0.5 }),
  E('prensa', 'Prensa', 'sentadilla', 'multi', 'maquina', { cuadriceps: 1, gluteo: 0.5 }, { carga: 'discos' }),
  E('sentadilla-bulgara', 'Sentadilla búlgara', 'sentadilla', 'multi', 'mancuernas', { cuadriceps: 1, gluteo: 0.5 }),
  E('sentadilla-barra', 'Sentadilla con barra', 'sentadilla', 'multi', 'barra', { cuadriceps: 1, gluteo: 0.5 }),
  E('zancadas-mancuernas', 'Zancadas con mancuernas', 'sentadilla', 'multi', 'mancuernas', { cuadriceps: 1, gluteo: 0.5 }),
  E('peso-muerto-rumano', 'Peso muerto rumano', 'bisagra', 'multi', 'barra', { isquios: 1, gluteo: 0.5 }),
  E('peso-muerto-rumano-mancuernas', 'Peso muerto rumano con mancuernas', 'bisagra', 'multi', 'mancuernas', { isquios: 1, gluteo: 0.5 }),
  E('peso-muerto-rumano-smith', 'Peso muerto rumano en Smith', 'bisagra', 'multi', 'smith', { isquios: 1, gluteo: 0.5 }),
  E('hiperextensiones', 'Hiperextensiones', 'bisagra', 'multi', 'lastre', { isquios: 1, gluteo: 0.5 }, { lastre: true }),
  E('curl-femoral-tumbado', 'Curl femoral tumbado', 'flexion-rodilla', 'aislamiento', 'maquina', { isquios: 1 }),
  E('curl-femoral-sentado', 'Curl femoral sentado', 'flexion-rodilla', 'aislamiento', 'maquina', { isquios: 1 }),
  E('curl-femoral-de-pie', 'Curl femoral de pie', 'flexion-rodilla', 'aislamiento', 'maquina', { isquios: 1 }, { unilateral: true }),
  E('extension-cuadriceps', 'Extensión de cuádriceps', 'extension-rodilla', 'aislamiento', 'maquina', { cuadriceps: 1 }),
  E('extension-cuadriceps-unilateral', 'Extensión de cuádriceps a una pierna', 'extension-rodilla', 'aislamiento', 'maquina', { cuadriceps: 1 }, { unilateral: true }),
  E('gemelos-prensa', 'Gemelos en prensa', 'gemelo', 'aislamiento', 'maquina', { gemelos: 1 }, { carga: 'discos' }),
  E('gemelos-de-pie', 'Gemelos de pie', 'gemelo', 'aislamiento', 'maquina', { gemelos: 1 }),
  E('gemelos-sentado', 'Gemelos sentado', 'gemelo', 'aislamiento', 'maquina', { gemelos: 1 }, { carga: 'discos' }),
  E('gemelos-smith', 'Gemelos en Smith', 'gemelo', 'aislamiento', 'smith', { gemelos: 1 }),
  // Hombro aislado
  E('laterales-polea', 'Elevación lateral en polea', 'elevacion-lateral', 'aislamiento', 'polea', { 'hombro-lateral': 1 }, { unilateral: true }),
  E('laterales-mancuernas', 'Elevaciones laterales', 'elevacion-lateral', 'aislamiento', 'mancuernas', { 'hombro-lateral': 1 }),
  E('laterales-maquina', 'Elevación lateral en máquina', 'elevacion-lateral', 'aislamiento', 'maquina', { 'hombro-lateral': 1 }),
  E('pajaros-mancuernas', 'Pájaros con mancuernas', 'hombro-posterior', 'aislamiento', 'mancuernas', { 'hombro-posterior': 1 }),
  E('peck-deck-inverso', 'Peck-deck inverso', 'hombro-posterior', 'aislamiento', 'maquina', { 'hombro-posterior': 1 }),
  E('pajaros-polea', 'Pájaros en polea', 'hombro-posterior', 'aislamiento', 'polea', { 'hombro-posterior': 1 }),
  E('face-pull', 'Face pull', 'hombro-posterior', 'aislamiento', 'polea', { 'hombro-posterior': 1 }),
  // Pecho y dorsal aislados
  E('cruces-polea-baja', 'Cruces en polea baja', 'aperturas', 'aislamiento', 'polea', { pecho: 1 }),
  E('aperturas-maquina', 'Aperturas en máquina', 'aperturas', 'aislamiento', 'maquina', { pecho: 1 }),
  E('cruces-polea-alta', 'Cruces en polea alta', 'aperturas', 'aislamiento', 'polea', { pecho: 1 }),
  E('aperturas-mancuernas', 'Aperturas con mancuernas', 'aperturas', 'aislamiento', 'mancuernas', { pecho: 1 }),
  E('pullover-polea', 'Pullover en polea alta', 'pullover', 'aislamiento', 'polea', { dorsal: 1 }),
  E('jalon-brazos-rectos', 'Jalón con brazos rectos', 'pullover', 'aislamiento', 'polea', { dorsal: 1 }),
  E('pullover-mancuerna', 'Pullover con mancuerna', 'pullover', 'aislamiento', 'mancuernas', { dorsal: 1 }),
  E('pullover-maquina', 'Pullover en máquina', 'pullover', 'aislamiento', 'maquina', { dorsal: 1 }),
  // Brazos
  E('curl-alterno', 'Curl alterno con mancuernas', 'curl', 'aislamiento', 'mancuernas', { biceps: 1 }),
  E('curl-predicador', 'Curl predicador', 'curl', 'aislamiento', 'maquina', { biceps: 1 }),
  E('curl-declinado', 'Curl declinado', 'curl', 'aislamiento', 'mancuernas', { biceps: 1 }),
  E('curl-polea', 'Curl en polea', 'curl', 'aislamiento', 'polea', { biceps: 1 }),
  E('curl-barra', 'Curl con barra', 'curl', 'aislamiento', 'barra', { biceps: 1 }, { barra: 'z' }),
  E('curl-martillo', 'Curl martillo', 'curl', 'aislamiento', 'mancuernas', { biceps: 1 }),
  E('curl-maquina', 'Curl en máquina', 'curl', 'aislamiento', 'maquina', { biceps: 1 }),
  E('extension-triceps-cuerda', 'Extensión de tríceps en polea', 'extension-triceps', 'aislamiento', 'polea', { triceps: 1 }),
  E('press-frances', 'Press francés', 'extension-triceps', 'aislamiento', 'barra', { triceps: 1 }, { barra: 'z' }),
  E('press-frances-polea', 'Press francés en polea', 'extension-triceps', 'aislamiento', 'polea', { triceps: 1 }),
  E('extension-triceps-sobre-cabeza', 'Extensión de tríceps sobre la cabeza', 'extension-triceps', 'aislamiento', 'polea', { triceps: 1 }),
  // Abdomen
  E('crunch-polea', 'Crunch en polea', 'flexion-tronco', 'aislamiento', 'polea', { abdomen: 1 }),
  E('crunch-maquina', 'Crunch en máquina', 'flexion-tronco', 'aislamiento', 'maquina', { abdomen: 1 }),
  E('elevaciones-piernas', 'Elevaciones de piernas colgado', 'flexion-tronco', 'aislamiento', 'lastre', { abdomen: 1 }),
  // G183 · Trabajo directo de los cinco músculos pequeños, para que su objetivo se pueda cumplir.
  E('encogimientos-mancuernas', 'Encogimientos con mancuernas', 'encogimiento', 'aislamiento', 'mancuernas', { trapecio: 1 }),
  E('encogimientos-barra', 'Encogimientos con barra', 'encogimiento', 'aislamiento', 'barra', { trapecio: 1 }),
  E('encogimientos-maquina', 'Encogimientos en máquina', 'encogimiento', 'aislamiento', 'maquina', { trapecio: 1 }),
  E('curl-muneca-mancuernas', 'Curl de muñeca con mancuernas', 'flexion-muneca', 'aislamiento', 'mancuernas', { antebrazo: 1 }),
  E('curl-muneca-barra', 'Curl de muñeca con barra', 'flexion-muneca', 'aislamiento', 'barra', { antebrazo: 1 }),
  E('aductores-maquina', 'Aductores en máquina', 'aduccion', 'aislamiento', 'maquina', { aductores: 1 }),
  E('aductores-polea', 'Aductores en polea', 'aduccion', 'aislamiento', 'polea', { aductores: 1 }, { unilateral: true }),
  E('extension-lumbar-maquina', 'Extensión lumbar en máquina', 'extension-lumbar', 'aislamiento', 'maquina', { lumbares: 1 }),
  E('extension-lumbar-banco', 'Extensión lumbar en banco', 'extension-lumbar', 'aislamiento', 'lastre', { lumbares: 1, gluteo: 0.5 }, { lastre: true }),
  E('tibial-maquina', 'Tibial en máquina', 'flexion-tobillo', 'aislamiento', 'maquina', { tibial: 1 }),
  E('tibial-polea', 'Tibial en polea', 'flexion-tobillo', 'aislamiento', 'polea', { tibial: 1 }),
];

// G183 (R9, libro 1.9) · Lo que también trabaja un ejercicio en los cinco músculos pequeños. Aductores en la sentadilla:
// Kubo y cols. 2019 (crecen con la sentadilla profunda). Trapecio en los remos, lumbares en la bisagra y antebrazo en el curl
// martillo: por lo que hace cada músculo en el movimiento, sin ensayo de crecimiento (criterio de Gofio).
const MENOR_PATRON = { sentadilla: { aductores: 0.5 }, 'tiron-horizontal': { trapecio: 0.5 }, bisagra: { lumbares: 0.5 } };
const MENOR_ID = { 'face-pull': { trapecio: 0.5 }, 'curl-martillo': { antebrazo: 0.5 } };
for (const e of EJERCICIOS) { const x = MENOR_ID[e.id] ?? MENOR_PATRON[e.patron]; if (x) e.musculos = { ...e.musculos, ...x }; }
export const CATALOGO = Object.fromEntries(EJERCICIOS.map((e) => [e.id, e]));

/** Ejercicio por id; lanza un error claro si no existe (evita contar series en silencio a nadie). */
export function ejercicio(id, catalogo = CATALOGO) {
  const e = catalogo[id] ?? catalogo[UNIDOS[id]?.a];
  if (!e) throw new Error(`Ejercicio desconocido: ${id}`);
  return e;
}

// G137, G139 (tablero 23) · El material a la vista. El nombre dice el movimiento; el material va delante, en un icono,
// y debajo en pequeño. Así «Press inclinado» con mancuernas, en Smith o en máquina no se confunden por el final del nombre.
const MATERIAL = { mancuernas: 'Mancuernas', maquina: 'Máquina', barra: 'Barra', polea: 'Polea', smith: 'Smith', lastre: 'Lastre' };
const CORTO = {
  'encogimientos-mancuernas': 'Encogimientos', 'encogimientos-barra': 'Encogimientos', 'encogimientos-maquina': 'Encogimientos', 'curl-muneca-mancuernas': 'Curl de muñeca',
  'curl-muneca-barra': 'Curl de muñeca', 'extension-lumbar-maquina': 'Extensión lumbar', 'extension-lumbar-banco': 'Extensión lumbar', 'aductores-maquina': 'Aductores', 'aductores-polea': 'Aductores', 'tibial-maquina': 'Tibial', 'tibial-polea': 'Tibial',
  'remo-maquina-pecho': 'Remo con apoyo', 'remo-t-apoyo': 'Remo en T', 'remo-barra': 'Remo', 'remo-polea-sentado': 'Remo Gironda', 'remo-mancuerna': 'Remo',
  'press-inclinado-mancuernas': 'Press inclinado', 'press-convergente': 'Press convergente', 'press-smith-inclinado': 'Press inclinado',
  'press-plano-mancuernas': 'Press plano', 'press-militar-maquina': 'Press militar', 'press-militar-mancuernas': 'Press militar',
  'sentadilla-smith': 'Sentadilla', 'peso-muerto-rumano-mancuernas': 'Peso muerto rumano', 'laterales-polea': 'Elevación lateral', 'laterales-mancuernas': 'Elevación lateral',
  'pajaros-mancuernas': 'Pájaros', 'cruces-polea-baja': 'Cruces bajas', 'aperturas-maquina': 'Aperturas', 'pullover-polea': 'Pullover', 'pullover-mancuerna': 'Pullover',
  'curl-alterno': 'Curl alterno', 'curl-polea': 'Curl', 'press-frances-polea': 'Press francés', 'crunch-polea': 'Crunch', 'crunch-maquina': 'Crunch',
  'press-inclinado-barra': 'Press inclinado', 'press-banca-smith': 'Press de banca', 'press-pecho-maquina': 'Press de pecho', 'press-militar-barra': 'Press militar', 'press-militar-smith': 'Press militar',
  'jalon-pecho': 'Jalón', 'jalon-maquina': 'Jalón', 'jalon-unilateral': 'Jalón a una mano', 'remo-polea-unilateral': 'Remo a una mano',
  'sentadilla-barra': 'Sentadilla', 'zancadas-mancuernas': 'Zancadas', 'peso-muerto-rumano-smith': 'Peso muerto rumano', 'gemelos-smith': 'Gemelos de pie', 'laterales-maquina': 'Elevación lateral',
  'pajaros-polea': 'Pájaros', 'pullover-maquina': 'Pullover', 'cruces-polea-alta': 'Cruces altas', 'aperturas-mancuernas': 'Aperturas', 'curl-barra': 'Curl', 'curl-maquina': 'Curl',
  'extension-triceps-sobre-cabeza': 'Tríceps sobre la cabeza',
  'dominadas-lastradas': 'Dominadas', 'fondos-lastrados': 'Fondos', 'extension-triceps-cuerda': 'Extensión de tríceps', 'extension-cuadriceps-unilateral': 'Extensión a una pierna',
};
export const nombreCorto = (ej) => CORTO[ej.id] ?? ej.nombre;
export const materialDe = (ej) => MATERIAL[ej.equipo] ?? '';

// ── G182 · Los que eran el mismo ejercicio con el agarre en el nombre ─────────────────────────────────────
// «Jalón estrecho neutro» es un jalón en polea con agarre neutro y manos juntas; «Dominadas supinas», unas dominadas con
// agarre supino; «Tríceps con barra», la extensión de tríceps en polea con otro mango. Se unen con su ejercicio de verdad y
// lo que decía el nombre pasa a ser la etiqueta de esas series. En el móvil no se reescribe nada: se traduce al cargar.
export const UNIDOS = {
  'jalon-estrecho-neutro': { a: 'jalon-pecho', como: { agarre: 'Neutro', manos: 'Juntas' } },
  'dominadas-supinas-lastradas': { a: 'dominadas-lastradas', como: { agarre: 'Supino' } },
  'extension-triceps-barra': { a: 'extension-triceps-cuerda', como: { mango: 'Barra' } },
};
export const idDeAhora = (id) => UNIDOS[id]?.a ?? id;
/**
 * Traduce lo guardado (series, sesiones, notas, ajustes) a los ejercicios de ahora. No toca lo que no cambia y se puede
 * pasar las veces que haga falta. Las series del ejercicio viejo conservan cómo se hacían (`como`), y el hueco de la
 * rutina que lo llevaba, también (`como` del hueco: vale mientras tú no elijas otra cosa).
 */
export function ponerAlDia(datos) {
  const frase = (v) => comoTexto(CATALOGO[v.a], v.como);
  const hueco = (h) => { const v = UNIDOS[h?.ej]; if (v) { h.ej = v.a; h.como = { ...v.como, ...(h.como ?? {}) }; } if (h && UNIDOS[h.original]) h.original = UNIDOS[h.original].a; if (h && h.original === h.ej) delete h.original; return h; };
  const claves = (o) => { if (!o) return o; for (const [k, v] of Object.entries(UNIDOS)) if (k in o) { if (!(v.a in o)) o[v.a] = o[k]; delete o[k]; } return o; };
  const lista = (xs) => (Array.isArray(xs) ? [...new Set(xs.map(idDeAhora))] : xs);
  // Las series antiguas del ejercicio al que se unen llevan, sin estar escrito, lo de siempre (el jalón al pecho era prono y
  // ancho): se les pone, para que el peso de un agarre no se mezcle con el de otro.
  const destinos = new Set(Object.values(UNIDOS).map((v) => v.a));
  for (const s of datos.series ?? []) {
    const v = UNIDOS[s.ejercicioId];
    if (v) { s.ejercicioId = v.a; s.como = s.como ?? frase(v); } else if (destinos.has(s.ejercicioId) && s.como == null) { const t = comoTexto(CATALOGO[s.ejercicioId]); if (t) s.como = t; }
  }
  for (const s of datos.sesiones ?? []) (s.plan ?? []).forEach(hueco);
  if (datos.notas) for (const [k, v] of Object.entries(UNIDOS)) if (datos.notas[k]) { if (!datos.notas[v.a]) datos.notas[v.a] = { ...datos.notas[k], ejercicioId: v.a }; delete datos.notas[k]; }
  const a = datos.ajustes ?? {};
  for (const d of a.plantilla?.dias ?? []) (d.ejercicios ?? []).forEach(hueco);
  for (const k of ['cargasIniciales', 'cargas', 'comoLoHago', 'esfuerzoPor']) claves(a[k]);
  for (const r of Object.values(a.retoquesHoy?.por ?? {})) {
    if (r.cambios) r.cambios = Object.fromEntries(Object.entries(r.cambios).map(([k, v]) => [idDeAhora(k), idDeAhora(v)]).filter(([k, v]) => k !== v));
    for (const k of ['quitados', 'extras', 'orden']) if (r[k]) r[k] = lista(r[k]);
  }
  return datos;
}

// ── G178 · El mismo movimiento, cómo lo haces ─────────────────────────────────────────────────────────────
// Un ejercicio = un movimiento con nombre limpio + cómo lo haces. Lo que cambia el peso (el material, hacerlo a una mano, la
// máquina) es otro ejercicio del catálogo con su propio historial: son «hermanos». Lo demás (agarre, manos, pies, banco) es
// una etiqueta que se guarda con la serie: no hay pruebas de que cambie qué músculo crece, así que las cuentas no cambian
// (investigacion/ejercicios-y-esfuerzo-2026-12-01.md).

// La máquina de un movimiento suele tener otro nombre: va con su familia para que salga entre los materiales.
const FAMILIA = { 'press-convergente': 'Press inclinado', 'press-plano-mancuernas': 'Press de banca', 'press-pecho-maquina': 'Press de banca', 'peck-deck-inverso': 'Pájaros' };
export const familia = (ej) => FAMILIA[ej.id] ?? nombreCorto(ej);
/** Los hermanos de un ejercicio: mismo movimiento y misma familia, con otro material. Él incluido, en el orden del catálogo. */
export function hermanos(id, lista = EJERCICIOS, catalogo = CATALOGO) {
  const e = ejercicio(id, catalogo);
  if (e.propio) return [e];
  return lista.filter((x) => !x.propio && x.patron === e.patron && familia(x) === familia(e));
}
// El mismo ejercicio a una mano (o a una pierna): otro historial, porque el peso no es el mismo.
const UNA = { 'remo-polea-sentado': 'remo-polea-unilateral', 'jalon-pecho': 'jalon-unilateral', 'extension-cuadriceps': 'extension-cuadriceps-unilateral' };
const DOS = Object.fromEntries(Object.entries(UNA).map(([a, b]) => [b, a]));
/** Si el ejercicio tiene pareja a una mano: { id, activo (este ya es el de una mano), titulo }. Si no, null. */
export function aUnaMano(id) {
  const otro = UNA[id] ?? DOS[id];
  return otro ? { id: otro, activo: !!DOS[id], titulo: id.startsWith('extension-cuadriceps') ? 'A una pierna' : 'A una mano' } : null;
}
const AGARRE = ['Prono', 'Supino', 'Neutro'], MANOS = ['Juntas', 'A los hombros', 'Abiertas'];
/** Las etiquetas que se pueden elegir en un ejercicio: [[clave, título, opciones, la de siempre], ...]. */
export function opcionesDe(ej) {
  const o = [];
  if (ej.patron === 'tiron-vertical' || ej.patron === 'tiron-horizontal') { o.push(ej.equipo === 'barra' ? ['agarre', 'Agarre', ['Prono', 'Supino'], 'Prono'] : ['agarre', 'Agarre', AGARRE, ej.patron === 'tiron-vertical' && !ej.unilateral ? 'Prono' : 'Neutro']); if (!ej.unilateral && ej.equipo !== 'mancuernas') o.push(['manos', 'Manos', MANOS, 'A los hombros']); }
  if (ej.id === 'extension-triceps-cuerda') o.push(['mango', 'Mango', ['Cuerda', 'Barra'], 'Cuerda']);
  if (ej.patron?.startsWith('empuje')) {
    if (ej.equipo === 'barra' || ej.equipo === 'smith') o.push(['manos', 'Manos', MANOS, 'A los hombros']);
    if (ej.equipo === 'mancuernas') o.push(['agarre', 'Agarre', ['Prono', 'Neutro'], 'Prono']);
    if (ej.patron === 'empuje-inclinado' && ej.equipo !== 'maquina') o.push(['banco', 'Banco', ['A 30°', 'A 45°'], 'A 30°']);
  }
  if (ej.patron === 'sentadilla' && (ej.equipo === 'maquina' || ej.equipo === 'smith' || ej.equipo === 'barra')) { o.push(['pies', 'Pies', ['Altos', 'Medios', 'Bajos'], ej.id === 'prensa' ? 'Bajos' : 'Medios']); o.push(['apertura', 'Separación', ['Juntos', 'A la cadera', 'Abiertos'], 'A la cadera']); }
  if (ej.patron === 'curl' && ej.equipo !== 'maquina') o.push(['agarre', 'Agarre', ej.equipo === 'barra' ? ['Supino', 'Prono'] : ['Supino', 'Neutro', 'Prono'], ej.id === 'curl-martillo' ? 'Neutro' : 'Supino']);
  return o;
}
const FRASE = { mango: (v) => `con ${v.toLowerCase()}`, agarre: (v) => `agarre ${v.toLowerCase()}`, manos: (v) => `manos ${v.toLowerCase()}`, banco: (v) => `banco ${v.toLowerCase()}`, pies: (v) => `pies ${v.toLowerCase()}`, apertura: (v) => (v === 'A la cadera' ? '' : `pies ${v.toLowerCase()}`) };
/** Cómo lo haces, con lo elegido (o lo de siempre): { agarre: 'Neutro', … }. */
export function comoDe(ej, elegido = {}) { return Object.fromEntries(opcionesDe(ej).map(([k, , ops, def]) => [k, ops.includes(elegido?.[k]) ? elegido[k] : def])); }
/** En una frase corta para debajo del nombre: «agarre neutro, manos juntas». Vacío si el ejercicio no tiene etiquetas. */
export function comoTexto(ej, elegido = {}) { return Object.entries(comoDe(ej, elegido)).map(([k, v]) => FRASE[k](v)).filter(Boolean).join(', '); }

// ── G178 · Tu ejercicio ───────────────────────────────────────────────────────────────────────────────────
/**
 * Un ejercicio creado por ti: nombre, material, a cuál se parece (de ahí salen el movimiento y si es multiarticular o de
 * aislamiento) y sus músculos (R9: 1 lo que más trabaja, 0,5 lo que ayuda). Devuelve el ejercicio o lanza si falta algo.
 */
export function ejercicioPropio({ id, nombre, equipo, parecidoA, principal = [], ayuda = [], partes = null }, catalogo = CATALOGO) {
  const base = ejercicio(parecidoA, catalogo);
  const n = String(nombre ?? '').trim().slice(0, 40);
  if (!n) throw new Error('Falta el nombre');
  if (!MATERIAL[equipo]) throw new Error('Falta el material');
  // Con el cuerpo se marcan partes (lo que se dibuja); las cuentas de R9 salen de ahí. Sin partes, vienen los músculos tal cual.
  if (partes ? !partes.principal?.length : !principal.length) throw new Error('Falta lo que más trabaja');
  const musculos = partes ? musculosDePartes(partes)
    : { ...Object.fromEntries(ayuda.filter((m) => !principal.includes(m)).map((m) => [m, 0.5])), ...Object.fromEntries(principal.map((m) => [m, 1])) };
  return { id, nombre: n, patron: base.patron, tipo: base.tipo, equipo, musculos, propio: true, parecidoA: base.propio ? base.parecidoA : base.id,
    ...(partes ? { partes: { principal: [...partes.principal], ayuda: (partes.ayuda ?? []).filter((x) => !partes.principal.includes(x)) } } : {}),
    ...(equipo === 'lastre' ? { lastre: true } : {}) };
}
/**
 * G183 · ¿Esta serie se hizo así («agarre neutro, manos juntas»)? El peso que se propone mira la última vez que se hizo de la
 * misma forma. Una serie antigua sin etiqueta vale para cualquiera (no se sabe cómo se hizo), y sin etiqueta que buscar, todas.
 */
export const hechoAsi = (como) => (serie) => como == null || como === '' || serie.como == null || serie.como === como;
/** Mete (o cambia) un ejercicio propio en el catálogo, para que salga en «Cambiar», «Otra maña» y «Añadir ejercicio». */
export function registrarEjercicio(e) {
  const k = EJERCICIOS.findIndex((x) => x.id === e.id);
  // Uno borrado sale de las listas (tolva, Cambiar, Otra maña), pero se queda en el catálogo: su historial sigue leyéndose.
  if (e.oculto) { if (k >= 0) EJERCICIOS.splice(k, 1); } else if (k >= 0) EJERCICIOS[k] = e; else EJERCICIOS.push(e);
  CATALOGO[e.id] = e;
  return e;
}
export const MATERIALES = Object.entries(MATERIAL);
