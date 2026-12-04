// Pruebas de la v1.0 · Pulir (G199-G201): el nivel de quien empieza, la rutina sin lastre, el aviso del domingo y los CSV.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/cerebro/index.js';

test('G201 · «Empiezo» y «Vuelvo» empiezan suave: la primera semana es la vuelta larga de R14', () => {
  // Sin ninguna molienda aún: suave desde hoy.
  const v0 = G.vuelta([], '2026-12-07', { inicioSuave: true });
  assert.equal(v0.tipo, 'larga'); assert.equal(v0.inicio, true); assert.equal(v0.desde, '2026-12-07');
  assert.equal(v0.factorSeries, 2 / 3); assert.deepEqual(v0.rir, { min: 2, max: 3 });
  // Dentro de los 7 días desde la primera, sigue suave; al octavo, normal.
  assert.equal(G.vuelta(['2026-12-07', '2026-12-09'], '2026-12-13', { inicioSuave: true }).tipo, 'larga');
  assert.equal(G.vuelta(['2026-12-07', '2026-12-09'], '2026-12-14', { inicioSuave: true }).tipo, 'normal');
  // Sin el nivel (quien ya usaba Gofio), nada cambia: la primera es «primera».
  assert.equal(G.vuelta([], '2026-12-07').tipo, 'primera');
  // Aplicada a un ejercicio: dos tercios de las series y −10 % si ya había peso.
  const p = G.aplicarVuelta({ peso: 50, series: 3, rir: { min: 1, max: 2 }, reps: [8, 8, 8] }, v0, 2.5);
  assert.equal(p.series, 2); assert.equal(p.peso, 45); assert.deepEqual(p.rir, { min: 2, max: 3 });
  assert.ok(G.empiezaSuave('empiezo') && G.empiezaSuave('vuelvo') && !G.empiezaSuave('tiempo') && !G.empiezaSuave(undefined));
});

test('G201 · «Empiezo»: con margen el primer mes, luego lo eliges tú', () => {
  assert.equal(G.esfuerzoFijo('empiezo', '2026-12-07', '2026-12-07'), true);
  assert.equal(G.esfuerzoFijo('empiezo', '2026-12-07', '2027-01-03'), true, 'día 27');
  assert.equal(G.esfuerzoFijo('empiezo', '2026-12-07', '2027-01-04'), false, 'día 28');
  assert.equal(G.esfuerzoFijo('vuelvo', '2026-12-07', '2026-12-08'), false);
  assert.equal(G.esfuerzoFijo('empiezo', null, '2026-12-08'), false);
  assert.equal(G.libreDesde('2026-12-07'), '2027-01-04');
});

test('G201 · «Empiezo»: la rutina de Gofio sin lastre, con lo más parecido y sin repetir en el día', () => {
  for (const dias of [1, 2, 3, 4, 5, 6]) {
    const r = G.proponerRutina({ dias, minutos: 75, nivel: 'empiezo' });
    for (const d of r.dias) {
      assert.ok(d.ejercicios.every((e) => !G.ejercicio(e.ej).lastre), `${dias} días, ${d.nombre}: nada con lastre`);
      assert.equal(new Set(d.ejercicios.map((e) => e.ej)).size, d.ejercicios.length, `${dias} días, ${d.nombre}: sin repetir`);
    }
  }
  // Con 6 días, las dominadas lastradas pasan al jalón en máquina (el jalón en polea ya está ese día) y los fondos, a otro empuje.
  const seis = G.proponerRutina({ dias: 6, minutos: 75, nivel: 'empiezo' });
  assert.equal(seis.dias[1].ejercicios[0].ej, 'jalon-maquina');
  // Las series y las repes no cambian.
  const igual = G.proponerRutina({ dias: 6, minutos: 75 });
  assert.equal(seis.dias[1].ejercicios[0].series, igual.dias[1].ejercicios[0].series);
  assert.equal(igual.dias[1].ejercicios[0].ej, 'dominadas-lastradas', 'sin «Empiezo», la de siempre');
});

test('G200 · los nombres de la propuesta se entienden', () => {
  assert.equal(G.REPARTOS[3].nombre, 'Cuerpo entero, tres días distintos (A, B y C)');
  assert.equal(G.proponerRutina({ dias: 3 }).dias[0].nombre, 'Cuerpo entero A');
});

test('G199 · el aviso del domingo: el próximo domingo a las 20:00 y su texto', () => {
  const v = new Date(2026, 11, 4, 17, 30);           // viernes 4 dic
  assert.deepEqual([G.proximoDomingo(v).getDate(), G.proximoDomingo(v).getHours()], [6, 20]);
  const d1 = new Date(2026, 11, 6, 19, 59);           // domingo antes de las 20:00 → ese mismo
  assert.equal(G.proximoDomingo(d1).getDate(), 6);
  const d2 = new Date(2026, 11, 6, 20, 0);            // a las 20:00 en punto ya pasó → el siguiente
  assert.equal(G.proximoDomingo(d2).getDate(), 13);
  assert.match(G.textoDomingo(14).cuerpo, /hace 14 días/);
  assert.match(G.textoDomingo(null).cuerpo, /primera copia/);
  assert.doesNotMatch(G.textoDomingo(3).cuerpo, /copia/);
});

test('G199 · los CSV se abren en Excel en España: punto y coma, coma decimal y BOM', () => {
  const series = [
    { id: 'b', sesionId: 's1', slot: 0, ejercicioId: 'press-banca', fecha: '2026-12-01', ts: 2, peso: 47.5, reps: 7, rir: 1 },
    { id: 'a', sesionId: 's1', slot: 0, ejercicioId: 'press-banca', fecha: '2026-12-01', ts: 1, peso: 47.5, reps: 8, rir: 2, como: 'agarre neutro; manos juntas' },
    { id: 'c', sesionId: 's2', slot: 0, ejercicioId: 'jalon-pecho', fecha: '2026-12-03', ts: 3, peso: 52.5, reps: 10, rir: 4, sobraban: 6 },
  ];
  const info = (id) => ({ nombre: G.ejercicio(id).nombre, material: 'barra' });
  const csv = G.csvSeries(series, info);
  assert.ok(csv.startsWith('﻿'));
  const l = csv.slice(1).trim().split('\r\n');
  assert.equal(l[0], 'fecha;ejercicio;material;serie;kg;repes;quedaban;como');
  assert.equal(l[1], '2026-12-01;Press de banca;barra;1;47,5;8;2;"agarre neutro; manos juntas"', 'ordenadas por hora, y el texto con «;» entre comillas');
  assert.equal(l[2].split(';')[3], '2', 'la segunda serie de ese ejercicio');
  assert.equal(l[3].split(';')[6], '6', 'con «¿Cuántas más?», lo que dijiste');
  assert.equal(G.csvSeries(series, info, { desde: '2026-12-02' }).trim().split('\r\n').length, 2, 'desde una fecha');
  const peso = G.csvPeso([{ fecha: '2026-12-02', kg: 78.4 }, { fecha: '2026-12-01', kg: 78 }]).slice(1).trim().split('\r\n');
  assert.deepEqual(peso, ['fecha;kg;tendencia', '2026-12-01;78;78', '2026-12-02;78,4;78,04']);
  assert.equal(G.csvPasos({ '2026-12-02': 4356, '2026-12-01': 4813 }).slice(1).trim().split('\r\n')[1], '2026-12-01;4813');
  const com = G.csvComidas([{ fecha: '2026-12-01', momento: 'cena', nombre: 'Arepa "de choclo"', gramos: 120, kcal: 250.4, prot: 6.25, hc: 40, grasa: 7 }]).slice(1).trim().split('\r\n')[1];
  assert.equal(com, '2026-12-01;cena;"Arepa ""de choclo""";120;250,4;6,25;40;7');
  assert.deepEqual(G.filasDe({ series, pesos: [{ fecha: '2026-12-01' }], pasos: { '2026-12-01': 1 } }, '2026-12-02'), { series: 1, comidas: 0, peso: 0, pasos: 0 });
});
