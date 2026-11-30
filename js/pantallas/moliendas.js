// «Moliendas pasadas» (tablero 24a, G140-G141): todas las moliendas hechas, mes a mes, de la más reciente a la más vieja.
// Se llega desde Mi semana. Tocar una abre «Ver la molienda», donde se corrige lo apuntado (G139).
import * as G from '../cerebro/index.js';
import { estado, sesionesHechas, historial } from '../logica.js';
import { el, esc, icono, escalonar, colocarGrano, reduceMovimiento, contar } from '../ui.js';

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
    const cuenta = `${s.series} ${s.series === 1 ? 'grano' : 'granos'} en ${s.minutos} ${s.minutos === 1 ? 'minuto' : 'minutos'}`;
    return `<li><button type="button" class="fila-molienda" data-s="${esc(s.id)}" aria-label="${G.NOMBRE_DIA[sem]} ${dia}: ${esc(s.nombre)}, ${cuenta}. Ver la molienda">
      <span class="fm-dia" aria-hidden="true"><b class="cifra num">${dia}</b><small>${DIA[sem]}</small></span>
      <span class="fm-txt"><b>${esc(s.nombre)}</b><small>${cuenta}</small>${nombres ? `<small class="fm-ej">${esc(nombres)}</small>` : ''}</span>
      ${icono('sigue', 'class="flecha-der"')}</button></li>`;
  };
  // La más reciente va en la tarjeta oscura, sobre el grano: es la que más se abre (para verla o corregirla). El resto, mes a mes.
  const ultima = todas[0];
  const tarjeta = (s) => {
    const dia = Number(s.fecha.slice(8)), sem = G.diaSemana(s.fecha);
    const nombres = s.ejercicios.map((id) => G.nombreCorto(G.ejercicio(id))).join(', ');
    return `<button type="button" class="rd-tarjeta mol-ultima" data-s="${esc(s.id)}" aria-label="La última, ${G.NOMBRE_DIA[sem]} ${dia}: ${esc(s.nombre)}. Ver la molienda">
      <span class="rd-sobre">La última, el ${G.NOMBRE_DIA[sem]} ${dia}</span>
      <span class="mol-nombre"><b class="titular">${esc(s.nombre)}</b>${icono('sigue', 'class="flecha-der"')}</span>
      <span class="mol-cifras"><span><b class="cifra num" data-cuenta>${s.series}</b><small>${s.series === 1 ? 'grano' : 'granos'}</small></span><span><b class="cifra num" data-cuenta>${s.minutos}</b><small>${s.minutos === 1 ? 'minuto' : 'minutos'}</small></span></span>
      ${nombres ? `<span class="mol-ej">${esc(nombres)}</span>` : ''}</button>`;
  };
  const bloques = meses.map((m) => {
    const [a, n] = m.mes.split('-').map(Number);
    const resto = m.sesiones.filter((x) => x !== ultima);
    return resto.length ? `<h2 class="sub-ejercicio">${mayus(MESES[n - 1])}${a === esteAno ? '' : ` de ${a}`}</h2><ul class="lista-moliendas">${resto.map(fila).join('')}</ul>` : '';
  }).join('');

  const nodo = el(`<section class="ejercicio moliendas rd-casa rd-moliendas" aria-labelledby="titulo-moliendas">
    <div class="rd-grano-caja" aria-hidden="true"><div class="rd-grano"><svg viewBox="-80 -92 160 184" preserveAspectRatio="none"><path transform="rotate(-14)" d="M0 -82C55 -82 72 -22 64 22C56 64 29 82 0 82C-29 82 -56 64 -64 22C-72 -22 -55 -82 0 -82Z"/></svg></div></div>
    <div class="rd-cab">
      <div class="serie-cabeza"><button class="volver" type="button" data-volver>${icono('atras')}Semana</button></div>
      <h1 class="titular serie-titulo" id="titulo-moliendas">Moliendas pasadas</h1>
      <p class="moliendas-sub">${esc(sub)}</p>
    </div>
    ${ultima ? tarjeta(ultima) : ''}
    ${bloques}
  </section>`);
  nodo.querySelector('[data-volver]').onclick = () => nav.volver();
  nodo.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => nav.ir('hecho', { sesionId: b.dataset.s, soloVer: true }); });
  return {
    nodo, clara: true, pestana: null, cinta: false,
    alEntrar({ refresco } = {}) {
      requestAnimationFrame(() => colocarGrano(nodo, '.rd-cab'));
      if (refresco || reduceMovimiento()) return;
      nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' });
      escalonar(nodo.querySelectorAll('.rd-cab > *, .mol-ultima, .sub-ejercicio, .lista-moliendas li'), { desde: 60, retraso: 30 });
      nodo.querySelectorAll('[data-cuenta]').forEach((b, k) => { const n = Number(b.textContent); setTimeout(() => contar(b, n, 600), 260 + k * 90); });
    },
  };
}
