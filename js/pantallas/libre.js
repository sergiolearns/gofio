// v1.1 · Fuera del plan (tablero 51, G214, G216): «Molienda libre» (empiezas en blanco y añades con la tolva) y «Apuntar un
// entreno de otro día» (solo los números, sin descansos ni avisos: cuenta en esa semana, en tus pesos y en la recuperación).
import * as G from '../cerebro/index.js';
import { estado, ajuste, seriesDelHueco, siguienteHueco, guardarSesion, terminarSesion, ultimaVez, apuntarOtroDia, primerDiaApuntable, hoy } from '../logica.js';
import { el, esc, kg, icono, granos, hoja, vibrar, avisar, escalonar, reduceMovimiento, iconoMaterial, nombreCorto, materialDe, mmss } from '../ui.js';
import { hojaTolva, dejarlo } from './serie.js';
import * as S from '../sonidos.js';

const sesionPorId = (id) => estado.sesiones.find((s) => s.id === id);

/** La molienda libre: lo que llevas, «+ Añadir ejercicio» y «A moler». */
export function librePantalla({ sesionId }, nav) {
  const s = sesionPorId(sesionId);
  if (!s || s.estado !== 'en-curso') { setTimeout(() => nav.ir('hoy', {}, { modo: 'pestana' }), 0); return { nodo: el('<section class="libre rd-fuerza"></section>'), pestana: null }; }
  const sig = siguienteHueco(s, s.actual ?? 0);
  const filas = s.plan.map((p, k) => {
    const ej = G.ejercicio(p.ej), hechas = seriesDelHueco(s, k), ult = hechas.at(-1);
    const sub = hechas.length ? `${hechas.length} ${hechas.length === 1 ? 'hecha' : 'hechas'}${ult?.peso ? ` · ${kg(ult.peso)} × ${ult.reps}` : ` · ${ult.reps} repes`}` : k === sig ? 'Ahora · la primera' : 'Aún sin empezar';
    return `<li><button class="libre-fila${k === sig ? ' ahora' : ''}" type="button" data-k="${k}">${iconoMaterial(ej)}<span class="libre-txt"><b>${esc(nombreCorto(ej))}</b><small>${esc(sub)}</small></span>${granos(Math.min(hechas.length, p.series), p.series, -1, { clase: 'millo' })}</button></li>`;
  }).join('');
  const conSeries = estado.series.some((x) => x.sesionId === s.id);
  const nodo = el(`<section class="libre rd-fuerza" aria-labelledby="titulo-libre">
    <div class="serie-cabeza"><button class="volver" type="button" data-volver>${icono('atras')}Hoy</button><span class="cifra num libre-reloj" data-reloj>${mmss((Date.now() - s.inicio) / 1000)}</span></div>
    <h1 class="titular libre-titulo" id="titulo-libre">Molienda libre</h1>
    <p class="libre-sub">Apunta lo que hagas. Gofio lo cuenta igual en tu semana.</p>
    <ul class="libre-lista">${filas}</ul>
    <button class="libre-anadir" type="button" data-anadir data-son="0">${icono('mas')}Añadir ejercicio</button>
    <p class="libre-nota">Se añade con «A la tolva», por el cuerpo o por grupo.</p>
    <div class="relleno"></div>
    <div class="pie-fuerza"><div class="pie-chips">${conSeries ? `<button class="chip" type="button" data-terminar>${icono('fin')}Terminar</button>` : ''}</div>
      <div class="fila-accion"><button class="boton boton-brega" type="button" data-moler data-son="none">${s.plan.length ? 'A moler' : 'Añadir el primero'}</button></div></div>
  </section>`);
  const anadir = () => hojaTolva({ plan: s.plan, sub: 'Va a tu molienda libre.', alElegir: async (nuevo) => {
    s.plan.push(nuevo); await guardarSesion(s);
    avisar(`${G.ejercicio(nuevo.ej).nombre}, a la tolva.`);
    nav.refrescar();
  } });
  nodo.querySelector('[data-volver]').onclick = () => { vibrar(); nav.ir('hoy', {}, { modo: 'pestana' }); };
  nodo.querySelector('[data-anadir]').onclick = anadir;
  nodo.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => { vibrar(); nav.ir('serie', { sesionId: s.id, i: Number(b.dataset.k), anima: true }); }));
  nodo.querySelector('[data-moler]').onclick = () => {
    if (!s.plan.length || sig < 0) { anadir(); return; }
    S.suena('tambor'); vibrar(); nav.ir('serie', { sesionId: s.id, i: sig, anima: true });
  };
  nodo.querySelector('[data-terminar]')?.addEventListener('click', () => dejarlo(s, nav));
  let t = null;
  return {
    nodo, pestana: null, cinta: false,
    alEntrar() {
      const reloj = nodo.querySelector('[data-reloj]');
      t = setInterval(() => { reloj.textContent = mmss((Date.now() - s.inicio) / 1000); }, 1000);
      if (reduceMovimiento()) return;
      nodo.querySelectorAll('.libre-titulo, .libre-sub').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateX(-18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: k * 60, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
      escalonar(nodo.querySelectorAll('.libre-lista li, .libre-anadir, .libre-nota'), { desde: 160, retraso: 40 });
    },
    alSalir() { clearInterval(t); },
  };
}

// ── Apuntar un entreno de otro día ──────────────────────────────────────────────────────────────────────
const CORTO_DIA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const n = (x) => String(x).replace('.', ',');
const leer = (t) => { const v = parseFloat(String(t).replace(',', '.')); return Number.isFinite(v) ? v : null; };

/** La hoja «Un entreno de otro día»: el día, qué hiciste y sus series, ejercicio a ejercicio. `alGuardar(sesion)`. */
export function hojaApuntar({ alGuardar } = {}) {
  const plantilla = ajuste('plantilla');
  const f0 = primerDiaApuntable(), fh = hoy();
  const dias = []; for (let f = f0; f <= fh; f = G.sumarDias(f, 1)) dias.push(f);
  let fecha = G.sumarDias(fh, -1) >= f0 ? G.sumarDias(fh, -1) : fh;
  let que = plantilla.dias[0]?.id ?? 'libre';
  let ejs = [], k = 0;
  const desdeDia = (id) => {
    if (id === 'libre') return [];
    return G.diaDe(plantilla, id).ejercicios.map((e) => {
      const uv = ultimaVez(e.ej);
      return { ej: e.ej, repMin: e.repMin, repMax: e.repMax, series: Array.from({ length: e.series }, (_, j) => ({ peso: uv?.series[j]?.peso ?? uv?.peso ?? null, reps: uv?.series[j]?.reps ?? null })) };
    });
  };
  ejs = desdeDia(que);
  const { nodo, cerrar } = hoja(`<h2>Un entreno de otro día</h2><p class="sub">¿Qué día fue?</p>
    <div class="fila-chips apuntar-dias" role="radiogroup" aria-label="El día">${dias.map((f) => `<button class="chip apuntar-dia" type="button" role="radio" data-f="${f}" aria-checked="${f === fecha}" aria-pressed="${f === fecha}" data-son="pop"><small>${CORTO_DIA[G.diaSemana(f)]}</small><b>${Number(f.slice(8))}</b></button>`).join('')}</div>
    <p class="como-et">¿Qué hiciste?</p>
    <div class="fila-chips apuntar-que">${[...plantilla.dias.map((d) => [d.id, d.nombre]), ['libre', 'Libre']].map(([id, t]) => `<button class="chip" type="button" data-que="${esc(id)}" aria-pressed="${id === que}" data-son="pop">${esc(t)}</button>`).join('')}</div>
    <div data-ej></div>
    <p class="sub nota-hoja">Sin descansos ni avisos: solo los números. Cuenta en esa semana y en tus pesos.</p>
    <div class="botones r-pie-doble"><button class="boton plano" type="button" data-cancelar>Cancelar</button><button class="boton" type="button" data-guardar>Guardar</button></div>`);
  const caja = nodo.querySelector('[data-ej]');
  const pinta = () => {
    if (!ejs.length) { caja.innerHTML = `<button class="libre-anadir apuntar-anadir" type="button" data-anadir>${icono('mas')}Añadir ejercicio</button>`; caja.querySelector('[data-anadir]').onclick = anadir; return; }
    k = Math.max(0, Math.min(k, ejs.length - 1));
    const e = ejs[k], ej = G.ejercicio(e.ej);
    caja.innerHTML = `<div class="apuntar-ej"><span class="apuntar-nom">${iconoMaterial(ej)}<b>${esc(nombreCorto(ej))}</b><small>${esc(materialDe(ej))} · ${k + 1} de ${ejs.length}</small></span>
      <ul class="apuntar-series">${e.series.map((x, j) => `<li><span>Serie</span><label><input class="campo" inputmode="decimal" data-peso="${j}" value="${x.peso ?? ''}" placeholder="—" aria-label="Peso de la serie ${j + 1}"><small>${ej.lastre ? 'kg lastre' : 'kg'}</small></label><label><input class="campo" inputmode="numeric" data-reps="${j}" value="${x.reps ?? ''}" placeholder="—" aria-label="Repes de la serie ${j + 1}"><small>repes</small></label></li>`).join('')}</ul>
      <div class="apuntar-mas"><button class="enlace" type="button" data-otra>+ Otra serie</button>${k > 0 ? '<button class="enlace" type="button" data-ant>‹ Anterior</button>' : ''}${k < ejs.length - 1 ? '<button class="enlace" type="button" data-sig>Siguiente ejercicio ›</button>' : `<button class="enlace" type="button" data-anadir>+ Añadir ejercicio</button>`}</div></div>`;
    caja.querySelectorAll('[data-peso]').forEach((i) => i.addEventListener('input', () => { e.series[Number(i.dataset.peso)].peso = leer(i.value); }));
    caja.querySelectorAll('[data-reps]').forEach((i) => i.addEventListener('input', () => { const v = leer(i.value); e.series[Number(i.dataset.reps)].reps = v == null ? null : Math.round(v); }));
    caja.querySelector('[data-otra]').onclick = () => { const u = e.series.at(-1); e.series.push({ peso: u?.peso ?? null, reps: null }); vibrar(); pinta(); caja.querySelectorAll('[data-reps]')[e.series.length - 1]?.focus(); };
    caja.querySelector('[data-ant]')?.addEventListener('click', () => { k -= 1; vibrar(); pinta(); });
    caja.querySelector('[data-sig]')?.addEventListener('click', () => { k += 1; vibrar(); pinta(); });
    caja.querySelector('[data-anadir]')?.addEventListener('click', anadir);
    if (!reduceMovimiento()) caja.firstElementChild.animate([{ opacity: 0, transform: 'translateX(14px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' });
  };
  function anadir() {
    // La tolva se abre encima: esta hoja se queda debajo, con lo apuntado.
    hojaTolva({ plan: ejs.map((e) => ({ ej: e.ej, series: e.series.length })), sub: 'Para apuntarlo.', alElegir: (nuevo) => {
      const uv = ultimaVez(nuevo.ej);
      ejs.push({ ej: nuevo.ej, repMin: nuevo.repMin, repMax: nuevo.repMax, series: Array.from({ length: nuevo.series }, () => ({ peso: uv?.peso ?? null, reps: null })) });
      k = ejs.length - 1; pinta();
    } });
  }
  pinta();
  nodo.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { fecha = b.dataset.f; nodo.querySelectorAll('[data-f]').forEach((x) => { x.setAttribute('aria-checked', String(x === b)); x.setAttribute('aria-pressed', String(x === b)); }); vibrar(); }));
  nodo.querySelectorAll('[data-que]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.que === que) return;
    que = b.dataset.que; ejs = desdeDia(que); k = 0;
    nodo.querySelectorAll('[data-que]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); vibrar(); pinta();
  }));
  setTimeout(() => nodo.querySelector('[aria-checked="true"][data-f]')?.scrollIntoView({ inline: 'center', block: 'nearest' }), 60);
  nodo.querySelector('[data-cancelar]').onclick = () => cerrar();
  nodo.querySelector('[data-guardar]').onclick = async () => {
    const limpio = ejs.map((e) => ({ ...e, series: e.series.filter((x) => x.reps > 0) })).filter((e) => e.series.length);
    if (!limpio.length) { avisar('Pon las repes de alguna serie.'); return; }
    const nombre = que === 'libre' ? 'Molienda libre' : G.diaDe(plantilla, que).nombre;
    const s = await apuntarOtroDia({ fecha, diaId: que === 'libre' ? null : que, nombre, ejercicios: limpio });
    S.suena('guardar'); vibrar(); cerrar();
    const cuando = fecha === fh ? 'hoy' : G.diasEntre(fecha, fh) === 1 ? 'ayer' : `el ${G.NOMBRE_DIA[G.diaSemana(fecha)]} ${Number(fecha.slice(8))}`;
    avisar(`Apuntado: ${n(limpio.reduce((a, e) => a + e.series.length, 0))} series, ${cuando}.`);
    alGuardar?.(s);
  };
}
