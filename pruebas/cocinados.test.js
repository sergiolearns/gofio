// v1.2.8 (G256) · La base de alimentos: lo cocinado tiene números de cocinado y cada pareja crudo/ya hecho existe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const base = JSON.parse(readFileSync(new URL('../datos/alimentos.json', import.meta.url), 'utf8'));
const porId = new Map(base.alimentos.map((x) => [x[0], x]));

test('Cada pareja [crudo, ya hecho] existe y no se repite', () => {
  assert.ok(base.pares.length >= 20);
  const vistos = new Set();
  for (const [c, h] of base.pares) {
    assert.ok(porId.has(c), `falta ${c}`); assert.ok(porId.has(h), `falta ${h}`);
    assert.ok(!vistos.has(c) && !vistos.has(h), `${c} o ${h} en dos parejas`);
    vistos.add(c); vistos.add(h);
  }
});

test('Lo hervido o cocido no tiene números de grano seco (≤ 250 kcal por 100 g)', () => {
  const malos = base.alimentos.filter((x) => /hervid|cocid/i.test(x[1]) && !/precocid|frit/i.test(x[1]) && x[2] > 250);
  assert.deepEqual(malos.map((x) => `${x[1]} ${x[2]}`), []);
});

test('Las kcal cuadran con los macros (Atwater, ±35 %) en lo corregido y lo nuevo', () => {
  for (const x of base.alimentos.filter((y) => y[6] === 'u')) {
    const est = 4 * x[3] + 4 * x[4] + 9 * x[5];
    assert.ok(Math.abs(x[2] - est) / x[2] < 0.35, `${x[1]}: ${x[2]} kcal frente a ${Math.round(est)}`);
  }
});

test('Arroz, pasta, legumbres y quinoa: ya hechos, bastantes menos kcal que en crudo (< 60 %)', () => {
  for (const [c, h] of base.pares) {
    const C = porId.get(c), H = porId.get(h);
    if (/arroz|pasta|lenteja|garbanzo|judía|alubia|quinoa/i.test(C[1])) assert.ok(H[2] < C[2] * 0.6, `${H[1]} ${H[2]} frente a ${C[1]} ${C[2]}`);
  }
});
