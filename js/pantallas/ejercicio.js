// G178 · Los ejercicios y el esfuerzo (tablero 35): el cuerpo, «Cómo lo haces», «Tu ejercicio» y «Cómo aprietas».
import * as G from '../cerebro/index.js';
import { ponerAjuste, ajuste, ponerComo, guardarEjercicioPropio, borrarEjercicioPropio, misEjercicios, comoElegido, modoEsfuerzo, ponerEsfuerzo } from '../logica.js';
import { hoja, esc, vibrar, avisar, confirmar, escalonar, iconoMaterial, nombreCorto, materialDe } from '../ui.js';
import * as S from '../sonidos.js';

const sexo = () => (ajuste('perfil')?.sexo === 'mujer' ? 'mujer' : 'hombre');
const MUSCULO = { ...G.NOMBRE_MUSCULO, dorsal: 'Dorsal', 'hombro-anterior': 'Hombro de delante', 'hombro-lateral': 'Hombro de lado', 'hombro-posterior': 'Hombro de atrás' };
const enFrase = (xs) => { const t = xs.map((n, k) => (k ? n.charAt(0).toLowerCase() + n.slice(1) : n)); return t.length > 1 ? `${t.slice(0, -1).join(', ')} y ${t.at(-1)}` : t[0] ?? ''; };

/** Lo que más trabaja y lo que ayuda, con nombre: de las partes si el ejercicio es tuyo, de los músculos de R9 si es del catálogo. */
function leyenda(ej) {
  if (ej.partes) return { pr: ej.partes.principal.map((p) => G.NOMBRE_PARTE[p]), ay: ej.partes.ayuda.map((p) => G.NOMBRE_PARTE[p]) };
  const pr = Object.entries(ej.musculos).filter(([, f]) => f >= 1).map(([m]) => MUSCULO[m]), ay = Object.entries(ej.musculos).filter(([, f]) => f < 1).map(([m]) => MUSCULO[m]);
  // El press inclinado: el pecho alto es lo que más trabaja; el resto del pecho ayuda (un ensayo, en gente sin entrenar).
  if (ej.patron === 'empuje-inclinado' && pr.includes('Pecho')) return { pr: pr.map((n) => (n === 'Pecho' ? 'Pecho alto' : n)), ay: ['Pecho', ...ay] };
  return { pr, ay };
}

/** El cuerpo de un ejercicio, de frente y de espalda, con lo que más trabaja y lo que ayuda. Se pinta al llegar el dibujo. */
export async function pintaCuerpo(caja, ej, { ancho = null } = {}) {
  // G186 · Las dos figuras, tan grandes como quepan (hasta 150 px cada una), y el sitio guardado antes de que llegue el
  // dibujo para que nada salte.
  if (!ancho) { const cs = getComputedStyle(caja); const libre = caja.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); ancho = Math.max(96, Math.min(150, Math.floor((libre - 18) / 2))); }
  caja.style.setProperty('--alto-fig', `${Math.round(ancho * 920 / 350)}px`);
  const { cuerpo } = await import('../cuerpo.js');
  const { principal, ayuda } = G.partesDe(ej), { pr, ay } = leyenda(ej);
  caja.innerHTML = `<div class="figs">${cuerpo(sexo(), 'frente', { principal, ayuda, ancho })}${cuerpo(sexo(), 'espalda', { principal, ayuda, ancho })}</div>
    <div class="ley"><span><i></i><span>${esc(enFrase(pr))}<small>Lo que más trabaja</small></span></span>${ay.length ? `<span><i class="ay"></i><span>${esc(enFrase(ay))}<small>${ay.length > 1 ? 'Ayudan' : 'Ayuda'}</small></span></span>` : ''}</div>`;
  caja.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
}

const ESTUDIO = (ej) => (ej.patron === 'empuje-inclinado' ? 'Inclinado crece algo más el pecho alto que en plano. Lo vio un ensayo, con gente sin entrenar.'
  : ej.id === 'curl-femoral-sentado' ? 'Sentado crecen algo más los isquios que tumbado. Lo vio un ensayo.'
  : ej.id === 'extension-triceps-sobre-cabeza' ? 'Por encima de la cabeza crece más el tríceps que con el brazo abajo. Lo vio un ensayo.' : '');
const ART = { Agarre: 'El agarre', Manos: 'Las manos', Banco: 'El banco', Pies: 'Los pies', Separación: 'La separación', Mango: 'El mango' };
const chips = (attr, xs, on) => `<div class="fila-chips como-chips">${xs.map(([v, t]) => `<button class="chip" type="button" ${attr}="${esc(v)}" aria-pressed="${v === on}" data-son="pop">${esc(t)}</button>`).join('')}</div>`;

/**
 * El bloque «Cómo lo haces»: el material (los hermanos del ejercicio), a una mano, y sus etiquetas (agarre, manos, pies, banco).
 * Las etiquetas se guardan con la serie y no cambian las cuentas; el material y a una mano son otro ejercicio, con su historial.
 */
export function htmlComo(ej, { titulo = true, hueco = null } = {}) {
  const hs = G.hermanos(ej.id), ops = G.opcionesDe(ej), mio = G.comoDe(ej, comoElegido(ej.id, hueco)), una = G.aUnaMano(ej.id);
  const notas = [ESTUDIO(ej),
    ops.length ? `${enFrase(ops.map(([, t]) => ART[t]))} ${ops.length > 1 ? 'son' : 'es'} a tu gusto: no hay pruebas de que ${ops.length > 1 ? 'cambien' : 'cambie'} qué músculo crece, así que Gofio cuenta lo mismo. El peso que te propone sí mira la última vez que lo hiciste así.` : '',
    hs.length > 1 || una ? `${hs.length > 1 && una ? 'Con otro material o a una mano' : una ? una.titulo : 'Con otro material'}, el peso no es el mismo: lleva su propio historial.` : ''].filter(Boolean);
  if (!ops.length && hs.length < 2 && !una && !notas.length) return '';
  return `<div class="rd-como">${titulo ? '<h3 class="hoja-grupo">Cómo lo haces</h3>' : ''}
    ${ops.map(([k, t, xs]) => `<p class="como-et">${t}</p>${chips(`data-op="${k}" data-v`, xs.map((x) => [x, x]), mio[k])}`).join('')}
    ${hs.length > 1 ? `<p class="como-et">Material</p>${chips('data-material', hs.map((h) => [h.id, materialDe(h)]), ej.id)}` : ''}
    ${una ? `<label class="como-una"><b>${una.titulo}</b><span class="interruptor"><input type="checkbox" role="switch" data-una="${una.id}" ${una.activo ? 'checked' : ''}><i></i></span></label>` : ''}
    ${notas.map((n) => `<p class="sub nota-hoja">${esc(n)}</p>`).join('')}</div>`;
}
/** `alMaterial(id)`: cambiar a un hermano (si no viene, se dice cómo). `alCambiar()`: cada vez que cambia una etiqueta. */
export function activaComo(nodo, ej, { alMaterial = null, alCambiar = null } = {}) {
  const otro = (id, vuelve) => {
    if (!alMaterial) { vuelve?.(); avisar('Eso se cambia antes de empezar, o con «Otra maña».'); return; }
    vibrar(); alMaterial(id);
  };
  nodo.querySelectorAll('[data-material]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.material !== ej.id) otro(b.dataset.material); }));
  nodo.querySelector('[data-una]')?.addEventListener('change', (e) => otro(e.target.dataset.una, () => { e.target.checked = !e.target.checked; }));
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
 * «Tu ejercicio»: cuando falta uno. Nombre, material, a cuál se parece y el cuerpo (se toca el dibujo o la lista de al lado).
 * Con `editar` (uno tuyo) lo cambia, y deja borrarlo.
 */
export async function hojaCrear({ alCrear = null, parecidoA = null, editar = null } = {}) {
  const { cuerpo } = await import('../cuerpo.js');
  const parecidos = [...new Map(G.EJERCICIOS.filter((e) => !e.propio).map((e) => [G.familia(e), e])).entries()].sort((a, b) => a[0].localeCompare(b[0], 'es'));
  // Por defecto se parece al primero del grupo desde el que llegas (pecho, espalda…), y la vista es la de lo que más trabaja.
  const base = (editar?.parecidoA ?? parecidoA) && !G.ejercicio(editar?.parecidoA ?? parecidoA).propio ? G.ejercicio(editar?.parecidoA ?? parecidoA) : null;
  let equipo = editar?.equipo ?? 'maquina', parecido = (base && parecidos.find(([n]) => n === G.familia(base))?.[1].id) ?? parecidos[0][1].id, tocado = !!editar;
  let vista = G.PARTES.find(([p]) => p === G.partesDe(editar ?? G.ejercicio(parecido)).principal[0])?.[2] ?? 'frente';
  const idEditado = editar?.id ?? null;
  const estado = {};   // parte → 1 (lo que más trabaja) | 0.5 (ayuda)
  const copia = () => { for (const k of Object.keys(estado)) delete estado[k]; const { principal, ayuda } = G.partesDe(editar ?? G.ejercicio(parecido)); ayuda.forEach((p) => { estado[p] = 0.5; }); principal.forEach((p) => { estado[p] = 1; }); };
  copia();
  const { nodo, cerrar } = hoja(`<h2>${editar ? 'Cambiar ejercicio' : 'Tu ejercicio'}</h2>
    <input class="crear-nombre" type="text" maxlength="40" placeholder="Cómo se llama" aria-label="Nombre del ejercicio" enterkeyhint="done" autocomplete="off" autocapitalize="sentences" value="${esc(editar?.nombre ?? '')}">
    <p class="como-et">Material</p><div class="fila-chips como-chips crear-mat">${G.MATERIALES.map(([k, t]) => `<button class="chip" type="button" data-eq="${k}" aria-pressed="${k === equipo}" data-son="pop">${t}</button>`).join('')}</div>
    <label class="crear-parecido"><b>Se parece a</b><select aria-label="Se parece a">${parecidos.map(([n, e]) => `<option value="${e.id}" ${e.id === parecido ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <div class="rd-cuerpo crear-cuerpo" data-reordenable>
      <div class="crear-arriba"><span class="sub">Un toque: lo que más trabaja. Dos: ayuda.</span>
        <span class="crear-vista"><button type="button" data-vista="frente" aria-pressed="${vista === 'frente'}" data-son="pop">Frente</button><button type="button" data-vista="espalda" aria-pressed="${vista === 'espalda'}" data-son="pop">Espalda</button></span></div>
      <div class="crear-dos"><div class="crear-fig" data-fig></div><ul class="crear-lista" data-lista></ul></div>
    </div>
    <p class="sub nota-hoja">Sale entre las alternativas de ese movimiento y cuenta en tu semana con lo que marques.</p>
    <div class="botones"><button class="boton" type="button" data-guardar>Guardar</button>${editar ? '<button class="boton plano" type="button" data-borrar>Borrar este ejercicio</button>' : ''}</div>`);
  const fig = nodo.querySelector('[data-fig]'), ul = nodo.querySelector('[data-lista]');
  // G186 · El mismo alto de frente y de espalda: la caja mide lo de la lista más larga de las dos vistas, y el cuerpo no salta.
  nodo.querySelector('.crear-dos').style.minHeight = `${Math.max(...['frente', 'espalda'].map((v) => G.PARTES.filter(([, , x]) => x === v).length)) * 44}px`;
  const pinta = () => {
    const pr = Object.keys(estado).filter((p) => estado[p] >= 1), ay = Object.keys(estado).filter((p) => estado[p] < 1);
    fig.innerHTML = cuerpo(sexo(), vista, { principal: pr, ayuda: ay, ancho: innerWidth >= 400 ? 170 : 150 });
    ul.innerHTML = G.PARTES.filter(([, , v]) => v === vista).map(([p, n]) => `<li><button type="button" data-parte="${p}" data-son="0" class="${estado[p] >= 1 ? 'pr' : estado[p] ? 'ay' : ''}" aria-label="${esc(n)}: ${estado[p] >= 1 ? 'lo que más trabaja' : estado[p] ? 'ayuda' : 'no entra'}"><i></i>${esc(n)}</button></li>`).join('');
  };
  const toca = (p) => { if (!p) return; tocado = true; if (estado[p] >= 1) estado[p] = 0.5; else if (estado[p]) delete estado[p]; else estado[p] = 1; S.toque('pop'); vibrar(); pinta(); };
  fig.addEventListener('click', (e) => toca(e.target.closest?.('[data-m]')?.dataset.m));
  ul.addEventListener('click', (e) => toca(e.target.closest('[data-parte]')?.dataset.parte));
  nodo.querySelectorAll('[data-vista]').forEach((b) => { b.onclick = () => { vista = b.dataset.vista; nodo.querySelectorAll('[data-vista]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); vibrar(); pinta(); }; });
  nodo.querySelectorAll('[data-eq]').forEach((b) => { b.onclick = () => { equipo = b.dataset.eq; nodo.querySelectorAll('[data-eq]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); vibrar(); }; });
  // «Se parece a» trae sus músculos mientras no hayas tocado ninguno: lo que marcaste tú no se pisa.
  nodo.querySelector('select').onchange = (e) => { parecido = e.target.value; if (!tocado) { editar = null; copia(); pinta(); } };
  pinta();
  nodo.querySelector('[data-guardar]').onclick = async () => {
    const campo = nodo.querySelector('.crear-nombre'), nombre = campo.value.trim();
    const principal = Object.keys(estado).filter((p) => estado[p] >= 1), ayuda = Object.keys(estado).filter((p) => estado[p] < 1);
    if (!nombre) { avisar('Ponle un nombre.'); campo.focus(); return; }
    if (!principal.length) { avisar('Marca lo que más trabaja.'); return; }
    const e = await guardarEjercicioPropio({ ...(idEditado ? { id: idEditado } : {}), nombre, equipo, parecidoA: parecido, partes: { principal, ayuda } });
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
export const nombreModo = (ejId = null) => G.MODOS_ESFUERZO.find(([k]) => k === (ejId ? modoEsfuerzo(ejId) : ajuste('esfuerzo')))?.[1] ?? 'Con margen';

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
