// G259 · Los ejercicios de una sola mancuerna no se doblan con «las dos juntas».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/cerebro/index.js';

test('una sola mancuerna: pullover, remo y lateral a una mano', () => {
  for (const id of ['pullover-mancuerna', 'remo-mancuerna', 'laterales-mancuerna-una']) assert.equal(G.unaMancuerna(G.ejercicio(id)), true, id);
  for (const id of ['press-inclinado-mancuernas', 'sentadilla-bulgara', 'curl-alterno', 'zancadas-mancuernas']) assert.equal(G.unaMancuerna(G.ejercicio(id)), false, id);
  assert.equal(G.unaMancuerna(G.ejercicio('press-banca')), false);
});

test('G261 · «Jalón con brazos rectos» se une con «Pullover en polea» (con barra) y se sigue leyendo', () => {
  assert.equal(G.EJERCICIOS.some((e) => e.id === 'jalon-brazos-rectos'), false);
  assert.equal(G.ejercicio('jalon-brazos-rectos').id, 'pullover-polea');
  const d = { series: [{ ejercicioId: 'jalon-brazos-rectos', peso: 30, reps: 12 }], sesiones: [{ plan: [{ ej: 'jalon-brazos-rectos', series: 3 }] }], ajustes: {} };
  G.ponerAlDia(d);
  assert.equal(d.series[0].ejercicioId, 'pullover-polea'); assert.equal(d.series[0].como, 'con barra');
  assert.equal(d.sesiones[0].plan[0].ej, 'pullover-polea'); assert.deepEqual(d.sesiones[0].plan[0].como, { mango: 'Barra' });
});

test('G261 · el buscador de ejercicios: sin tildes, todas las palabras y los nombres de antes', () => {
  const n = (q) => G.buscarEjercicios(q).map((e) => e.id);
  assert.deepEqual(n('jalon maquina'), ['jalon-maquina']);
  assert.deepEqual(n('Jalón en máquina'), ['jalon-maquina']);
  assert.ok(n('brazos rectos').includes('pullover-polea'));
  assert.ok(n('press inclinado').every((id) => id.includes('inclinado')));
  assert.deepEqual(n(''), []); assert.deepEqual(n('xyz'), []);
});

test('G263 · una serie al fallo a propósito no frena la subida si llegó al tope; sin el «a propósito», sí', () => {
  const base = { peso: 50, repMin: 8, repMax: 10, tipo: 'multi', escalon: 5, previstas: 3 };
  const s = (fallo) => [{ peso: 50, reps: 10, rir: 2 }, { peso: 50, reps: 10, rir: 2 }, { peso: 50, reps: 12, rir: 0, ...(fallo ? { fallo: true } : {}) }];
  assert.equal(G.proximaVez({ ...base, series: s(true) }).accion, 'subir');
  assert.equal(G.proximaVez({ ...base, series: s(false) }).accion, 'mantener');
  // Al fallo sin llegar al mínimo del rango: el peso pesa, se baja igual.
  assert.equal(G.proximaVez({ ...base, series: [{ peso: 50, reps: 6, rir: 0, fallo: true }] }).accion, 'bajar');
});
