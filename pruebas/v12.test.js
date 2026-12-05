// v1.2 · Tus moliendas (tablero 54): lo que suma un mes o un año, sin rachas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/cerebro/index.js';

const ses = [
  { id: 'a', fecha: '2026-11-02', estado: 'hecha' }, { id: 'b', fecha: '2026-11-04', estado: 'hecha' },
  { id: 'c', fecha: '2026-11-20', estado: 'hecha' }, { id: 'd', fecha: '2026-12-01', estado: 'hecha' },
];
const ser = [
  { sesionId: 'a', ejercicioId: 'press-banca', fecha: '2026-11-02', peso: 60, reps: 8, rir: 2 },
  { sesionId: 'b', ejercicioId: 'press-banca', fecha: '2026-11-04', peso: 62.5, reps: 8, rir: 2 },
  { sesionId: 'c', ejercicioId: 'press-banca', fecha: '2026-11-20', peso: 70, reps: 8, rir: 2 },
  { sesionId: 'c', ejercicioId: 'remo-barra', fecha: '2026-11-20', peso: 50, reps: 10, rir: 2 },
  { sesionId: 'd', ejercicioId: 'press-banca', fecha: '2026-12-01', peso: 50, reps: 8, rir: 2 },
];

test('G223 · marcas: cuenta cuando la fuerza estimada pasa la mejor de antes (la primera vez no es marca)', () => {
  assert.deepEqual(G.marcasPorSesion(ses, ser), { a: 0, b: 1, c: 1, d: 0 });
});

test('G223 · el mes: moliendas, granos, kilos, marcas, semanas con molienda y lo que más subió', () => {
  const r = G.resumenPeriodo({ sesiones: ses, series: ser, desde: '2026-11-01', hasta: '2026-11-30', hoy: '2026-12-05' });
  assert.equal(r.moliendas, 3); assert.equal(r.granos, 4); assert.equal(r.kilos, 60 * 8 + 62.5 * 8 + 70 * 8 + 50 * 10);
  assert.equal(r.marcas, 2);
  assert.deepEqual(r.semanas, { con: 2, total: 5 });   // desde la primera molienda (lunes 2): 5 semanas de noviembre
  assert.equal(r.subio.ej, 'press-banca'); assert.ok(r.subio.kg > 0);
});

test('G223 · el mejor mes del año', () => {
  assert.deepEqual(G.mejorMes(ses, 2026), { mes: 11, n: 3 });
  assert.equal(G.mejorMes(ses, 2025), null);
});

test('G223 · las semanas del año se cuentan desde tu primera molienda', () => {
  const r = G.resumenPeriodo({ sesiones: ses, series: ser, desde: '2026-01-01', hasta: '2026-12-31', hoy: '2026-12-05' });
  assert.deepEqual(r.semanas, { con: 3, total: 5 });   // del lunes 2 nov a hoy: 5 semanas, 3 con molienda
});

test('mancuernas «las dos juntas»: el escalón y la unidad se doblan; la barra no cambia (G229)', async () => {
  const L = await import('../js/logica.js');
  const id = 'press-inclinado-mancuernas';
  delete L.estado.ajustes.mancuernasJuntas;
  const cada = L.escalonDe(id), barra = JSON.stringify(L.escalonDe('press-banca'));
  assert.equal(L.unidadPeso({ equipo: 'mancuernas' }), 'kg cada mancuerna');
  L.estado.ajustes.mancuernasJuntas = true;
  assert.equal(L.escalonDe(id), cada * 2);
  assert.equal(L.unidadPeso({ equipo: 'mancuernas' }), 'kg las dos');
  assert.equal(JSON.stringify(L.escalonDe('press-banca')), barra);
  delete L.estado.ajustes.mancuernasJuntas;
});
