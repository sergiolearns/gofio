// v1.1 · Terminarla (tableros 49-52, G214-G216): lo que Gofio propone para tu rutina, «Enfocar», superseries, la bajada y
// las ideas de Gofio. Todo puro: sin pantallas ni datos guardados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/cerebro/index.js';

const P = G.PLANTILLA_SERGIO;
const semana = (p) => G.volumen(p.dias.flatMap((d) => d.ejercicios));
const copia = (x) => JSON.parse(JSON.stringify(x));
const dia = (ejercicios) => ({ id: 'd', nombre: 'D', ejercicios });
const E = (ej, series, repMin = 8, repMax = 12) => ({ ej, series, repMin, repMax });

test('Tablero 49 · propuestas: lo que va corto sube hacia su objetivo y no cambia nada solo', () => {
  const antes = JSON.stringify(P);
  const ps = G.propuestasRutina(P, { minutos: 75 });
  assert.equal(JSON.stringify(P), antes, 'la rutina no se toca');
  assert.ok(ps.length > 0 && ps.length <= 4);
  for (const p of ps) {
    assert.ok(p.despues > p.antes, `${p.musculo}: ${p.antes} → ${p.despues}`);
    const q = G.aplicarCambios(P, p.cambios);
    assert.equal(semana(q)[p.musculo], p.despues);
    // R10: ningún día pasa de 11 series fraccionales por músculo.
    for (const d of q.dias) assert.equal(G.excesosSesion(d.ejercicios).length, 0);
    // R25: nunca más de 5 series por ejercicio.
    for (const d of q.dias) for (const e of d.ejercicios) assert.ok(e.series <= 5);
  }
});

test('Tablero 49 · lo que pasa de 20 se propone bajar, una serie a cada ejercicio que lo carga', () => {
  const p = { dias: [dia([E('prensa', 5), E('sentadilla-hack', 5), E('extension-cuadriceps', 5)]), dia([E('prensa', 5), E('sentadilla-bulgara', 4)])] };
  assert.ok(semana(p).cuadriceps > 20);
  const pr = G.propuestasRutina(p, { minutos: 120 }).find((x) => x.tipo === 'pasa' && x.musculo === 'cuadriceps');
  assert.ok(pr, 'propone bajar el cuádriceps');
  assert.ok(pr.despues <= 20 && pr.despues < pr.antes);
  assert.ok(pr.cambios.every((c) => c.delta === -1));
});

test('Tablero 49 · una rutina equilibrada no tiene propuestas de lo que pasa de 20', () => {
  assert.equal(G.propuestasRutina(P, { minutos: 75 }).filter((x) => x.tipo === 'pasa').length, 0);
});

test('Tablero 49 · Enfocar el pecho: sube hacia 18 sin pasar R10 ni los minutos, y lo demás no baja de 10', () => {
  const r = G.enfocar(P, 'pecho', { minutos: 75 });
  assert.ok(r.despues.pecho >= 18 && r.despues.pecho > r.antes.pecho);
  for (const d of r.plantilla.dias) {
    assert.equal(G.excesosSesion(d.ejercicios).length, 0);
    assert.ok(G.minutosDe(d.ejercicios) <= 75);
  }
  const v0 = semana(P), v1 = semana(r.plantilla);
  for (const m of G.IDS_MUSCULOS.filter((x) => x !== 'pecho' && !G.MENORES.includes(x))) assert.ok(v1[m] >= Math.min(v0[m], 10), `${m}: ${v0[m]} → ${v1[m]}`);
  assert.ok(r.cambios.length > 0);
});

test('Tablero 49 · Enfocar con poco tiempo: hace sitio quitando de lo que va sobrado (nunca por debajo de 10)', () => {
  const p = { dias: [dia([E('press-banca', 4), E('remo-barra', 5), E('jalon-pecho', 5), E('curl-alterno', 3)]), dia([E('remo-maquina-pecho', 5), E('dominadas-lastradas', 4), E('laterales-mancuernas', 3)])] };
  const r = G.enfocar(p, 'pecho', { minutos: 51 });
  const v = semana(r.plantilla);
  assert.ok(v.pecho > semana(p).pecho, 'el pecho sube');
  assert.ok(v.dorsal >= 10, 'la espalda no baja de 10');
  for (const d of r.plantilla.dias) assert.ok(G.minutosDe(d.ejercicios) <= 51);
  assert.ok(r.cambios.some((c) => c.delta < 0), 'algo cedió series');
});

test('Tablero 49 · Enfocar añade como mucho un ejercicio nuevo por músculo', () => {
  for (const [f] of G.FOCOS) {
    const r = G.enfocar(P, f, { minutos: 75 });
    assert.ok(r.cambios.filter((c) => c.nuevo).length <= G.musculosDeFoco(f).length, f);
  }
});

test('Tablero 50 · superseries: el par, quién va con quién y los minutos (el segundo, sin descanso propio)', () => {
  const ejs = [E('curl-alterno', 3), { ...E('extension-triceps-cuerda', 3) }, E('face-pull', 3)];
  assert.equal(G.parDe(ejs, 0), -1);
  ejs[0].conSiguiente = 'extension-triceps-cuerda';
  assert.equal(G.parDe(ejs, 0), 1); assert.equal(G.parDe(ejs, 1), 0); assert.equal(G.parDe(ejs, 2), -1);
  assert.equal(G.sePuedenJuntar(ejs, 1), false);
  assert.equal(G.minutosDe(ejs), 9 + 4.5 + 9);
  assert.equal(G.sonOpuestos('curl-alterno', 'extension-triceps-cuerda'), true);
  assert.equal(G.sonOpuestos('curl-alterno', 'face-pull'), false);
  // Cada serie cuenta como una normal (Zhang y cols. 2025).
  assert.equal(G.volumen(ejs).biceps, 3);
});

test('Tablero 50 · la bajada: una cuarta parte menos, a lo que se monta, y suma media serie', () => {
  assert.equal(G.pesoBajada(10, 2.5), 7.5);
  assert.equal(G.pesoBajada(100, { base: 20, paso: 5 }), 75);
  assert.equal(G.pesoBajada(12, 2), 8);
  const v = G.volumen([{ ejercicioId: 'laterales-mancuernas', rir: 0, bajadas: [{ peso: 7.5, reps: 8 }, { peso: 5, reps: 6 }] }]);
  assert.equal(v['hombro-lateral'], 1.5);
});

test('Tablero 52 · cambiar un ejercicio: otro que trabaje lo mismo, mejor distinto que una variante (G216)', () => {
  const c = G.cambiosPara('curl-barra');
  assert.ok(c.length > 0);
  assert.equal(c[0].distinto, true);
  assert.ok(c.every((x) => G.ejercicio(x.id).musculos.biceps === 1 && G.ejercicio(x.id).tipo === 'aislamiento'));
  // Si solo hay variantes del mismo movimiento, también valen.
  const l = G.cambiosPara('laterales-mancuernas');
  assert.ok(l.length > 0 && l.every((x) => G.ejercicio(x.id).musculos['hombro-lateral'] === 1));
});

test('Tablero 52 · la idea de cambiar sale tras 6 semanas con el mismo pequeño, y no vuelve hasta 6 semanas después', () => {
  const series = [];
  for (let w = 0; w < 7; w++) series.push({ ejercicioId: 'curl-predicador', fecha: G.sumarDias('2026-10-19', w * 7) });
  const hoy = '2026-12-04';
  const idea = G.ideaCambio({ plantilla: P, series, hoy });
  assert.ok(idea && idea.viejo === 'curl-predicador');
  assert.ok(!P.dias.some((d) => d.ejercicios.some((e) => e.ej === idea.nuevo)), 'el nuevo no está ya en la rutina');
  assert.equal(G.ideaCambio({ plantilla: P, series, hoy, ultima: '2026-11-20' }), null);
  assert.equal(G.ideaCambio({ plantilla: P, series: series.slice(-3), hoy }), null, 'con 3 semanas, aún no');
  // Lo grande no se cambia.
  const grandes = [];
  for (let w = 0; w < 8; w++) grandes.push({ ejercicioId: 'sentadilla-hack', fecha: G.sumarDias('2026-10-12', w * 7) });
  assert.equal(G.ideaCambio({ plantilla: P, series: grandes, hoy }), null);
});

test('Tablero 52 · la semana a tope: a las 8 semanas, desde el lunes, con la descarga detrás', () => {
  const fechas = []; for (let d = 0; d < 60; d += 2) fechas.push(G.sumarDias('2026-10-05', d));
  const hoy = '2026-12-04';   // viernes
  const t = G.ideaTope({ fechas, hoy });
  assert.ok(t);
  assert.equal(t.desde, '2026-12-07');
  assert.equal(t.hasta, '2026-12-13');
  assert.deepEqual(t.descarga, { desde: '2026-12-14', hasta: '2026-12-20' });
  assert.equal(G.ideaTope({ fechas, hoy, activa: true }), null);
  assert.equal(G.ideaTope({ fechas, hoy, ultima: '2026-11-01' }), null, 'aún no han pasado 8 semanas desde la última');
  assert.equal(G.ideaTope({ fechas: fechas.slice(-10), hoy }), null, 'con menos de 8 semanas moliendo, no');
  assert.equal(G.proximoLunes('2026-12-07'), '2026-12-07');
});

test('G226 · al cambiar un ejercicio: misma clase, mismo rango; otra clase, el rango de la nueva', () => {
  const hueco = { ej: 'dominadas-lastradas', series: 4, repMin: 6, repMax: 8 };
  assert.deepEqual(G.cambiarHueco(hueco, 'jalon-pecho'), { ...hueco, ej: 'jalon-pecho' });
  const a = G.cambiarHueco(hueco, 'jalon-brazos-rectos');
  assert.equal(a.repMin, 10); assert.equal(a.repMax, 15); assert.equal(a.series, 4);
});
