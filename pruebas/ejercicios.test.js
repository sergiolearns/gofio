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

test('G182 · los que llevaban el agarre en el nombre se unen con su ejercicio: el catálogo ya no los lista, pero se siguen leyendo', () => {
  assert.equal(G.EJERCICIOS.length, 71);
  for (const [viejo, v] of Object.entries(G.UNIDOS)) {
    assert.ok(!G.EJERCICIOS.some((e) => e.id === viejo), viejo);
    assert.equal(G.ejercicio(viejo).id, v.a);                       // un id viejo suelto no rompe nada
    for (const [k, valor] of Object.entries(v.como)) assert.ok(G.opcionesDe(G.ejercicio(v.a)).find(([c]) => c === k)[2].includes(valor), `${viejo}: ${k}`);
  }
  assert.equal(G.nombreCorto(G.ejercicio('jalon-pecho')), 'Jalón');
  assert.equal(G.nombreCorto(G.ejercicio('extension-triceps-cuerda')), 'Extensión de tríceps');
  assert.equal(G.comoTexto(G.ejercicio('jalon-pecho'), G.UNIDOS['jalon-estrecho-neutro'].como), 'agarre neutro, manos juntas');
  assert.equal(G.comoTexto(G.ejercicio('extension-triceps-cuerda'), { mango: 'Barra' }), 'con barra');
  // Ningún nombre corto del catálogo lleva ya el agarre, las manos ni el mango.
  for (const e of G.EJERCICIOS) assert.ok(!/neutro|supin|pron|estrecho|abierto|cuerda/i.test(G.nombreCorto(e)), G.nombreCorto(e));
  // La rutina de Sergio conserva su jalón estrecho neutro, ahora como etiqueta del hueco.
  const h = G.PLANTILLA_SERGIO.dias.flatMap((d) => d.ejercicios).find((x) => x.ej === 'jalon-pecho');
  assert.deepEqual(h.como, { agarre: 'Neutro', manos: 'Juntas' });
});

test('G182 · poner al día lo guardado: series, sesiones, notas, rutina y ajustes pasan al ejercicio de ahora sin perder nada', () => {
  const d = G.ponerAlDia({
    series: [{ id: 1, ejercicioId: 'jalon-estrecho-neutro', peso: 60, reps: 10, rir: 2 }, { id: 2, ejercicioId: 'jalon-pecho', peso: 55, reps: 10, rir: 2, como: 'agarre prono, manos abiertas' }, { id: 3, ejercicioId: 'remo-barra', peso: 70, reps: 8, rir: 1 }],
    sesiones: [{ id: 'a', plan: [{ ej: 'jalon-estrecho-neutro', series: 3 }, { ej: 'curl-polea', series: 3, original: 'extension-triceps-barra' }, { ej: 'jalon-pecho', series: 3, original: 'jalon-estrecho-neutro' }] }],
    notas: { 'jalon-estrecho-neutro': { ejercicioId: 'jalon-estrecho-neutro', texto: 'Asiento en el 4' }, 'dominadas-supinas-lastradas': { ejercicioId: 'dominadas-supinas-lastradas', texto: 'vieja' }, 'dominadas-lastradas': { ejercicioId: 'dominadas-lastradas', texto: 'la buena' } },
    ajustes: {
      plantilla: { dias: [{ id: 'd1', ejercicios: [{ ej: 'jalon-estrecho-neutro', series: 3, repMin: 10, repMax: 12 }, { ej: 'remo-barra', series: 4, repMin: 8, repMax: 10 }] }] },
      cargasIniciales: { 'jalon-estrecho-neutro': 50, 'remo-barra': 60 }, comoLoHago: { 'extension-triceps-barra': { mango: 'Barra' } },
      retoquesHoy: { fecha: '2026-12-01', por: { d1: { cambios: { 'remo-barra': 'jalon-estrecho-neutro', 'jalon-estrecho-neutro': 'jalon-pecho' }, quitados: ['jalon-estrecho-neutro'], extras: ['extension-triceps-barra', 'extension-triceps-cuerda'], orden: ['jalon-estrecho-neutro', 'remo-barra'] } } },
    },
  });
  assert.deepEqual(d.series.map((s) => [s.ejercicioId, s.peso, s.como]), [['jalon-pecho', 60, 'agarre neutro, manos juntas'], ['jalon-pecho', 55, 'agarre prono, manos abiertas'], ['remo-barra', 70, undefined]]);
  assert.deepEqual(d.sesiones[0].plan, [{ ej: 'jalon-pecho', series: 3, como: { agarre: 'Neutro', manos: 'Juntas' } }, { ej: 'curl-polea', series: 3, original: 'extension-triceps-cuerda' }, { ej: 'jalon-pecho', series: 3 }]);
  assert.equal(d.notas['jalon-pecho'].texto, 'Asiento en el 4'); assert.equal(d.notas['jalon-pecho'].ejercicioId, 'jalon-pecho');
  assert.equal(d.notas['dominadas-lastradas'].texto, 'la buena');     // si ya había nota en el de ahora, manda esa
  assert.ok(!('jalon-estrecho-neutro' in d.notas) && !('dominadas-supinas-lastradas' in d.notas));
  assert.deepEqual(d.ajustes.plantilla.dias[0].ejercicios[0], { ej: 'jalon-pecho', series: 3, repMin: 10, repMax: 12, como: { agarre: 'Neutro', manos: 'Juntas' } });
  assert.deepEqual(d.ajustes.cargasIniciales, { 'remo-barra': 60, 'jalon-pecho': 50 });
  assert.deepEqual(d.ajustes.comoLoHago, { 'extension-triceps-cuerda': { mango: 'Barra' } });
  const r = d.ajustes.retoquesHoy.por.d1;
  assert.deepEqual(r.cambios, { 'remo-barra': 'jalon-pecho' });
  assert.deepEqual([r.quitados, r.extras, r.orden], [['jalon-pecho'], ['extension-triceps-cuerda'], ['jalon-pecho', 'remo-barra']]);
  // Pasarlo otra vez no cambia nada, y con datos vacíos no rompe.
  const copia = JSON.stringify(d); assert.equal(JSON.stringify(G.ponerAlDia(d)), copia);
  assert.deepEqual(G.ponerAlDia({}), {});
});

test('R9 v1.9 · las partes sin objetivo (trapecio, lumbares, antebrazo, aductores, tibial) se cuentan aparte y no tocan las cuentas de siempre', () => {
  assert.deepEqual([...G.PARTES_SIN_OBJETIVO].sort(), ['aductores', 'antebrazo', 'lumbares', 'tibial', 'trapecio']);
  const plan = [{ ej: 'sentadilla-hack', series: 4 }, { ej: 'remo-barra', series: 3 }, { ej: 'peso-muerto-rumano', series: 3 }, { ej: 'hiperextensiones', series: 2 }, { ej: 'curl-martillo', series: 3 }, { ej: 'press-banca', series: 4 }];
  assert.deepEqual(G.volumenExtra(plan), { antebrazo: 1.5, aductores: 2, trapecio: 1.5, lumbares: 3.5, tibial: 0 });
  // Series sueltas, como en «Mi semana».
  assert.equal(G.volumenExtra([{ ejercicioId: 'face-pull' }, { ejercicioId: 'face-pull' }]).trapecio, 1);
  // Un ejercicio tuyo: de sus partes marcadas.
  const e = G.ejercicioPropio({ id: 'mio-9', nombre: 'Encogimientos', equipo: 'mancuernas', parecidoA: 'remo-mancuerna', partes: { principal: ['trapecio'], ayuda: ['antebrazo', 'dorsal'] } });
  assert.deepEqual(G.extraDe(e), { antebrazo: 0.5, trapecio: 1 });
  assert.equal(G.volumenExtra([{ ej: 'mio-9', series: 3 }], { ...G.CATALOGO, 'mio-9': e }).trapecio, 3);
  // Las cuentas de R9 no cambian: la sentadilla sigue sin sumar a ningún músculo nuevo y el dibujo sí enciende los aductores.
  assert.deepEqual(Object.keys(G.volumen(plan)).sort(), [...G.IDS_MUSCULOS].sort());
  assert.ok(G.partesDe(G.ejercicio('sentadilla-hack')).ayuda.includes('aductores'));
  assert.ok(G.partesDe(G.ejercicio('hiperextensiones')).principal.includes('lumbares'));
});

test('G182 · un ejercicio tuyo borrado sale de las listas y su historial se sigue leyendo', () => {
  const e = G.ejercicioPropio({ id: 'mio-borrar', nombre: 'De prueba', equipo: 'polea', parecidoA: 'curl-polea', partes: { principal: ['biceps'], ayuda: [] } });
  G.registrarEjercicio(e);
  assert.ok(G.ejerciciosDeGrupo('brazos').some((x) => x.id === 'mio-borrar'));
  G.registrarEjercicio({ ...e, nombre: 'Cambiado' });
  assert.equal(G.ejercicio('mio-borrar').nombre, 'Cambiado'); assert.equal(G.EJERCICIOS.filter((x) => x.id === 'mio-borrar').length, 1);
  G.registrarEjercicio({ ...e, oculto: true });
  assert.ok(!G.ejerciciosDeGrupo('brazos').some((x) => x.id === 'mio-borrar'));
  assert.ok(!G.sustitutos('curl-polea').some((x) => x.id === 'mio-borrar'));
  assert.equal(G.ejercicio('mio-borrar').nombre, 'De prueba');     // lo apuntado con él no se rompe
  assert.equal(G.EJERCICIOS.length, 71);
});
