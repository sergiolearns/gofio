// Catálogo de ejercicios: la tabla de músculos de cada uno (R9), su patrón de movimiento (R22),
// si es multiarticular o de aislamiento (R11, R21) y el material, que decide el escalón de carga (R12).
// R9: 1 = músculo principal (serie directa); 0,5 = músculo que ayuda (serie indirecta).
// carga (máquinas, G123): 'discos' si se carga con discos a los dos lados; si no, placas. Se cambia en la libreta
// («Se carga con»), así una misma máquina vale para los dos tipos y no se duplican ejercicios.
import { musculosDePartes, NOMBRE_MUSCULO } from './musculos.js';

// G222 · Con el cuerpo (equipo «lastre»), siempre se apunta como lastre: kilos extra, 0 sin lastre (antes las
// elevaciones de piernas colgado pedían «kilos en total»).
const E = (id, nombre, patron, tipo, equipo, musculos, extra = {}) =>
  ({ id, nombre, patron, tipo, equipo, musculos, ...(equipo === 'lastre' ? { lastre: true } : {}), ...extra });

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
  E('remo-mancuerna', 'Remo con mancuerna a una mano', 'tiron-horizontal', 'multi', 'mancuernas', { dorsal: 1, biceps: 0.5, 'hombro-posterior': 0.5 }, { unilateral: true, unaMancuerna: true }),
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
  E('press-militar-mancuernas', 'Press militar con mancuernas', 'empuje-vertical', 'multi', 'mancuernas', { 'hombro-anterior': 1, 'hombro-lateral': 0.5, triceps: 0.5 }, { postura: 'sentado' }),
  E('press-militar-barra', 'Press militar con barra', 'empuje-vertical', 'multi', 'barra', { 'hombro-anterior': 1, 'hombro-lateral': 0.5, triceps: 0.5 }, { postura: 'de pie' }),
  E('press-militar-smith', 'Press militar en Smith', 'empuje-vertical', 'multi', 'smith', { 'hombro-anterior': 1, 'hombro-lateral': 0.5, triceps: 0.5 }),
  // Pierna
  E('sentadilla-hack', 'Sentadilla hack', 'sentadilla', 'multi', 'maquina', { cuadriceps: 1, gluteo: 0.5 }, { carga: 'discos' }),
  E('sentadilla-smith', 'Sentadilla en Smith', 'sentadilla', 'multi', 'smith', { cuadriceps: 1, gluteo: 0.5 }),
  E('prensa', 'Prensa', 'sentadilla', 'multi', 'maquina', { cuadriceps: 1, gluteo: 0.5 }, { carga: 'discos' }),
  E('sentadilla-bulgara', 'Sentadilla búlgara', 'sentadilla', 'multi', 'mancuernas', { cuadriceps: 1, gluteo: 0.5 }, { unilateral: true }),
  E('sentadilla-barra', 'Sentadilla con barra', 'sentadilla', 'multi', 'barra', { cuadriceps: 1, gluteo: 0.5 }),
  E('zancadas-mancuernas', 'Zancadas con mancuernas', 'sentadilla', 'multi', 'mancuernas', { cuadriceps: 1, gluteo: 0.5 }, { unilateral: true }),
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
  E('pullover-mancuerna', 'Pullover con mancuerna', 'pullover', 'aislamiento', 'mancuernas', { dorsal: 1 }, { unaMancuerna: true }),
  E('pullover-maquina', 'Pullover en máquina', 'pullover', 'aislamiento', 'maquina', { dorsal: 1 }),
  // Brazos
  E('curl-alterno', 'Curl alterno con mancuernas', 'curl', 'aislamiento', 'mancuernas', { biceps: 1 }, { alterno: true }),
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

// ── G187 · Las variantes: el movimiento y cómo lo haces (R22 v1.10) ───────────────────────────────────────
// Un movimiento (press de banca, remo…) se hace con un material, a dos manos, a una o alterno y, en el press militar libre,
// sentado o de pie. Cada combinación es un ejercicio con su historial (Haugen 2023: la fuerza es específica del material).
// Solo existen las que tienen sentido: el press de banca no lleva «a una». Las que faltaban se crean aquí desde su base.
const VARIANTE = (base, id, nombre, extra) => {
  const b = EJERCICIOS.find((e) => e.id === base);
  const { unilateral, alterno, postura, ...resto } = b;
  return { ...resto, id, nombre, ...extra };
};
const NUEVAS = [
  ['remo-barra', 'remo-mancuernas', 'Remo con mancuernas', { equipo: 'mancuernas' }],
  ['remo-barra', 'remo-smith', 'Remo en Smith', { equipo: 'smith' }],
  ['laterales-mancuernas', 'laterales-mancuerna-una', 'Elevación lateral a una mano', { unilateral: true, unaMancuerna: true }],
  ['curl-alterno', 'curl-mancuernas', 'Curl con mancuernas', {}],
  ['curl-polea', 'curl-polea-una', 'Curl en polea a una mano', { unilateral: true }],
  ['extension-triceps-cuerda', 'extension-triceps-una', 'Extensión de tríceps a una mano', { unilateral: true }],
  ['prensa', 'prensa-una', 'Prensa a una pierna', { unilateral: true }],
  ['gemelos-de-pie', 'gemelos-de-pie-una', 'Gemelos de pie a una pierna', { unilateral: true }],
  ['curl-femoral-tumbado', 'curl-femoral-tumbado-una', 'Curl femoral tumbado a una pierna', { unilateral: true }],
  ['curl-femoral-sentado', 'curl-femoral-sentado-una', 'Curl femoral sentado a una pierna', { unilateral: true }],
  ['press-militar-mancuernas', 'press-militar-mancuernas-de-pie', 'Press militar con mancuernas, de pie', { postura: 'de pie' }],
  ['press-militar-barra', 'press-militar-barra-sentado', 'Press militar con barra, sentado', { postura: 'sentado' }],
];
for (const [base, id, nombre, extra] of NUEVAS) EJERCICIOS.splice(EJERCICIOS.findIndex((e) => e.id === base) + 1, 0, VARIANTE(base, id, nombre, extra));

/** El lado de una variante: 'dos', 'una' o 'alterno'. */
export const ladoDe = (ej) => (ej.alterno ? 'alterno' : ej.unilateral ? 'una' : 'dos');
const PIERNA = new Set(['sentadilla', 'bisagra', 'flexion-rodilla', 'extension-rodilla', 'gemelo', 'aduccion', 'flexion-tobillo']);
/** «a una mano» o «a una pierna», «alterno»; nada si es a dos. */
export const ladoTexto = (ej) => (ej.alterno ? 'alterno' : ej.unilateral ? (PIERNA.has(ej.patron) ? 'a una pierna' : 'a una mano') : '');
export const LADOS = { dos: 'A dos', una: 'A una', alterno: 'Alterno' };
/**
 * G258 · «Para variar»: qué cambia de un ejercicio a otro, en minúsculas («extensión de cuádriceps a una pierna en vez de con
 * las dos»). Si cambia el material, se dice el material; si no, el lado y la postura, que es lo que de verdad cambia (antes
 * salía «con máquina en vez de con máquina»).
 */
export const enVezDePartes = (a, b) => {
  const min = (t) => t.charAt(0).toLowerCase() + t.slice(1);   // «remo en T», «Smith»: solo la primera letra
  const na = min(CORTO[a.id] ?? a.nombre), nb = min(CORTO[b.id] ?? b.nombre);
  if (na !== nb) return { hoy: na, antes: nb };
  const ma = materialDe(a), mb = materialDe(b), mat = (m) => (m === 'Smith' ? m : min(m));
  if (ma && mb && ma !== mb) return { hoy: `${na} con ${mat(ma)}`, antes: `con ${mat(mb)}` };
  const ambos = (x, otro) => { const l = ladoTexto(otro); return l === 'alterno' ? 'a la vez' : l === 'a una pierna' ? 'con las dos piernas' : l === 'a una mano' ? 'con las dos manos' : ''; };
  const rasgos = (x, otro) => [ladoTexto(x) || (ladoTexto(x) !== ladoTexto(otro) ? ambos(x, otro) : ''), x.postura !== otro.postura ? (x.postura ?? '') : ''].filter(Boolean).join(', ');
  const ra = rasgos(a, b), rb = rasgos(b, a);
  if (ra && rb) return { hoy: `${na} ${ra}`, antes: rb };
  return { hoy: `${na} (${min(varianteDe(a))})`, antes: min(varianteDe(b)) };
};
export const enVezDe = (a, b) => { const p = enVezDePartes(a, b); return `${p.hoy} en vez de ${p.antes}`; };

/**
 * G187 · Lo que sujeta (R9 v1.10, 🟠 práctica habitual + activación medida; sin estudios de crecimiento). Según el material,
 * el lado y la postura, algunos músculos pequeños trabajan para sujetar: suman 0,5 si el ejercicio no los tenía ya. Otros
 * solo se dibujan. Activación: Saeterbakken 2011 (bíceps en el press con mancuernas), Saeterbakken y Fimland 2012-2013 (de pie,
 * abdomen y lumbares), Fenwick 2009 (remo de pie, lumbares), McCurdy 2010 (a una pierna, glúteo medio).
 * Devuelve { cuenta: { músculo: 0.5 }, partes: [partes del dibujo en el tono de «sujeta»] }.
 */
export function estabilizadores(e) {
  const libre = e.equipo === 'barra' || e.equipo === 'mancuernas', una = !!e.unilateral;
  const cuenta = {}, partes = new Set();
  const suma = (m, parte) => { cuenta[m] = 0.5; partes.add(parte); };
  // Lumbares: de pie o inclinado con la carga en las manos o la espalda, sin apoyo (remo libre a dos manos, sentadilla con barra, press militar de pie).
  if (libre && !una && (e.patron === 'tiron-horizontal' || e.patron === 'sentadilla' || (e.patron === 'empuje-vertical' && e.postura === 'de pie'))) suma('lumbares', 'lumbares');
  // Abdomen: de pie con la carga por encima de la cabeza.
  if (libre && e.patron === 'empuje-vertical' && e.postura === 'de pie') suma('abdomen', 'abdomen');
  // Antebrazo: la mano sostiene una barra o mancuernas pesadas (remos, bisagra, encogimientos) o el cuerpo colgado con lastre.
  if ((libre && ['tiron-horizontal', 'bisagra', 'encogimiento'].includes(e.patron)) || (e.lastre && e.patron === 'tiron-vertical')) suma('antebrazo', 'antebrazo');
  // Glúteo, por el medio: a una pierna y de pie.
  if (una && ((e.patron === 'sentadilla' && e.equipo !== 'maquina') || e.id === 'curl-femoral-de-pie')) suma('gluteo', 'gluteo-medio');
  // Solo en el dibujo: el bíceps sujeta las mancuernas en los press; los oblicuos, a una mano de pie.
  if (e.equipo === 'mancuernas' && e.patron?.startsWith('empuje')) partes.add('biceps');
  if (una && !PIERNA.has(e.patron) && (e.equipo === 'polea' || e.equipo === 'mancuernas') && e.patron !== 'curl' && e.patron !== 'extension-triceps') partes.add('oblicuos');
  return { cuenta, partes: [...partes] };
}
/** Aplica lo que sujeta a un ejercicio: lo que no tenía suma 0,5; lo que ya tenía se queda como estaba. */
export function conSujeta(e) {
  const { cuenta, partes } = estabilizadores(e);
  const suma = Object.fromEntries(Object.entries(cuenta).filter(([m]) => !(m in e.musculos)));
  e.musculos = { ...e.musculos, ...suma };
  e.sujetaCuenta = suma; e.sujeta = partes;
  return e;
}
for (const e of EJERCICIOS) conSujeta(e);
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
  'peck-deck-inverso': 'Pájaros',   // G265
  'encogimientos-mancuernas': 'Encogimientos', 'encogimientos-barra': 'Encogimientos', 'encogimientos-maquina': 'Encogimientos', 'curl-muneca-mancuernas': 'Curl de muñeca',
  'curl-muneca-barra': 'Curl de muñeca', 'extension-lumbar-maquina': 'Extensión lumbar', 'extension-lumbar-banco': 'Extensión lumbar', 'aductores-maquina': 'Aductores', 'aductores-polea': 'Aductores', 'tibial-maquina': 'Tibial', 'tibial-polea': 'Tibial',
  'remo-maquina-pecho': 'Remo', 'remo-t-apoyo': 'Remo en T', 'remo-barra': 'Remo', 'remo-polea-sentado': 'Remo', 'remo-mancuerna': 'Remo',
  'press-inclinado-mancuernas': 'Press inclinado', 'press-convergente': 'Press inclinado', 'press-smith-inclinado': 'Press inclinado',
  'press-plano-mancuernas': 'Press de banca', 'press-militar-maquina': 'Press militar', 'press-militar-mancuernas': 'Press militar',
  'sentadilla-smith': 'Sentadilla', 'peso-muerto-rumano-mancuernas': 'Peso muerto rumano', 'laterales-polea': 'Elevación lateral', 'laterales-mancuernas': 'Elevación lateral',
  'pajaros-mancuernas': 'Pájaros', 'cruces-polea-baja': 'Cruces bajas', 'aperturas-maquina': 'Aperturas', 'pullover-polea': 'Pullover', 'pullover-mancuerna': 'Pullover',
  'curl-alterno': 'Curl', 'curl-polea': 'Curl', 'press-frances-polea': 'Press francés', 'crunch-polea': 'Crunch', 'crunch-maquina': 'Crunch',
  'press-inclinado-barra': 'Press inclinado', 'press-banca-smith': 'Press de banca', 'press-pecho-maquina': 'Press de banca', 'press-militar-barra': 'Press militar', 'press-militar-smith': 'Press militar',
  'jalon-pecho': 'Jalón', 'jalon-maquina': 'Jalón', 'jalon-unilateral': 'Jalón', 'remo-polea-unilateral': 'Remo', 'remo-mancuernas': 'Remo', 'remo-smith': 'Remo',
  'laterales-mancuerna-una': 'Elevación lateral', 'curl-mancuernas': 'Curl', 'curl-polea-una': 'Curl', 'extension-triceps-una': 'Extensión de tríceps', 'prensa-una': 'Prensa',
  'gemelos-de-pie-una': 'Gemelos de pie', 'curl-femoral-tumbado-una': 'Curl femoral tumbado', 'curl-femoral-sentado-una': 'Curl femoral sentado',
  'press-militar-mancuernas-de-pie': 'Press militar', 'press-militar-barra-sentado': 'Press militar',
  'sentadilla-barra': 'Sentadilla', 'zancadas-mancuernas': 'Zancadas', 'peso-muerto-rumano-smith': 'Peso muerto rumano', 'gemelos-smith': 'Gemelos de pie', 'laterales-maquina': 'Elevación lateral',
  'pajaros-polea': 'Pájaros', 'pullover-maquina': 'Pullover', 'cruces-polea-alta': 'Cruces altas', 'aperturas-mancuernas': 'Aperturas', 'curl-barra': 'Curl', 'curl-maquina': 'Curl',
  'extension-triceps-sobre-cabeza': 'Tríceps sobre la cabeza',
  'dominadas-lastradas': 'Dominadas', 'fondos-lastrados': 'Fondos', 'extension-triceps-cuerda': 'Extensión de tríceps', 'extension-cuadriceps-unilateral': 'Extensión de cuádriceps',
};
export const nombreCorto = (ej) => CORTO[ej.id] ?? ej.nombre;
export const materialDe = (ej) => MATERIAL[ej.equipo] ?? '';
/** G187 · La variante en pocas palabras: «Mancuernas, a una mano», «Barra, de pie». */
/**
 * G265 · El nombre es siempre el del movimiento (el mismo en la lista y una vez elegido); lo que hace especial a una
 * variante va aquí, junto al material: «Remo · Polea, sentado (Gironda)». Antes salía «Remo» en la lista y «Remo Gironda»
 * al elegirlo.
 */
const VARIANTE_TXT = {
  'remo-polea-sentado': 'Polea, sentado (Gironda)', 'remo-maquina-pecho': 'Máquina, con apoyo en el pecho',
  'press-convergente': 'Máquina convergente', 'peck-deck-inverso': 'Máquina (peck-deck)',
};
/** G265 · Lo especial de una variante, si lo tiene («Polea, sentado (Gironda)»), para enseñarlo al elegirla. */
export const detalleVariante = (ej) => VARIANTE_TXT[ej.id] ?? '';
export const varianteDe = (ej) => VARIANTE_TXT[ej.id] ?? [materialDe(ej), ladoTexto(ej), ej.postura ?? ''].filter(Boolean).join(', ');

// ── G182 · Los que eran el mismo ejercicio con el agarre en el nombre ─────────────────────────────────────
// «Jalón estrecho neutro» es un jalón en polea con agarre neutro y manos juntas; «Dominadas supinas», unas dominadas con
// agarre supino; «Tríceps con barra», la extensión de tríceps en polea con otro mango. Se unen con su ejercicio de verdad y
// lo que decía el nombre pasa a ser la etiqueta de esas series. En el móvil no se reescribe nada: se traduce al cargar.
export const UNIDOS = {
  'jalon-estrecho-neutro': { a: 'jalon-pecho', como: { agarre: 'Neutro', manos: 'Juntas' } },
  'dominadas-supinas-lastradas': { a: 'dominadas-lastradas', como: { agarre: 'Supino' } },
  'extension-triceps-barra': { a: 'extension-triceps-cuerda', como: { mango: 'Barra' } },
  // G261 · «Jalón con brazos rectos» y «Pullover en polea alta» eran el mismo: de pie, polea alta, brazos rectos.
  'jalon-brazos-rectos': { a: 'pullover-polea', como: { mango: 'Barra' } },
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
const FAMILIA = { 'press-convergente': 'Press inclinado', 'press-plano-mancuernas': 'Press de banca', 'press-pecho-maquina': 'Press de banca', 'peck-deck-inverso': 'Pájaros',
  'remo-maquina-pecho': 'Remo', 'remo-polea-sentado': 'Remo' };
export const familia = (ej) => FAMILIA[ej.id] ?? nombreCorto(ej);
/** Los hermanos de un ejercicio: mismo movimiento y misma familia, con otro material. Él incluido, en el orden del catálogo. */
export function hermanos(id, lista = EJERCICIOS, catalogo = CATALOGO) {
  const e = ejercicio(id, catalogo);
  if (e.propio) return [e];
  return lista.filter((x) => !x.propio && x.patron === e.patron && familia(x) === familia(e));
}
/** G187 · Los materiales de un movimiento, en el orden del catálogo, sin repetir. */
export function materialesDe(id) { return [...new Set(hermanos(id).map((h) => h.equipo))]; }
/** G187 · Los lados que tiene un movimiento con ese material ('dos', 'una', 'alterno'). Uno solo: no se pregunta. */
const ORDEN_LADO = ['dos', 'una', 'alterno'];
export const ordenLados = (xs) => [...new Set(xs)].sort((a, b) => ORDEN_LADO.indexOf(a) - ORDEN_LADO.indexOf(b));
export function ladosDe(id, equipo) { return ordenLados(hermanos(id).filter((h) => h.equipo === equipo).map(ladoDe)); }
/** G187 · Las posturas (press militar libre) de ese material y lado. */
export function posturasDe(id, equipo, lado) { return [...new Set(hermanos(id).filter((h) => h.equipo === equipo && ladoDe(h) === lado && h.postura).map((h) => h.postura))]; }
/** G187 · La variante del movimiento con ese material, lado y postura; si no existe esa combinación, la más parecida. */
export function varianteCon(id, { equipo, lado, postura } = {}) {
  const e = ejercicio(id), hs = hermanos(id);
  const eq = equipo ?? e.equipo, ld = lado ?? ladoDe(e), ps = postura ?? e.postura;
  const conEq = hs.filter((h) => h.equipo === eq);
  if (!conEq.length) return e;
  const conLado = conEq.filter((h) => ladoDe(h) === ld);
  const pool = conLado.length ? conLado : conEq.filter((h) => ladoDe(h) === 'dos').length ? conEq.filter((h) => ladoDe(h) === 'dos') : conEq;
  return pool.find((h) => h.postura === ps) ?? pool[0];
}
/** G187 · Los movimientos de una lista de ejercicios, en su orden: [{ nombre, variantes: [ej…] }]. Para elegir una fila por movimiento. */
/**
 * G261 · Buscar un ejercicio por lo que escribas: nombre, nombre corto, material, cómo se hace (lado, postura) y lo que
 * más trabaja. Sin acentos ni mayúsculas, todas las palabras tienen que estar («jalon maquina» → Jalón en máquina). Lo que
 * empieza por lo escrito va primero.
 */
const sinTilde = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const VACIAS = new Set(['en', 'con', 'de', 'del', 'la', 'el', 'los', 'las', 'a', 'al', 'y', 'un', 'una']);
const SINONIMOS = { pulldown: 'jalon', pullover: 'pullover', dorsales: 'dorsal', espalda: 'dorsal', pectoral: 'pecho', biceps: 'biceps', triceps: 'triceps', gluteos: 'gluteo', piernas: 'pierna', hombros: 'hombro', polea: 'polea', cable: 'polea', maquinas: 'maquina', mancuerna: 'mancuern', mancuernas: 'mancuern', barra: 'barra', disco: 'disco', discos: 'disco' };
// Los nombres de antes de unirse (G182, G261) y otros con los que se busca, para que también los encuentre.
const TAMBIEN = { 'remo-polea-sentado': 'remo gironda sentado polea baja', 'remo-maquina-pecho': 'remo con apoyo en el pecho', 'press-convergente': 'press convergente',
  'press-plano-mancuernas': 'press plano', 'press-pecho-maquina': 'press de pecho', 'peck-deck-inverso': 'peck deck inverso pec deck', 'pullover-polea': 'jalon con brazos rectos straight arm', 'jalon-pecho': 'jalon al pecho estrecho neutro lat pulldown', 'jalon-maquina': 'lat pulldown',
  'extension-triceps-cuerda': 'triceps con cuerda triceps con barra pushdown', 'dominadas-lastradas': 'dominadas supinas pull ups' };
export function buscarEjercicios(texto, lista = EJERCICIOS) {
  const palabras = sinTilde(texto).split(/[\s,.;]+/).filter((w) => w && !VACIAS.has(w)).map((w) => SINONIMOS[w] ?? w);
  if (!palabras.length) return [];
  const texto0 = (e) => sinTilde([e.nombre, CORTO[e.id], TAMBIEN[e.id], materialDe(e), varianteDe(e), ...Object.entries(e.musculos ?? {}).filter(([, f]) => f === 1).map(([m]) => `${m} ${NOMBRE_MUSCULO[m] ?? ''}`)].join(' '));
  const n0 = sinTilde(palabras[0]);
  return lista.filter((e) => { const t = texto0(e); return palabras.every((w) => t.includes(w)); })
    .map((e) => ({ e, p: sinTilde(e.nombre).startsWith(n0) ? 0 : sinTilde(CORTO[e.id] ?? '').startsWith(n0) ? 1 : 2 }))
    .sort((a, b) => a.p - b.p || a.e.nombre.localeCompare(b.e.nombre, 'es')).map((x) => x.e);
}
export function movimientos(lista = EJERCICIOS) {
  const m = new Map();
  for (const e of lista) { const k = e.propio ? e.id : `${e.patron}|${familia(e)}`; if (!m.has(k)) m.set(k, { id: e.id, nombre: e.propio ? e.nombre : familia(e), variantes: [] }); m.get(k).variantes.push(e); }
  return [...m.values()];
}

/**
 * G187 · El primer peso en una variante nueva, desde la que sí has hecho (R22 v1.10). Solo donde hay un estudio: press de pecho
 * (plano e inclinado). Saeterbakken, van den Tillaar y Fimland 2011: con mancuernas un 17 % menos que con barra y un 14 % menos que
 * en Smith (el par); con barra un 3 % más que en Smith. A una mano, con polea o máquina, la mitad del peso a dos (⚪, prudente: cada
 * lado suele poder algo más); con mancuernas el peso ya es por mancuerna y se queda. Devuelve el peso sin redondear o null.
 */
export function pesoDesde(desde, peso, a) {
  const A = ejercicio(desde), B = ejercicio(a);
  if (peso == null || A.id === B.id) return peso ?? null;
  if (familia(A) !== familia(B) || A.patron !== B.patron) return null;
  // El mismo material, otro lado.
  if (A.equipo === B.equipo) {
    if (ladoDe(A) === ladoDe(B) || A.postura !== B.postura) return null;
    if (A.equipo === 'mancuernas') return peso;
    if (ladoDe(B) === 'una' && ladoDe(A) !== 'una') return peso / 2;
    if (ladoDe(A) === 'una' && ladoDe(B) !== 'una') return peso * 2;
    return null;
  }
  if (!['empuje-horizontal', 'empuje-inclinado'].includes(A.patron) || ladoDe(A) !== 'dos' || ladoDe(B) !== 'dos') return null;
  // Lo que mueves en cada material, con la barra = 1 (el par de mancuernas, 0,83; Smith, 0,97).
  const F = { barra: 1, smith: 0.97, mancuernas: 0.83 };
  if (!(A.equipo in F) || !(B.equipo in F)) return null;
  const total = (A.equipo === 'mancuernas' ? peso * 2 : peso) / F[A.equipo] * F[B.equipo];
  return B.equipo === 'mancuernas' ? total / 2 : total;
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
  if (ej.id === 'pullover-polea') o.push(['mango', 'Mango', ['Barra', 'Cuerda'], 'Barra']);   // G261
  // G265 · El Gironda de siempre es con el triángulo: agarre neutro, manos juntas.
  if (ej.id === 'remo-polea-sentado') for (const x of o) { if (x[0] === 'agarre') x[3] = 'Neutro'; if (x[0] === 'manos') x[3] = 'Juntas'; }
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
export function ejercicioPropio({ id, nombre, equipo, parecidoA, principal = [], ayuda = [], partes = null, lado = 'dos' }, catalogo = CATALOGO) {
  const base = ejercicio(parecidoA, catalogo);
  const n = String(nombre ?? '').trim().slice(0, 40);
  if (!n) throw new Error('Falta el nombre');
  if (!MATERIAL[equipo]) throw new Error('Falta el material');
  // Con el cuerpo se marcan partes (lo que se dibuja); las cuentas de R9 salen de ahí. Sin partes, vienen los músculos tal cual.
  if (partes ? !partes.principal?.length : !principal.length) throw new Error('Falta lo que más trabaja');
  const musculos = partes ? musculosDePartes(partes)
    : { ...Object.fromEntries(ayuda.filter((m) => !principal.includes(m)).map((m) => [m, 0.5])), ...Object.fromEntries(principal.map((m) => [m, 1])) };
  return conSujeta({ id, nombre: n, patron: base.patron, tipo: base.tipo, equipo, musculos, propio: true, parecidoA: base.propio ? base.parecidoA : base.id,
    ...(partes ? { partes: { principal: [...partes.principal], ayuda: (partes.ayuda ?? []).filter((x) => !partes.principal.includes(x)) } } : {}),
    ...(equipo === 'lastre' ? { lastre: true } : {}), ...(lado === 'una' ? { unilateral: true } : lado === 'alterno' ? { alterno: true } : {}) });
}
/**
 * G183 · ¿Esta serie se hizo así («agarre neutro, manos juntas»)? El peso que se propone mira la última vez que se hizo de la
 * misma forma. Una serie antigua sin etiqueta vale para cualquiera (no se sabe cómo se hizo), y sin etiqueta que buscar, todas.
 */
/** G259 · Ejercicios con una sola mancuerna (pullover, remo y lateral a una mano): su peso es el de esa, con «las dos
 * juntas» o sin él. */
export const unaMancuerna = (ej) => ej?.equipo === 'mancuernas' && ej.unaMancuerna === true;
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
