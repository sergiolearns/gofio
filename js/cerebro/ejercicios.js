// Catálogo de ejercicios: la tabla de músculos de cada uno (R9), su patrón de movimiento (R22),
// si es multiarticular o de aislamiento (R11, R21) y el material, que decide el escalón de carga (R12).
// R9: 1 = músculo principal (serie directa); 0,5 = músculo que ayuda (serie indirecta).
// carga (máquinas, G123): 'discos' si se carga con discos a los dos lados; si no, placas. Se cambia en la libreta
// («Se carga con»), así una misma máquina vale para los dos tipos y no se duplican ejercicios.

const E = (id, nombre, patron, tipo, equipo, musculos, extra = {}) =>
  ({ id, nombre, patron, tipo, equipo, musculos, ...extra });

export const EJERCICIOS = [
  // Tirón vertical
  E('dominadas-lastradas', 'Dominadas lastradas', 'tiron-vertical', 'multi', 'lastre', { dorsal: 1, biceps: 0.5 }, { lastre: true }),
  E('jalon-pecho', 'Jalón al pecho', 'tiron-vertical', 'multi', 'polea', { dorsal: 1, biceps: 0.5 }),
  E('jalon-estrecho-neutro', 'Jalón estrecho neutro', 'tiron-vertical', 'multi', 'polea', { dorsal: 1, biceps: 0.5 }),
  E('dominadas-supinas-lastradas', 'Dominadas supinas lastradas', 'tiron-vertical', 'multi', 'lastre', { dorsal: 1, biceps: 0.5 }, { lastre: true }),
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
  E('prensa', 'Prensa, pies bajos', 'sentadilla', 'multi', 'maquina', { cuadriceps: 1, gluteo: 0.5 }, { carga: 'discos' }),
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
  E('extension-triceps-cuerda', 'Extensión de tríceps con cuerda', 'extension-triceps', 'aislamiento', 'polea', { triceps: 1 }),
  E('press-frances', 'Press francés', 'extension-triceps', 'aislamiento', 'barra', { triceps: 1 }, { barra: 'z' }),
  E('press-frances-polea', 'Press francés en polea', 'extension-triceps', 'aislamiento', 'polea', { triceps: 1 }),
  E('extension-triceps-barra', 'Extensión de tríceps con barra', 'extension-triceps', 'aislamiento', 'polea', { triceps: 1 }),
  E('extension-triceps-sobre-cabeza', 'Extensión de tríceps sobre la cabeza', 'extension-triceps', 'aislamiento', 'polea', { triceps: 1 }),
  // Abdomen
  E('crunch-polea', 'Crunch en polea', 'flexion-tronco', 'aislamiento', 'polea', { abdomen: 1 }),
  E('crunch-maquina', 'Crunch en máquina', 'flexion-tronco', 'aislamiento', 'maquina', { abdomen: 1 }),
  E('elevaciones-piernas', 'Elevaciones de piernas colgado', 'flexion-tronco', 'aislamiento', 'lastre', { abdomen: 1 }),
];

export const CATALOGO = Object.fromEntries(EJERCICIOS.map((e) => [e.id, e]));

/** Ejercicio por id; lanza un error claro si no existe (evita contar series en silencio a nadie). */
export function ejercicio(id, catalogo = CATALOGO) {
  const e = catalogo[id];
  if (!e) throw new Error(`Ejercicio desconocido: ${id}`);
  return e;
}

// G137, G139 (tablero 23) · El material a la vista. El nombre dice el movimiento; el material va delante, en un icono,
// y debajo en pequeño. Así «Press inclinado» con mancuernas, en Smith o en máquina no se confunden por el final del nombre.
const MATERIAL = { mancuernas: 'Mancuernas', maquina: 'Máquina', barra: 'Barra', polea: 'Polea', smith: 'Smith', lastre: 'Lastre' };
const CORTO = {
  'remo-maquina-pecho': 'Remo con apoyo', 'remo-t-apoyo': 'Remo en T', 'remo-barra': 'Remo', 'remo-polea-sentado': 'Remo Gironda', 'remo-mancuerna': 'Remo',
  'press-inclinado-mancuernas': 'Press inclinado', 'press-convergente': 'Press convergente', 'press-smith-inclinado': 'Press inclinado',
  'press-plano-mancuernas': 'Press plano', 'press-militar-maquina': 'Press militar', 'press-militar-mancuernas': 'Press militar',
  'sentadilla-smith': 'Sentadilla', 'peso-muerto-rumano-mancuernas': 'Peso muerto rumano', 'laterales-polea': 'Elevación lateral', 'laterales-mancuernas': 'Elevación lateral',
  'pajaros-mancuernas': 'Pájaros', 'cruces-polea-baja': 'Cruces bajas', 'aperturas-maquina': 'Aperturas', 'pullover-polea': 'Pullover', 'pullover-mancuerna': 'Pullover',
  'curl-alterno': 'Curl alterno', 'curl-polea': 'Curl', 'press-frances-polea': 'Press francés', 'crunch-polea': 'Crunch', 'crunch-maquina': 'Crunch',
  'press-inclinado-barra': 'Press inclinado', 'press-banca-smith': 'Press de banca', 'press-pecho-maquina': 'Press de pecho', 'press-militar-barra': 'Press militar', 'press-militar-smith': 'Press militar',
  'dominadas-supinas-lastradas': 'Dominadas supinas', 'jalon-maquina': 'Jalón', 'jalon-unilateral': 'Jalón a una mano', 'remo-polea-unilateral': 'Remo a una mano',
  'sentadilla-barra': 'Sentadilla', 'zancadas-mancuernas': 'Zancadas', 'peso-muerto-rumano-smith': 'Peso muerto rumano', 'gemelos-smith': 'Gemelos de pie', 'laterales-maquina': 'Elevación lateral',
  'pajaros-polea': 'Pájaros', 'pullover-maquina': 'Pullover', 'cruces-polea-alta': 'Cruces altas', 'aperturas-mancuernas': 'Aperturas', 'curl-barra': 'Curl', 'curl-maquina': 'Curl',
  'extension-triceps-barra': 'Tríceps con barra', 'extension-triceps-sobre-cabeza': 'Tríceps sobre la cabeza',
  'dominadas-lastradas': 'Dominadas', 'fondos-lastrados': 'Fondos', 'extension-triceps-cuerda': 'Tríceps con cuerda', 'extension-cuadriceps-unilateral': 'Extensión a una pierna',
};
export const nombreCorto = (ej) => CORTO[ej.id] ?? ej.nombre;
export const materialDe = (ej) => MATERIAL[ej.equipo] ?? '';
