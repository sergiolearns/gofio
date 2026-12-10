// G259 · Los ejercicios de una sola mancuerna no se doblan con «las dos juntas».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/cerebro/index.js';

test('una sola mancuerna: pullover, remo y lateral a una mano', () => {
  for (const id of ['pullover-mancuerna', 'remo-mancuerna', 'laterales-mancuerna-una']) assert.equal(G.unaMancuerna(G.ejercicio(id)), true, id);
  for (const id of ['press-inclinado-mancuernas', 'sentadilla-bulgara', 'curl-alterno', 'zancadas-mancuernas']) assert.equal(G.unaMancuerna(G.ejercicio(id)), false, id);
  assert.equal(G.unaMancuerna(G.ejercicio('press-banca')), false);
});
