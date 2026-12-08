// G258 · «Para variar» dice lo que de verdad cambia: nunca «con máquina en vez de con máquina».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/cerebro/index.js';

test('mismo material: se dice el lado o la postura', () => {
  assert.equal(G.enVezDe(G.ejercicio('extension-cuadriceps'), G.ejercicio('extension-cuadriceps-unilateral')), 'extensión de cuádriceps con las dos piernas en vez de a una pierna');
  assert.equal(G.enVezDe(G.ejercicio('extension-cuadriceps-unilateral'), G.ejercicio('extension-cuadriceps')), 'extensión de cuádriceps a una pierna en vez de con las dos piernas');
  assert.equal(G.enVezDe(G.ejercicio('press-militar-mancuernas-de-pie'), G.ejercicio('press-militar-mancuernas')), 'press militar de pie en vez de sentado');
  assert.equal(G.enVezDe(G.ejercicio('curl-alterno'), G.ejercicio('curl-mancuernas')), 'curl alterno en vez de a la vez');
});

test('distinto material o distinto ejercicio, como antes', () => {
  assert.equal(G.enVezDe(G.ejercicio('sentadilla-smith'), G.ejercicio('sentadilla-barra')), 'sentadilla con Smith en vez de con barra');
  assert.equal(G.enVezDe(G.ejercicio('press-banca'), G.ejercicio('aperturas-maquina')), 'press de banca en vez de aperturas');
});

test('ninguna pareja dice lo mismo a los dos lados', () => {
  const todos = Object.values(G.EJERCICIOS);
  for (const a of todos) for (const b of todos) {
    if (a === b || G.nombreCorto(a) !== G.nombreCorto(b)) continue;
    const [antes, despues] = G.enVezDe(a, b).split(' en vez de ');
    assert.ok(!antes.endsWith(despues), `${a.id} / ${b.id}: ${G.enVezDe(a, b)}`);
  }
});
