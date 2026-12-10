// G178 · Los ejercicios y el esfuerzo: hermanos (mismo movimiento, otro material), cómo lo haces, tus ejercicios y cómo aprietas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/cerebro/index.js';

test('G178, G187 · hermanos: el mismo movimiento con otro material o lado, él incluido y sin variantes repetidas', () => {
  const ids = (id) => G.hermanos(id).map((e) => e.id);
  assert.deepEqual(ids('press-inclinado-mancuernas').sort(), ['press-convergente', 'press-inclinado-barra', 'press-inclinado-mancuernas', 'press-smith-inclinado'].sort());
  assert.deepEqual(ids('press-banca').sort(), ['press-banca', 'press-banca-smith', 'press-pecho-maquina', 'press-plano-mancuernas'].sort());
  assert.deepEqual(ids('jalon-pecho').sort(), ['jalon-maquina', 'jalon-pecho', 'jalon-unilateral']);
  // G187 · El remo es un movimiento: barra, mancuernas (a dos y a una), Smith, máquina con apoyo y polea (Gironda y a una mano).
  assert.deepEqual(ids('remo-polea-sentado').sort(), ['remo-barra', 'remo-maquina-pecho', 'remo-mancuerna', 'remo-mancuernas', 'remo-polea-sentado', 'remo-polea-unilateral', 'remo-smith'].sort());
  for (const e of G.EJERCICIOS) {
    const hs = G.hermanos(e.id), vs = hs.map((h) => G.varianteDe(h));
    assert.ok(hs.some((h) => h.id === e.id), `${e.id} está entre sus hermanos`);
    assert.equal(new Set(vs).size, vs.length, `${e.id}: dos variantes iguales (${vs})`);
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
  assert.deepEqual(G.comoDe(remo), { agarre: 'Neutro', manos: 'Juntas' });   // G265: el Gironda, con el triángulo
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
  assert.deepEqual(G.musculosDePartes({ principal: ['dorsal', 'trapecio'], ayuda: ['biceps', 'espalda-alta', 'lumbares'] }), { biceps: 0.5, lumbares: 0.5, dorsal: 1, trapecio: 1 });
  assert.equal(Object.keys(G.MUSCULO_DE).length, 23);   // toda parte del dibujo cuenta para algún músculo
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

test('G183 · tu ejercicio de un músculo pequeño (trapecio): suma sus series y sale en su grupo', () => {
  const e = G.ejercicioPropio({ id: 'mio-3', nombre: 'Encogimientos en multipower', equipo: 'smith', parecidoA: 'remo-mancuerna', partes: { principal: ['trapecio'], ayuda: ['antebrazo'] } });
  assert.deepEqual(e.musculos, { antebrazo: 0.5, trapecio: 1 });
  const cat = { ...G.CATALOGO, 'mio-3': e }, v = G.volumen([{ ej: 'mio-3', series: 3 }], cat);
  assert.equal(v.trapecio, 3); assert.equal(v.antebrazo, 1.5); assert.equal(v.dorsal, 0);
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
  assert.equal(G.EJERCICIOS.length, 93);   // G187: 82 + 12 variantes nuevas; G261: brazos rectos, con el pullover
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
    series: [{ id: 1, ejercicioId: 'jalon-estrecho-neutro', peso: 60, reps: 10, rir: 2 }, { id: 2, ejercicioId: 'jalon-pecho', peso: 55, reps: 10, rir: 2, como: 'agarre prono, manos abiertas' }, { id: 3, ejercicioId: 'remo-barra', peso: 70, reps: 8, rir: 1 }, { id: 4, ejercicioId: 'jalon-pecho', peso: 50, reps: 12, rir: 2 }, { id: 5, ejercicioId: 'dominadas-lastradas', peso: 10, reps: 8, rir: 1 }],
    sesiones: [{ id: 'a', plan: [{ ej: 'jalon-estrecho-neutro', series: 3 }, { ej: 'curl-polea', series: 3, original: 'extension-triceps-barra' }, { ej: 'jalon-pecho', series: 3, original: 'jalon-estrecho-neutro' }] }],
    notas: { 'jalon-estrecho-neutro': { ejercicioId: 'jalon-estrecho-neutro', texto: 'Asiento en el 4' }, 'dominadas-supinas-lastradas': { ejercicioId: 'dominadas-supinas-lastradas', texto: 'vieja' }, 'dominadas-lastradas': { ejercicioId: 'dominadas-lastradas', texto: 'la buena' } },
    ajustes: {
      plantilla: { dias: [{ id: 'd1', ejercicios: [{ ej: 'jalon-estrecho-neutro', series: 3, repMin: 10, repMax: 12 }, { ej: 'remo-barra', series: 4, repMin: 8, repMax: 10 }] }] },
      cargasIniciales: { 'jalon-estrecho-neutro': 50, 'remo-barra': 60 }, comoLoHago: { 'extension-triceps-barra': { mango: 'Barra' } },
      retoquesHoy: { fecha: '2026-12-01', por: { d1: { cambios: { 'remo-barra': 'jalon-estrecho-neutro', 'jalon-estrecho-neutro': 'jalon-pecho' }, quitados: ['jalon-estrecho-neutro'], extras: ['extension-triceps-barra', 'extension-triceps-cuerda'], orden: ['jalon-estrecho-neutro', 'remo-barra'] } } },
    },
  });
  assert.deepEqual(d.series.map((s) => [s.ejercicioId, s.peso, s.como]), [['jalon-pecho', 60, 'agarre neutro, manos juntas'], ['jalon-pecho', 55, 'agarre prono, manos abiertas'], ['remo-barra', 70, undefined],
    // G183 · las antiguas del ejercicio al que se unen llevan lo de siempre, para que un agarre no se mezcle con otro
    ['jalon-pecho', 50, 'agarre prono, manos a los hombros'], ['dominadas-lastradas', 10, 'agarre prono, manos a los hombros']]);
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

test('R9 v1.9 (G183) · trapecio, lumbares, antebrazo, aductores y tibial cuentan como músculos, con un mínimo de 4 por objetivo', () => {
  assert.equal(G.IDS_MUSCULOS.length, 17);
  assert.deepEqual(G.MENORES, ['trapecio', 'lumbares', 'antebrazo', 'aductores', 'tibial']);
  assert.deepEqual(G.franjaDe('trapecio'), { min: 4, max: 20 }); assert.deepEqual(G.franjaDe('pecho'), { min: 10, max: 20 }); assert.deepEqual(G.franjaDe(null), G.FRANJA);
  assert.deepEqual([3.5, 4, 9, 21].map((v) => G.estadoVolumen(v, 'aductores')), ['bajo-minimo', 'en-franja', 'en-franja', 'alto']);
  assert.deepEqual([3.5, 4, 10].map((v) => G.estadoVolumen(v, 'pecho')), ['bajo-minimo', 'bajo', 'en-franja']);
  assert.deepEqual([3.5, 4, 10].map((v) => G.estadoVolumen(v)), ['bajo-minimo', 'bajo', 'en-franja']);          // sin músculo, como siempre
  // Lo que les dan los ejercicios de siempre (medio grano) y los suyos (uno entero).
  const v = G.volumen([{ ej: 'sentadilla-hack', series: 4 }, { ej: 'remo-barra', series: 3 }, { ej: 'peso-muerto-rumano', series: 3 }, { ej: 'hiperextensiones', series: 2 }, { ej: 'curl-martillo', series: 3 }, { ej: 'face-pull', series: 2 },
    { ej: 'encogimientos-mancuernas', series: 3 }, { ej: 'curl-muneca-barra', series: 2 }, { ej: 'aductores-maquina', series: 3 }, { ej: 'tibial-maquina', series: 2 }, { ej: 'extension-lumbar-maquina', series: 2 }]);
  // G187 · Con lo que sujeta: el remo con barra suma lumbares y antebrazo; el peso muerto rumano y los encogimientos, antebrazo.
  assert.deepEqual([v.aductores, v.trapecio, v.lumbares, v.antebrazo, v.tibial], [5, 5.5, 6, 8, 2]);
  assert.equal(v.cuadriceps, 4); assert.equal(v.dorsal, 3); assert.equal(v.isquios, 5);                              // lo de siempre no cambia
  // Cada pequeño tiene al menos un ejercicio que lo trabaja de lleno, y sale en su grupo de la tolva.
  for (const m of G.MENORES) assert.ok(G.EJERCICIOS.some((e) => e.musculos[m] === 1), m);
  for (const [id, grupo] of [['encogimientos-barra', 'espalda'], ['extension-lumbar-maquina', 'espalda'], ['curl-muneca-barra', 'brazos'], ['aductores-maquina', 'pierna'], ['tibial-polea', 'pierna']]) assert.ok(G.ejerciciosDeGrupo(grupo).some((e) => e.id === id), id);
  // El dibujo los enciende y el tostado sabe qué articulación piden.
  assert.ok(G.partesDe(G.ejercicio('sentadilla-hack')).ayuda.includes('aductores'));
  assert.deepEqual(G.partesDe(G.ejercicio('encogimientos-barra')), { principal: ['trapecio'], ayuda: [], sujeta: ['antebrazo'] });   // G187: la barra se sujeta
  // La propuesta de rutina (R25) no los persigue: no infla remos ni sentadillas para dárselo.
  const antes = G.volumenPlantilla(G.PLANTILLA_SERGIO);
  // G187 · Con lo que sujeta, la rutina de Sergio ya da lumbares (remo con barra y rumano) y antebrazo (dominadas, remo y rumano).
  assert.deepEqual([antes.trapecio, antes.lumbares, antebrazoDe(antes), antes.aductores, antes.tibial], [3.5, 3.5, 5, 5, 0]);
});
const antebrazoDe = (v) => v.antebrazo;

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
  assert.equal(G.EJERCICIOS.length, 93);   // G187: 82 + 12 variantes nuevas; G261: brazos rectos, con el pullover
});

test('G183 · el peso mira la última vez que lo hiciste así: cada agarre, su historial; lo antiguo sin etiqueta vale para todos', () => {
  const series = [{ id: 1, peso: 50, como: 'agarre prono, manos a los hombros' }, { id: 2, peso: 60, como: 'agarre neutro, manos juntas' }, { id: 3, peso: 40 }];
  const con = (como) => series.filter(G.hechoAsi(como)).map((s) => s.id);
  assert.deepEqual(con('agarre neutro, manos juntas'), [2, 3]);
  assert.deepEqual(con('agarre prono, manos a los hombros'), [1, 3]);
  assert.deepEqual(con('agarre supino, manos juntas'), [3]);          // nunca hecho así: solo queda lo que no se sabe
  assert.deepEqual(con(null), [1, 2, 3]); assert.deepEqual(con(''), [1, 2, 3]);   // sin etiqueta que buscar, todo
});

test('R29 v1.9 (G183) · con lastre la cuenta va sobre tu peso más el lastre', () => {
  const sig = (hecha, cuerpo, extra = {}) => G.siguienteSerie({ hecha, repsObjetivo: 8, repMin: 6, repMax: 8, tipo: 'multi', escalon: 2.5, mejorReciente: 0, anteriores: [], cuerpo, ...extra });
  // 10 kg de lastre × 8 al fallo, con 75 kg de cuerpo: son 85 × 8. Fuerza 85 × (1 + 8 ÷ 30) = 107,7; menos el 2 % = 105,5;
  // para 8 dejando 1-2 → 105,5 ÷ (1 + 9,5 ÷ 30) = 80,1 → 5 de lastre. Sin contar el cuerpo decía «igual».
  assert.deepEqual([sig({ peso: 10, reps: 8, rir: 0 }, 75).peso, sig({ peso: 10, reps: 8, rir: 0 }, 75).senal], [5, 'baja']);
  assert.equal(sig({ peso: 10, reps: 8, rir: 0 }, 0).senal, 'igual');
  // Te quedaste en 6 al fallo: fuera el lastre. Nunca por debajo de 0 (tu peso solo).
  assert.equal(sig({ peso: 10, reps: 6, rir: 0 }, 75).peso, 0);
  assert.equal(sig({ peso: 2.5, reps: 3, rir: 0 }, 75).peso, 0);
  assert.equal(sig({ peso: 0, reps: 5, rir: 0 }, 75).peso, 0);
  // Con el objetivo cumplido y su reserva, igual.
  assert.equal(sig({ peso: 10, reps: 8, rir: 2 }, 75).senal, 'igual');
  // Sobraban 10: fuerza 85 × (1 + 18 ÷ 30) = 136; menos el 2 % = 133,3; para 8 → 101,2 → 25 de lastre. El tope del 25 % va
  // sobre el total (85 → 106, 30 de lastre); sin contar el cuerpo se quedaba en 12,5.
  const sube = sig({ peso: 10, reps: 8, rir: 4, sobraban: 10 }, 75);
  assert.deepEqual([sube.senal, sube.peso], ['sube', 25]);
  assert.equal(sig({ peso: 10, reps: 8, rir: 4, sobraban: 10 }, 0).peso, 12.5);
  // La seguridad (un 10 % sobre tu mejor fuerza reciente) también va con el cuerpo sumado.
  assert.ok(sig({ peso: 10, reps: 8, rir: 4, sobraban: 10 }, 75, { mejorReciente: G.e1rm(85, 8, 2) }).peso <= sube.peso);
  // Un ejercicio sin lastre no cambia: sin `cuerpo`, la cuenta de siempre.
  const normal = { hecha: { peso: 100, reps: 7, rir: 0 }, repsObjetivo: 10, repMin: 8, repMax: 10, tipo: 'multi', escalon: 5, mejorReciente: 0, anteriores: [] };
  assert.deepEqual(G.siguienteSerie(normal), G.siguienteSerie({ ...normal, cuerpo: 0 })); assert.equal(G.siguienteSerie(normal).peso, 85);
  // El ejemplo del libro (hack con 100, rango 8-10, objetivo 8, al fallo, discos de 5): con 10 → 100; con 9 u 8 → 95; con 7 o 6 → 90; con 5 o 4 → 85.
  assert.deepEqual([10, 9, 8, 7, 6, 5, 4].map((r) => G.siguienteSerie({ ...normal, repsObjetivo: 8, hecha: { peso: 100, reps: r, rir: 0 } }).peso), [100, 95, 95, 90, 90, 85, 85]);
});

test('R29 v1.9 (G183) · «¿cuántas más?»: con el número de verdad el peso sube lo que toca, y la serie se sigue guardando con 4', () => {
  const sig = (sobraban) => G.siguienteSerie({ hecha: { peso: 40, reps: 10, rir: 4, ...(sobraban ? { sobraban } : {}) }, repsObjetivo: 10, repMin: 8, repMax: 10, tipo: 'multi', escalon: 2.5, mejorReciente: 0, anteriores: [] });
  const [con4, con6, con8, con10] = [sig(null), sig(6), sig(8), sig(10)].map((r) => r.peso);
  assert.ok(con4 < con6 && con6 < con8 && con8 <= con10, `${con4} ${con6} ${con8} ${con10}`);
  assert.equal(con4, sig(4).peso);                       // decir 4 es lo mismo que «4 o más» de antes
  assert.ok(con10 <= 50);                                // nunca más de un 25 % de golpe
  assert.equal(sig(25).peso, con10);                     // y la reserva no pasa de 10
  // La fuerza estimada (R11) no ve el número: usa el 4 con el que se guarda la serie.
  assert.equal(G.e1rm(40, 10, 4), 40 * (1 + 14 / 30));
});

test('R25 (G184) · la propuesta de rutina también busca el mínimo de los cinco pequeños, sin pasarse de tiempo ni dejar cortos a los doce', () => {
  const series = (p) => p.dias.map((d) => d.ejercicios.reduce((s, e) => s + e.series, 0));
  const directos = (p) => p.dias.flatMap((d) => d.ejercicios).filter((e) => G.MENORES.some((m) => G.ejercicio(e.ej).musculos[m] === 1));
  // Con tiempo (4 días de 75 min, 5 de 60, 6 de 90, 3 de 90): los cinco llegan a 4 con ejercicios suyos.
  for (const [dias, minutos] of [[4, 75], [5, 60], [6, 90], [3, 90]]) {
    const p = G.proponerRutina({ dias, minutos, objetivo: 'recomposicion' }), v = G.volumenPlantilla(p);
    for (const m of G.MENORES) assert.ok(v[m] >= 4, `${dias} días de ${minutos}: ${m} ${v[m]}`);
    assert.ok(directos(p).length >= 1, `${dias} días de ${minutos}: lleva trabajo directo`);   // G187: lo que sujeta ya cubre parte
    for (const e of directos(p)) assert.ok(e.series >= 2 && e.series <= 5 && G.ejercicio(e.ej).tipo === 'aislamiento', e.ej);
    // Nadie pasa de R10 en un día, ningún día repite movimiento de los pequeños, y los doce no bajan de la franja por cederles series.
    for (const d of p.dias) {
      const vd = G.volumen(d.ejercicios);
      for (const m of G.IDS_MUSCULOS) assert.ok(vd[m] <= G.TOPE_SESION, `${d.nombre}: ${m} ${vd[m]}`);
      const pats = d.ejercicios.filter((e) => G.MENORES.some((m) => G.ejercicio(e.ej).musculos[m] === 1)).map((e) => G.ejercicio(e.ej).patron);
      assert.equal(new Set(pats).size, pats.length, d.nombre);
    }
    for (const m of ['pecho', 'dorsal', 'hombro-lateral', 'biceps', 'triceps', 'cuadriceps', 'isquios']) assert.ok(v[m] >= 10, `${dias} días de ${minutos}: ${m} ${v[m]}`);
  }
  // El tiempo manda: ninguna sesión se alarga por ellos (mismas series por día que caben en los minutos).
  assert.ok(series(G.proponerRutina({ dias: 4, minutos: 75 })).every((n) => n <= 25));
  assert.ok(series(G.proponerRutina({ dias: 5, minutos: 60 })).every((n) => n <= 20));
  // Con poco tiempo (3 días de 45 min) primero van los doce: no se añade nada para los pequeños.
  assert.equal(directos(G.proponerRutina({ dias: 3, minutos: 45 })).length, 0);
  assert.equal(directos(G.proponerRutina({ dias: 2, minutos: 60 })).length, 0);
});

// ── G187 · Las variantes: el movimiento y cómo lo haces (R22 y R9, libro 1.10) ───────────────────────────
test('G187 · solo las variantes con sentido: el press de banca no lleva «a una»; el remo y el curl, sí', () => {
  assert.deepEqual(G.ladosDe('press-banca', 'mancuernas'), ['dos']);
  assert.deepEqual(G.ladosDe('press-banca', 'barra'), ['dos']);
  assert.deepEqual(G.ladosDe('remo-barra', 'barra'), ['dos']);
  assert.deepEqual(G.ladosDe('remo-barra', 'mancuernas').sort(), ['dos', 'una']);
  assert.deepEqual(G.ladosDe('remo-barra', 'polea').sort(), ['dos', 'una']);
  assert.deepEqual(G.ladosDe('curl-polea', 'mancuernas').sort(), ['alterno', 'dos']);
  assert.deepEqual(G.posturasDe('press-militar-maquina', 'mancuernas', 'dos').sort(), ['de pie', 'sentado']);
  // Ningún press, sentadilla con barra, dominada ni peso muerto a una mano.
  for (const e of G.EJERCICIOS) if (/^(empuje|tiron-vertical|bisagra|encogimiento|pullover|aperturas)/.test(e.patron) && !e.propio) assert.equal(G.ladoDe(e) === 'dos' || e.id === 'jalon-unilateral', true, e.id);
  // La variante más parecida: mancuernas a una en el remo; si pides «a una» donde no existe, a dos.
  assert.equal(G.varianteCon('remo-barra', { equipo: 'mancuernas', lado: 'una' }).id, 'remo-mancuerna');
  assert.equal(G.varianteCon('press-banca', { equipo: 'mancuernas', lado: 'una' }).id, 'press-plano-mancuernas');
  assert.equal(G.varianteCon('press-militar-barra', { equipo: 'mancuernas', postura: 'de pie' }).id, 'press-militar-mancuernas-de-pie');
  // Una fila por movimiento, y cada movimiento con sus variantes.
  const mv = G.movimientos();
  assert.ok(mv.length < G.EJERCICIOS.length);
  assert.equal(mv.find((m) => m.nombre === 'Remo').variantes.length, 7);
  assert.equal(G.varianteDe(G.ejercicio('remo-mancuerna')), 'Mancuernas, a una mano');
  assert.equal(G.varianteDe(G.ejercicio('prensa-una')), 'Máquina, a una pierna');
  assert.equal(G.varianteDe(G.ejercicio('press-militar-barra')), 'Barra, de pie');
});

test('G187 · lo que sujeta según el material: de pie con barra, lumbares y antebrazo; con apoyo, nada', () => {
  const remoBarra = G.ejercicio('remo-barra'), remoApoyo = G.ejercicio('remo-maquina-pecho');
  assert.equal(remoBarra.musculos.lumbares, 0.5); assert.equal(remoBarra.musculos.antebrazo, 0.5);
  assert.equal(remoApoyo.musculos.lumbares, undefined); assert.equal(remoApoyo.musculos.antebrazo, undefined);
  // Lo principal y lo que ayuda no cambia con el material (Haugen 2023).
  for (const m of ['dorsal', 'biceps', 'hombro-posterior', 'trapecio']) assert.equal(remoBarra.musculos[m], remoApoyo.musculos[m], m);
  // Press militar de pie con barra: lumbares y abdomen; sentado, no. En Smith y máquina, nada.
  assert.deepEqual(['lumbares', 'abdomen'].map((m) => G.ejercicio('press-militar-barra').musculos[m]), [0.5, 0.5]);
  assert.deepEqual(['lumbares', 'abdomen'].map((m) => G.ejercicio('press-militar-barra-sentado').musculos[m]), [undefined, undefined]);
  assert.deepEqual(G.ejercicio('press-militar-smith').sujeta, []);
  // A una pierna y de pie, el glúteo medio (ya ayudaba: no se cuenta dos veces); la prensa a una pierna, con respaldo, no.
  assert.equal(G.ejercicio('sentadilla-bulgara').musculos.gluteo, 0.5);
  assert.ok(G.partesDe(G.ejercicio('sentadilla-bulgara')).sujeta.includes('gluteo-medio'));
  assert.deepEqual(G.ejercicio('prensa-una').sujeta, []);
  // Solo en el dibujo: el bíceps en el press con mancuernas (no cuenta).
  const pm = G.ejercicio('press-plano-mancuernas');
  assert.ok(pm.sujeta.includes('biceps')); assert.equal(pm.musculos.biceps, undefined);
  assert.deepEqual(G.partesDe(pm).sujeta, ['biceps']);
  // Lo que ya era principal no baja: los encogimientos con barra siguen dando 1 al trapecio.
  assert.equal(G.ejercicio('encogimientos-barra').musculos.trapecio, 1);
});

test('G187 · el primer peso en una variante nueva sale de la que sí has hecho, solo donde hay estudio', () => {
  // Saeterbakken 2011: con mancuernas, el par un 17 % menos que con barra; Smith, un 3 % menos que la barra.
  assert.ok(Math.abs(G.pesoDesde('press-banca', 60, 'press-plano-mancuernas') - 24.9) < 1e-9);
  assert.ok(Math.abs(G.pesoDesde('press-banca', 60, 'press-banca-smith') - 58.2) < 1e-9);
  assert.ok(Math.abs(G.pesoDesde('press-plano-mancuernas', 25, 'press-banca') - 25 * 2 / 0.83) < 1e-9);
  // A una mano en polea, la mitad; con mancuernas, el peso ya es por mancuerna.
  assert.equal(G.pesoDesde('remo-polea-sentado', 60, 'remo-polea-unilateral'), 30);
  assert.equal(G.pesoDesde('remo-mancuernas', 26, 'remo-mancuerna'), 26);
  // Sin estudio, nada: lo pone él.
  assert.equal(G.pesoDesde('remo-barra', 60, 'remo-maquina-pecho'), null);
  assert.equal(G.pesoDesde('sentadilla-barra', 100, 'sentadilla-smith'), null);
  assert.equal(G.pesoDesde('press-banca', 60, 'remo-barra'), null);
});

test('G187 · a una mano: una serie son los dos lados (cuenta 1) y dura más (4 min en vez de 3)', () => {
  assert.equal(G.volumen([{ ej: 'remo-polea-unilateral', series: 3 }]).dorsal, 3);
  assert.equal(G.minutosDe([{ ej: 'remo-polea-unilateral', series: 3 }]), 12);
  assert.equal(G.minutosDe([{ ej: 'remo-polea-sentado', series: 3 }]), 9);
});

// ── G188 · Algo que cuidar (R8): Gofio no decide por un diagnóstico; solo respeta las partes que tú marcas ─────────────
test('G188 · lo que carga lo que cuidas se propone de otra forma: con apoyo, en máquina o en Smith', () => {
  assert.deepEqual(G.zonasQueCarga('remo-barra', ['lumbares']), ['lumbares']);
  assert.deepEqual(G.zonasQueCarga('remo-maquina-pecho', ['lumbares']), []);
  assert.equal(G.alternativaCuidando('remo-barra', ['lumbares']), 'remo-maquina-pecho');      // el mismo movimiento, con apoyo
  assert.equal(G.alternativaCuidando('sentadilla-barra', ['lumbares']), 'sentadilla-smith');
  assert.equal(G.alternativaCuidando('press-militar-barra', ['lumbares']), 'press-militar-maquina');
  assert.equal(G.alternativaCuidando('prensa', ['lumbares']), null);                           // no la carga: nada que cambiar
  // Nunca propone algo que también la carga, y respeta lo que ya está hoy.
  for (const e of G.EJERCICIOS) {
    const alt = G.alternativaCuidando(e.id, ['lumbares']);
    if (alt) assert.deepEqual(G.zonasQueCarga(alt, ['lumbares']), [], `${e.id} → ${alt}`);
  }
  assert.notEqual(G.alternativaCuidando('remo-barra', ['lumbares'], { excluir: ['remo-maquina-pecho'] }), 'remo-maquina-pecho');
  assert.equal(G.frasePartes(['lumbares']), 'las lumbares');
  assert.equal(G.frasePartes(['hombro-anterior', 'lumbares']), 'el hombro de delante y las lumbares');
});

test('G222 · todo lo de «con el cuerpo» se apunta como lastre (kilos extra)', () => {
  for (const e of G.EJERCICIOS.filter((x) => x.equipo === 'lastre')) assert.ok(e.lastre, e.id);
});
