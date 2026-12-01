// G178 · Los ejercicios y el esfuerzo: hermanos (mismo movimiento, otro material), cómo lo haces, tus ejercicios y cómo aprietas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/cerebro/index.js';

test('G178 · hermanos: el mismo movimiento con otro material, él incluido y sin materiales repetidos', () => {
  const ids = (id) => G.hermanos(id).map((e) => e.id);
  assert.deepEqual(ids('press-inclinado-mancuernas').sort(), ['press-convergente', 'press-inclinado-barra', 'press-inclinado-mancuernas', 'press-smith-inclinado'].sort());
  assert.deepEqual(ids('press-banca').sort(), ['press-banca', 'press-banca-smith', 'press-pecho-maquina', 'press-plano-mancuernas'].sort());
  assert.deepEqual(ids('jalon-pecho').sort(), ['jalon-maquina', 'jalon-pecho']);
  assert.deepEqual(ids('remo-polea-sentado'), ['remo-polea-sentado']);
  for (const e of G.EJERCICIOS) {
    const hs = G.hermanos(e.id), mats = hs.map((h) => G.materialDe(h));
    assert.ok(hs.some((h) => h.id === e.id), `${e.id} está entre sus hermanos`);
    assert.equal(new Set(mats).size, mats.length, `${e.id}: dos hermanos con el mismo material (${mats})`);
    for (const h of hs) assert.deepEqual(G.hermanos(h.id).map((x) => x.id), hs.map((x) => x.id), `${e.id} y ${h.id} ven la misma familia`);
  }
});

test('G178 · a una mano: la pareja va y vuelve, y es otro ejercicio (otro historial)', () => {
  assert.deepEqual(G.aUnaMano('remo-polea-sentado'), { id: 'remo-polea-unilateral', activo: false, titulo: 'A una mano' });
  assert.deepEqual(G.aUnaMano('remo-polea-unilateral'), { id: 'remo-polea-sentado', activo: true, titulo: 'A una mano' });
  assert.equal(G.aUnaMano('extension-cuadriceps').titulo, 'A una pierna');
  assert.equal(G.aUnaMano('press-banca'), null);
  for (const e of G.EJERCICIOS) { const u = G.aUnaMano(e.id); if (u) { assert.ok(G.CATALOGO[u.id], u.id); assert.equal(G.aUnaMano(u.id).id, e.id); } }
});

test('G178 · cómo lo haces: opciones con su valor de siempre, y la frase corta', () => {
  const remo = G.ejercicio('remo-polea-sentado');
  assert.deepEqual(G.opcionesDe(remo).map(([k]) => k), ['agarre', 'manos']);
  assert.deepEqual(G.comoDe(remo), { agarre: 'Neutro', manos: 'A los hombros' });
  assert.equal(G.comoTexto(remo, { manos: 'Juntas' }), 'agarre neutro, manos juntas');
  // Un valor que no existe no se cuela: vuelve al de siempre.
  assert.equal(G.comoDe(remo, { agarre: 'Con los pies' }).agarre, 'Neutro');
  // La prensa se llama «Prensa»: los pies bajos son una etiqueta, no parte del nombre.
  assert.equal(G.nombreCorto(G.ejercicio('prensa')), 'Prensa');
  assert.equal(G.comoDe(G.ejercicio('prensa')).pies, 'Bajos');
  assert.equal(G.comoTexto(G.ejercicio('prensa')), 'pies bajos');
  assert.equal(G.comoTexto(G.ejercicio('press-inclinado-mancuernas')), 'agarre prono, banco a 30°');
  // Sin etiquetas, sin frase.
  assert.equal(G.comoTexto(G.ejercicio('extension-cuadriceps')), '');
  // Toda opción trae su valor de siempre entre las opciones.
  for (const e of G.EJERCICIOS) for (const [k, t, ops, def] of G.opcionesDe(e)) assert.ok(k && t && ops.includes(def), `${e.id}: ${k}`);
});

test('G178 · las partes del dibujo: cada músculo de las reglas tiene las suyas y las cuentas salen por músculo', () => {
  for (const m of G.IDS_MUSCULOS) assert.ok(G.PARTES_DE[m]?.length, m);
  const todas = G.PARTES.map(([p]) => p);
  assert.equal(new Set(todas).size, 23);
  for (const ps of Object.values(G.PARTES_DE)) for (const p of ps) assert.ok(todas.includes(p), p);
  assert.deepEqual(G.musculosDePartes({ principal: ['dorsal', 'trapecio'], ayuda: ['biceps', 'espalda-alta', 'lumbares'] }), { biceps: 0.5, dorsal: 1 });
  // El press inclinado: el pecho alto es lo que más trabaja; el resto del pecho ayuda.
  const inc = G.partesDe(G.ejercicio('press-inclinado-mancuernas'));
  assert.ok(inc.principal.includes('pecho-alto') && !inc.principal.includes('pecho') && inc.ayuda.includes('pecho'));
  // Todo el catálogo enciende algo.
  for (const e of G.EJERCICIOS) assert.ok(G.partesDe(e).principal.length, e.id);
});

test('G178 · tu ejercicio: nombre, material, a cuál se parece y las partes; R9 sale de las partes', () => {
  const e = G.ejercicioPropio({ id: 'mio-1', nombre: '  Pullover en máquina  ', equipo: 'maquina', parecidoA: 'pullover-polea', partes: { principal: ['dorsal'], ayuda: ['triceps', 'dorsal'] } });
  assert.equal(e.nombre, 'Pullover en máquina');
  assert.equal(e.patron, 'pullover'); assert.equal(e.tipo, G.ejercicio('pullover-polea').tipo);
  assert.deepEqual(e.musculos, { triceps: 0.5, dorsal: 1 });
  assert.deepEqual(e.partes, { principal: ['dorsal'], ayuda: ['triceps'] });
  assert.ok(e.propio);
  assert.deepEqual(G.partesDe(e), { principal: ['dorsal'], ayuda: ['triceps'] });
  assert.deepEqual(G.hermanos('mio-1', [...G.EJERCICIOS, e], { ...G.CATALOGO, 'mio-1': e }).map((x) => x.id), ['mio-1']);
  // Con músculos en vez de partes también vale (0,5 lo que ayuda, 1 lo que más trabaja).
  assert.deepEqual(G.ejercicioPropio({ id: 'mio-2', nombre: 'X', equipo: 'polea', parecidoA: 'curl-polea', principal: ['biceps'], ayuda: ['biceps', 'dorsal'] }).musculos, { dorsal: 0.5, biceps: 1 });
  assert.throws(() => G.ejercicioPropio({ id: 'a', nombre: ' ', equipo: 'maquina', parecidoA: 'prensa', partes: { principal: ['vastos'] } }), /nombre/);
  assert.throws(() => G.ejercicioPropio({ id: 'a', nombre: 'A', equipo: 'gomas', parecidoA: 'prensa', partes: { principal: ['vastos'] } }), /material/);
  assert.throws(() => G.ejercicioPropio({ id: 'a', nombre: 'A', equipo: 'maquina', parecidoA: 'prensa', partes: { principal: [], ayuda: ['vastos'] } }), /más trabaja/);
});

test('G178 · tu ejercicio solo de partes que Gofio aún no cuenta (trapecio): no suma series y sale en el grupo del que se parece', () => {
  const e = G.ejercicioPropio({ id: 'mio-3', nombre: 'Encogimientos', equipo: 'mancuernas', parecidoA: 'remo-mancuerna', partes: { principal: ['trapecio'], ayuda: [] } });
  assert.deepEqual(e.musculos, {});
  const cat = { ...G.CATALOGO, 'mio-3': e };
  assert.ok(Object.values(G.volumen([{ ej: 'mio-3', series: 3 }], cat)).every((v) => v === 0));
  assert.ok(G.ejerciciosDeGrupo('espalda', [], [...G.EJERCICIOS, e]).some((x) => x.id === 'mio-3'));
  assert.ok(!G.ejerciciosDeGrupo('pecho', [], [...G.EJERCICIOS, e]).some((x) => x.id === 'mio-3'));
});

test('R27 v1.9 · cómo aprietas: con margen, a tope y bajando (la primera) o la última a tope; nunca en días suaves', () => {
  assert.deepEqual(G.MODOS_ESFUERZO.map(([k]) => k), ['margen', 'tope', 'ultima']);
  const serie = (modo, n, extra) => [0, 1, 2].map((k) => G.alFalloPorModo(modo, k, n, extra));
  assert.deepEqual(serie('margen', 3), [false, false, false]);
  assert.deepEqual(serie('tope', 3), [true, false, false]);
  assert.deepEqual(serie('ultima', 3), [false, false, true]);
  assert.deepEqual(serie('tope', 3, { suave: true }), [false, false, false]);
  assert.deepEqual(serie('ultima', 3, { suave: true }), [false, false, false]);
  assert.equal(G.alFalloPorModo('ultima', 0, 1), true);
  assert.equal(G.alFalloPorModo('lo-que-sea', 0, 3), false);
});

test('R29 v1.9 · tras una serie al fallo no hay holgura: la siguiente, con margen, baja lo que diga la cuenta', () => {
  const sig = (hecha) => G.siguienteSerie({ hecha, repsObjetivo: 10, repMin: 8, repMax: 10, tipo: 'multi', escalon: 2.5, mejorReciente: 0, anteriores: [] });
  // 45 × 10 al fallo: repetir 45 × 10 dejando 1-2 no sale. Antes decía «igual».
  const a = sig({ peso: 45, reps: 10, rir: 0 });
  assert.equal(a.senal, 'baja'); assert.equal(a.peso, 42.5); assert.equal(a.reps, 10);
  // La misma serie dejando 1 no cambia: la holgura de siempre.
  assert.equal(sig({ peso: 45, reps: 10, rir: 1 }).senal, 'igual');
  // Al fallo pero con 2 de más sobre el objetivo: equivale a 10 dejando 2, se queda.
  assert.equal(sig({ peso: 45, reps: 12, rir: 0 }).senal, 'igual');
  // Nunca baja más de un 25 % de golpe.
  assert.ok(sig({ peso: 100, reps: 3, rir: 0 }).peso >= 75);
});
