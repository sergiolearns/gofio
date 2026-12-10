// Situaciones fuera del plan (auditoría del 28 nov 2026, 12-gofio/investigacion/auditoria-fuera-del-plan.md).
// Cada prueba es una situación real en la que no sigues lo que Gofio propone. Las marcadas con `todo` fallan HOY:
// son huecos conocidos, con el arreglo propuesto pendiente de que Sergio lo decida (los números de cada una son la
// propuesta, no una regla del libro todavía). Al arreglar un hueco, se quita su `todo` y la prueba se queda para siempre:
// así un arreglo no puede romper otro caso sin que se vea.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/cerebro/index.js';

const P = G.PLANTILLA_SERGIO;
const PENDIENTE = { todo: 'hueco de la auditoría: pendiente de decidir' };
const DISCOS = { base: 0, paso: 5 };
const ms = (fecha, hora) => Date.parse(`${fecha}T${hora}:00`);
/** Un día entero de la plantilla hecho en una fecha y hora, con la reserva dada. */
function hacer(h, fecha, hora, diaId, rir = 2) {
  let k = 0;
  h.sesiones.push({ fecha, diaId });
  for (const e of G.diaDe(P, diaId).ejercicios) for (let i = 0; i < e.series; i++) h.series.push({ ejercicioId: e.ej, fecha, ts: ms(fecha, hora) + (k++) * 180000, peso: 50, reps: e.repMin, rir });
  return h;
}
const plan = (h, fecha, hora, extra = {}) => G.planificar({ plantilla: P, series: h.series, sesiones: h.sesiones, hoy: fecha, ahora: ms(fecha, hora), minutos: 75, ...extra });

// ── Ya resueltas (0.3.1): se quedan como red ──────────────────────────────────
test('Fuera del plan · hack al fallo: no es lo mismo quedarse en 7 que en 4', () => {
  const s = (reps) => G.siguienteSerie({ hecha: { peso: 100, reps, rir: 0 }, repsObjetivo: 8, repMin: 8, repMax: 10, tipo: 'multi', escalon: DISCOS }).peso;
  assert.ok(s(4) < s(7) && s(7) < 100);
});
test('Fuera del plan · bajaste el peso serie a serie: la próxima vez no empieza con el que no aguantaste', () => {
  const r = G.proximaVez({ peso: 100, series: [{ peso: 120, reps: 6, rir: 0 }, { peso: 110, reps: 6, rir: 0 }, { peso: 100, reps: 7, rir: 0 }], repMin: 8, repMax: 10, tipo: 'multi', escalon: DISCOS });
  assert.ok(r.peso < 120 && r.peso >= 100);
});
test('Fuera del plan · pierna ayer: hoy no hay sentadilla hack ni peso muerto rumano', () => {
  const h = hacer({ sesiones: [], series: [] }, '2026-11-27', '18:00', 'd2', 0);
  const p = plan(h, '2026-11-28', '15:30', { diasPorSemana: 5 });
  const ejs = p.tipo === 'combinada' ? p.ejercicios.map((e) => e.ej) : G.diaDe(P, p.diaId).ejercicios.map((e) => e.ej).filter((id) => !(p.fuera ?? []).includes(id));
  assert.ok(!ejs.includes('sentadilla-hack') && !ejs.includes('peso-muerto-rumano'));
});

// ── Huecos conocidos (fallan hoy) ─────────────────────────────────────────────
test('Fuera del plan (G183) · con lastre: dominadas con +10 kg, 4 al fallo buscando 6-8 → la siguiente baja', () => {
  // Con tu peso (75) la cuenta va sobre 85 kg, no sobre los 10 del lastre.
  const r = G.siguienteSerie({ hecha: { peso: 10, reps: 4, rir: 0 }, repsObjetivo: 6, repMin: 6, repMax: 8, tipo: 'multi', escalon: 2.5, cuerpo: 75 });
  assert.equal(r.senal, 'baja');
});
test('Fuera del plan · subiendo el peso serie a serie (80×10, 90×9, 100×8): la próxima vez empieza por la mejor serie', () => {
  const r = G.proximaVez({ peso: 100, series: [{ peso: 80, reps: 10, rir: 3 }, { peso: 90, reps: 9, rir: 2 }, { peso: 100, reps: 8, rir: 1 }], repMin: 8, repMax: 10, tipo: 'multi', escalon: DISCOS });
  assert.ok(r.peso >= 95, `empieza en ${r.peso}`);
});
test('Fuera del plan · hiciste 1 serie de 4 y lo dejaste: una sola serie arriba del rango no sube el peso', () => {
  const r = G.proximaVez({ peso: 100, series: [{ peso: 100, reps: 10, rir: 2 }], previstas: 4, repMin: 8, repMax: 10, tipo: 'multi', escalon: DISCOS });
  assert.notEqual(r.accion, 'subir');
});
test('Fuera del plan (v1.8) · empezaste muy ligero (60 kg y salen 15 con 3 en reserva, rango 8-10): sube más de un escalón', () => {
  const r = G.siguienteSerie({ hecha: { peso: 60, reps: 15, rir: 3 }, repsObjetivo: 8, repMin: 8, repMax: 10, tipo: 'multi', escalon: DISCOS });
  assert.ok(r.peso >= 70, `propone ${r.peso}`);
});
test('Fuera del plan (v1.13) · el plan de hoy no cambia según la hora: torso ayer a las 20:00, hoy a las 19:00 y a las 21:00', () => {
  const h = hacer({ sesiones: [], series: [] }, '2026-11-23', '20:00', 'd1', 2);
  assert.deepEqual(plan(h, '2026-11-24', '19:00', { diasPorSemana: 5 }).recuperando, plan(h, '2026-11-24', '21:00', { diasPorSemana: 5 }).recuperando);
});
test('Fuera del plan (v1.13) · pierna el lunes por la tarde al fallo: el jueves por la mañana (3 noches) ya está fresca', () => {
  const h = hacer({ sesiones: [], series: [] }, '2026-11-23', '20:00', 'd2', 0);
  assert.ok(!plan(h, '2026-11-26', '09:00', { diasPorSemana: 3 }).recuperando.includes('cuadriceps'));
});
test('Fuera del plan (v1.13) · dos series muy fáciles (4 o más en reserva) no cuentan como trabajo fuerte', () => {
  const t = ms('2026-11-23', '18:00');
  const rec = G.recuperacion([{ ejercicioId: 'sentadilla-hack', ts: t, rir: 4 }, { ejercicioId: 'sentadilla-hack', ts: t + 1, rir: 4 }], t + 30 * 3600000);
  assert.equal(rec.cuadriceps.recuperando, false);
});
test('Fuera del plan (v1.13) · casi todo recuperándose: Gofio dice «hoy, descanso» en vez de una molienda mínima', () => {
  const h = { sesiones: [], series: [] };
  hacer(h, '2026-11-23', '18:00', 'd1', 0); hacer(h, '2026-11-24', '18:00', 'd2', 0); hacer(h, '2026-11-25', '18:00', 'd3', 0); hacer(h, '2026-11-26', '18:00', 'd4', 0);
  const p = plan(h, '2026-11-27', '17:00');
  const ejs = p.tipo === 'combinada' ? p.ejercicios : p.tipo === 'dia' ? G.diaDe(P, p.diaId).ejercicios.filter((e) => !(p.fuera ?? []).includes(e.ej)) : [];
  const series = ejs.reduce((n, e) => n + e.series, 0);
  assert.ok(p.tipo === 'descanso' || series >= 12, `${p.tipo} con ${series} series`);
});
test('Fuera del plan · todo recuperándose: «hoy, descanso», y con «Entrenar igual» nunca una sesión vacía', () => {
  const h = { sesiones: [], series: [] };
  hacer(h, '2026-11-23', '10:00', 'd1', 0); hacer(h, '2026-11-23', '18:00', 'd2', 0); hacer(h, '2026-11-24', '10:00', 'd3', 0); hacer(h, '2026-11-24', '17:00', 'd4', 0); hacer(h, '2026-11-24', '20:00', 'd5', 0);
  const d = plan(h, '2026-11-25', '10:00', { diasPorSemana: 5 });
  assert.equal(d.tipo, 'descanso');
  const p = d.propuesta;
  assert.ok(p.tipo !== 'combinada' || p.ejercicios.length > 0);
  const quedan = p.tipo === 'combinada' ? p.ejercicios : G.diaDe(P, p.diaId).ejercicios.filter((e) => !(p.fuera ?? []).includes(e.ej));
  assert.ok(quedan.length > 0, 'ningún ejercicio');
  assert.equal(p.razon, 'todo-cansado');
});
test('Fuera del plan · una ñapa sin hacer no impide subir, y dejar una serie sin hacer sí', () => {
  const tres = [{ peso: 100, reps: 10, rir: 2 }, { peso: 100, reps: 10, rir: 2 }, { peso: 100, reps: 10, rir: 1 }];
  const base = { peso: 100, series: tres, repMin: 8, repMax: 10, tipo: 'multi', escalon: DISCOS };
  assert.equal(G.proximaVez({ ...base, previstas: 3 }).accion, 'subir');
  assert.equal(G.proximaVez({ ...base }).accion, 'subir');            // sin saber cuántas tocaban, como antes
  assert.equal(G.proximaVez({ ...base, previstas: 4 }).accion, 'mantener');
});
test('Fuera del plan · una bajada de peso al final (100×9, 100×8, 60×12): la próxima vez sigue en 100', () => {
  const r = G.proximaVez({ peso: 60, series: [{ peso: 100, reps: 9, rir: 1 }, { peso: 100, reps: 8, rir: 1 }, { peso: 60, reps: 12, rir: 0 }], repMin: 8, repMax: 10, tipo: 'multi', escalon: DISCOS });
  assert.equal(r.peso, 100);
});

// ── G137, G139 · El material a la vista y corregir lo apuntado (tablero 23, Gofio 0.3.3) ────────────────────────────
import { destinoDe, huecoCorregido } from '../js/logica.js';

test('G139 · cada ejercicio tiene material, y «nombre corto + material» no se repite en el catálogo', () => {
  const vistos = new Map();
  for (const e of G.EJERCICIOS) {
    assert.ok(G.materialDe(e), `${e.id} no tiene material`);
    const clave = `${G.nombreCorto(e)} · ${G.varianteDe(e)}`;   // G187: con el lado y la postura
    assert.ok(!vistos.has(clave), `${e.id} y ${vistos.get(clave)} se verían igual: ${clave}`);
    vistos.set(clave, e.id);
  }
});
test('G139 · el nombre dice el movimiento y el material va aparte: los tres press inclinados no se confunden', () => {
  const m = G.ejercicio('press-inclinado-mancuernas'), s = G.ejercicio('press-smith-inclinado'), c = G.ejercicio('press-convergente');
  assert.deepEqual([G.nombreCorto(m), G.materialDe(m)], ['Press inclinado', 'Mancuernas']);
  assert.deepEqual([G.nombreCorto(s), G.materialDe(s)], ['Press inclinado', 'Smith']);
  assert.deepEqual([G.nombreCorto(c), G.materialDe(c), G.varianteDe(c)], ['Press inclinado', 'Máquina', 'Máquina convergente']);   // G265
  assert.deepEqual([G.nombreCorto(G.ejercicio('remo-barra')), G.materialDe(G.ejercicio('remo-barra'))], ['Remo', 'Barra']);
  assert.equal(G.nombreCorto(G.ejercicio('sentadilla-hack')), 'Sentadilla hack');   // el que no cambia, se queda
});
test('G139 · «No era este»: si el bueno no estaba en la molienda, el hueco pasa a ser suyo y recuerda el de la rutina', () => {
  const sesion = { plan: [{ ej: 'press-convergente', series: 4, repMin: 8, repMax: 10 }, { ej: 'fondos-lastrados', series: 3, repMin: 8, repMax: 10 }] };
  assert.deepEqual(destinoDe(sesion, 0, 'press-inclinado-mancuernas'), { slot: 0, cambiaPlan: true });
  const h = huecoCorregido(sesion.plan[0], 'press-inclinado-mancuernas');
  assert.equal(h.ej, 'press-inclinado-mancuernas');
  assert.equal(h.original, 'press-convergente');
  assert.equal(h.series, 4);                                  // las series y el rango del hueco no se tocan
  assert.equal(sesion.plan[0].ej, 'press-convergente');       // pura: no cambia lo que le pasas
});
test('G139 · «No era este»: si el bueno ya estaba en la molienda, las series van con él y el hueco queda sin hacer', () => {
  const sesion = { plan: [{ ej: 'press-convergente', series: 4 }, { ej: 'fondos-lastrados', series: 3 }] };
  assert.deepEqual(destinoDe(sesion, 0, 'fondos-lastrados'), { slot: 1, cambiaPlan: false });
  assert.deepEqual(destinoDe({}, 0, 'fondos-lastrados'), { slot: 0, cambiaPlan: true });   // moliendas viejas sin plan
});
test('G139 · «No era este» dos veces, de vuelta al de la rutina: no queda rastro', () => {
  const ida = huecoCorregido({ ej: 'press-convergente', series: 4 }, 'press-inclinado-mancuernas');
  const vuelta = huecoCorregido(ida, 'press-convergente');
  assert.deepEqual(vuelta, { ej: 'press-convergente', series: 4 });
  // y si ya venía de «Otra maña», el de la rutina sigue siendo el primero
  assert.equal(huecoCorregido({ ej: 'press-smith-inclinado', original: 'press-convergente' }, 'press-inclinado-mancuernas').original, 'press-convergente');
});

// ── G140 · «Moliendas pasadas»: el historial (tablero 24a) ──────────────────────────────────────────────────────────
import { historial } from '../js/logica.js';

test('G140 · el historial va por meses, de la más reciente a la más vieja, y solo cuenta las hechas', () => {
  const t = (f, h = '18:00') => Date.parse(`${f}T${h}:00`);
  const sesiones = [
    { id: 'a', fecha: '2026-10-30', nombre: 'Torso', estado: 'hecha', inicio: t('2026-10-30'), fin: t('2026-10-30', '19:02') },
    { id: 'b', fecha: '2026-11-02', nombre: 'Pierna', estado: 'hecha', inicio: t('2026-11-02'), fin: t('2026-11-02', '18:45') },
    { id: 'c', fecha: '2026-11-28', nombre: 'Combinada', estado: 'hecha', inicio: t('2026-11-28'), fin: t('2026-11-28', '19:13') },
    { id: 'd', fecha: '2026-11-30', nombre: 'Torso', estado: 'en-curso', inicio: t('2026-11-30') },
  ];
  const s = (sesionId, ejercicioId, ts) => ({ sesionId, ejercicioId, ts, peso: 50, reps: 8, rir: 1 });
  const series = [s('c', 'press-militar-maquina', 3), s('c', 'press-convergente', 1), s('c', 'press-convergente', 2), s('b', 'prensa', 1), s('d', 'prensa', 1)];
  const h = historial(sesiones, series);
  assert.deepEqual(h.map((m) => m.mes), ['2026-11', '2026-10']);
  assert.deepEqual(h[0].sesiones.map((x) => x.id), ['c', 'b']);                 // la que está en curso no sale
  assert.deepEqual(h[0].sesiones[0], { id: 'c', fecha: '2026-11-28', nombre: 'Combinada', series: 3, minutos: 73, ejercicios: ['press-convergente', 'press-militar-maquina'] });
  assert.equal(h[1].sesiones[0].series, 0);                                      // una molienda sin series también sale (y se puede borrar)
  assert.deepEqual(historial([], []), []);
});

// ── v1.13 (G215) · La vuelta de un ejercicio que llevas semanas sin hacer ──────────
test('Fuera del plan (v1.13) · un ejercicio que llevas semanas sin hacer vuelve con margen o con −10 %', () => {
  assert.equal(G.vueltaEjercicio('2026-11-20', '2026-11-25').tipo, 'normal');
  assert.equal(G.vueltaEjercicio('2026-11-10', '2026-11-25').tipo, 'media');
  const v = G.vueltaEjercicio('2026-10-20', '2026-11-25');
  assert.equal(v.tipo, 'larga-ej');
  const p = G.aplicarVuelta({ peso: 100, series: 3, rir: { min: 1, max: 2 } }, v, DISCOS);
  assert.equal(p.peso, 90); assert.equal(p.series, 3); assert.equal(p.rir.min, 2);
});
test('Fuera del plan (v1.13) · días de más: con la semana cumplida, el día extra es «hoy, descanso» y se puede entrenar igual', () => {
  const h = { sesiones: [], series: [] };
  for (const [f, d] of [['2026-11-23', 'd1'], ['2026-11-24', 'd2'], ['2026-11-25', 'd3'], ['2026-11-26', 'd4'], ['2026-11-27', 'd5']]) hacer(h, f, '09:00', d, 2);
  const p = plan(h, '2026-11-29', '10:00', { diasPorSemana: 5 });
  assert.equal(p.tipo, 'descanso'); assert.equal(p.razon, 'semana-hecha'); assert.ok(p.propuesta);
});
