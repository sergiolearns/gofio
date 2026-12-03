// Pruebas de la v0.4 (libro 1.11): R16 los pasos, R18 las predicciones y la revisión del domingo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/cerebro/index.js';

const cerca = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} ≉ ${b} (±${tol})`);
// Lo que copió el Atajo en el iPhone de Sergio el 3 dic 2026 (G190), solo el iPhone.
const ATAJO = 'GOFIO-PASOS v1;2026-11-26:2371;2026-11-27:7047;2026-11-28:5128;2026-11-29:1497;2026-11-30:4564;2026-12-01:4813;2026-12-02:4356;2026-12-03:5926';
const mapa = (dias) => Object.fromEntries(dias.map((d) => [d.fecha, d.pasos]));

test('R16 · lee lo que copia el Atajo (el ejemplo real del libro)', () => {
  const r = G.leerPasos(ATAJO);
  assert.equal(r.dias.length, 8);
  assert.deepEqual(r.dias[0], { fecha: '2026-11-26', pasos: 2371 });
  assert.deepEqual(r.dias.at(-1), { fecha: '2026-12-03', pasos: 5926 });
  // Con saltos de línea o espacios (al copiar de Notas) también; un día repetido se queda con el mayor.
  assert.deepEqual(G.leerPasos(' GOFIO-PASOS v1;\n2026-12-01:4813; 2026-12-01:5000;2026-12-02:4356.0 ').dias, [{ fecha: '2026-12-01', pasos: 5000 }, { fecha: '2026-12-02', pasos: 4356 }]);
  assert.deepEqual(G.leerPasos('hola'), { error: 'no-son-pasos' });
  assert.deepEqual(G.leerPasos(''), { error: 'no-son-pasos' });
  assert.deepEqual(G.leerPasos('GOFIO-PASOS v2;2026-12-01:3'), { error: 'version' });
  assert.deepEqual(G.leerPasos('GOFIO-PASOS v1;'), { error: 'vacio' });
  assert.deepEqual(G.leerPasos('GOFIO-PASOS v1;2026-12-01:9999999'), { error: 'vacio' }, 'más de 100.000 no es un día de pasos');
});

test('R16 · al pegar, por día vale el número más alto', () => {
  const antes = { '2026-12-03': 6100, '2026-12-02': 4000 };
  const { cambian, nuevos } = G.fundirPasos(antes, G.leerPasos(ATAJO).dias);
  assert.ok(!cambian.some((d) => d.fecha === '2026-12-03'), 'hoy ya tenía más (pegado a mano antes): se queda');
  assert.ok(cambian.some((d) => d.fecha === '2026-12-02' && d.pasos === 4356));
  assert.equal(nuevos, 6);
});

test('R16 · el objetivo de Sergio: media 4.254 + 1.000 → 5.250; con menos de 4 días, aún no hay datos', () => {
  const p = mapa(G.leerPasos(ATAJO).dias);
  const o = G.objetivoInicial(p, '2026-12-02', 12000);
  assert.equal(o.media, 4254); assert.equal(o.objetivo, 5250);
  const pocos = { '2026-12-01': 8000, '2026-12-02': 9000, '2026-12-03': 7000 };
  assert.deepEqual(G.objetivoInicial(pocos, '2026-12-03'), { objetivo: null, faltan: 1, n: 3 });
  // Sin meta, hasta 10.000; con meta, hasta la meta.
  const muchos = Object.fromEntries(Array.from({ length: 7 }, (_, k) => [G.sumarDias('2026-12-01', -k), 11500]));
  assert.equal(G.objetivoInicial(muchos, '2026-12-01').objetivo, 10000);
  assert.equal(G.objetivoInicial(muchos, '2026-12-01', 12000).objetivo, 12000);
});

test('R16 · el domingo: sube 1.000 si llegaste, hasta tu meta; nunca baja por una semana floja', () => {
  assert.equal(G.siguienteObjetivo(5250, 5400, 12000), 6250);
  assert.equal(G.siguienteObjetivo(5250, 4100, 12000), 5250, 'no llegó: se queda');
  assert.equal(G.siguienteObjetivo(11500, 11800, 12000), 12000, 'no pasa de la meta');
  assert.equal(G.siguienteObjetivo(9500, 9800), 10000, 'sin meta, 10.000');
  assert.equal(G.siguienteObjetivo(12000, 3000, 8000), 8000, 'si tú bajas la meta, baja contigo');
  assert.equal(G.siguienteObjetivo(null, 9000), null);
});

test('R16 · lo que gastan 1.000 pasos: 74 kg → entre 33 y 49 kcal, unas 40 (Schantz 2022)', () => {
  assert.deepEqual(G.kcalPor1000(74), { min: 33, max: 49, medio: 40 });
  const y = G.ySiCaminas(74, 2000);
  assert.deepEqual(y.dia, { min: 65, max: 100 });
  cerca(y.mes.min, 0.3, 0.05); cerca(y.mes.max, 0.45, 0.06);
  assert.equal(G.ySiCaminas(null, 1000), null);
});

test('R16 · cuándo pide pegar: por la mañana si falta ayer; desde las 22:00 si falta hoy', () => {
  assert.equal(G.faltaPegar({ '2026-12-02': 4356 }, '2026-12-03', 9), false);
  assert.equal(G.faltaPegar({}, '2026-12-03', 9), true);
  assert.equal(G.faltaPegar({ '2026-12-02': 4356 }, '2026-12-03', 22), true);
});

// ── R18 ──
const serie = (hasta, n, kg0, porDia, ruido = () => 0) => Array.from({ length: n }, (_, i) => ({ fecha: G.sumarDias(hasta, i - n + 1), kg: kg0 + porDia * (i - n + 1) + ruido(i) }));
const ruido = (i) => [0.3, -0.2, 0.1, -0.4, 0.2, 0, -0.1, 0.35, -0.25, 0.15][i % 10];

test('R18 · peso: sin ruido la banda es cero y la recta sale exacta a 4, 8 y 12 semanas', () => {
  const p = G.predecirPeso(serie('2026-12-03', 42, 74.1, -0.02), '2026-12-03');
  assert.ok(p.listo);
  assert.deepEqual(p.puntos.map((x) => x.medio), [73.5, 73, 72.4]);
  assert.ok(p.puntos.every((x) => x.bajo === x.medio && x.alto === x.medio));
  assert.equal(p.puntos[1].fecha, '2027-01-28');
  cerca(p.kgSemana, -0.14, 0.001);
});

test('R18 · peso: con ruido, la banda se abre con la distancia; con 21 días y ruido, «aún no se puede decir»', () => {
  const p = G.predecirPeso(serie('2026-12-03', 42, 74.1, -0.02, ruido), '2026-12-03');
  assert.ok(p.listo);
  const [a, b, c] = p.puntos.map((x) => x.alto - x.bajo);
  assert.ok(a < b && b < c, `${a} < ${b} < ${c}`);
  assert.ok(b <= 3);
  const corto = G.predecirPeso(serie('2026-12-03', 12, 74.1, -0.02, ruido), '2026-12-03');
  assert.equal(corto.listo, false); assert.equal(corto.motivo, 'ancho');
  const pocos = G.predecirPeso(serie('2026-12-03', 4, 74.4, 0), '2026-12-03');
  assert.deepEqual([pocos.listo, pocos.motivo, pocos.faltan], [false, 'datos', 6]);
});

test('R18 · cuándo llegas: dos fechas; si el ritmo puede ser cero o del otro lado, no se puede decir', () => {
  const p = serie('2026-12-03', 42, 74.1, -0.02, ruido);
  const c = G.cuandoLlegas(p, '2026-12-03', 72);
  assert.equal(c.estado, 'fechas');
  assert.ok(c.desde < c.medio && (c.hasta == null || c.medio < c.hasta), JSON.stringify(c));
  // Sin ruido, 2,1 kg a 0,02 kg/día: 105 días.
  const exacto = G.cuandoLlegas(serie('2026-12-03', 42, 74.1, -0.02), '2026-12-03', 72);
  assert.equal(exacto.desde, G.sumarDias('2026-12-03', 105)); assert.equal(exacto.hasta, exacto.desde);
  assert.equal(G.cuandoLlegas(p, '2026-12-03', 76).estado, 'ritmo', 'baja: a 76 no llega');
  assert.equal(G.cuandoLlegas(serie('2026-12-03', 42, 74.1, 0, ruido), '2026-12-03', 72).estado, 'ritmo', 'plano');
  assert.equal(G.cuandoLlegas(p, '2026-12-03', 74.1).estado, 'ya');
  assert.equal(G.cuandoLlegas(serie('2026-12-03', 42, 74.1, -0.002), '2026-12-03', 64).estado, 'lejos');
  assert.equal(G.cuandoLlegas(serie('2026-12-03', 5, 74.1, -0.02), '2026-12-03', 72).estado, 'sin-datos');
});

test('R18 · fuerza: la e1RM de tus sesiones pasada a peso × repMin y redondeada a tus discos, a 3 y 6 semanas', () => {
  // Press de banca: 8 sesiones en 8 semanas, e1RM de 80 a 87 sin ruido; rango 8-10, RIR 2 → peso = e1RM / (1 + 10/30).
  const ses = Array.from({ length: 8 }, (_, k) => ({ fecha: G.sumarDias('2026-12-03', -7 * (7 - k)), e1rm: 80 + k }));
  const f = G.predecirFuerza(ses, '2026-12-03', { reps: 8, rir: 2, escalon: 2.5 });
  assert.ok(f.listo);
  cerca(G.pesoPara(87, 8, 2), 65.25, 0.01);
  // A 6 semanas, e1RM 93 → 69,75 → 70 (el disco más cercano).
  assert.equal(f.puntos[1].medio, 70);
  assert.ok(f.puntos[1].bajo <= 70 && f.puntos[1].alto >= 70);
  const pocas = G.predecirFuerza(ses.slice(-3), '2026-12-03', { reps: 8 });
  assert.deepEqual([pocas.listo, pocas.faltan], [false, 1]);
});

test('R18 · comprobar: dentro, debajo o encima del margen', () => {
  const p = { bajo: 73.8, alto: 74.6 };
  assert.equal(G.comprobar(p, 74.1), 'dentro');
  assert.equal(G.comprobar(p, 73.8), 'dentro');
  assert.equal(G.comprobar(p, 73.7), 'debajo');
  assert.equal(G.comprobar(p, 75), 'encima');
  assert.equal(G.comprobar(p, null), null);
  assert.deepEqual(G.aciertos([{ resultado: 'dentro' }, { resultado: 'debajo' }, {}]), { de: 2, dentro: 1 });
});

test('Revisión · sale el domingo desde las 20:00 y el lunes; una vez por semana', () => {
  assert.equal(G.semanaARevisar('2026-12-06', 19), null);
  assert.equal(G.semanaARevisar('2026-12-06', 20), '2026-11-30');
  assert.equal(G.semanaARevisar('2026-12-07', 9), '2026-11-30');
  assert.equal(G.semanaARevisar('2026-12-07', 9, ['2026-11-30']), null);
  assert.equal(G.semanaARevisar('2026-12-08', 9), null);
  assert.deepEqual(G.cambios([{ que: 'a', antes: 1, ahora: 1 }, { que: 'b', antes: 1, ahora: 2 }, { que: 'c', antes: 3, ahora: 3, siempre: true }]).map((c) => c.que), ['b', 'c']);
});
