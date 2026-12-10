// G178 · Los ejercicios y el esfuerzo (tablero 35): el cuerpo, «Cómo lo haces», «Tu ejercicio» y «Cómo aprietas».
import * as G from '../cerebro/index.js';
import { ponerAjuste, ajuste, ponerComo, guardarEjercicioPropio, borrarEjercicioPropio, misEjercicios, comoElegido, modoEsfuerzo, ponerEsfuerzo, estado, ultimaVez, esfuerzoFijo } from '../logica.js';
import { cruzBuscar, pesoPorSerie, hoja, esc, vibrar, avisar, confirmar, escalonar, iconoMaterial, nombreCorto, materialDe, icono, kg, reduceMovimiento, deslizar, aparecer, desaparecer, cambiaCifra, pop } from '../ui.js';
import * as S from '../sonidos.js';

const sexo = () => (ajuste('perfil')?.sexo === 'mujer' ? 'mujer' : 'hombre');
const MUSCULO = { ...G.NOMBRE_MUSCULO, dorsal: 'Dorsal', 'hombro-anterior': 'Hombro de delante', 'hombro-lateral': 'Hombro de lado', 'hombro-posterior': 'Hombro de atrás' };
const enFrase = (xs) => { const t = xs.map((n, k) => (k ? n.charAt(0).toLowerCase() + n.slice(1) : n)); return t.length > 1 ? `${t.slice(0, -1).join(', ')} y ${t.at(-1)}` : t[0] ?? ''; };

/** Lo que más trabaja y lo que ayuda, con nombre: de las partes si el ejercicio es tuyo, de los músculos de R9 si es del catálogo. */
function leyenda(ej) {
  if (ej.partes) return { pr: ej.partes.principal.map((p) => G.NOMBRE_PARTE[p]), ay: ej.partes.ayuda.map((p) => G.NOMBRE_PARTE[p]) };
  // G187 · Lo que sujeta va en su propia línea, no entre lo que ayuda.
  const sin = Object.entries(ej.musculos).filter(([m]) => !(m in (ej.sujetaCuenta ?? {})));
  const pr = sin.filter(([, f]) => f >= 1).map(([m]) => MUSCULO[m]), ay = sin.filter(([, f]) => f < 1).map(([m]) => MUSCULO[m]);
  // El press inclinado: el pecho alto es lo que más trabaja; el resto del pecho ayuda (un ensayo, en gente sin entrenar).
  if (ej.patron === 'empuje-inclinado' && pr.includes('Pecho')) return { pr: pr.map((n) => (n === 'Pecho' ? 'Pecho alto' : n)), ay: ['Pecho', ...ay] };
  return { pr, ay };
}

/** El cuerpo de un ejercicio, de frente y de espalda, con lo que más trabaja y lo que ayuda. Se pinta al llegar el dibujo. */
export async function pintaCuerpo(caja, ej, { ancho = null } = {}) {
  // G186 · Las dos figuras, tan grandes como quepan (hasta 150 px cada una), y el sitio guardado antes de que llegue el
  // dibujo para que nada salte.
  if (!ancho) { const cs = getComputedStyle(caja); let libre = caja.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0); if (!(libre > 0)) libre = Math.min(innerWidth, 430) - 48; /* aún sin montar (Progreso): el ancho de la pantalla */ ancho = Math.max(96, Math.min(150, Math.floor((libre - 18) / 2))); }
  caja.style.setProperty('--alto-fig', `${Math.round(ancho * 920 / 350)}px`);
  const { cuerpo } = await import('../cuerpo.js');
  const { principal, ayuda, sujeta = [] } = G.partesDe(ej), { pr, ay } = leyenda(ej);
  // G187 · Lo que sujeta, en su tono (rayado): lo que cuenta como ayuda y lo que solo se dibuja.
  const cuenta = new Set(Object.keys(ej.sujetaCuenta ?? {}).flatMap((m) => G.PARTES_DE[m] ?? []));
  const suC = sujeta.filter((x) => cuenta.has(x)), suD = sujeta.filter((x) => !cuenta.has(x));
  const n = (xs) => enFrase(xs.map((x) => G.NOMBRE_PARTE[x]));
  const suTxt = suC.length && suD.length ? `${n(suC)} cuentan como ayuda; ${n(suD).toLowerCase()}, no` : suC.length ? (suC.length > 1 ? 'También cuentan como ayuda' : 'También cuenta como ayuda') : (suD.length > 1 ? 'Se dibujan, no cuentan' : 'Se dibuja, no cuenta');
  caja.innerHTML = `<div class="figs">${cuerpo(sexo(), 'frente', { principal, ayuda, sujeta, ancho })}${cuerpo(sexo(), 'espalda', { principal, ayuda, sujeta, ancho })}</div>
    <div class="ley"><span><i></i><span>${esc(enFrase(pr))}<small>Lo que más trabaja</small></span></span>${ay.length ? `<span><i class="ay"></i><span>${esc(enFrase(ay))}<small>${ay.length > 1 ? 'Ayudan' : 'Ayuda'}</small></span></span>` : ''}</div>
    ${sujeta.length ? `<div class="ley ley-su"><span><i class="su"></i><span>${esc(n(sujeta))}<small>${sujeta.length > 1 ? 'Sujetan' : 'Sujeta'}. ${esc(suC.length && suD.length ? suTxt : suTxt)}</small></span></span></div>` : ''}`;
  caja.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
}

const ESTUDIO = (ej) => (ej.patron === 'empuje-inclinado' ? 'Inclinado crece algo más el pecho alto que en plano. Lo vio un ensayo, con gente sin entrenar.'
  : ej.id === 'curl-femoral-sentado' ? 'Sentado crecen algo más los isquios que tumbado. Lo vio un ensayo.'
  : ej.id === 'extension-triceps-sobre-cabeza' ? 'Por encima de la cabeza crece más el tríceps que con el brazo abajo. Lo vio un ensayo.' : '');
const ART = { Agarre: 'El agarre', Manos: 'Las manos', Banco: 'El banco', Pies: 'Los pies', Separación: 'La separación', Mango: 'El mango' };
const chips = (attr, xs, on) => `<div class="fila-chips como-chips">${xs.map(([v, t]) => `<button class="chip" type="button" ${attr}="${esc(v)}" aria-pressed="${v === on}" data-son="pop">${esc(t)}</button>`).join('')}</div>`;

/**
 * G187 · La variante, arriba (tablero 36): el material, el lado y la postura que tiene ese movimiento. Cada combinación es otro
 * ejercicio con su historial; solo salen las que existen (el press de banca no lleva «a una»).
 */
export function htmlVariante(ej) {
  if (ej.propio) return '';
  const mats = G.materialesDe(ej.id), lados = G.ladosDe(ej.id, ej.equipo), posturas = G.posturasDe(ej.id, ej.equipo, G.ladoDe(ej));
  if (mats.length < 2 && lados.length < 2 && posturas.length < 2) return '';
  const ETQ = Object.fromEntries(G.MATERIALES);
  // G188 · Lo que carga lo que cuidas sale más apagado (si lo eliges, se respeta).
  const cuidar = ajuste('cuidar').partes;
  const apaga = (id) => (cuidar.length && G.zonasQueCarga(id, cuidar).length ? ' apagado' : '');
  return `<div class="rd-variante">
    ${mats.length > 1 ? `<p class="como-et">Material</p><div class="fila-chips como-chips variante-chips">${mats.map((x) => `<button class="chip${apaga(G.varianteCon(ej.id, { equipo: x }).id)}" type="button" data-equipo="${x}" aria-pressed="${x === ej.equipo}" data-son="pop">${ETQ[x]}</button>`).join('')}</div>` : ''}
    ${lados.length > 1 ? `<p class="como-et">Lado</p><div class="segmento" role="radiogroup" aria-label="Lado">${lados.map((x) => `<button type="button" role="radio" data-lado="${x}" aria-checked="${x === G.ladoDe(ej)}" data-son="pop">${G.LADOS[x]}</button>`).join('')}</div>` : ''}
    ${posturas.length > 1 ? `<p class="como-et">Postura</p><div class="segmento" role="radiogroup" aria-label="Postura">${posturas.map((x) => `<button type="button" role="radio" data-postura="${x}" aria-checked="${x === ej.postura}" data-son="pop">${x === 'de pie' ? 'De pie' : 'Sentado'}</button>`).join('')}</div>` : ''}
  </div>`;
}
/**
 * El bloque «Cómo lo haces»: sus etiquetas (agarre, manos, pies, banco, mango) y, con `variante`, también la variante. Las
 * etiquetas se guardan con la serie y no cambian las cuentas; la variante es otro ejercicio, con su historial.
 */
export function htmlComo(ej, { titulo = true, hueco = null, variante = true } = {}) {
  const ops = G.opcionesDe(ej), mio = G.comoDe(ej, comoElegido(ej.id, hueco));
  const hayVariante = G.hermanos(ej.id).length > 1;
  const notas = [ESTUDIO(ej),
    ops.length ? `${enFrase(ops.map(([, t]) => ART[t]))} ${ops.length > 1 ? 'son' : 'es'} a tu gusto: no hay pruebas de que ${ops.length > 1 ? 'cambien' : 'cambie'} qué músculo crece, así que Gofio cuenta lo mismo. El peso que te propone sí mira la última vez que lo hiciste así.` : '',
    hayVariante ? 'Con otro material o lado, el peso no es el mismo: lleva su propio historial. El músculo crece igual; lo que sujeta, no.' : ''].filter(Boolean);
  const v = variante ? htmlVariante(ej) : '';
  if (!ops.length && !v && !notas.length) return '';
  return `<div class="rd-como">${titulo ? '<h3 class="hoja-grupo">Cómo lo haces</h3>' : ''}${v}
    ${ops.map(([k, t, xs]) => `<p class="como-et">${t}</p>${chips(`data-op="${k}" data-v`, xs.map((x) => [x, x]), mio[k])}`).join('')}
    ${notas.map((n) => `<p class="sub nota-hoja">${esc(n)}</p>`).join('')}</div>`;
}
/** `alMaterial(id)`: cambiar a otra variante (si no viene, se dice cómo). `alCambiar()`: cada vez que cambia una etiqueta. */
export function activaComo(nodo, ej, { alMaterial = null, alCambiar = null } = {}) {
  // v1.1.1 · Al tocar otra variante, el chip se marca y hace «pop» antes de que cambie la ficha (no salta de golpe).
  const otro = (id, b) => {
    if (id === ej.id) return;
    if (!alMaterial) { avisar('Eso se cambia antes de empezar, o con «Otra maña».'); return; }
    vibrar();
    if (b) {
      const at = b.hasAttribute('aria-pressed') ? 'aria-pressed' : 'aria-checked';
      b.parentElement.querySelectorAll(`[${at}]`).forEach((x) => x.setAttribute(at, String(x === b)));
      pop(b, 1.08);
    }
    setTimeout(() => alMaterial(id), reduceMovimiento() ? 0 : 160);
  };
  nodo.querySelectorAll('[data-equipo]').forEach((b) => b.addEventListener('click', () => otro(G.varianteCon(ej.id, { equipo: b.dataset.equipo }).id, b)));
  nodo.querySelectorAll('[data-lado]').forEach((b) => b.addEventListener('click', () => otro(G.varianteCon(ej.id, { equipo: ej.equipo, lado: b.dataset.lado }).id, b)));
  nodo.querySelectorAll('[data-postura]').forEach((b) => b.addEventListener('click', () => otro(G.varianteCon(ej.id, { equipo: ej.equipo, lado: G.ladoDe(ej), postura: b.dataset.postura }).id, b)));
  nodo.querySelectorAll('[data-op]').forEach((b) => b.addEventListener('click', async () => {
    b.parentElement.querySelectorAll('[data-op]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    vibrar(); await ponerComo(ej.id, b.dataset.op, b.dataset.v); alCambiar?.();
  }));
}
/** La hoja «Cómo lo haces», desde la serie. */
export function hojaComo(ejId, { alCambiar = null, alMaterial = null, hueco = null, alCerrar = null } = {}) {
  const ej = G.ejercicio(ejId);
  const { nodo, cerrar } = hoja(`<h2>Cómo lo haces</h2><p class="sub">${esc(nombreCorto(ej))}. Se guarda con la serie.</p>
    ${htmlComo(ej, { titulo: false, hueco }) || '<p class="sub nota-hoja">Este ejercicio no tiene agarres ni posiciones que elegir.</p>'}
    <div class="botones"><button class="boton" type="button" data-listo>Listo</button></div>`, { alCerrar: () => alCerrar?.(cambio) });
  let cambio = false;
  activaComo(nodo, ej, { alCambiar: () => { cambio = true; alCambiar?.(); }, alMaterial: alMaterial ? (id) => { cambio = false; cerrar(); alMaterial(id); } : null });
  nodo.querySelector('[data-listo]').onclick = () => cerrar();
}

/**
 * «Tu ejercicio» (G187, tablero 37): cuando falta uno. Nombre, a cuál se parece, material y lado; y qué trabaja, con el pincel
 * (Trabaja, Ayuda, Quitar) sobre el cuerpo de frente y de espalda a la vez, y la lista debajo para lo pequeño. Lo que sujeta lo
 * pone Gofio según el material y el lado. Con `editar` (uno tuyo) lo cambia, y deja borrarlo.
 */
const ZONAS = [['Pecho y hombro', ['pecho-alto', 'pecho', 'hombro-anterior', 'hombro-lateral', 'hombro-posterior']], ['Espalda', ['dorsal', 'espalda-alta', 'trapecio', 'lumbares']],
  ['Brazos', ['biceps', 'triceps', 'antebrazo']], ['Tronco', ['abdomen', 'oblicuos']], ['Pierna', ['recto-femoral', 'vastos', 'isquios', 'gluteo-mayor', 'gluteo-medio', 'aductores', 'gemelos', 'soleo', 'tibial']]];
const PINCELES = [['1', 'Trabaja'], ['0.5', 'Ayuda'], ['0', 'Quitar']];
export async function hojaCrear({ alCrear = null, parecidoA = null, editar = null } = {}) {
  const { cuerpo } = await import('../cuerpo.js');
  const parecidos = [...new Map(G.EJERCICIOS.filter((e) => !e.propio).map((e) => [G.familia(e), e])).entries()].sort((a, b) => a[0].localeCompare(b[0], 'es'));
  // Por defecto se parece al primero del grupo desde el que llegas (pecho, espalda…).
  const base = (editar?.parecidoA ?? parecidoA) && !G.ejercicio(editar?.parecidoA ?? parecidoA).propio ? G.ejercicio(editar?.parecidoA ?? parecidoA) : null;
  let equipo = editar?.equipo ?? 'maquina', lado = editar ? G.ladoDe(editar) : 'dos', pincel = 1;
  let parecido = (base && parecidos.find(([n]) => n === G.familia(base))?.[1].id) ?? parecidos[0][1].id, tocado = !!editar;
  const idEditado = editar?.id ?? null;
  const marcas = {};   // parte → 1 (lo que más trabaja) | 0.5 (ayuda)
  const copia = () => { for (const k of Object.keys(marcas)) delete marcas[k]; const { principal, ayuda } = G.partesDe(editar ?? G.ejercicio(parecido)); ayuda.forEach((p) => { marcas[p] = 0.5; }); principal.forEach((p) => { marcas[p] = 1; }); };
  copia();
  const ETQ = Object.fromEntries(G.MATERIALES);
  const { nodo, cerrar } = hoja(`<h2>${editar ? 'Cambiar ejercicio' : 'Tu ejercicio'}</h2>
    <input class="crear-nombre" type="text" maxlength="40" placeholder="Cómo se llama" aria-label="Nombre del ejercicio" enterkeyhint="done" autocomplete="off" autocapitalize="sentences" value="${esc(editar?.nombre ?? '')}">
    <label class="crear-parecido"><b>Se parece a</b><select aria-label="Se parece a">${parecidos.map(([n, e]) => `<option value="${e.id}" ${e.id === parecido ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <p class="como-et">Material</p><div class="fila-chips como-chips crear-mat">${G.MATERIALES.map(([k, t]) => `<button class="chip" type="button" data-eq="${k}" aria-pressed="${k === equipo}" data-son="pop">${t}</button>`).join('')}</div>
    <p class="como-et">Lado</p><div class="segmento" role="radiogroup" aria-label="Lado">${Object.entries(G.LADOS).map(([k, t]) => `<button type="button" role="radio" data-lado="${k}" aria-checked="${k === lado}" data-son="pop">${t}</button>`).join('')}</div>
    <h3 class="hoja-grupo crear-titulo">Qué trabaja</h3>
    <div class="segmento pincel" role="radiogroup" aria-label="Pincel">${PINCELES.map(([v, t]) => `<button type="button" role="radio" data-pincel="${v}" aria-checked="${Number(v) === pincel}" data-son="pop"><i class="p${v.replace('.', '')}" aria-hidden="true"></i>${t}</button>`).join('')}</div>
    <p class="sub crear-pista">Elige el pincel y toca el cuerpo.</p>
    <div class="rd-cuerpo crear-cuerpo" data-reordenable><div class="figs" data-fig></div><div data-ley></div></div>
    <h3 class="hoja-grupo">¿No atinas? Desde la lista</h3>
    <div data-lista></div>
    <p class="sub nota-hoja">Sale entre las alternativas de ese movimiento y cuenta en tu semana con lo que marques. Lo que sujeta lo pone Gofio según el material y el lado.</p>
    <div class="botones"><button class="boton" type="button" data-guardar>Guardar</button>${editar ? '<button class="boton plano" type="button" data-borrar>Borrar este ejercicio</button>' : ''}</div>`);
  const fig = nodo.querySelector('[data-fig]'), lista = nodo.querySelector('[data-lista]'), ley = nodo.querySelector('[data-ley]');
  const ancho = () => { const w = nodo.querySelector('.crear-cuerpo').clientWidth - 28; return Math.max(110, Math.min(170, Math.floor((w - 16) / 2))); };
  // Lo que sujeta con este material y lado (lo que Gofio pone por su cuenta), para dibujarlo.
  const sujetaAhora = () => G.estabilizadores({ equipo, patron: G.ejercicio(parecido).patron, unilateral: lado === 'una', postura: null, lastre: equipo === 'lastre' }).partes;
  const pinta = (tocada = null) => {
    const pr = Object.keys(marcas).filter((p) => marcas[p] >= 1), ay = Object.keys(marcas).filter((p) => marcas[p] < 1);
    const su = sujetaAhora().filter((p) => !marcas[p]);
    const w = ancho();
    fig.innerHTML = cuerpo(sexo(), 'frente', { principal: pr, ayuda: ay, sujeta: su, ancho: w }) + cuerpo(sexo(), 'espalda', { principal: pr, ayuda: ay, sujeta: su, ancho: w });
    const nombres = (xs) => enFrase(xs.map((x) => G.NOMBRE_PARTE[x]));
    ley.innerHTML = `<div class="ley">${pr.length ? `<span><i></i><span>${esc(nombres(pr))}<small>Lo que más trabaja</small></span></span>` : '<span><i></i><span>Nada aún<small>Lo que más trabaja</small></span></span>'}${ay.length ? `<span><i class="ay"></i><span>${esc(nombres(ay))}<small>${ay.length > 1 ? 'Ayudan' : 'Ayuda'}</small></span></span>` : ''}</div>${su.length ? `<div class="ley ley-su"><span><i class="su"></i><span>${esc(nombres(su))}<small>${su.length > 1 ? 'Sujetan' : 'Sujeta'}, por el material y el lado</small></span></span></div>` : ''}`;
    lista.innerHTML = ZONAS.map(([z, ps]) => `<p class="como-et">${z}</p><ul class="crear-filas">${ps.map((p) => `<li><span class="${marcas[p] ? 'on' : ''}">${esc(G.NOMBRE_PARTE[p])}</span><span class="crear-pastillas"><button type="button" data-parte="${p}" data-v="1" aria-pressed="${marcas[p] >= 1}" data-son="0" aria-label="${esc(G.NOMBRE_PARTE[p])}: lo que más trabaja">Trabaja</button><button type="button" data-parte="${p}" data-v="0.5" aria-pressed="${marcas[p] === 0.5}" data-son="0" aria-label="${esc(G.NOMBRE_PARTE[p])}: ayuda">Ayuda</button></span></li>`).join('')}</ul>`).join('');
    if (tocada && !reduceMovimiento()) fig.querySelectorAll(`[data-m="${tocada}"]`).forEach((n) => { n.style.transformBox = 'fill-box'; n.style.transformOrigin = 'center'; n.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 160, easing: 'cubic-bezier(.34,1.56,.64,1)' }); });
  };
  const pon = (p, v) => { if (!p) return; tocado = true; if (v > 0) marcas[p] = v; else delete marcas[p]; S.toque(v > 0 ? 'pop' : 'barrido'); vibrar(); pinta(p); };
  // El pincel: un toque pinta lo elegido. Tocar con el mismo pincel una pieza ya pintada así, la apaga.
  fig.addEventListener('click', (e) => { const p = e.target.closest?.('[data-m]')?.dataset.m; if (!p) return; pon(p, marcas[p] === pincel && pincel > 0 ? 0 : pincel); });
  // La lista: tocar la pastilla encendida la apaga.
  lista.addEventListener('click', (e) => { const b = e.target.closest('[data-parte]'); if (!b) return; const v = Number(b.dataset.v); pon(b.dataset.parte, marcas[b.dataset.parte] === v ? 0 : v); });
  nodo.querySelectorAll('[data-pincel]').forEach((b) => { b.onclick = () => { pincel = Number(b.dataset.pincel); nodo.querySelectorAll('[data-pincel]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); vibrar(); }; });
  nodo.querySelectorAll('[data-eq]').forEach((b) => { b.onclick = () => { equipo = b.dataset.eq; nodo.querySelectorAll('[data-eq]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); vibrar(); pinta(); }; });
  nodo.querySelectorAll('[data-lado]').forEach((b) => { b.onclick = () => { lado = b.dataset.lado; nodo.querySelectorAll('[data-lado]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); vibrar(); pinta(); }; });
  // «Se parece a» trae sus músculos mientras no hayas tocado ninguno: lo que marcaste tú no se pisa.
  nodo.querySelector('select').onchange = (e) => { parecido = e.target.value; if (!tocado) { editar = null; copia(); } pinta(); };
  pinta();
  nodo.querySelector('[data-guardar]').onclick = async () => {
    const campo = nodo.querySelector('.crear-nombre'), nombre = campo.value.trim();
    const principal = Object.keys(marcas).filter((p) => marcas[p] >= 1), ayuda = Object.keys(marcas).filter((p) => marcas[p] < 1);
    if (!nombre) { avisar('Ponle un nombre.'); campo.focus(); return; }
    if (!principal.length) { avisar('Marca lo que más trabaja.'); return; }
    const e = await guardarEjercicioPropio({ ...(idEditado ? { id: idEditado } : {}), nombre, equipo, lado, parecidoA: parecido, partes: { principal, ayuda } });
    vibrar(); S.suena('guardar'); cerrar(); alCrear?.(e);
  };
  const b = nodo.querySelector('[data-borrar]');
  if (b) b.onclick = async () => {
    if (!await confirmar({ titulo: '¿Borrar este ejercicio?', texto: 'Deja de salir en las listas. Lo que apuntaste con él se queda.', si: 'Borrar', peligro: true })) return;
    await borrarEjercicioPropio(idEditado); vibrar(); cerrar(); alCrear?.(null);
  };
}

/** «Cómo aprietas» (R27): con margen, a tope y bajando, o la última a tope. Para todos, o para un ejercicio desde su ficha. */
export function hojaEsfuerzo({ ejId = null, alCambiar = null } = {}) {
  // G201 · Con «Empiezo», el primer mes va con margen: se ve por qué y desde cuándo eliges tú.
  if (esfuerzoFijo()) {
    const d = G.libreDesde(ajuste('inicioFecha'));
    const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const { nodo, cerrar } = hoja(`<h2>Cómo aprietas</h2><p class="sub">Tu primer mes, con margen: acabas cada serie cuando te quedan 1 o 2 repes. Así aprendes cada ejercicio sin llegar al fallo.</p>
      <p class="sub nota-hoja">Desde el ${Number(d.slice(8))} de ${MES[Number(d.slice(5, 7)) - 1]} puedes elegir otra forma de apretar.</p>
      <div class="botones"><button class="boton" type="button" data-listo>Vale</button></div>`);
    nodo.querySelector('[data-listo]').onclick = () => cerrar();
    return;
  }
  const suyo = ejId ? ajuste('esfuerzoPor')[ejId] ?? null : null, modo = ejId ? suyo : ajuste('esfuerzo');
  const general = G.MODOS_ESFUERZO.find(([k]) => k === ajuste('esfuerzo'))[1];
  const fila = (k, t, d) => `<li><button type="button" role="radio" data-modo="${k}" aria-checked="${k === (modo ?? '')}" data-son="pop"><i class="ob-radio"></i><span class="que"><b>${t}</b><span>${d}</span></span></button></li>`;
  const { nodo, cerrar } = hoja(`<h2>Cómo aprietas</h2><p class="sub">${ejId ? `Solo en ${esc(nombreCorto(G.ejercicio(ejId)).toLowerCase())}.` : 'Para todos los ejercicios. En la ficha de cada uno se puede cambiar.'}</p>
    <ul class="opciones esfuerzo-lista" role="radiogroup">${ejId ? fila('', 'Como en todos', `Ahora: ${general.toLowerCase()}.`) : ''}${G.MODOS_ESFUERZO.map(([k, t, d]) => fila(k, t, d)).join('')}</ul>
    <p class="sub nota-hoja">Al fallo o dejando 1 o 2, el músculo crece parecido. Al fallo cansa más y salen menos repeticiones después. Lo eliges tú.</p>
    <p class="sub nota-hoja">Con barra libre y mucho peso, al fallo mejor con alguien que ayude. En semana de descarga, a la vuelta de un parón y en día malo, Gofio no manda al fallo.</p>
    <div class="botones"><button class="boton" type="button" data-listo>Listo</button></div>`);
  nodo.querySelectorAll('[data-modo]').forEach((b) => { b.onclick = async () => {
    nodo.querySelectorAll('[data-modo]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    vibrar(); await ponerEsfuerzo(b.dataset.modo || null, ejId); alCambiar?.();
  }; });
  nodo.querySelector('[data-listo]').onclick = () => cerrar();
}
export const nombreModo = (ejId = null) => (esfuerzoFijo() ? 'Con margen, tu primer mes' : G.MODOS_ESFUERZO.find(([k]) => k === (ejId ? modoEsfuerzo(ejId) : ajuste('esfuerzo')))?.[1] ?? 'Con margen');

/** «Tus ejercicios» (Ajustes): los que creaste. Se toca uno para cambiarlo o borrarlo. */
export function hojaMisEjercicios({ alCambiar = null } = {}) {
  const mios = misEjercicios();
  const { nodo, cerrar } = hoja(`<h2>Tus ejercicios</h2><p class="sub">${mios.length ? 'Toca uno para cambiarlo o borrarlo.' : 'Aún no has creado ninguno. Se crean desde «Añadir ejercicio».'}</p>
    <ul class="opciones">${mios.map((e) => `<li><button type="button" data-ej="${esc(e.id)}">${iconoMaterial(e)}<span class="que"><b>${esc(e.nombre)}</b><span>${esc(materialDe(e))}, como ${esc(G.familia(G.ejercicio(e.parecidoA)).toLowerCase())}</span></span></button></li>`).join('')}</ul>
    <div class="botones"><button class="boton" type="button" data-nuevo>Crear uno</button></div>`);
  escalonar(nodo.querySelectorAll('.opciones li'), { desde: 100, retraso: 30 });
  const otra = () => { alCambiar?.(); setTimeout(() => hojaMisEjercicios({ alCambiar }), 260); };
  nodo.querySelectorAll('[data-ej]').forEach((b) => { b.onclick = () => { const e = mios.find((x) => x.id === b.dataset.ej); cerrar(); setTimeout(() => hojaCrear({ editar: e, alCrear: otra }), 220); }; });
  nodo.querySelector('[data-nuevo]').onclick = () => { cerrar(); setTimeout(() => hojaCrear({ alCrear: otra }), 220); };
}

/**
 * G184 · «¿Cuánto pesas?»: con lastre la cuenta va sobre tu peso más el lastre (R29). Si no hay peso apuntado ni en el perfil,
 * se pide aquí, como mucho una vez al día. Se guarda en el perfil; tu peso de cada mañana, si lo apuntas, manda sobre este.
 */
export function hojaCuerpo({ fecha, alGuardar = null } = {}) {
  ponerAjuste('cuerpoPreguntado', fecha);
  const { nodo, cerrar } = hoja(`<h2>¿Cuánto pesas?</h2><p class="sub">Con lastre, lo que mueves es tu peso más el lastre. Con tu peso, el que te propone Gofio acierta más.</p>
    <div><label class="fila"><span class="que">Peso</span><span class="campo-u"><input class="campo" data-kg inputmode="decimal" placeholder="—" aria-label="Peso, en kilos" autocomplete="off"><small>kg</small></span></label></div>
    <div class="botones"><button class="boton" type="button" data-guardar>Guardar</button><button class="boton plano grande" type="button" data-no>Ahora no</button></div>`);
  nodo.querySelector('[data-no]').onclick = () => cerrar();
  nodo.querySelector('[data-guardar]').onclick = async () => {
    const v = parseFloat(nodo.querySelector('[data-kg]').value.replace(',', '.'));
    if (!(v >= 30 && v <= 250)) { avisar('Pon tu peso en kilos.'); nodo.querySelector('[data-kg]').focus(); return; }
    await ponerAjuste('perfil', { ...ajuste('perfil'), peso: v }); vibrar(); cerrar(); alGuardar?.();
  };
}

// ── G187 · Una fila por movimiento (tablero 36): la tolva, «Cambiar» y «Otra maña» ─────────────────────────
const ETIQUETA_MAT = Object.fromEntries(G.MATERIALES);
const RANGOS = [[6, 8], [8, 10], [10, 12], [12, 15], [15, 20]];
const rangoTxt = (a, b) => (a === b ? `${a}` : `${a}-${b}`);
/** La variante de un movimiento que usaste la última vez (la serie más reciente); si no, la que se pida o la primera. */
export function ultimaVariante(variantes, preferida = null) {
  const ids = new Set(variantes.map((v) => v.id));
  const s = estado.series.filter((x) => ids.has(x.ejercicioId)).sort((a, b) => b.ts - a.ts)[0];
  return (s && variantes.find((v) => v.id === s.ejercicioId)) ?? (preferida && variantes.find((v) => v.id === preferida)) ?? variantes[0];
}
/**
 * G261 · El buscador de ejercicios de las hojas (A la tolva, Cambiar, Otra maña, «No era este»). Se pone debajo de `despuesDe`;
 * al escribir, lo demás de la hoja se esconde y salen los ejercicios del catálogo que casan, por movimiento, como en la lista.
 * Al borrarlo, vuelve lo de antes. `excluir`: ids que no salen. Lo de `listaMovimientos` (alElegir, textoBoton, conSeries) igual.
 */
export function buscadorEjercicios(h, despuesDe, { excluir = [], ...opciones }) {
  const caja = document.createElement('div');
  caja.className = 'ej-busca';
  caja.innerHTML = `<label class="c-buscar ej-buscar">${icono('lupa')}<input type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Busca: jalón, máquina, pecho…" aria-label="Buscar un ejercicio"></label><ul class="ej-resultados" hidden></ul>`;
  despuesDe.after(caja);
  const input = caja.querySelector('input'), ul = caja.querySelector('ul');
  cruzBuscar(caja.querySelector('label'));
  const resto = () => { const xs = []; let n = caja.nextElementSibling; while (n) { if (!n.matches('[data-crear]')) xs.push(n); n = n.nextElementSibling; } return xs; };
  let escondidos = null, ultimo = '';
  input.addEventListener('input', () => {
    const q = input.value.trim();
    if (q === ultimo) return;
    ultimo = q;
    if (!q) { ul.hidden = true; ul.innerHTML = ''; (escondidos ?? []).forEach((n) => { n.hidden = n.dataset.estabaOculto === '1'; delete n.dataset.estabaOculto; }); escondidos = null; return; }
    if (!escondidos) { escondidos = resto(); escondidos.forEach((n) => { n.dataset.estabaOculto = n.hidden ? '1' : '0'; n.hidden = true; }); }
    const fuera = new Set(excluir);
    const movs = G.movimientos(G.buscarEjercicios(q).filter((e) => !fuera.has(e.id)));
    ul.hidden = false;
    if (movs.length) { listaMovimientos(ul, movs, opciones); escalonar(ul.querySelectorAll('.mov-fila'), { desde: 0, retraso: 22 }); }
    else ul.innerHTML = `<li class="vacio-tolva">Nada con «${esc(q)}». Prueba con otra palabra (máquina, polea, pecho…).</li>`;
  });
  return input;
}
/**
 * Pinta la lista de movimientos en `ul`. Cada fila se abre al tocarla: material, lado y postura (solo lo que tiene ese
 * movimiento), y con `conSeries`, series y repes. `alElegir(id, { series, repMin, repMax })`. `textoBoton(ej)`.
 */
export function listaMovimientos(ul, movs, { alElegir, conSeries = false, textoBoton = () => 'Añadir', sub = null, preferida = null } = {}) {
  ul.classList.add('movs');
  ul.innerHTML = movs.map((m, k) => {
    const v0 = m.variantes[0];
    const mats = [...new Set(m.variantes.map((v) => v.equipo))];
    const princ = Object.entries(v0.musculos).filter(([, f]) => f === 1).map(([x]) => G.NOMBRE_MUSCULO[x] ?? x);
    const resumen = sub?.(m) ?? (m.variantes.length > 1 ? mats.map((x) => ETIQUETA_MAT[x]).join(', ') : `${G.varianteDe(v0)}${princ.length ? `. ${princ.join(', ')}` : ''}`);
    return `<li class="mov-fila" data-k="${k}"><button type="button" class="mov-cab" aria-expanded="false" data-son="pop">${iconoMaterial(v0)}<span class="que"><b>${esc(m.nombre)}${v0.propio ? ' <small class="tuyo">tuyo</small>' : ''}</b><span>${esc(resumen)}</span></span>${icono('sigue', 'class="flecha-der mov-flecha"')}</button><div class="mov-abre" hidden></div></li>`;
  }).join('') || '<li class="vacio-tolva">Nada más de este grupo.</li>';
  const abre = (li) => {
    const m = movs[Number(li.dataset.k)];
    let v = ultimaVariante(m.variantes, preferida);
    const base = G.slotNuevo(v.id);
    let series = base.series, rango = [base.repMin, base.repMax];
    const caja = li.querySelector('.mov-abre');
    const pinta = () => {
      const mats = [...new Set(m.variantes.map((x) => x.equipo))];
      const lados = G.ordenLados(m.variantes.filter((x) => x.equipo === v.equipo).map(G.ladoDe));
      const posturas = [...new Set(m.variantes.filter((x) => x.equipo === v.equipo && G.ladoDe(x) === G.ladoDe(v) && x.postura).map((x) => x.postura))];
      const rangos = RANGOS.some(([a, b]) => a === rango[0] && b === rango[1]) ? RANGOS : [...RANGOS, rango].sort((a, b) => a[0] - b[0]);
      // G265 · El agarre, las manos, el banco… también aquí, al elegirlo (antes solo en la serie, y no se veía).
      const ops = G.opcionesDe(v), mio = G.comoDe(v, comoElegido(v.id));
      const uv = ultimaVez(v.id, Infinity, { como: G.comoTexto(v, comoElegido(v.id)) });
      caja.innerHTML = `${mats.length > 1 ? `<p class="como-et">Material</p><div class="fila-chips como-chips mov-chips">${mats.map((x) => `<button class="chip" type="button" data-eq="${x}" aria-pressed="${x === v.equipo}" data-son="pop">${ETIQUETA_MAT[x]}</button>`).join('')}</div>` : ''}
        ${lados.length > 1 ? `<p class="como-et">Lado</p><div class="segmento" role="radiogroup" aria-label="Lado">${lados.map((x) => `<button type="button" role="radio" data-lado="${x}" aria-checked="${x === G.ladoDe(v)}" data-son="pop">${G.LADOS[x]}</button>`).join('')}</div>` : ''}
        ${posturas.length > 1 ? `<p class="como-et">Postura</p><div class="segmento" role="radiogroup" aria-label="Postura">${posturas.map((x) => `<button type="button" role="radio" data-postura="${x}" aria-checked="${x === v.postura}" data-son="pop">${x === 'de pie' ? 'De pie' : 'Sentado'}</button>`).join('')}</div>` : ''}
        ${G.detalleVariante(v) ? `<p class="sub mov-detalle">${esc(G.detalleVariante(v))}</p>` : ''}${ops.map(([k, t, xs]) => `<p class="como-et">${esc(t)}</p><div class="fila-chips como-chips mov-chips">${xs.map((x) => `<button class="chip" type="button" data-op-mov="${k}" data-v="${esc(x)}" aria-pressed="${x === mio[k]}" data-son="pop">${esc(x)}</button>`).join('')}</div>`).join('')}
        ${conSeries ? `<div class="mov-sr"><div><p class="como-et">Series</p><div class="mov-paso"><button type="button" class="mini" data-series="-1" data-son="-1" aria-label="Una serie menos">${icono('menos')}</button><b class="cifra num" data-series-v>${series}</b><button type="button" class="mini" data-series="1" data-son="1" aria-label="Una serie más">${icono('mas')}</button></div></div>
          <div class="mov-rep"><p class="como-et">Repes</p><div class="fila-chips como-chips mov-chips">${rangos.map(([a, b]) => `<button class="chip" type="button" data-rango="${a}-${b}" aria-pressed="${a === rango[0] && b === rango[1]}" data-son="pop">${rangoTxt(a, b)}</button>`).join('')}</div></div></div>` : ''}
        <p class="sub mov-ultima">${uv ? (uv.otroComo != null ? `Así, primera vez. La última, ${uv.otroComo ? esc(uv.otroComo) : 'de otra forma'}: ${pesoPorSerie(uv.series)}.` : `La última vez así: ${pesoPorSerie(uv.series)}.`) : 'Primera vez así.'}</p>
        <button class="boton mov-boton" type="button" data-elegir data-son="barrido">${esc(textoBoton(v))}</button>`;
      caja.querySelectorAll('[data-eq]').forEach((b) => { b.onclick = () => { if (b.dataset.eq === v.equipo) return; v = G.varianteCon(v.id, { equipo: b.dataset.eq }); vibrar(); repinta('data-eq'); }; });
      caja.querySelectorAll('[data-lado]').forEach((b) => { b.onclick = () => { if (b.dataset.lado === G.ladoDe(v)) return; v = G.varianteCon(v.id, { equipo: v.equipo, lado: b.dataset.lado }); vibrar(); repinta('data-lado'); }; });
      caja.querySelectorAll('[data-postura]').forEach((b) => { b.onclick = () => { if (b.dataset.postura === v.postura) return; v = G.varianteCon(v.id, { equipo: v.equipo, lado: G.ladoDe(v), postura: b.dataset.postura }); vibrar(); repinta('data-postura'); }; });
      caja.querySelectorAll('[data-series]').forEach((b) => { b.onclick = () => { const antes = series; series = Math.max(1, Math.min(6, series + Number(b.dataset.series))); if (series === antes) return; const c = caja.querySelector('[data-series-v]'); c.textContent = series; cambiaCifra(c, Number(b.dataset.series)); vibrar(); }; });
      caja.querySelectorAll('[data-op-mov]').forEach((b) => { b.onclick = async () => { if (b.getAttribute('aria-pressed') === 'true') return; await ponerComo(v.id, b.dataset.opMov, b.dataset.v); vibrar(); repinta('data-op-mov'); }; });
      caja.querySelectorAll('[data-rango]').forEach((b) => { b.onclick = () => { rango = b.dataset.rango.split('-').map(Number); caja.querySelectorAll('[data-rango]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); vibrar(); }; });
      caja.querySelector('[data-elegir]').onclick = () => { vibrar(); alElegir(v.id, { series, repMin: rango[0], repMax: rango[1] }); };
    };
    // v1.1.1 · Al elegir material, lado o postura no salta nada: lo nuevo entra, lo de debajo se desliza y el chip hace «pop».
    const repinta = (attr) => {
      const etiquetas = new Set([...caja.querySelectorAll('.como-et')].map((x) => x.textContent));
      const ultimaAntes = caja.querySelector('.mov-ultima')?.textContent;
      const scroll = [...caja.querySelectorAll('.mov-chips')].map((x) => x.scrollLeft);
      deslizar([...ul.children].filter((x) => x !== li && x.offsetTop > li.offsetTop), () => pinta());
      caja.querySelectorAll('.mov-chips').forEach((x, k) => { x.scrollLeft = scroll[k] ?? 0; });
      caja.querySelectorAll('.como-et').forEach((et) => { if (!etiquetas.has(et.textContent)) { aparecer(et); aparecer(et.nextElementSibling, { retraso: 30 }); } });
      pop(caja.querySelector(`[${attr}][aria-pressed="true"], [${attr}][aria-checked="true"]`), 1.08);
      const ult = caja.querySelector('.mov-ultima'); if (ult && ult.textContent !== ultimaAntes) aparecer(ult, { y: 4 });
    };
    pinta();
  };
  ul.querySelectorAll('.mov-fila').forEach((li) => {
    const cab = li.querySelector('.mov-cab'), caja = li.querySelector('.mov-abre');
    cab.onclick = () => {
      const m = movs[Number(li.dataset.k)];
      // Un movimiento con una sola variante y sin series que elegir: se elige al tocar.
      if (!conSeries && m.variantes.length === 1) { vibrar(); alElegir(m.variantes[0].id, {}); return; }
      const abierta = cab.getAttribute('aria-expanded') === 'true';
      const filas = () => [...ul.children];
      // v1.1.1 · Abrir y cerrar sin saltos: lo que se cierra se desvanece y las filas de debajo se deslizan a su sitio.
      if (abierta) {
        cab.setAttribute('aria-expanded', 'false');
        desaparecer(caja).then(() => { deslizar(filas(), () => { caja.hidden = true; }); caja.getAnimations().forEach((a) => a.cancel()); });
        return;
      }
      deslizar(filas(), () => {
        ul.querySelectorAll('.mov-cab[aria-expanded="true"]').forEach((c) => { if (c !== cab) { c.setAttribute('aria-expanded', 'false'); c.parentElement.querySelector('.mov-abre').hidden = true; } });
        cab.setAttribute('aria-expanded', 'true');
        caja.hidden = false;
        abre(li);
      });
      aparecer(caja);
      escalonar(caja.children, { desde: 40, retraso: 22 });
      setTimeout(() => li.scrollIntoView({ block: 'nearest', behavior: reduceMovimiento() ? 'auto' : 'smooth' }), 60);
    };
  });
}

// ── G188 · Algo que cuidar (tablero 38) ──────────────────────────────────────────────────────────────────
/** La hoja «Algo que cuidar»: marcas en el cuerpo (o la lista) lo que te molesta o tienes que cuidar, y una nota opcional. */
export async function hojaCuidar({ alGuardar = null } = {}) {
  const { cuerpo } = await import('../cuerpo.js');
  const actual = ajuste('cuidar'), marcas = new Set(actual.partes);
  const { nodo, cerrar } = hoja(`<h2>Algo que cuidar</h2><p class="sub">Toca lo que te molesta o tienes que cuidar. Con eso, Gofio te propone ejercicios que no lo carguen.</p>
    <div class="rd-cuerpo crear-cuerpo cuidar-cuerpo" data-reordenable><div class="figs" data-fig></div><div data-ley></div></div>
    <h3 class="hoja-grupo">Desde la lista</h3><div data-lista></div>
    <p class="como-et">Lo que te dijo tu fisio o tu médico (si quieres)</p>
    <textarea class="campo ancho cuidar-nota" rows="2" maxlength="160" placeholder="Por ejemplo: nada de carga en la espalda de pie, por ahora">${esc(actual.nota ?? '')}</textarea>
    <p class="sub nota-hoja">Gofio no diagnostica ni sabe más que tu fisio: solo respeta lo que marques aquí. Si eliges un ejercicio que lo carga, también se respeta.</p>
    <div class="botones"><button class="boton" type="button" data-guardar>Guardar</button>${actual.partes.length ? '<button class="boton plano" type="button" data-quitar>No hay nada que cuidar</button>' : ''}</div>`);
  const fig = nodo.querySelector('[data-fig]'), ley = nodo.querySelector('[data-ley]'), lista = nodo.querySelector('[data-lista]');
  const ancho = () => { const w = nodo.querySelector('.crear-cuerpo').clientWidth - 28; return Math.max(110, Math.min(170, Math.floor((w - 16) / 2))); };
  const pinta = (tocada = null) => {
    const ps = [...marcas], w = ancho();
    fig.innerHTML = cuerpo(sexo(), 'frente', { principal: ps, ancho: w }) + cuerpo(sexo(), 'espalda', { principal: ps, ancho: w });
    ley.innerHTML = `<div class="ley"><span><i></i><span>${ps.length ? esc(enFrase(ps.map((x) => G.NOMBRE_PARTE[x]))) : 'Nada'}<small>A cuidar</small></span></span></div>`;
    lista.innerHTML = ZONAS.map(([z, xs]) => `<p class="como-et">${z}</p><ul class="crear-filas">${xs.map((p) => `<li><span class="${marcas.has(p) ? 'on' : ''}">${esc(G.NOMBRE_PARTE[p])}</span><span class="crear-pastillas"><button type="button" data-parte="${p}" data-v="1" aria-pressed="${marcas.has(p)}" data-son="0" aria-label="${esc(G.NOMBRE_PARTE[p])}: cuidar">Cuidar</button></span></li>`).join('')}</ul>`).join('');
    if (tocada && !reduceMovimiento()) fig.querySelectorAll(`[data-m="${tocada}"]`).forEach((n) => { n.style.transformBox = 'fill-box'; n.style.transformOrigin = 'center'; n.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)' }); });
  };
  const toca = (p) => { if (!p) return; if (marcas.has(p)) marcas.delete(p); else marcas.add(p); S.toque(marcas.has(p) ? 'pop' : 'barrido'); vibrar(); pinta(p); };
  fig.addEventListener('click', (e) => toca(e.target.closest?.('[data-m]')?.dataset.m));
  lista.addEventListener('click', (e) => toca(e.target.closest('[data-parte]')?.dataset.parte));
  pinta();
  nodo.querySelector('[data-guardar]').onclick = async () => {
    await ponerAjuste('cuidar', { partes: [...marcas], nota: nodo.querySelector('.cuidar-nota').value.trim() });
    vibrar(); S.suena('guardar'); cerrar(); alGuardar?.();
  };
  nodo.querySelector('[data-quitar]')?.addEventListener('click', async () => { await ponerAjuste('cuidar', { partes: [], nota: '' }); vibrar(); cerrar(); alGuardar?.(); });
}
export const textoCuidar = () => { const c = ajuste('cuidar'); return c.partes.length ? G.frasePartes(c.partes).replace(/^./, (x) => x.toUpperCase()) + '.' : 'Si algo te molesta o tienes una lesión.'; };

/**
 * «Me molesta», en la serie (tablero 38): dónde, y qué hacer. `ejId`; `alCambiar(id)` para cambiar por uno que no lo cargue;
 * `alBajar()` (si se puede bajar el peso ahora); `alDejar()` para dejarlo por hoy.
 */
export async function hojaMolesta({ ejId, alCambiar = null, alBajar = null, alDejar = null } = {}) {
  const { cuerpo } = await import('../cuerpo.js');
  const ej = G.ejercicio(ejId), { principal, ayuda, sujeta = [] } = G.partesDe(ej);
  let donde = null, recordar = false;
  const { nodo, cerrar } = hoja(`<h2>Me molesta</h2><p class="sub">¿Dónde? Tócalo.</p>
    <div class="rd-cuerpo crear-cuerpo molesta-cuerpo" data-reordenable><div class="figs" data-fig></div></div>
    <ul class="opciones" data-acciones></ul>
    <label class="como-una molesta-recordar"><b>Cuidar esta zona desde ahora</b><span class="interruptor"><input type="checkbox" role="switch" data-recordar><i></i></span></label>
    <p class="sub nota-hoja">Si es un dolor agudo, va a más o se te duerme algo, para y consúltalo.</p>`);
  const fig = nodo.querySelector('[data-fig]'), acc = nodo.querySelector('[data-acciones]');
  const pinta = () => {
    const w = Math.max(90, Math.min(120, Math.floor((nodo.querySelector('.crear-cuerpo').clientWidth - 44) / 2)));
    // Lo que trabaja este ejercicio, tenue de fondo; lo que te molesta, en millo.
    const opt = { principal: donde ? [donde] : [], ayuda: [...principal, ...ayuda, ...sujeta].filter((p) => p !== donde), ancho: w };
    fig.innerHTML = cuerpo(sexo(), 'frente', opt) + cuerpo(sexo(), 'espalda', opt);
    const alt = donde ? G.alternativaCuidando(ejId, [donde]) : null;
    const fila = (attr, t, d) => `<li><button type="button" ${attr}><span class="que"><b>${t}</b><span>${esc(d)}</span></span>${icono('sigue', 'class="flecha-der"')}</button></li>`;
    acc.innerHTML = [
      donde && alt && alCambiar ? fila('data-alt', 'Cambiar por uno que no lo cargue', `${nombreCorto(G.ejercicio(alt))}, ${G.varianteDe(G.ejercicio(alt)).toLowerCase()}`) : '',
      donde && !alt && alCambiar ? `<li class="vacio-tolva">Nada parecido deja ${esc(G.frasePartes([donde]))} tranquilo.</li>` : '',
      alBajar ? fila('data-bajar', 'Seguir con menos peso', 'Gofio baja un escalón') : '',
      alDejar ? fila('data-dejar', 'Dejarlo por hoy', 'Lo que falte, la semana lo reparte') : '',
    ].join('');
    acc.querySelector('[data-alt]')?.addEventListener('click', () => fin(() => alCambiar(alt)));
    acc.querySelector('[data-bajar]')?.addEventListener('click', () => fin(alBajar));
    acc.querySelector('[data-dejar]')?.addEventListener('click', () => fin(alDejar));
  };
  const fin = async (hacer) => {
    if (recordar && donde) { const c = ajuste('cuidar'); await ponerAjuste('cuidar', { ...c, partes: [...new Set([...c.partes, donde])] }); }
    cerrar(); vibrar(); setTimeout(hacer, 220);
  };
  fig.addEventListener('click', (e) => { const p = e.target.closest?.('[data-m]')?.dataset.m; if (!p) return; donde = p; S.toque('pop'); vibrar(); pinta(); });
  nodo.querySelector('[data-recordar]').addEventListener('change', (e) => { recordar = e.target.checked; vibrar(); });
  pinta();
}
