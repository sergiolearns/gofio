// v0.4 · La revisión del domingo (tablero 41, G193): tu semana de un vistazo, lo que cambia para la siguiente y las
// predicciones que vencían. Sin juicio: solo lo que pasó, y lo que Gofio mueve con su porqué en una línea.
import * as G from '../cerebro/index.js';
import { sesionesHechas, ajuste, estado } from '../logica.js';
import { exportarCopia } from './ajustes.js';
import { programarDomingo } from '../avisos.js';
import { el, esc, num, icono, vibrar, pop, reduceMovimiento, ajustarTitulo, colocarGrano, nombreCorto, GRANO_GRANDE, VOLVER_ABAJO } from '../ui.js';
import * as S from '../sonidos.js';
import * as P from '../pasos.js';
import { miles } from './pasos.js';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const corta = (f) => `${Number(f.slice(8))} ${MESES[Number(f.slice(5, 7)) - 1]}`;
const nombre = (ej) => nombreCorto(G.ejercicio(ej));
const lista = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);
/** Los primeros `max` y, si hay más, «y N más» (sin dos «y» seguidas). */
const algunos = (xs, max) => (xs.length <= max ? lista(xs) : `${xs.slice(0, max).join(', ')} y ${xs.length - max} más`);
const sig = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${num(Math.abs(x), 1)}`;
// El número en la letra de las cifras y su palabra al lado, pequeña (como «74,1 kg» en Comida).
const n = (v, u = '') => `<span class="rv-n"><b class="cifra num">${v}</b>${u ? `<small>${u}</small>` : ''}</span>`;
const fila = (ic, t, s, num = '') => `<li><div class="c-fila"><span class="c-chip" aria-hidden="true">${icono(ic)}</span><span class="c-fila-txt"><b>${t}</b><small>${s}</small></span>${num ? `<span class="rv-v">${num}</span>` : ''}</div></li>`;
const cambio = (t, s, v = '', debajo = '') => `<li class="rv-cambio"><span class="c-fila-txt"><b>${t}</b><small>${s}</small></span>${v || debajo ? `<span class="rv-v">${v}${debajo}</span>` : ''}</li>`;
const antes = (x) => `<span class="rv-antes">${x}</span>`;
const sello = (x, ok = false) => `<span class="rv-sello${ok ? ' ok' : ''}">${x}</span>`;

export function revisionPantalla({ lunes }, nav) {
  lunes = lunes ?? G.sumarDias(G.lunesDe(G.hoyLocal()), -7);   // sin semana (solo en las pruebas, ?pantalla=revision): la pasada
  const r = P.revision(lunes);
  const nodo = el('<section class="comida rd-casa rd-peso rd-revision col" aria-labelledby="titulo-revision"></section>');
  const conDatos = r.semana.entrenos.hechos + r.semana.comida.apuntados + (r.semana.pasos.dias ?? 0) + (r.semana.peso.pesajes ?? 0) > 0;
  // v1.0 (tablero 46) · Al final, «¿Guardamos copia?» si la última tiene más de 7 días (o no hay ninguna).
  const ultima = ajuste('ultimaCopia');
  const diasCopia = ultima ? G.diasEntre(G.hoyLocal(new Date(ultima)), G.hoyLocal()) : null;
  const pasos = ['semana', 'cambia', ...(r.vencidas.length ? ['dijimos'] : []), ...(diasCopia == null || diasCopia > 7 ? ['copia'] : [])];
  let paso = 0;
  const medir = () => { if (!nodo.isConnected) return; ajustarTitulo(nodo.querySelector('.c-tit'), { max: innerHeight < 700 ? 40 : 64, min: 32, lineas: 2, alto: 0.92 }); colocarGrano(nodo, '.rd-cab', { lista: true }); };

  function semana() {
    const s = r.semana;
    const primera = !P.revisadas().length && !sesionesHechas().some((x) => x.fecha < r.lunes);
    const e = s.entrenos;
    const filas = [
      fila('progreso', 'Entrenos', e.hechos ? `${esc(algunos(e.nombres, 3))}.` : 'Esta semana, ninguno.', n(e.hechos, `de ${e.de}`)),
      fila('comida', 'Comida', s.comida.apuntados >= 6 ? 'Apuntada casi toda la semana.' : s.comida.apuntados ? `Apuntada ${s.comida.apuntados} ${s.comida.apuntados === 1 ? 'día' : 'días'}.` : 'Sin apuntar esta semana.', n(s.comida.apuntados, 'de 7')),
      s.peso.cambio != null ? fila(s.peso.cambio < -0.05 ? 'baja' : s.peso.cambio > 0.05 ? 'sube' : 'igual', 'Peso', 'Lo que se movió tu peso de verdad.', n(sig(s.peso.cambio), 'kg')) : fila('igual', 'Peso', s.peso.pesajes ? 'Aún no hay datos: con unos días más sale lo que se mueve.' : 'Aún no hay datos: con 3 pesajes sale la tendencia.'),
      s.pasos.media != null ? fila('pasos', 'Pasos', P.cfgPasos().objetivo ? `De media al día. ${s.pasos.encima} de ${s.pasos.dias} días, por encima del objetivo.` : 'De media al día.', n(miles(s.pasos.media))) : fila('pasos', 'Pasos', 'Aún no hay datos: pega tus pasos.'),
      fila('marca', 'Fuerza', s.marcas.length ? `Marcas en ${esc(algunos(s.marcas.map(nombre), 2))}.` : 'Sin marcas nuevas: se asienta.', s.marcas.length ? n(s.marcas.length, s.marcas.length === 1 ? 'marca' : 'marcas') : ''),
    ];
    return { tit: 'Semana molida.', lema: primera ? 'Tu primera semana con Gofio.' : `Del ${corta(r.lunes)} al ${corta(r.domingo)}.`, cuerpo: `<ul class="c-filas rv-filas">${filas.join('')}</ul>`, boton: 'Lo que cambia' };
  }
  function cambia() {
    const atascados = r.cambios.filter((c) => c.que === 'atascado').map((c) => nombre(c.ej));
    const xs = r.cambios.map((c) => {
      switch (c.que) {
        case 'calorias': return cambio('Calorías', c.antes == null ? 'Ya sale tu gasto real: estas son tus calorías.' : `Con lo que comiste y cómo fue tu peso, gastas un poco ${c.ahora > c.antes ? 'más' : 'menos'} de lo que creíamos.`, n(miles(c.ahora), 'kcal'), c.antes != null ? antes(`antes ${miles(c.antes)}`) : '');
        case 'pasos': return cambio('Objetivo de pasos', c.ahora > c.antes ? 'Llegaste: sube 1.000.' : c.dias ? `Llegaste ${c.llego} de ${c.dias} días. Se queda; nunca baja.` : 'Sin pasos esta semana. Se queda.', n(miles(c.ahora)), antes(c.ahora > c.antes ? `antes ${miles(c.antes)}` : 'igual'));
        case 'atascado': return c.ej === r.cambios.find((x) => x.que === 'atascado').ej ? cambio(atascados.length === 1 ? `${esc(atascados[0])}, atascado` : `${atascados.length} atascados`, `${atascados.length > 1 ? `${esc(algunos(atascados, 3))}: tres` : 'Tres'} moliendas sin subir. En Progreso tienes otra maña o un rango más bajo.`) : '';
        case 'descarga': return cambio('Descarga', c.ahora ? 'Se juntan señales de cansancio: en Progreso te la propone.' : 'Aún no toca.', sello(c.ahora ? 'Sí' : 'No', !!c.ahora));
        default: return '';
      }
    }).join('');
    const nada = !conDatos || !r.cambios.some((c) => c.que !== 'descarga' && (c.antes !== c.ahora || c.que === 'pasos'));
    return { tit: 'La que viene.', lema: nada ? 'Todavía no cambia nada.' : 'Esto cambia. Lo demás, igual.', cuerpo: `<ul class="rv-lista">${xs}</ul>${!conDatos ? '<p class="ps-nota">Con dos semanas de datos, Gofio empieza a ajustar.</p>' : ''}`, boton: '¡Vale!' };
  }
  function dijimos() {
    const ETI = { dentro: '¡Dentro!', debajo: 'Por debajo', encima: 'Por encima', 'sin-dato': 'Sin dato' };
    const xs = r.vencidas.map((v) => {
      const sem = Math.round(G.diasEntre(v.hecha, v.fecha) / 7);
      const t = v.tipo === 'peso' ? 'Tu peso' : esc(nombre(v.ej));
      const que = v.tipo === 'peso' ? `Hace ${sem} semanas: entre ${num(v.bajo, 1)} y ${num(v.alto, 1)} kg.` : `Hace ${sem} semanas: entre ${num(v.bajo, 2)} y ${num(v.alto, 2)} kg × ${v.reps}.`;
      return cambio(t, que, v.real == null ? '' : n(num(v.real, v.tipo === 'peso' ? 1 : 2), 'kg'), sello(ETI[v.resultado], v.resultado === 'dentro'));
    }).join('');
    const a = r.aciertos;
    return { tit: 'Lo que dijimos.', lema: 'Predicciones que vencían.', cuerpo: `<ul class="rv-lista">${xs}</ul><p class="ps-nota">Cuando no se cumple, la próxima predicción ya cuenta con lo que pasó.${a.de >= 3 ? ` De las que han vencido, Gofio acertó ${a.dentro} de ${a.de}.` : ''}</p>`, boton: 'Listo' };
  }

  function copia() {
    const c = D_resumen();
    const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const f = ultima ? G.hoyLocal(new Date(ultima)) : null;
    return { tit: '¿Guardamos copia?', lema: f ? `Tu última es del ${Number(f.slice(8))} de ${MES[Number(f.slice(5, 7)) - 1]}. Si el móvil se rompe o lo cambias, con la copia lo recuperas todo.` : 'Aún no tienes ninguna. Si el móvil se rompe o lo cambias, con la copia lo recuperas todo.',
      cuerpo: `<div class="rd-tarjeta rv-copia"><span class="rv-copia-ic" aria-hidden="true">${icono('zurron')}</span><span><b>gofio-${G.hoyLocal()}.json</b><small>${c}. Se guarda donde elijas: iCloud Drive, Archivos o tu correo.</small></span></div>`,
      boton: 'Guardar copia', otro: 'Ahora no' };
  }
  const D_resumen = () => {
    const ses = sesionesHechas().length, pes = estado.pesos.length, com = estado.comidas.length;
    const t = (x, u, us) => `${x} ${x === 1 ? u : us}`;
    return `${t(ses, 'molienda', 'moliendas')}, ${t(pes, 'pesaje', 'pesajes')} y ${t(com, 'comida', 'comidas')}`;
  };

  function pintar(animar) {
    const v = { semana, cambia, dijimos, copia }[pasos[paso]]();
    nodo.innerHTML = `${GRANO_GRANDE}<div class="rd-cab"><div class="serie-cabeza"><button class="volver" type="button" data-volver>${icono('atras')}${paso ? 'Tu semana' : 'Hoy'}</button></div>
      <h1 class="titular c-tit" id="titulo-revision">${v.tit}</h1><p class="ps-lema">${esc(v.lema)}</p></div>
      <div class="rv-cuerpo">${v.cuerpo}</div>
      <div class="c-pie sin-pestanas con-atras">${v.otro ? `<button class="boton plano rv-ahora-no" type="button" data-ahora-no>${v.otro}</button>` : VOLVER_ABAJO}<button class="boton" type="button" data-sigue data-son="none">${v.boton}</button></div>`;
    nodo.querySelector('[data-volver]').addEventListener('click', atras);
    nodo.querySelector('[data-sigue]').addEventListener('click', sigue);
    nodo.querySelector('[data-ahora-no]')?.addEventListener('click', () => { vibrar(); nav.volver(); });
    medir();
    if (animar) entrar(true);
  }
  function entrar(cambio) {
    if (reduceMovimiento()) return;
    const sal = 'cubic-bezier(.22,1,.36,1)';
    if (!cambio) nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: sal });
    nodo.querySelectorAll('.rd-cab > *').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 40 + k * 60, easing: sal, fill: 'backwards' }));
    const filas = nodo.querySelectorAll('.rv-filas li, .rv-lista li');
    filas.forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 440, delay: 200 + k * 90, easing: sal, fill: 'backwards' }));
    filas.forEach((_, k) => S.suena('fila', (200 + k * 90) / 1000));
    // Los números ruedan de antes a ahora; «¡Dentro!», con brillo de millo y un «tin».
    nodo.querySelectorAll('.rv-sello.ok').forEach((x, k) => { x.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 480, delay: 500 + k * 90, fill: 'backwards' }); S.suena('dentro', (500 + k * 90) / 1000); });
    nodo.querySelector('.c-pie .boton')?.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 260, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards' });
  }
  const atras = () => { if (paso === 0 || pasos[paso] === 'dijimos' || pasos[paso] === 'copia') { nav.volver(); return; } paso -= 1; S.toque('barrido'); pintar(true); };
  async function sigue(e) {
    pop(e.currentTarget, 1.04); vibrar();
    if (pasos[paso] === 'cambia') { await P.cerrarRevision(r); S.suena('guardar'); }
    if (pasos[paso] === 'copia') { const ok = await exportarCopia(); if (ok) programarDomingo(); if (ok) nav.volver(); return; }
    if (paso === pasos.length - 1) { nav.volver(); return; }
    S.toque(0); paso += 1; pintar(true); nodo.scrollTo({ top: 0 });
  }
  pintar(false);
  return {
    nodo, clara: true, cinta: false,
    alEntrar({ refresco } = {}) { medir(); requestAnimationFrame(medir); if (!refresco) entrar(false); },
  };
}
