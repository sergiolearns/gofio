// v0.4 · Tus pasos (tablero 39, G191): ayer en grande, el objetivo que sube hasta tu meta y la semana en barras.
// Las hojas: pegar lo que copió el Atajo, escribirlos tú, cómo poner el Atajo, tu meta y «¿Y si caminas más?».
import * as G from '../cerebro/index.js';
import { hoy } from '../logica.js';
import { el, esc, icono, hoja, avisar, vibrar, pop, escalonar, reduceMovimiento, pedirNumero, ajustarTitulo, colocarGrano, GRANO_GRANDE, VOLVER_ABAJO } from '../ui.js';
import * as S from '../sonidos.js';
import * as P from '../pasos.js';
import * as C from '../comida/cocina.js';
import { botonPorQue, hojaPorQue } from '../porque.js';

export const miles = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const LETRA = (f) => G.LETRA_DIA[G.diaSemana(f)];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaCorta = (f) => `${Number(f.slice(8))} ${MESES[Number(f.slice(5, 7)) - 1]}`;

/** Las barras de unos días con la línea del objetivo: millo las que llegan; la de hoy, rayada (aún no acaba). */
export function barras(dias, objetivo, { hoyF = hoy(), alto = 130 } = {}) {
  const vals = dias.map((d) => d.pasos ?? 0);
  const top = Math.max(objetivo ?? 0, ...vals, 1000) * 1.12;
  const h = (v) => Math.max(v ? 6 : 3, Math.round(v / top * alto));
  const cols = dias.map((d) => {
    const v = d.pasos;
    const cls = ['ps-b', v != null && objetivo && v >= objetivo ? 'ok' : '', d.fecha === hoyF ? 'hoy' : '', v == null ? 'nada' : ''].filter(Boolean).join(' ');
    return `<span class="ps-col"><span class="${cls}" style="height:${h(v ?? 0)}px" title="${v == null ? 'Sin dato' : miles(v)}"></span><small>${LETRA(d.fecha)}</small></span>`;
  }).join('');
  const linea = objetivo ? `<span class="ps-obj" style="bottom:${Math.round(objetivo / top * alto) + 20}px"></span>` : '';
  const desc = dias.map((d) => `${G.NOMBRE_DIA[G.diaSemana(d.fecha)]} ${d.pasos == null ? 'sin dato' : miles(d.pasos)}`).join(', ');
  return `<div class="ps-barras" style="height:${alto + 20}px" role="img" aria-label="Pasos por día: ${desc}${objetivo ? `. Objetivo ${miles(objetivo)}` : ''}">${cols}${linea}</div>`;
}
/** Las barras crecen una a una desde abajo, con un toque cada una (G112: suena lo que se ve). */
export function crecer(raiz, { desde = 120 } = {}) {
  const bs = [...raiz.querySelectorAll('.ps-b')];
  if (reduceMovimiento()) return;
  bs.forEach((b, k) => b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.06)', offset: 0.75 }, { transform: 'none' }], { duration: 460, delay: desde + k * 60, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
  S.suena('pasos', desde / 1000, bs.length);
  raiz.querySelector('.ps-obj')?.animate([{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: desde + bs.length * 60, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
}

// ── Pegar ────────────────────────────────────────────────
const ERRORES = {
  'no-son-pasos': ['Lo copiado no son tus pasos.', 'Abre Atajos y toca «Pasos a Gofio». Luego vuelve y pega.'],
  version: ['Ese Atajo es más nuevo que Gofio.', 'Actualiza Gofio desde Ajustes y vuelve a pegar.'],
  vacio: ['El Atajo no trajo ningún día.', 'Mira que en «Fuente» esté tu iPhone y que Salud tenga pasos.'],
};
/** Lee el portapapeles (iOS pide permiso: «Pegar») y pega. Si no deja, se pega a mano o se escriben. */
export async function pegarPasos({ alCambiar } = {}) {
  let texto = null;
  try { texto = await navigator.clipboard.readText(); } catch { texto = null; }
  if (texto == null) { hojaPegarAMano({ alCambiar }); return; }
  const r = await P.pegar(texto);
  if (r.error) { hojaError(r.error, { alCambiar }); S.toque(-1); return; }
  hojaPegado(r);
  alCambiar?.();
}
function hojaPegado(r) {
  const dias = r.dias.slice(-8);
  const ult = dias.at(-1);
  const o = P.resumenPasos();
  const hoyF = hoy();
  const txt = `${dias.length === 1 ? `Un día, el ${fechaCorta(ult.fecha)}` : `${dias.length} días, del ${fechaCorta(dias[0].fecha)} al ${ult.fecha === hoyF ? 'de hoy' : fechaCorta(ult.fecha)}`}.${ult.fecha === hoyF ? ` Hoy va por ${miles(ult.pasos)}: a las 22:00 se completa.` : ''}`;
  const { nodo, cerrar } = hoja(`<h2>${r.cambian ? '¡Ya están!' : 'Ya los tenías.'}</h2><p class="sub">${esc(txt)}</p>
    <div class="ps-mini">${barras(dias.map((d) => ({ fecha: d.fecha, pasos: P.pasosDe(d.fecha) })), o.objetivo, { alto: 110 })}</div>
    <p class="ps-nota">Si un día ya estaba, se queda el número más alto.</p>
    <div class="botones"><button class="boton" type="button" data-listo data-son="none">Listo</button></div>`);
  crecer(nodo, { desde: 260 });
  vibrar();
  nodo.querySelector('[data-listo]').addEventListener('click', () => { S.toque(0); cerrar(); });
}
function hojaError(cual, { alCambiar } = {}) {
  const [t, s] = ERRORES[cual] ?? ERRORES['no-son-pasos'];
  const { nodo, cerrar } = hoja(`<h2>${esc(t)}</h2><p class="sub">${esc(s)}</p>
    <div class="botones"><button class="boton" type="button" data-atajo data-son="0">Cómo poner el Atajo</button><button class="boton plano" type="button" data-escribir>Escríbelos tú</button></div>`);
  nodo.querySelector('[data-atajo]').addEventListener('click', () => { cerrar(); hojaAtajo(); });
  nodo.querySelector('[data-escribir]').addEventListener('click', () => { cerrar(); escribirPasos({ alCambiar }); });
}
/** Si iOS no deja leer el portapapeles: un campo donde mantener pulsado y «Pegar». */
function hojaPegarAMano({ alCambiar } = {}) {
  const { nodo, cerrar } = hoja(`<h2>Pega aquí tus pasos</h2><p class="sub">Mantén pulsado el recuadro y toca «Pegar».</p>
    <form class="botones"><textarea class="campo ancho ps-area" rows="3" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Lo copiado por el Atajo"></textarea>
    <button class="boton" type="submit" data-son="none">Pegar</button><button class="boton plano" type="button" data-escribir>Escríbelos tú</button></form>`);
  nodo.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const r = await P.pegar(nodo.querySelector('textarea').value);
    cerrar();
    if (r.error) hojaError(r.error, { alCambiar }); else { hojaPegado(r); alCambiar?.(); }
  });
  nodo.querySelector('[data-escribir]').addEventListener('click', () => { cerrar(); escribirPasos({ alCambiar }); });
}
/** «Escríbelos tú»: los de ayer (o los de un día que toques en la lista). */
export async function escribirPasos({ fecha = P.ayer(), alCambiar } = {}) {
  const dia = fecha === hoy() ? 'hoy' : fecha === P.ayer() ? 'ayer' : `el ${fechaCorta(fecha)}`;
  const v = await pedirNumero({ titulo: `Tus pasos de ${dia}`, sub: 'Los que marca Salud para ese día.', valor: P.pasosDe(fecha) ?? '', unidad: 'pasos', decimal: false });
  if (v == null) return;
  await P.apuntar(fecha, v);
  S.suena('pasos', 0, 1); vibrar();
  alCambiar?.();
}

// ── Cómo poner el Atajo (G194: un enlace de iCloud, y a mano para quien quiera) ──
export function hojaAtajo() {
  const enlace = P.ENLACE_ATAJO;
  const paso = (n, t, ios) => `<li class="ps-paso"><b>${n}</b><span><span class="ps-paso-t">${t}</span><span class="ps-ios">${ios}</span></span></li>`;
  const corto = `<ol class="ps-pasos">
    ${paso(1, enlace ? 'Toca «Añadir el Atajo».' : 'Añade el Atajo «Pasos a Gofio».', 'Se abre Atajos: <em>Añadir atajo</em>.')}
    ${paso(2, 'Elige qué aparato cuenta tus pasos.', 'Abre el Atajo con los tres puntos y, en «Fuente», elige <em>tu iPhone</em>. Si eliges todos, el iPhone y el reloj se suman dos veces.')}
    ${paso(3, 'Que se haga solo cada noche.', 'Automatización, +, <em>Hora del día</em> 22:00, <em>Cada día</em>, <em>Ejecutar inmediatamente</em>, y elige Pasos a Gofio.')}
    ${paso(4, 'Por la mañana, «Pega tus pasos».', 'Gofio te lo recuerda en Hoy.')}</ol>`;
  const largo = `<ol class="ps-pasos">
    ${paso(1, 'Abre Atajos y crea uno nuevo: «Pasos a Gofio».', '+ Nuevo atajo.')}
    ${paso(2, 'Buscar muestras de Salud.', 'Tipo es <em>Pasos</em>, fecha de inicio en los últimos <em>7 días</em>, fuente es <em>tu iPhone</em>, agrupar por <em>Día</em>, ordenar <em>lo más antiguo primero</em>, unidad <em>conteo</em>.')}
    ${paso(3, 'Repetir con cada una, y dentro:', 'Aplicar formato a <em>Fecha de inicio</em> con <em>yyyy-MM-dd</em>. Después, Texto: <em>Fecha con formato</em>:<em>Repetir elemento</em>.')}
    ${paso(4, 'Fuera del bucle:', 'Combinar <em>Repetir resultados</em> con <em>;</em>. Texto: GOFIO-PASOS v1;<em>Texto combinado</em>. Copiar <em>Texto</em> al portapapeles.')}
    ${paso(5, 'Automatización: cada día a las 22:00.', 'Hora del día, Cada día, <em>Ejecutar inmediatamente</em>.')}</ol>`;
  const { nodo } = hoja(`<h2>Tus pasos, solos.</h2><p class="sub">Un Atajo de iPhone copia tus pasos cada noche y aquí los pegas. Gratis, y no sale nada del teléfono.</p>
    <div data-pasos>${enlace ? corto : largo}</div>
    <div class="botones">${enlace ? `<a class="boton" href="${esc(enlace)}" target="_blank" rel="noopener" data-son="0">Añadir el Atajo</a><button class="boton plano" type="button" data-mano>Prefiero hacerlo a mano</button>` : ''}</div>`);
  escalonar(nodo.querySelectorAll('.ps-paso'), { desde: 160, retraso: 60 });
  nodo.querySelector('[data-mano]')?.addEventListener('click', (e) => { nodo.querySelector('[data-pasos]').innerHTML = largo; e.currentTarget.remove(); S.toque(0); escalonar(nodo.querySelectorAll('.ps-paso'), { desde: 40, retraso: 50 }); });
}

// ── ¿Y si caminas más? (R16, R18) ────────────────────────
export function hojaYSi() {
  const peso = C.pesoAhora();
  let extra = 2000;
  const { nodo } = hoja(`<h2>¿Y si caminas más?</h2><p class="sub">Pasos al día, sobre lo que haces ahora.</p>
    <div class="ps-chips" role="radiogroup" aria-label="Pasos de más">${[1000, 2000, 3000].map((x) => `<button class="chip" type="button" role="radio" data-extra="${x}" data-son="0">+${miles(x)}</button>`).join('')}</div>
    <div class="ps-ysi" data-res aria-live="polite"></div>
    <p class="ps-nota" data-nota></p>`);
  const pintar = (animar) => {
    nodo.querySelectorAll('[data-extra]').forEach((b) => b.setAttribute('aria-checked', String(Number(b.dataset.extra) === extra)));
    const y = G.ySiCaminas(peso, extra), k = G.kcalPor1000(peso);
    const res = nodo.querySelector('[data-res]');
    if (!y) { res.innerHTML = '<b class="titular">Aún no hay datos.</b><span>Con tu peso sale la cuenta: pésate una mañana.</span>'; return; }
    res.innerHTML = `<span>Gastarías al día</span><b class="cifra">${y.dia.min} a ${y.dia.max} kcal</b><span>En un mes, si comes igual</span><b class="cifra">${String(y.mes.min).replace('.', ',')} a ${String(y.mes.max).replace('.', ',')} kg</b>`;
    nodo.querySelector('[data-nota]').textContent = `Por cada 1.000 pasos, unas ${k.medio} kcal para tus ${Math.round(peso)} kg (entre ${k.min} y ${k.max}). Es un margen: el cuerpo se ajusta un poco.`;
    if (animar && !reduceMovimiento()) res.querySelectorAll('b').forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: i * 70, easing: 'cubic-bezier(.22,1,.36,1)' }));
  };
  pintar(true);
  nodo.querySelectorAll('[data-extra]').forEach((b) => b.addEventListener('click', () => { extra = Number(b.dataset.extra); vibrar(); pop(b, 1.08); pintar(true); }));
}

// ── Tu meta ──────────────────────────────────────────────
export async function cambiarMeta({ alCambiar } = {}) {
  const c = P.cfgPasos();
  const v = await pedirNumero({ titulo: 'Tu meta de pasos', sub: 'Gofio sube tu objetivo 1.000 cada semana que llegas, hasta aquí. Con 0, sin meta: hasta 10.000.', valor: c.meta ?? '', unidad: 'pasos', decimal: false });
  if (v === null) return;
  await P.ponerMeta(v > 0 ? Math.min(30000, v) : null);
  avisar(v > 0 ? `Tu meta: ${miles(P.cfgPasos().meta)} pasos.` : 'Sin meta: hasta 10.000.');
  alCambiar?.();
}

// ── La pantalla ──────────────────────────────────────────
export function pasosPantalla(_, nav) {
  const nodo = el('<section class="comida rd-casa rd-peso rd-pasos col" aria-labelledby="titulo-pasos"></section>');
  const medir = () => { if (!nodo.isConnected) return; ajustarTitulo(nodo.querySelector('.c-tit'), { max: innerHeight < 700 ? 40 : 64, min: 32, lineas: 2, alto: 0.92 }); colocarGrano(nodo, '.rd-cab'); };
  function pintar(nuevo = false) {
    const r = P.resumenPasos();
    const tit = r.ayer != null ? `${miles(r.ayer)} pasos ayer.` : r.hay ? 'Ayer, sin pasos.' : 'Tus pasos.';
    const lema = `<div class="pq-fila">${r.objetivo ? `<p class="ps-lema"><b>Tu objetivo: ${miles(r.objetivo)} al día.</b></p>` : '<span></span>'}${botonPorQue()}</div>`;
    const tarjeta = r.n
      ? `<div class="rd-tarjeta ps-tarjeta"><div class="ps-sobre"><span class="rd-sobre">Los últimos 7 días</span>${r.objetivo ? '<span class="rd-sobre ps-ley">objetivo</span>' : ''}</div>${barras(r.semana, r.objetivo)}
        <div class="p-cifras"><span><b class="cifra num">${miles(r.media)}</b><small>de media</small></span>${r.objetivo ? `<span><b class="cifra num">${r.encima} de 7</b><small>días, por encima</small></span>` : `<span><b class="cifra num">${r.n} de 4</b><small>días para tu objetivo</small></span>`}</div></div>`
      : `<div class="rd-tarjeta ps-tarjeta"><span class="rd-sobre">Los últimos 7 días</span><b class="titular p-vacio">Aún no hay datos.</b><p class="p-leyenda">Pega tus pasos o escríbelos. Con 4 días sale tu objetivo: tu media más 1.000.</p></div>`;
    const filas = `<ul class="c-filas ps-filas">
      <li><button class="c-fila" type="button" data-atajo><span class="c-chip" aria-hidden="true">${icono('pasos')}</span><span class="c-fila-txt"><b>El Atajo</b></span>${icono('sigue', 'class="ps-flecha"')}</button></li>
      <li><button class="c-fila" type="button" data-meta><span class="c-chip" aria-hidden="true">${icono('sube')}</span><span class="c-fila-txt"><b>Tu meta</b><small>${r.meta ? `${miles(r.meta)} pasos al día.` : 'Sin meta: Gofio sube hasta 10.000.'}</small></span>${icono('sigue', 'class="ps-flecha"')}</button></li>
      <li><button class="c-fila" type="button" data-ysi><span class="c-chip" aria-hidden="true">?</span><span class="c-fila-txt"><b>¿Y si caminas más?</b></span>${icono('sigue', 'class="ps-flecha"')}</button></li>
      <li><button class="c-fila" type="button" data-escribir><span class="c-chip" aria-hidden="true">${icono('nota')}</span><span class="c-fila-txt"><b>Escríbelos tú</b></span>${icono('sigue', 'class="ps-flecha"')}</button></li></ul>`;
    nodo.innerHTML = `${GRANO_GRANDE}<div class="rd-cab"><div class="serie-cabeza"><button class="volver" type="button" data-volver>${icono('atras')}Comida</button></div>
      <h1 class="titular c-tit" id="titulo-pasos">${tit}</h1>${lema}</div>
      ${tarjeta}${filas}
      <div class="c-pie sin-pestanas con-atras">${VOLVER_ABAJO}<button class="boton" type="button" data-pegar data-son="none">Pegar pasos</button></div>`;
    nodo.querySelector('[data-volver]').addEventListener('click', () => nav.volver());
    nodo.querySelector('[data-pegar]').addEventListener('click', (e) => { pop(e.currentTarget, 1.04); S.toque(0); pegarPasos({ alCambiar: () => pintar(true) }); });
    nodo.querySelector('[data-atajo]').addEventListener('click', () => hojaAtajo());
    // v1.2 (G225) · El porqué de tu objetivo, a un toque.
    nodo.querySelector('[data-porque]').addEventListener('click', () => hojaPorQue({ sobre: 'Por qué', titulo: 'Tus pasos.', capitulo: 'comida', nav, bloques: [
      { titulo: 'Tu objetivo', html: `<ul class="pq-lista"><li>Con 4 días de pasos sale tu objetivo: <b>tu media más 1.000</b>.</li><li>${r.objetivo && r.objetivo >= r.tope ? (r.meta ? 'Ya llegaste a tu meta.' : 'Hasta 10.000 sube Gofio.') : `Sube <b>1.000</b> cada semana que llegas, hasta ${r.meta ? `tu meta, ${miles(r.meta)}` : '10.000'}.`} Nunca baja por una semana floja.</li></ul>` },
      { titulo: 'Por qué caminar', html: '<ul class="pq-lista"><li>Casi todo el beneficio para la salud llega hacia <b>7.000-8.000</b> pasos al día.</li></ul>' },
    ] }));
    nodo.querySelector('[data-meta]').addEventListener('click', () => cambiarMeta({ alCambiar: () => pintar() }));
    nodo.querySelector('[data-ysi]').addEventListener('click', () => hojaYSi());
    nodo.querySelector('[data-escribir]').addEventListener('click', () => escribirPasos({ alCambiar: () => pintar(true) }));
    medir();
    if (nuevo) crecer(nodo.querySelector('.ps-tarjeta'), { desde: 80 });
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
      nodo.querySelector('.ps-tarjeta')?.animate([{ opacity: 0, transform: 'translateY(26px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 140, easing: sal, fill: 'backwards' });
      crecer(nodo.querySelector('.ps-tarjeta'), { desde: 320 });
      escalonar(nodo.querySelectorAll('.p-cifras > span, .ps-filas li'), { desde: 420, retraso: 40 });
      nodo.querySelector('.c-pie .boton')?.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 260, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards' });
    },
  };
}
