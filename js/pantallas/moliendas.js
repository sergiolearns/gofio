// v1.2 (tablero 54, G223-G224) · Tus moliendas: el mes en calendario (un grano por día molido) y el año de un vistazo,
// con lo que suman y su imagen para redes («Tu mes», «Tu año»). Sustituye a «Moliendas pasadas» (tablero 24a): la lista
// de cada mes sigue debajo del calendario. Sin rachas que se rompan: un día sin moler es un hueco, no un fallo (R23).
import * as G from '../cerebro/index.js';
import { estado, sesionesHechas, historial, hoy } from '../logica.js';
import { el, esc, icono, escalonar, colocarGrano, reduceMovimiento, vibrar, nombreCorto, PIE_VOLVER } from '../ui.js';
import { hojaPeriodo } from '../compartir.js';

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIA = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
const mayus = (t) => t[0].toUpperCase() + t.slice(1);
const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const dos = (n) => String(n).padStart(2, '0');
const finDeMes = (a, m) => G.sumarDias(`${m === 12 ? a + 1 : a}-${dos(m === 12 ? 1 : m + 1)}-01`, -1);

/** Lo que se cuenta de un mes o de un año, listo para la pantalla y para la imagen. */
export function datosPeriodo(vista, a, m) {
  const ses = sesionesHechas(), hoyF = hoy();
  const desde = vista === 'mes' ? `${a}-${dos(m)}-01` : `${a}-01-01`;
  const hasta = vista === 'mes' ? finDeMes(a, m) : `${a}-12-31`;
  const r = G.resumenPeriodo({ sesiones: ses, series: estado.series, desde, hasta, hoy: hoyF });
  const primera = ses.map((s) => s.fecha).sort()[0] ?? null;
  const mejor = vista === 'anio' ? G.mejorMes(ses, a) : null;
  return { vista, a, m, desde, hasta, hoy: hoyF, primera, ...r, mejor, subio: r.subio ? { nombre: nombreCorto(G.ejercicio(r.subio.ej)), kg: r.subio.kg } : null };
}

/** Un mes en calendario. `grande`: con el número de cada día; si no, solo granos (para el año). */
export function htmlMes(a, m, dias, hoyF, { grande = true } = {}) {
  const primero = `${a}-${dos(m)}-01`, n = Number(finDeMes(a, m).slice(8)), hueco = G.diaSemana(primero);
  const celdas = Array.from({ length: hueco }, () => '<span class="tm-vacio"></span>');
  for (let k = 1; k <= n; k++) {
    const f = `${a}-${dos(m)}-${dos(k)}`, on = dias.has(f), luego = f > hoyF;
    const cls = `${on ? 'tm-on' : ''}${f === hoyF ? ' hoy' : ''}${luego ? ' luego' : ''}`;
    celdas.push(grande ? `<button type="button" class="tm-dia ${cls}" ${on ? `data-dia="${f}"` : 'disabled'} aria-label="${k}${on ? ', molienda' : ''}"><i aria-hidden="true"></i><b class="num">${k}</b></button>` : `<i class="${cls}"></i>`);
  }
  return grande ? `<div class="tm-semana" aria-hidden="true">${'LMXJVSD'.split('').map((l) => `<span>${l}</span>`).join('')}</div><div class="tm-cal">${celdas.join('')}</div>`
    : `<div class="tm-mini-cal">${celdas.join('')}</div>`;
}

export function moliendasPantalla(params, nav) {
  const hoyF = hoy();
  const vista = params.vista ?? 'mes';
  const a = params.a ?? Number(hoyF.slice(0, 4)), m = params.m ?? Number(hoyF.slice(5, 7));
  const d = datosPeriodo(vista, a, m);
  const meses = historial(sesionesHechas(), estado.series);
  const fila = (s) => {
    const dia = Number(s.fecha.slice(8)), sem = G.diaSemana(s.fecha);
    const cuenta = `${s.series} ${s.series === 1 ? 'grano' : 'granos'} · ${s.minutos} min`;
    return `<li><button type="button" class="fila-molienda" data-s="${esc(s.id)}" aria-label="${G.NOMBRE_DIA[sem]} ${dia}: ${esc(s.nombre)}, ${cuenta}. Ver la molienda">
      <span class="fm-dia" aria-hidden="true"><b class="cifra num">${dia}</b><small>${DIA[sem]}</small></span>
      <span class="fm-txt"><b>${esc(s.nombre)}</b><small>${cuenta}</small></span>
      ${icono('sigue', 'class="flecha-der"')}</button></li>`;
  };
  const cifra = (n, t) => `<span><b class="cifra num">${n}</b><small>${t}</small></span>`;
  // ¿Hay algo antes o después? Para las flechas.
  const primera = d.primera ?? hoyF;
  const antesOk = vista === 'mes' ? `${a}-${dos(m)}` > primera.slice(0, 7) : a > Number(primera.slice(0, 4));
  const despuesOk = vista === 'mes' ? `${a}-${dos(m)}` < hoyF.slice(0, 7) : a < Number(hoyF.slice(0, 4));
  let cuerpo;
  if (vista === 'mes') {
    const lista = meses.find((x) => x.mes === `${a}-${dos(m)}`)?.sesiones ?? [];
    cuerpo = `${htmlMes(a, m, d.dias, hoyF)}
      <div class="rd-tarjeta tm-cifras">${cifra(d.moliendas, d.moliendas === 1 ? 'molienda' : 'moliendas')}${cifra(mil(d.granos), 'granos')}${cifra(d.marcas, d.marcas === 1 ? 'marca' : 'marcas')}${cifra(`${d.semanas.con}<small class="de"> de ${d.semanas.total}</small>`, 'semanas')}</div>
      ${lista.length ? `<ul class="lista-moliendas tm-lista">${lista.map(fila).join('')}</ul>` : '<p class="tm-nada">Este mes, aún nada.</p>'}`;
  } else {
    const minis = MESES.map((nom, k) => `<div class="tm-mini${`${a}-${dos(k + 1)}` > hoyF.slice(0, 7) ? ' luego' : ''}"><button type="button" data-mes="${k + 1}" aria-label="${mayus(nom)}"><b>${nom.slice(0, 3)}</b>${htmlMes(a, k + 1, d.dias, hoyF, { grande: false })}</button></div>`).join('');
    cuerpo = `<div class="tm-anio">${minis}</div>
      <div class="rd-tarjeta tm-cifras">${cifra(d.moliendas, d.moliendas === 1 ? 'molienda' : 'moliendas')}${cifra(mil(d.granos), 'granos')}${cifra(mil(d.kilos / 1000), 'toneladas')}${cifra(d.marcas, d.marcas === 1 ? 'marca' : 'marcas')}
        ${d.mejor || d.subio ? `<p class="tm-linea">${d.mejor ? `Tu mejor mes, ${MESES[d.mejor.mes - 1]}: ${d.mejor.n}.` : ''}${d.subio ? ` Lo que más subió: ${esc(d.subio.nombre.toLowerCase())}, +${d.subio.kg} kg.` : ''}</p>` : ''}</div>`;
  }
  const titulo = vista === 'mes' ? `${mayus(MESES[m - 1])}${a === Number(hoyF.slice(0, 4)) ? '' : ` de ${a}`}` : String(a);
  const nodo = el(`<section class="ejercicio moliendas rd-casa rd-moliendas tus-moliendas" aria-labelledby="titulo-moliendas">
    <div class="rd-grano-caja" aria-hidden="true"><div class="rd-grano"><svg viewBox="-80 -92 160 184" preserveAspectRatio="none"><path transform="rotate(-14)" d="M0 -82C55 -82 72 -22 64 22C56 64 29 82 0 82C-29 82 -56 64 -64 22C-72 -22 -55 -82 0 -82Z"/></svg></div></div>
    <div class="rd-cab">
      <div class="serie-cabeza"><button class="volver" type="button" data-volver>${icono('atras')}Semana</button></div>
      <h1 class="titular serie-titulo" id="titulo-moliendas">Tus moliendas.</h1>
      <div class="tm-barra">
        <div class="tm-seg" role="radiogroup" aria-label="Ver"><button type="button" role="radio" data-vista="mes" aria-checked="${vista === 'mes'}">Mes</button><button type="button" role="radio" data-vista="anio" aria-checked="${vista === 'anio'}">Año</button></div>
        <button class="tm-compartir" type="button" data-compartir-p data-son="0">${icono('compartir')}${vista === 'mes' ? 'Tu mes' : 'Tu año'}</button>
      </div>
    </div>
    <div class="tm-cuerpo">
      <div class="tm-cab"><h2 class="titular">${titulo}</h2>
        <span class="tm-flechas"><button type="button" data-antes aria-label="Antes" ${antesOk ? '' : 'disabled'}>${icono('atras')}</button><button type="button" data-despues aria-label="Después" ${despuesOk ? '' : 'disabled'}>${icono('sigue')}</button></span></div>
      ${cuerpo}
    </div>
    ${PIE_VOLVER}
  </section>`);
  const ir = (p) => { vibrar(); nav.ir('moliendas', { ...p }, { modo: 'reemplaza', duracion: 160 }); };
  nodo.querySelector('[data-volver]').onclick = () => nav.volver();
  nodo.querySelectorAll('[data-vista]').forEach((b) => { b.onclick = () => b.dataset.vista !== vista && ir({ vista: b.dataset.vista, a, m }); });
  nodo.querySelector('[data-antes]').onclick = () => ir(vista === 'mes' ? { vista, a: m === 1 ? a - 1 : a, m: m === 1 ? 12 : m - 1 } : { vista, a: a - 1, m });
  nodo.querySelector('[data-despues]').onclick = () => ir(vista === 'mes' ? { vista, a: m === 12 ? a + 1 : a, m: m === 12 ? 1 : m + 1 } : { vista, a: a + 1, m });
  nodo.querySelectorAll('[data-mes]').forEach((b) => { b.onclick = () => ir({ vista: 'mes', a, m: Number(b.dataset.mes) }); });
  nodo.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => nav.ir('hecho', { sesionId: b.dataset.s, soloVer: true }); });
  // Un día del calendario: su molienda (si hubo dos, la última).
  nodo.querySelectorAll('[data-dia]').forEach((b) => { b.onclick = () => { const s = sesionesHechas().filter((x) => x.fecha === b.dataset.dia).at(-1); if (s) nav.ir('hecho', { sesionId: s.id, soloVer: true }); }; });
  nodo.querySelector('[data-compartir-p]').onclick = () => hojaPeriodo(d);
  return {
    nodo, clara: true, pestana: null, cinta: false,
    alEntrar({ refresco } = {}) {
      const medir = () => colocarGrano(nodo, '.rd-cab', { lista: true }); medir(); requestAnimationFrame(medir);
      if (refresco || reduceMovimiento()) return;
      nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' });
      escalonar(nodo.querySelectorAll('.rd-cab > *, .tm-cab, .tm-cal, .tm-mini, .tm-cifras, .tm-lista li'), { desde: 60, retraso: 22 });
    },
  };
}
