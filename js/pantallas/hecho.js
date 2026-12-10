// «Molienda hecha»: de vuelta a casa (lienzo: Hecho.dc.html; G59, G85). Harina, el medio sello por el ojo,
// «Hecho gofio.» y tres datos. Movimiento: el sello cae y se estampa, el título sube, los números cuentan, los granos
// caen escalonados, la sierra se dibuja de izquierda a derecha y «Lo más fino» entra al final. Sonido: G83.
import * as G from '../cerebro/index.js';
import { buscadorEjercicios } from './ejercicio.js';
import { estado, resumen, planDeHoy, seriesDe, ponerSensacion, quedaAlgo, seguirMoliendo, siguienteHueco, hoy, moverSeries, borrarSesion } from '../logica.js';
import { el, esc, kg, num, grano, contar, vibrar, reduceMovimiento, escalonar, avisar, hoja, icono, confirmar, ejConMaterial, iconoMaterial, nombreCorto, materialDe, colocarGrano, ajustarTitulo, PIE_VOLVER } from '../ui.js';
import { hojaSerie } from './molienda.js';
import { suena } from '../sonidos.js';
import { hojaCompartir } from '../compartir.js';

/** R11 · Marcas nuevas de la sesión: ejercicios cuya mejor fuerza estimada supera la de antes. */
export function marcasDe(sesion) {
  const ss = seriesDe(sesion.id);
  const res = [];
  for (const ej of new Set(ss.map((s) => s.ejercicioId))) {
    const mias = ss.filter((s) => s.ejercicioId === ej);
    const t0 = Math.min(...mias.map((s) => s.ts));
    const antes = Math.max(0, ...estado.series.filter((s) => s.ejercicioId === ej && s.sesionId !== sesion.id && s.ts < t0).map((s) => G.e1rm(s.peso, s.reps, s.rir)));
    const top = mias.reduce((a, b) => (G.e1rm(b.peso, b.reps, b.rir) > G.e1rm(a.peso, a.reps, a.rir) ? b : a));
    if (antes > 0 && G.e1rm(top.peso, top.reps, top.rir) > antes + 0.01) res.push({ ej, top, delta: G.e1rm(top.peso, top.reps, top.rir) - antes });
  }
  return res.sort((a, b) => b.delta - a.delta);
}

/** G137, G139 (tablero 23) · «Lo que apuntaste»: ejercicio a ejercicio, con sus series para tocarlas. */
function loQueApuntaste(s) {
  const ss = seriesDe(s.id);
  const huecos = [...new Set(ss.map((x) => x.slot))];
  if (!huecos.length) return `<div class="ver-lo"><h3>Lo que apuntaste</h3><p class="ver-sub">Esta molienda se quedó sin series.</p><button class="enlace ver-borrar" type="button" data-borrar-molienda>Borrar esta molienda</button></div>`;
  const filas = huecos.map((k) => {
    const suyas = ss.filter((x) => x.slot === k);
    const ej = G.ejercicio(suyas[0].ejercicioId);
    return `<li><button class="ver-ej" type="button" data-no-era="${k}" aria-label="${esc(ej.nombre)}. No era este: cambiar de ejercicio">${ejConMaterial(ej)}<span class="ver-no">No era este</span></button>
      <div class="ver-series">${suyas.map((x, n) => `<button class="ver-serie" type="button" data-ver-serie="${n}" data-k="${k}" aria-label="Serie ${n + 1}: ${kg(x.peso)} kilos por ${x.reps}. Corregir"><b class="cifra num">${kg(x.peso)} × ${x.reps}</b><small>${x.rir === 0 ? 'al fallo' : `quedaban ${x.rir === 4 ? '4+' : x.rir}`}</small></button>`).join('')}</div></li>`;
  }).join('');
  return `<div class="ver-lo"><h3>Lo que apuntaste</h3><ul class="ver-lista">${filas}</ul>
    <button class="enlace ver-borrar" type="button" data-borrar-molienda>Borrar esta molienda</button></div>`;
}

/** G137, G139 (tablero 23) · «No era este»: eliges el que hiciste de verdad y las series pasan a él. */
function noEraEste(s, k, alCambiar) {
  const suyas = seriesDe(s.id).filter((x) => x.slot === k);
  const de = G.ejercicio(suyas[0].ejercicioId);
  const pintar = (grupo) => {
    const lista = grupo === 'parecidos' ? G.sustitutos(de.id) : G.ejerciciosDeGrupo(grupo, []).filter((x) => x.id !== de.id);
    return lista.map((x) => `<li><button type="button" data-ej="${x.id}">${iconoMaterial(x)}<span class="que"><b>${esc(nombreCorto(x))}</b><span>${materialDe(x)}</span></span>${icono('sigue', 'class="flecha-der"')}</button></li>`).join('');
  };
  const { nodo: h, cerrar } = hoja(`<h2>¿Cuál era?</h2><p class="sub">${suyas.length === 1 ? 'La serie' : `Las ${suyas.length} series`} de ${esc(nombreCorto(de))} (${materialDe(de).toLowerCase()}) pasan al que elijas.</p>
    <div class="fila-chips grupos-tolva"><button class="chip" type="button" data-g="parecidos" aria-pressed="true">Parecidos</button>${G.GRUPOS.map(([id, nombre]) => `<button class="chip" type="button" data-g="${id}" aria-pressed="false">${nombre}</button>`).join('')}</div>
    <ul class="opciones" data-lista>${pintar('parecidos')}</ul>`);
  const lista = h.querySelector('[data-lista]');
  // G261 · Buscar el que era, si no está entre los parecidos ni en su grupo.
  buscadorEjercicios(h, h.querySelector('.sub'), { excluir: [de.id], textoBoton: () => 'Era este', alElegir: async (id) => {
    const a = G.ejercicio(id); const n = await moverSeries(s, k, a.id); vibrar(); cerrar();
    avisar(`${n === 1 ? '1 serie pasada' : `${n} series pasadas`} a ${nombreCorto(a)} (${materialDe(a).toLowerCase()}).`);
    setTimeout(alCambiar, 220);
  } });
  const enganchar = () => lista.querySelectorAll('[data-ej]').forEach((b) => b.addEventListener('click', async () => {
    const a = G.ejercicio(b.dataset.ej);
    const n = await moverSeries(s, k, a.id); vibrar(); cerrar();
    avisar(`${n === 1 ? '1 serie pasada' : `${n} series pasadas`} a ${nombreCorto(a)} (${materialDe(a).toLowerCase()}).`);
    setTimeout(alCambiar, 220);
  }));
  h.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
    h.querySelectorAll('[data-g]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    lista.innerHTML = pintar(b.dataset.g); enganchar();
  }));
  enganchar();
  escalonar(lista.querySelectorAll('li'), { desde: 100, retraso: 30 });
}

export function hechoPantalla({ sesionId, soloVer = false }, nav) {
  const s = estado.sesiones.find((x) => x.id === sesionId);
  if (!s) {   // la borraste (G139) y vuelves a ella desde otra pantalla: no se rompe, te lleva a Hoy
    const vacia = el('<section class="hecho"><p class="titular hecho-lema">Esta molienda ya no existe.</p><div class="relleno" style="min-height:28px"></div><div class="hecho-pie"><button class="boton oscuro" type="button" data-cerrar>Volver</button></div></section>');
    vacia.querySelector('[data-cerrar]').onclick = () => nav.ir('hoy', {}, { modo: 'pestana' });
    return { nodo: vacia, clara: true };
  }
  const r = resumen(s);
  const cuando = new Date(s.inicio).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' });
  const marcas = marcasDe(s);

  // Lo más fino: la marca nueva más grande; si no, lo que más subió la fuerza (R11); si no, en qué se asienta.
  let fino;
  if (marcas.length) {
    const m = marcas[0];
    fino = `${esc(G.ejercicio(m.ej).nombre)}: <b class="cifra">${kg(m.top.peso)} × ${m.top.reps}</b>. ¡Fuerte marca!`;
  } else if (r.mejor) {
    const m = r.mejor; const nombre = esc(G.ejercicio(m.ej).nombre);
    fino = m.delta != null && m.delta > 0.05 ? `${nombre}: <b class="cifra">${kg(m.top.peso)} × ${m.top.reps}</b>. Un fisco más fuerte.`
      : `${nombre}: <b class="cifra">${kg(m.top.peso)} × ${m.top.reps}</b>. Se va asentando.`;
  } else fino = 'Primera vez: ya tienes punto de partida.';
  // La próxima: lo que propondría el planificador mañana (R15), sin datos inventados.
  let proxima = '';
  try { const m = G.sumarDias(s.fecha, 1); const pm = planDeHoy(m, Date.parse(m + 'T18:00:00')); proxima = pm.tipo === 'descanso' ? 'Mañana toca descanso.' : `Mañana, si vienes: ${pm.nombre.toLowerCase()}.`; } catch { /* sin plan */ }
  // Tres datos (G85): granos, minutos y marcas nuevas (si no hay marca, los ejercicios: nunca un «0» que suene a regaño).
  const tercero = marcas.length ? [marcas.length, marcas.length === 1 ? 'marca nueva' : 'marcas nuevas'] : [r.ejercicios, r.ejercicios === 1 ? 'ejercicio' : 'ejercicios'];

  const nodo = el(`<section class="hecho rd-casa rd-hecho${soloVer ? ' solo-ver' : ''}" aria-labelledby="titulo-hecho">
    <div class="rd-grano-caja" aria-hidden="true"><div class="rd-grano"><svg viewBox="-80 -92 160 184" preserveAspectRatio="none"><path transform="rotate(-14)" d="M0 -82C55 -82 72 -22 64 22C56 64 29 82 0 82C-29 82 -56 64 -64 22C-72 -22 -55 -82 0 -82Z"/></svg></div></div>
    <div class="rd-cab">
      ${soloVer ? `<div class="serie-cabeza"><button class="volver" type="button" data-cerrar>${icono('atras')}Volver</button></div>` : ''}
      <p class="etiqueta">${esc(cuando[0].toUpperCase() + cuando.slice(1))}${soloVer ? '' : `, ${esc(s.nombre.toLowerCase())}`}</p>
      <h1 class="titular hecho-titulo" id="titulo-hecho">${soloVer ? esc(s.nombre) : 'Molienda<br>hecha.'}</h1>
      ${soloVer ? '' : '<p class="hecho-lema">Hecho gofio.</p>'}
    </div>
    <div class="rd-tarjeta">
    <img class="sello" src="iconos/disco-sello-almagre.svg" alt="" width="250" height="250" style="transform:rotate(-90deg)">
    <div class="hecho-cifras">
      <div><span class="cifra" data-n="${r.series}">${r.series}</span><p class="etiqueta">${r.series === 1 ? 'grano' : 'granos'}</p></div>
      <div><span class="cifra" data-n="${r.minutos}">${r.minutos}</span><p class="etiqueta">${r.minutos === 1 ? 'minuto' : 'minutos'}</p></div>
      <div><span class="cifra" data-n="${tercero[0]}">${tercero[0]}</span><p class="etiqueta">${tercero[1]}</p></div>
    </div>
    <div class="hecho-granos" role="img" aria-label="${r.series} granos: un grano, una serie">${Array.from({ length: r.series }, () => grano(true)).join('')}</div>
    <p class="hecho-fino"><b>Lo más fino:</b> ${fino}</p>
    </div>
    <div class="hecho-compartir"><button class="boton-compartir" type="button" data-compartir-m data-son="0">${icono('compartir')}Compartir</button></div>
    ${soloVer ? '' : `<div class="como-te-dejo" role="group" aria-labelledby="como-t">
      <p id="como-t">¿Cómo te ha dejado?</p>
      <div class="opciones-como">${[['entero', 'Entero'], ['molido', 'Molido'], ['molesta', 'Me molesta<br>algo']].map(([v, t]) => `<button type="button" data-como="${v}" aria-pressed="${s.sensacion === v}">${t}</button>`).join('')}</div>
      <small data-como-pie></small>
    </div>`}
    ${soloVer ? loQueApuntaste(s) : ''}
    ${proxima && !soloVer ? `<div class="bloque"><h3>La próxima</h3><p>${esc(proxima)}</p></div>` : ''}
    <div class="relleno" style="min-height:28px"></div>
    <div class="hecho-pie">${!soloVer && s.fecha === hoy() && quedaAlgo(s) ? '<button class="enlace hecho-seguir" type="button" data-seguir data-son="-1">‹ Me faltó algo: seguir moliendo</button>' : ''}<button class="boton oscuro" type="button" data-cerrar data-son="barrido">${soloVer ? 'Volver' : 'A casa'}</button></div>
    ${soloVer ? PIE_VOLVER : ''}
  </section>`);

  // v1.2 (tablero 53) · Compartir la molienda: una imagen para redes.
  nodo.querySelector('[data-compartir-m]')?.addEventListener('click', () => hojaCompartir(s));
  // R13.2 · La señal de cansancio o molestias, opcional. Si molesta una articulación, R8: parar y consultar.
  nodo.querySelectorAll('[data-como]').forEach((b) => b.addEventListener('click', async () => {
    const v = s.sensacion === b.dataset.como ? null : b.dataset.como;
    await ponerSensacion(s, v); vibrar();
    nodo.querySelectorAll('[data-como]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.como === v)));
    nodo.querySelector('[data-como-pie]').textContent = v === 'molesta'
      ? 'Si es dolor en una articulación, o un dolor que no se va, para y consulta. Gofio no es una app médica.'
      : '';
  }));
  // G124 · ¿Le diste a Terminar sin querer? La molienda vuelve tal como la dejaste (solo el mismo día).
  nodo.querySelector('[data-seguir]')?.addEventListener('click', async () => {
    if (!(await seguirMoliendo(s))) { avisar('Ya hay otra molienda en marcha.'); return; }
    vibrar();
    nav.reemplazar('serie', { sesionId: s.id, i: Math.max(0, siguienteHueco(s, s.actual ?? 0)), anima: true }, { duracion: 320 });
  });
  nodo.querySelectorAll('[data-cerrar]').forEach((b) => { b.onclick = () => { vibrar(); if (soloVer) nav.volver(); else nav.ir('hoy', {}, { modo: 'pestana' }); }; });
  // G137, G139 (tablero 23) · Corregir lo apuntado: cada serie se toca; el ejercicio, si no era ese; y borrar la molienda.
  nodo.querySelectorAll('[data-ver-serie]').forEach((b) => { b.onclick = () => hojaSerie(s, Number(b.dataset.k), Number(b.dataset.verSerie), { alCambiar: () => nav.refrescar() }); });
  nodo.querySelectorAll('[data-no-era]').forEach((b) => { b.onclick = () => noEraEste(s, Number(b.dataset.noEra), () => nav.refrescar()); });
  nodo.querySelector('[data-borrar-molienda]')?.addEventListener('click', async () => {
    const ok = await confirmar({ titulo: '¿Borrar esta molienda?', texto: r.series ? `${r.series === 1 ? 'Su serie deja' : `Sus ${r.series} series dejan`} de contar. No se puede deshacer.` : 'No se puede deshacer.', si: 'Borrar', no: 'Dejarla', peligro: true });
    if (!ok) return;
    await borrarSesion(s); vibrar(); nav.volver(); avisar('Molienda borrada.');
  });

  return {
    nodo, clara: true, pestana: null, sinGesto: !soloVer, cinta: false,
    alEntrar() {
      requestAnimationFrame(() => { ajustarTitulo(nodo.querySelector('#titulo-hecho'), { max: window.innerHeight < 700 ? 40 : 64, min: 34, lineas: 2, alto: 0.9 }); colocarGrano(nodo, '.rd-cab'); });
      const sello = nodo.querySelector('.sello');
      const quieto = reduceMovimiento() || soloVer;
      if (!soloVer) setTimeout(() => suena('hecho'), 260);
      // Si llegó una versión nueva durante el entreno, se ofrece ahora (G93).
      if (!soloVer && window.gofioPendiente) setTimeout(() => { const w = window.gofioPendiente; window.gofioPendiente = null; avisar('Hay versión nueva', { texto: 'Actualizar', fijo: true, hacer: () => w.postMessage('saltar') }); }, 2600);
      nodo.querySelectorAll('[data-n]').forEach((c) => contar(c, Number(c.dataset.n), quieto ? 0 : 900));
      // G157 · «Ver la molienda» (de otro día): sin golpe de sello, pero el grano se posa y todo entra por orden.
      if (soloVer && !reduceMovimiento()) {
        nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' });
        escalonar(nodo.querySelectorAll('.rd-cab > *, .rd-tarjeta, .ver-lo > h3, .ver-sub, .ver-lista > li, .ver-borrar'), { desde: 60, retraso: 45 });
        nodo.querySelectorAll('.hecho-granos .grano').forEach((g, k) => g.animate([{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: 320 + k * 30, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
      }
      if (quieto) { if (reduceMovimiento() && !soloVer) nodo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); return; }
      nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' });
      // Se aclara a harina; el sello cae (140 ms, la única caída con aceleración) y se asienta con su golpe (220 ms).
      nodo.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
      sello.animate([
        { opacity: 0, transform: 'rotate(-130deg) scale(1.7)' },
        { opacity: 1, transform: 'rotate(-96deg) scale(.94)', offset: 0.39 },
        { opacity: 1, transform: 'rotate(-90deg) scale(1)' },
      ], { duration: 360, delay: 460, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'backwards' });
      setTimeout(vibrar, 600);
      nodo.querySelector('.hecho-titulo').animate([{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 120, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      nodo.querySelector('.hecho-lema')?.animate([{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 260, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      nodo.querySelectorAll('.hecho-granos .grano').forEach((g, k) => g.animate(
        [{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 300, delay: 700 + k * 40, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
      const fin = 700 + r.series * 40;
      nodo.querySelector('.hecho-fino')?.animate([{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: fin, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      escalonar(nodo.querySelectorAll('.como-te-dejo, .bloque, [data-seguir], [data-cerrar]'), { desde: fin + 300, retraso: 120 });
    },
  };
}
export { num };
