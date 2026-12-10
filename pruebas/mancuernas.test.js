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
