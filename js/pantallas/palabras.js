// v1.0 · «Las palabras de Gofio» (tablero 47, G200-G201): Gofio habla como en un molino canario (G66); para quien no
// lo conoce, cada palabra con lo que quiere decir. Se abre desde Ajustes y desde «Así va Gofio» en el primer arranque.
import { hoja, escalonar } from '../ui.js';

export const PALABRAS = [
  ['Molienda', 'Tu entreno de hoy.'],
  ['Grano', 'Cada serie hecha.'],
  ['A moler', 'Empezar el entreno.'],
  ['Tostar', 'La movilidad de antes, de 5 a 8 minutos.'],
  ['Arrimar', 'Las series ligeras para llegar a tu peso. No cuentan.'],
  ['Deja 1 o 2', 'Las repes que te guardas al acabar la serie.'],
  ['Otra maña', 'Otro ejercicio que trabaja lo mismo.'],
  ['La tolva', 'Donde eliges un ejercicio para añadirlo.'],
  ['El zurrón', 'Tu copia de seguridad.'],
  ['El fogal', 'La comida del día.'],
  ['¿Esmayado?', '¿Con hambre? Para apuntar lo que comes.'],
  ['Jeito', 'Maña. «Le coges el jeito»: le vas cogiendo el truco.'],
];

export function hojaPalabras() {
  const { nodo } = hoja(`<h2>Las palabras de Gofio</h2><p class="sub">Gofio habla como en un molino canario. Esto es lo que quiere decir cada cosa.</p>
    <dl class="palabras">${PALABRAS.map(([p, d]) => `<div><dt>${p}</dt><dd>${d}</dd></div>`).join('')}</dl>`);
  escalonar(nodo.querySelectorAll('.palabras > div'), { desde: 120, retraso: 28 });
}
