// «Moliendas pasadas» (tablero 24a, G140-G141): todas las moliendas hechas, mes a mes, de la más reciente a la más vieja.
// Se llega desde Mi semana. Tocar una abre «Ver la molienda», donde se corrige lo apuntado (G139).
import * as G from '../cerebro/index.js';
import { estado, sesionesHechas, historial } from '../logica.js';
import { el, esc, icono, escalonar } from '../ui.js';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIA = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
const mayus = (t) => t[0].toUpperCase() + t.slice(1);

export function moliendasPantalla(params, nav) {
  const meses = historial(sesionesHechas(), estado.series);
  const todas = meses.flatMap((m) => m.sesiones);
  const esteAno = new Date().getFullYear();
  const primera = todas.at(-1)?.fecha;
  const sub = !todas.length ? 'Aún no hay ninguna. La primera sale aquí.'
    : `${todas.length} ${todas.length === 1 ? 'molienda' : 'moliendas'} desde el ${Number(primera.slice(8))} de ${MESES[Number(primera.slice(5, 7)) - 1]}${Number(primera.slice(0, 4)) === esteAno ? '' : ` de ${primera.slice(0, 4)}`}. Toca una para verla o corregirla.`;

  const fila = (s) => {
    const dia = Number(s.fecha.slice(8)), sem = G.diaSemana(s.fecha);
    const nombres = s.ejercicios.map((id) => G.nombreCorto(G.ejercicio(id))).join(', ');
    const cuenta = `${s.series} ${s.series === 1 ? 'grano' : 'granos'} · ${s.minutos} min`;
    return `<li><button type="button" class="fila-molienda" data-s="${esc(s.id)}" aria-label="${G.NOMBRE_DIA[sem]} ${dia}: ${esc(s.nombre)}, ${cuenta}. Ver la molienda">
      <span class="fm-dia" aria-hidden="true"><b class="cifra num">${dia}</b><small>${DIA[sem]}</small></span>
      <span class="fm-txt"><b>${esc(s.nombre)}</b><small>${cuenta}</small>${nombres ? `<small class="fm-ej">${esc(nombres)}</small>` : ''}</span>
      ${icono('sigue', 'class="flecha-der"')}</button></li>`;
  };
  const bloques = meses.map((m) => {
    const [a, n] = m.mes.split('-').map(Number);
    return `<h2 class="sub-ejercicio">${mayus(MESES[n - 1])}${a === esteAno ? '' : ` de ${a}`}</h2><ul class="lista-moliendas">${m.sesiones.map(fila).join('')}</ul>`;
  }).join('');

  const nodo = el(`<section class="ejercicio moliendas" aria-labelledby="titulo-moliendas">
    <div class="serie-cabeza"><button class="volver" type="button" data-volver>${icono('atras')}Semana</button></div>
    <h1 class="titular serie-titulo" id="titulo-moliendas">Moliendas pasadas</h1>
    <p class="moliendas-sub">${esc(sub)}</p>
    ${bloques}
  </section>`);
  nodo.querySelector('[data-volver]').onclick = () => nav.volver();
  nodo.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => nav.ir('hecho', { sesionId: b.dataset.s, soloVer: true }); });
  return {
    nodo, clara: true, pestana: null,
    alEntrar({ refresco } = {}) { if (!refresco) escalonar(nodo.querySelectorAll('.sub-ejercicio, .lista-moliendas li'), { desde: 80, retraso: 30 }); },
  };
}
