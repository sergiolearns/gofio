// Tu peso (tablero 20, J): la gráfica de 21 días (lo que marcó la báscula y tu peso de verdad, R17), el ritmo con su
// margen y, si recompones, la franja de R6. Debajo, los pesajes: se tocan para corregirlos.
import * as G from '../cerebro/index.js';
import { ajuste, hoy } from '../logica.js';
import { el, num, icono, escalonar, reduceMovimiento, ajustarTitulo, colocarGrano, GRANO_GRANDE, VOLVER_ABAJO } from '../ui.js';
import * as S from '../sonidos.js';
import * as C from '../comida/cocina.js';
import { graficaPeso } from '../comida/piezas.js';
import { pesarse, fechaLarga } from './comida.js';
import { bloquePeso, abrirCono, hojaCuando } from './futuro.js';
import { hojaYSi } from './pasos.js';
import { botonPorQue, hojaPorQue } from '../porque.js';

const kgTxt = (x) => num(x, 1);
const sig = (x, d = 2) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${num(Math.abs(x), d)}`;

export function pesoPantalla(_, nav) {
  const nodo = el('<section class="comida rd-casa rd-peso col" aria-labelledby="titulo-peso"></section>');
  const medir = () => { if (!nodo.isConnected) return; ajustarTitulo(nodo.querySelector('.c-tit'), { max: innerHeight < 700 ? 40 : 64, min: 32, lineas: 2, alto: 0.92 }); colocarGrano(nodo, '.rd-cab'); };
  function pintar(cae = false) {
    const pes = C.pesajes();
    const tend = G.tendencia(pes);
    const ult = tend.filter((x) => x.fecha >= G.sumarDias(hoy(), -20));
    const r = C.ritmoAhora();
    const objetivo = ajuste('objetivo');
    const recomp = objetivo === 'recomposicion' || objetivo === 'fuerza';
    const t = tend.at(-1);
    let tit = 'Tu peso.';
    if (t) tit = `${kgTxt(t.tendencia)} kg y ${r.kgSemana == null ? 'aprendiendo.' : r.estable ? 'casi plano.' : r.kgSemana > 0 ? 'subiendo.' : 'bajando.'}`;
    // La franja de R6: de −0,25 % a +0,1 % por semana desde la tendencia de hace 21 días.
    let franja = null;
    if (recomp && ult.length > 1) {
      const ini = ult[0].tendencia, sem = G.diasEntre(ult[0].fecha, ult.at(-1).fecha) / 7;
      franja = { inicio: ini, de: ini * (1 - 0.0025 * sem), a: ini * (1 + 0.001 * sem) };
    }
    // Lo de dentro de la tarjeta: la gráfica, el ritmo con su margen o lo que falta para tenerlo.
    let cifras = '', frase = null;
    if (r.kgSemana != null) {
      const bien = recomp ? G.enFranjaRecomposicion(r.pctSemana) : objetivo === 'perder-grasa' ? r.kgSemana < 0 && r.pctSemana >= -1 : objetivo === 'ganar-musculo' ? r.kgSemana > 0 : true;
      frase = recomp ? [bien ? 'Vas así.' : r.pctSemana < -0.25 ? 'Bajas un poco: come algo más.' : 'Subes un poco.', '']
        : objetivo === 'perder-grasa' ? (r.pctSemana < -1 ? ['Bajas más deprisa de lo sano.', 'Gofio te sube la comida.'] : bien ? ['Bajando a buen ritmo.', ''] : ['Aún no baja.', 'Dale una semana más.'])
          : objetivo === 'ganar-musculo' ? (bien ? ['Subiendo despacio, como toca.', ''] : ['Aún no sube.', 'Dale una semana más.']) : null;
      cifras = `<div class="p-cifras"><span><b class="cifra num">${sig(r.kgSemana)}</b><small>kg por semana</small></span><span><b class="cifra num">${sig(r.kgSemana - r.margen)} a ${sig(r.kgSemana + r.margen)}</b><small>con margen</small></span></div>`;
    } else if (pes.length) {
      cifras = `<p class="c-pie-tarjeta"><b>Sin ritmo aún.</b> Con 10 pesajes en 3 semanas, Gofio te dice hacia dónde vas: llevas ${r.n}.</p>`;
    }
    const tarjeta = ult.length
      ? `<div class="rd-tarjeta p-tarjeta"><span class="rd-sobre">Las últimas 3 semanas, ${ult.length} ${ult.length === 1 ? 'pesaje' : 'pesajes'}</span><div class="p-graf">${graficaPeso(ult, { franja, oscura: true, h: 150 })}</div>${cifras}</div>`
      : `<div class="rd-tarjeta p-tarjeta"><span class="rd-sobre">${pes.length ? 'Hace más de 3 semanas del último' : 'Aún sin pesajes'}</span><b class="titular p-vacio">Pésate al levantarte.</b><p class="p-leyenda">Tras ir al baño y antes de comer, siempre en la misma báscula. Con 10 pesajes en 3 semanas, Gofio te dice hacia dónde vas.</p></div>`;
    const ic = r.kgSemana == null || r.estable ? 'igual' : r.kgSemana > 0 ? 'sube' : 'baja';
    const fila = frase ? `<div class="p-frase"><span class="c-chip" aria-hidden="true">${icono(ic)}</span><p><b>${frase[0]}</b> ${frase[1]}</p></div>` : '';
    const lista = [...pes].reverse().slice(0, 30).map((p) => `<li><button class="p-pesaje" type="button" data-fecha="${p.fecha}"><span>${p.fecha === hoy() ? 'Hoy' : p.fecha === G.sumarDias(hoy(), -1) ? 'Ayer' : fechaLarga(p.fecha)}</span><span class="c-fila-kg"><b class="cifra num">${kgTxt(p.kg)}</b><small>kg</small></span></button></li>`).join('');
    // v0.4 · Hacia dónde va (R18) y lo que se puede preguntar (G192).
    // Sin ritmo aún, la tarjeta de arriba ya dice qué falta: no se repite.
    const futuro = pes.length ? `${r.kgSemana != null ? `<div class="rd-tarjeta p-tarjeta fu-tarjeta" data-futuro>${bloquePeso()}</div>` : ''}
      <ul class="c-filas fu-filas"><li><button class="c-fila" type="button" data-cuando><span class="c-chip" aria-hidden="true">${icono('baja')}</span><span class="c-fila-txt"><b>¿Cuándo llegas a un peso?</b></span>${icono('sigue', 'class="ps-flecha"')}</button></li>
      <li><button class="c-fila" type="button" data-ysi><span class="c-chip" aria-hidden="true">${icono('pasos')}</span><span class="c-fila-txt"><b>¿Y si caminas más?</b></span>${icono('sigue', 'class="ps-flecha"')}</button></li></ul>` : '';
    nodo.innerHTML = `${GRANO_GRANDE}<div class="rd-cab"><div class="serie-cabeza"><button class="volver" type="button" data-volver>${icono('atras')}Comida</button></div>
      <h1 class="titular c-tit" id="titulo-peso">${tit}</h1><div class="pq-fila">${botonPorQue()}</div></div>
      ${tarjeta}${fila}${futuro}
      <h2 class="p-h2">Pesajes</h2>${lista ? `<ul class="p-lista">${lista}</ul>` : '<p class="c-vacio">Aún ninguno.</p>'}
      <div class="c-pie sin-pestanas con-atras">${VOLVER_ABAJO}<button class="boton" type="button" data-pesar data-son="none">${C.pesoDe(hoy()) ? 'Cambiar el de hoy' : 'Apuntar el de hoy'}</button></div>`;
    // v1.2 (G225) · El porqué de Tu peso, a un toque.
    nodo.querySelector('[data-porque]')?.addEventListener('click', () => hojaPorQue({ sobre: 'Por qué', titulo: 'Tu peso de verdad.', capitulo: 'comida', nav, bloques: [
      { titulo: 'La gráfica', html: `<ul class="pq-lista"><li>Los <b>puntos</b>, la báscula: cada pesaje.</li><li>La <b>línea</b>, tu peso de verdad: la tendencia, sin el ruido de cada día.</li>${franja ? '<li>La <b>franja</b>, recomponer: casi plano mientras la fuerza sube.</li>' : ''}</ul>` },
      { titulo: 'Hacia dónde vas', html: '<ul class="pq-lista"><li>Si sigues como estas semanas. Cuantos más días te peses, <b>más estrecho</b> el margen.</li></ul>' },
    ] }));
    nodo.querySelector('[data-volver]').addEventListener('click', () => nav.volver());
    nodo.querySelector('[data-pesar]').addEventListener('click', () => pesarse({ alGuardar: () => pintar(true) }));
    nodo.querySelectorAll('[data-fecha]').forEach((b) => b.addEventListener('click', () => pesarse({ fecha: b.dataset.fecha, alGuardar: () => pintar(true) })));
    nodo.querySelector('[data-cuando]')?.addEventListener('click', () => hojaCuando());
    nodo.querySelector('[data-ysi]')?.addEventListener('click', () => hojaYSi());
    medir();
    // El pesaje cae como una piedra: la línea avanza hasta él y el punto se posa (900 ms). El titular, si cambia, se asienta.
    if (cae && !reduceMovimiento()) {
      const linea = nodo.querySelector('.c-linea-peso'), punto = nodo.querySelector('.c-punto-peso');
      linea?.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' });
      punto && (punto.style.transformBox = 'fill-box');
      punto?.animate([{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.6 }, { transform: 'translateY(-4px)', offset: 0.8 }, { transform: 'none' }], { duration: 900, easing: 'ease-in' });
      nodo.querySelector('.c-tit')?.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' });
      nodo.querySelector('.p-lista li')?.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 500, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    }
  }
  pintar();
  return {
    nodo, clara: true, cinta: false,
    alEntrar({ refresco } = {}) {
      medir(); requestAnimationFrame(medir);
      if (refresco || reduceMovimiento()) return;
      const sal = 'cubic-bezier(.22,1,.36,1)';
      nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: sal });
      nodo.querySelectorAll('.rd-cab > *').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 60 + k * 60, easing: sal, fill: 'backwards' }));
      nodo.querySelector('.p-tarjeta')?.animate([{ opacity: 0, transform: 'translateY(26px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 140, easing: sal, fill: 'backwards' });
      // La gráfica se dibuja: los puntos asoman, la tapa se recoge y deja ver la línea, y el punto de hoy se posa.
      nodo.querySelectorAll('.c-pt').forEach((x, k, t) => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 320 + k * (500 / Math.max(1, t.length)), fill: 'backwards' }));
      nodo.querySelector('.c-cubre')?.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 900, delay: 360, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'backwards' });
      const punto = nodo.querySelector('.c-punto-peso');
      if (punto) { punto.style.transformBox = 'fill-box'; punto.style.transformOrigin = 'center'; punto.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.5)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 420, delay: 1160, easing: 'ease-out', fill: 'backwards' }); }
      escalonar(nodo.querySelectorAll('.p-cifras > span, .p-frase, .fu-filas li, .p-h2, .p-lista li'), { desde: 380, retraso: 32 });
      nodo.querySelector('[data-futuro]')?.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 300, easing: sal, fill: 'backwards' });
      abrirCono(nodo.querySelector('[data-futuro]'), 700);
      nodo.querySelector('.c-pie .boton')?.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 260, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards' });
    },
  };
}
