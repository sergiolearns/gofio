// La escala del rediseño (G144-G145, G153): ocho tamaños de letra, tres esquinas y siete espacios. Si alguien añade un
// tamaño suelto a las variables, esta prueba avisa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../css/variables.css', import.meta.url), 'utf8');
const nombres = (prefijo) => [...css.matchAll(new RegExp(`--${prefijo}(\\d+):`, 'g'))].map((m) => Number(m[1]));

test('la letra tiene ocho tamaños y ninguno más', () => {
  assert.deepEqual(nombres('t'), [13, 15, 17, 21, 28, 40, 64, 92]);
});
test('la letra de leer va en rem (sigue el tamaño de letra del iPhone) y equivale a sus píxeles con 17 px de base', () => {
  for (const n of [13, 15, 17, 21]) {
    const rem = Number(css.match(new RegExp(`--t${n}:([0-9.]+)rem`))[1]);
    assert.ok(Math.abs(rem * 17 - n) < 0.05, `--t${n} = ${rem}rem = ${rem * 17} px`);
  }
});
test('los titulares tienen suelo en su tamaño y un tope: crecen poco', () => {
  for (const n of [28, 40, 64, 92]) {
    const m = css.match(new RegExp(`--t${n}:clamp\\((\\d+)px,([0-9.]+)rem,(\\d+)px\\)`));
    assert.ok(m, `--t${n} lleva clamp`);
    assert.equal(Number(m[1]), n);
    assert.ok(Math.abs(Number(m[2]) * 17 - n) < 0.05);
    assert.ok(Number(m[3]) / n <= 1.25 + 1e-9 && Number(m[3]) > n);
  }
});
test('tres esquinas y siete espacios', () => {
  assert.deepEqual(nombres('r'), [10, 16, 26]);
  assert.deepEqual(nombres('e'), [4, 8, 12, 16, 24, 32, 48]);
});
