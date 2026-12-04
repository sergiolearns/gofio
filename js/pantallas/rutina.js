// v1.0 · Meter tu rutina a mano (tablero 45, G199-G201). Un trozo pequeño de la v1.1: copiar los días y sus ejercicios,
// con series, repes y descanso (largo o corto, los dos de Ajustes). Sin el cuerpo dibujado y sin equilibrarla: Gofio
// solo cuenta cuánto suma cada músculo a la semana (R9) y dice lo que va corto. Se usa como cualquier rutina: la semana
// flexible (R15), la progresión (R12) y las sustituciones (R22) trabajan igual sobre ella.
// Vistas: los días · un día · así queda. El borrador vive aquí hasta «Guardar rutina».
import * as G from '../cerebro/index.js';
import { estado, ajuste, ponerAjuste } from '../logica.js';
import { el, esc, icono, hoja, vibrar, avisar, confirmar, escalonar, pop, reduceMovimiento, colocarGrano, ajustarTitulo, GRANO_GRANDE, VOLVER_ABAJO, iconoMaterial, nombreCorto, materialDe } from '../ui.js';
import { hojaTolva } from './serie.js';
import { reordenable } from '../reordenar.js';

let borrador = null, token = null;
const nuevoDia = (k) => ({ id: `m${Date.now().toString(36)}${k}`, nombre: '', ejercicios: [] });
const nombreDia = (d, k) => (d.nombre ? `Día ${k + 1} · ${d.nombre}` : `Día ${k + 1}`);
const minutosDia = (d) => Math.round(G.minutosDe(d.ejercicios) / 5) * 5;
const seriesDia = (d) => d.ejercicios.reduce((s, e) => s + e.series, 0);
const rango = (e) => (e.repMin === e.repMax ? `${e.repMin}` : `${e.repMin}-${e.repMax}`);
const descansoPorDefecto = (ej) => (G.ejercicio(ej).tipo === 'multi' ? 'largo' : 'corto');

/** Empieza el borrador: tu rutina si ya tienes una (la tuya de antes, o la hecha a mano), si no, días vacíos. */
function empezar() {
  const r = estado.ajustes.plantilla;
  const base = r && !r.propuesta ? r : (!r && ajuste('inicioHecho') ? G.PLANTILLA_SERGIO : null);
  if (base) borrador = JSON.parse(JSON.stringify({ ...base, id: 'mia', nombre: 'Tu rutina', mia: true, propuesta: false }));
  else borrador = { id: 'mia', nombre: 'Tu rutina', mia: true, propuesta: false, minutos: ajuste('minutos'), objetivo: ajuste('objetivo'), dias: Array.from({ length: ajuste('diasDisponibles') ?? 3 }, (_, k) => nuevoDia(k)) };
}

export function rutinaPantalla({ vista = 'dias', d = 0, desde = 'ajustes', vez = 0 } = {}, nav) {
  // Cada vez que se entra desde fuera (con su «vez»), borrador nuevo; al volver de un día o refrescar, el mismo.
  if (!borrador || (vista === 'dias' && vez !== token)) { empezar(); token = vez; }
  const r = borrador;
  let cuerpo = '';
  const cab = (titulo, lema = '', atras = 'Atrás') => `${GRANO_GRANDE}<div class="rd-cab"><div class="cabeza-paso"><button class="volver" type="button" data-atras>${icono('atras')}${atras}</button></div>
    <h1 class="titular b-tit" id="titulo-rutina">${titulo}</h1>${lema ? `<p class="b-lema">${lema}</p>` : ''}</div>`;
  const pie = (t, extra = '') => `<div class="relleno"></div><div class="pie-fijo con-atras">${VOLVER_ABAJO}<button class="boton" type="button" data-sig ${extra}>${t}</button></div>`;

  if (vista === 'dias') {
    const filas = r.dias.map((x, k) => {
      const n = x.ejercicios.length;
      const sub = n ? `${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}, ${seriesDia(x)} series. Unos ${minutosDia(x)} minutos.` : 'Aún vacío. Toca para meter sus ejercicios.';
      return `<li><button class="r-fila" type="button" data-dia="${k}"><span class="r-txt"><b>${esc(nombreDia(x, k))}</b><small>${sub}</small></span>${icono('sigue', 'class="a-chev"')}</button></li>`;
    }).join('');
    cuerpo = `${cab('Tu rutina.', 'Cópiala de tu papel o de otra app.', desde === 'bienvenida' ? 'Atrás' : 'Ajustes')}
      <h2 class="p-h2 primero">¿Cuántos días tiene?</h2>
      <div class="b-fichas" role="radiogroup" aria-label="Días de tu rutina">${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" role="radio" aria-checked="${n === r.dias.length}" data-n="${n}" data-son="pop">${n}</button>`).join('')}</div>
      <h2 class="p-h2">Los días</h2>
      <ul class="r-lista">${filas}</ul>
      ${pie('Ver cómo queda')}`;
  } else if (vista === 'dia') {
    const x = r.dias[d];
    const filas = x.ejercicios.map((e, i) => {
      const ej = G.ejercicio(e.ej);
      return `<li data-i="${i}"><button class="r-fila" type="button" data-ej="${i}">${iconoMaterial(ej)}<span class="r-txt"><b>${esc(nombreCorto(ej))}</b><small>${esc(materialDe(ej))}${(e.descanso ?? descansoPorDefecto(e.ej)) === 'largo' ? '' : ', descanso corto'}</small></span><b class="r-sr cifra num">${e.series} × ${rango(e)}</b></button></li>`;
    }).join('');
    cuerpo = `${cab(`Día ${d + 1}`, '', 'Tu rutina')}
      <label class="r-nombre"><span class="r-nombre-et">Nombre</span><input class="campo" data-nombre maxlength="28" placeholder="Pecho y tríceps, Pierna…" value="${esc(x.nombre)}"></label>
      <ul class="r-lista r-ejercicios primero">${filas}</ul>
      <button class="hoy-anadir r-anadir" type="button" data-anadir data-son="0">${icono('mas')}Añadir ejercicio</button>
      ${x.ejercicios.length > 1 ? '<p class="b-nota">Mantén pulsado uno para moverlo.</p>' : ''}
      ${pie('Hecho')}`;
  } else {
    const v = G.porQueRutina(r).volumen;
    const fila = (m) => {
      const f = G.franjaDe(m), x = Math.round(v[m] * 10) / 10, tope = 22;
      const tipo = x < f.min ? 'corto' : x > f.max ? 'pasa' : 'bien';
      return `<li class="r-m ${tipo}"><span>${esc(G.NOMBRE_MUSCULO[m])}</span><span class="r-barra" aria-hidden="true"><i class="r-franja" style="left:${(f.min / tope) * 100}%;width:${((f.max - f.min) / tope) * 100}%"></i><i class="r-lleno" style="width:${Math.min(100, (x / tope) * 100)}%"></i></span><b class="cifra num">${String(x).replace('.', ',')}</b></li>`;
    };
    const principales = G.IDS_MUSCULOS.filter((m) => !G.MENORES.includes(m));
    const cortos = G.IDS_MUSCULOS.filter((m) => v[m] < G.franjaDe(m).min).map((m) => G.NOMBRE_MUSCULO[m].toLowerCase());
    const pasan = G.IDS_MUSCULOS.filter((m) => v[m] > G.franjaDe(m).max).map((m) => G.NOMBRE_MUSCULO[m].toLowerCase());
    const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs.join(''));
    const total = r.dias.reduce((s, x) => s + seriesDia(x), 0), min = Math.max(...r.dias.map(minutosDia));
    cuerpo = `${cab('Así queda.', `${r.dias.length} ${r.dias.length === 1 ? 'día' : 'días'}, ${total} series. Unos ${min} minutos el día más largo.`, 'Tu rutina')}
      <div class="rd-tarjeta r-suma primero"><span class="rd-sobre">Series a la semana por músculo. Lo bueno, de 10 a 20.</span><ul>${principales.map(fila).join('')}</ul>
        <details class="r-menores"><summary>Y los cinco pequeños (lo bueno, 4 o más)</summary><ul>${G.MENORES.map(fila).join('')}</ul></details></div>
      <p class="b-nota r-dice">${cortos.length ? `<b>Van cortos:</b> ${esc(lista(cortos))}. ` : '<b>Ninguno va corto.</b> '}${pasan.length ? `<b>Pasan de 20:</b> ${esc(lista(pasan))}. ` : ''}Gofio te lo dice, pero no te la cambia: es tu rutina.</p>
      ${pie('Guardar rutina')}`;
  }

  const nodo = el(`<section class="bienvenida con-pie rd-casa rd-paso rd-rutina" aria-labelledby="titulo-rutina">${cuerpo}</section>`);
  const medir = () => { if (!nodo.isConnected) return; ajustarTitulo(nodo.querySelector('.b-tit'), { max: innerHeight < 700 ? 40 : 64, min: 32, lineas: 2, alto: 0.92 }); colocarGrano(nodo, '.rd-cab', { lista: true }); };
  const $ = (q) => nodo.querySelector(q);
  $('[data-atras]').onclick = () => { vibrar(); nav.volver(); };
  const refrescar = () => nav.refrescar();

  if (vista === 'dias') {
    nodo.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', async () => {
      const n = Number(b.dataset.n);
      if (n < r.dias.length && r.dias.slice(n).some((x) => x.ejercicios.length)) {
        const ok = await confirmar({ titulo: `¿Quitar ${r.dias.length - n === 1 ? 'el último día' : `los últimos ${r.dias.length - n} días`}?`, texto: 'Tienen ejercicios metidos.', si: 'Quitar', peligro: true });
        if (!ok) return;
      }
      vibrar();
      r.dias = Array.from({ length: n }, (_, k) => r.dias[k] ?? nuevoDia(k));
      refrescar();
    }));
    nodo.querySelectorAll('[data-dia]').forEach((b) => b.addEventListener('click', () => { vibrar(); nav.ir('rutina', { vista: 'dia', d: Number(b.dataset.dia), desde, vez }); }));
    $('[data-sig]').onclick = () => {
      const vacio = r.dias.findIndex((x) => !x.ejercicios.length);
      if (vacio >= 0) { avisar(`Falta meter ejercicios en el día ${vacio + 1}.`); pop(nodo.querySelectorAll('.r-lista li')[vacio], 1.03); return; }
      vibrar(); nav.ir('rutina', { vista: 'resumen', desde, vez });
    };
  } else if (vista === 'dia') {
    const x = r.dias[d];
    $('[data-nombre]').addEventListener('input', (e) => { x.nombre = e.target.value.trim(); });
    $('[data-anadir]').onclick = () => hojaTolva({ plan: x.ejercicios, sub: `Va al final del día ${d + 1}.`, alElegir: (nuevo) => {
      x.ejercicios.push({ ej: nuevo.ej, series: nuevo.series, repMin: nuevo.repMin, repMax: nuevo.repMax, descanso: descansoPorDefecto(nuevo.ej) });
      refrescar();
    } });
    nodo.querySelectorAll('[data-ej]').forEach((b) => b.addEventListener('click', () => { if (b.closest('li')?.dataset.arrastre) return; hojaEjercicio(x, Number(b.dataset.ej), refrescar); }));
    const ul = $('.r-ejercicios');
    if (ul && x.ejercicios.length > 1) reordenable(ul, { alSoltar: (lis) => { x.ejercicios = lis.map((li) => x.ejercicios[Number(li.dataset.i)]); refrescar(); } });
    $('[data-sig]').onclick = () => { vibrar(); nav.volver(); };
  } else {
    $('[data-sig]').onclick = async () => {
      vibrar();
      await ponerAjuste('plantilla', { ...r, minutos: ajuste('minutos'), objetivo: ajuste('objetivo') });
      borrador = null;
      avisar('Rutina guardada.');
      if (desde === 'bienvenida') nav.ir('bienvenida', { paso: 'sobre' }, { modo: 'empuja' });
      else nav.ir('ajustes', {}, { modo: 'pestana' });
    };
  }
  return {
    nodo, pestana: null, clara: true, cinta: false,
    alEntrar({ refresco } = {}) {
      medir(); requestAnimationFrame(medir);
      if (refresco || reduceMovimiento()) return;
      const sal = 'cubic-bezier(.22,1,.36,1)';
      nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: sal });
      nodo.querySelectorAll('.b-tit, .b-lema').forEach((y, k) => y.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 80 + k * 70, easing: sal, fill: 'backwards' }));
      escalonar(nodo.querySelectorAll('.p-h2, .b-fichas, .r-lista li, .r-nombre, .r-anadir, .r-suma, .r-suma li, .b-nota'), { desde: 140, retraso: 30 });
      // Las barras de cada músculo crecen desde la izquierda.
      nodo.querySelectorAll('.r-lleno').forEach((b, k) => b.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 560, delay: 260 + k * 30, easing: sal, fill: 'backwards' }));
    },
  };
}

/** Un ejercicio del día: series, repes (de y a) y su descanso. También cambiarlo o quitarlo. */
function hojaEjercicio(dia, i, alCambiar) {
  const e = dia.ejercicios[i], ej = G.ejercicio(e.ej);
  let { series, repMin, repMax } = e, descanso = e.descanso ?? descansoPorDefecto(e.ej);
  const paso = (k, v, et) => `<div class="fila r-paso"><span class="que">${et}</span><span class="a-paso"><button type="button" data-p="${k}" data-d="-1" data-son="-1" aria-label="Menos ${et.toLowerCase()}">${icono('menos')}</button><b class="cifra num" data-v="${k}">${v}</b><button type="button" data-p="${k}" data-d="1" data-son="1" aria-label="Más ${et.toLowerCase()}">${icono('mas')}</button></span></div>`;
  const { nodo, cerrar } = hoja(`<h2>${esc(nombreCorto(ej))}</h2><p class="sub">${esc(materialDe(ej))}</p>
    <div class="r-hoja">${paso('series', series, 'Series')}${paso('repMin', repMin, 'Repes, de')}${paso('repMax', repMax, 'Repes, a')}
    <div class="fila r-paso"><span class="que">Descanso</span><span class="par-chips" role="radiogroup" aria-label="Descanso">${[['largo', 'Largo'], ['corto', 'Corto']].map(([v, t]) => `<button type="button" role="radio" data-desc="${v}" data-son="pop" aria-checked="${v === descanso}">${t}</button>`).join('')}</span></div></div>
    <p class="sub nota-hoja" data-nota></p>
    <div class="botones r-botones"><button class="boton piedra" type="button" data-cambiar>Cambiar</button><button class="boton" type="button" data-guardar>Guardar</button></div>
    <button class="enlace peligro r-quitar" type="button" data-quitar>Quitar de este día</button>`);
  const LIM = { series: [1, 8], repMin: [1, 30], repMax: [1, 30] };
  const pinta = () => {
    nodo.querySelector('[data-v="series"]').textContent = series;
    nodo.querySelector('[data-v="repMin"]').textContent = repMin;
    nodo.querySelector('[data-v="repMax"]').textContent = repMax;
    nodo.querySelector('[data-nota]').textContent = `Cuando llegues a ${repMax} en todas, Gofio sube el peso. Descanso ${descanso}: ${descanso === 'largo' ? 'el de los ejercicios grandes' : 'el de los pequeños'}, como en Ajustes.`;
    nodo.querySelectorAll('[data-p]').forEach((b) => { const k = b.dataset.p, v = { series, repMin, repMax }[k], dd = Number(b.dataset.d); b.disabled = dd < 0 ? v <= LIM[k][0] || (k === 'repMax' && v <= repMin) : v >= LIM[k][1] || (k === 'repMin' && v >= repMax); });
  };
  pinta();
  nodo.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.p, dd = Number(b.dataset.d);
    if (k === 'series') series += dd; else if (k === 'repMin') repMin += dd; else repMax += dd;
    vibrar(); pinta();
    const c = nodo.querySelector(`[data-v="${k}"]`);
    if (!reduceMovimiento()) c.animate([{ transform: `translateY(${dd * 10}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.22,1,.36,1)' });
  }));
  nodo.querySelectorAll('[data-desc]').forEach((b) => b.addEventListener('click', () => { descanso = b.dataset.desc; nodo.querySelectorAll('[data-desc]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); vibrar(); pinta(); }));
  nodo.querySelector('[data-guardar]').onclick = () => { Object.assign(e, { series, repMin, repMax, descanso }); vibrar(); cerrar(); alCambiar(); };
  nodo.querySelector('[data-quitar]').onclick = () => { dia.ejercicios.splice(i, 1); vibrar(); cerrar(); alCambiar(); avisar(`${nombreCorto(ej)}, fuera.`); };
  nodo.querySelector('[data-cambiar]').onclick = () => {
    cerrar();
    setTimeout(() => hojaTolva({ plan: dia.ejercicios.filter((_, k) => k !== i), sub: `En lugar de ${nombreCorto(ej).toLowerCase()}.`, alElegir: (nuevo) => {
      Object.assign(e, { ej: nuevo.ej, series, repMin, repMax, descanso }); alCambiar();
    } }), 220);
  };
}
