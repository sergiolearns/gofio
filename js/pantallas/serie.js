// «La serie: el terrero» (lienzo: Serie, SerieDos, SobreLaMarcha y La brega, tableros 14-16; G78, G105, G106, G115-G117:
// Arrimar → «¡A la brega!» → Moliendo → «Hecha» → «¿Cómo fue?») y «El descanso» (Descanso y Brega; G79, G115).
// Basalto, números grandes y pocas palabras. Guardar una serie: los números se hacen grano, el grano vuela a su hueco
// y la muela del descanso llega rodando (storyboard y prototipo v5). Sonidos: G83.
import * as G from '../cerebro/index.js';
import { rangoEnTuRutina, estado, prescripcion, seriesDe, unidadPeso, mancuernasJuntas, modoMancuernas, seriesDelHueco, siguienteHueco, siguienteTras, hastaAqui, guardarSerie, borrarSerie, guardarSesion, terminarSesion,
  escalonDe, descansoDe, ponerNota, musculoCorto, ajuste, ponerAjuste, historialArrimar, mejorReciente, modoEsfuerzo, comoHago, cuerpoDe, pesoCuerpo, topeActivo } from '../logica.js';
import { el, esc, kg, mmss, icono, aparecer, grano, granos, ajustarTitulo, hoja, pedirNumero, vibrar, reduceMovimiento, escalonar, pop, avisar,
  pintadera, coronaGranos, piedra, vibrarTambor, encajar, vigilarChips, iconoMaterial, ejEnLinea, nombreCorto, materialDe, PUNTOS, hojaOpciones } from '../ui.js';
import * as S from '../sonidos.js';
import { descansoEnCurso, molienda } from '../avisos.js';
import { aLaBrega } from '../amoler.js';
import { hojaMolienda, hojaSerie, granoTocado } from './molienda.js';
import { abrirLibreta } from './libreta.js';
import { hojaComo, hojaCrear, hojaCuerpo, listaMovimientos, hojaMolesta, buscadorEjercicios } from './ejercicio.js';

/** G178 · ¿Esta serie va al fallo por «Cómo aprietas»? Nunca en descarga, vuelta de un parón ni día malo. */
// v1.1 (tablero 52) · En la semana a tope, la última serie de cada ejercicio va al fallo (salvo lo suave, que manda).
const falloDe = (s, k, n) => {
  const suave = s.modo !== 'normal' || s.vuelta === 'media' || s.vuelta === 'larga' || !!s.plan[k].diaMalo;
  if (!suave && topeActivo(s.fecha) && n === s.plan[k].series - 1) return true;
  return G.alFalloPorModo(modoEsfuerzo(s.plan[k].ej), n, s.plan[k].series, { suave });
};

/**
 * G263 · Ir al fallo con el mismo peso son más repeticiones: las que ibas a dejar en reserva. Antes «al fallo» solo cambiaba
 * la etiqueta y pedía las mismas reps que con margen. Lo que se suma es la reserva de en medio (deja 1-2 → 2; 2-3 → 3; 0-1 → 1).
 */
const extraFallo = (rir) => Math.max(1, Math.round(((rir?.min ?? 1) + (rir?.max ?? 2)) / 2));
const rirDe = (ejId) => G.rirObjetivo(G.ejercicio(ejId).tipo);
/** La siguiente preparada: si va al fallo («Cómo aprietas», semana a tope), con sus reps de más. */
const conFallo = (pr, ejId) => (pr.fallo ? { ...pr, reps: pr.reps + extraFallo(rirDe(ejId)), gofio: { ...pr.gofio, reps: pr.gofio.reps + extraFallo(rirDe(ejId)) } } : pr);

const sesionPorId = (id) => estado.sesiones.find((s) => s.id === id);
const rango = (a, b) => (a === b ? `${a}` : `${a}-${b}`);
const deja = (r) => (r.min === r.max ? `deja ${r.min}` : `deja ${r.min}-${r.max}`);
/**
 * G260 · La píldora de la reserva se toca (abre «¿Hasta dónde?»: lo de Gofio o al fallo), pero parecía un texto. Lleva la
 * flecha de las filas que abren algo (G262: antes, el icono de cambiar) y, hasta que la abres por primera vez, un brillo que la recorre de vez en cuando.
 */
const djHtml = (txt) => `<span class="dj-t">${esc(txt)}</span><span class="dj-ico" aria-hidden="true">${icono('sigue')}</span>`;
const djDescubrir = () => (ajuste('reservaDescubierta') ? '' : ' descubre');
/** G146 · La reserva, escrita como se dice: «Deja 1 o 2 en reserva». */
const dejaLargo = (r) => (r.min === r.max ? `Deja ${r.min} en reserva` : r.max - r.min === 1 ? `Deja ${r.min} o ${r.max} en reserva` : `Deja de ${r.min} a ${r.max} en reserva`);
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ── Wake Lock: la pantalla no se apaga durante la sesión (si iOS lo permite; falta confirmarlo en su iPhone) ──
let candado = null;
export async function mantenerEncendida(si) {
  try {
    if (si && !candado && navigator.wakeLock) { candado = await navigator.wakeLock.request('screen'); candado.addEventListener('release', () => { candado = null; }); }
    if (!si && candado) { await candado.release(); candado = null; }
  } catch { candado = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && estado.sesiones.some((s) => s.estado === 'en-curso')) mantenerEncendida(true);
});

/** Peso con el que arrancan −/+ si aún no hay ninguno (barra olímpica vacía, mancuerna ligera…). No es una sugerencia (G53). */
const PESO_DE_PARTIDA = { barra: 20, smith: 20, mancuernas: 10, maquina: 20, polea: 10, lastre: 0 };

/** R11 · La mejor fuerza estimada de un ejercicio antes de esta sesión (para saber si hay marca nueva). */
function mejorAntes(ejId, sesionId) {
  return Math.max(0, ...estado.series.filter((x) => x.ejercicioId === ejId && x.sesionId !== sesionId).map((x) => G.e1rm(x.peso, x.reps, x.rir)));
}

/** R12 (+R14, R21) · El aviso único bajo el nombre (G78): objetivo y reserva juntos. */
function avisoDe(p, slot, n) {
  const busca = p.reps[Math.min(n, p.reps.length - 1)] ?? slot.repMin;
  const r = `busca ${busca}, ${deja(p.rir)}`;
  // «corto»: lo que va en «Ahora», donde los números ya están en grande (G105).
  if (slot.diaMalo) return { icono: 'malo', texto: `Día malo: ${r}`, corto: 'Día malo: cuenta igual' };
  if (p.descarga) return { icono: 'baja', texto: `Descarga: ${r}`, corto: 'Semana de descarga' };
  if (p.vuelta === 'larga') return { icono: 'baja', texto: `Vuelta suave: ${r}`, corto: 'Vuelta suave' };
  switch (p.accion) {
    case 'subir': return { icono: 'sube', texto: `Sube a ${kg(p.peso)}: ${r}`, corto: `Sube a ${kg(p.peso)} kg` };
    case 'bajar': return { icono: 'baja', texto: `Baja a ${kg(p.peso)}: ${r}`, corto: `Baja a ${kg(p.peso)} kg` };
    case 'ajustar': return { icono: 'baja', texto: `Empieza en ${kg(p.peso)}: ${r}`, corto: `Empieza en ${kg(p.peso)} kg` };
    case 'primera': return { icono: 'igual', texto: `Primera vez: ${rango(slot.repMin, slot.repMax)} reps, ${deja(p.rir)}`, corto: 'Primera vez' };
    default: return { icono: 'igual', texto: `Mismo peso: ${r}`, corto: 'Mismo peso' };
  }
}
/** El porqué del aviso, para la hoja que se abre al tocarlo (el historial va ahí, no en la pantalla). */
export function porqueDe(p, slot) {
  if (p.descarga) return `Semana de descarga: ${p.series} ${p.series === 1 ? 'serie' : 'series'}, un 10 % menos y más margen.`;
  if (p.vuelta === 'larga') return `Semana de vuelta: un 10 % menos de peso, ${p.series} ${p.series === 1 ? 'serie' : 'series'} y sin apurar.`;
  if (p.vuelta === 'media') return 'Vuelves tras unos días: tu peso de siempre con una más de margen.';
  if (slot.diaMalo) return 'Día malo: tu peso, 2 series y con margen. Cuenta igual.';
  switch (p.accion) {
    case 'subir': return `Llegaste a ${slot.repMax} en todas: toca subir un escalón y volver a ${slot.repMin}.`;
    case 'bajar': return 'La última vez no llegaste al mínimo: un escalón menos y recuperas reps.';
    case 'mantener': return `Mismo peso y una más donde te quedaste corto: ${p.reps.join(', ')}.`;
    case 'inicial': return `Empiezas con el peso que pusiste: ${kg(p.peso)} kg.`;
    default: return `Primera vez: un peso que te deje ${rango(slot.repMin, slot.repMax)} reps con margen.`;
  }
}

/** Lo que va en la libreta, en «Por qué», para la serie que toca (la teoría; en pantalla, solo la señal). */
function porqueSerie({ p, slot, arrimando, vasFuerte, piedrasHechas, trabajo, ar }) {
  const f = [];
  if (arrimando || piedrasHechas.length) {
    f.push(`<b>Arrimar la piedra.</b> antes de la primera serie, ${ar.plan.length === 1 ? 'una ligera' : `${ar.plan.length} más ligeras`} hasta el peso de trabajo, ${kg(trabajo)} kg. Al subir el peso, menos reps. No cuentan para nada.`);
    if (vasFuerte) f.push(`<b>¡Vas fuerte!</b> Levantaste ${kg(Math.max(...piedrasHechas.map((x) => x.peso)))} kg: la siguiente piedra ya no puede pesar menos (ley 1) y, como estás cerca del peso de trabajo, toca la de trabajo.`);
  }
  f.push(`<b>${esc(porqueDe(p, slot))}</b>`);
  return f;
}

export function seriePantalla(params, nav) {
  const { sesionId, i = 0, arr, anima = false, pesoTrabajo = null } = params;
  const s = sesionPorId(sesionId);
  if (!s) return { nodo: el('<section><p>Esta sesión ya no existe.</p></section>') };
  if (s.actual !== i) { s.actual = i; guardarSesion(s); }
  const slot = s.plan[i];
  const ej = G.ejercicio(slot.ej);
  const hechas = seriesDelHueco(s, i);
  const n = hechas.length;                // índice de la serie que toca
  const p = prescripcion(slot);
  const total = slot.series;
  const ultimaHueco = hechas.at(-1);
  // El peso de hoy, del mismo ejercicio: si cambiaste de maña a mitad, lo del otro no vale para este.
  const ultimaHoy = hechas.filter((x) => x.ejercicioId === slot.ej).at(-1);
  const escalon = escalonDe(slot.ej);
  const lastre = !!ej.lastre;
  // La siguiente, preparada en el descanso (R29, G115): lo que dejes ahí es lo que sale aquí.
  const prep = s.prep && s.prep.i === i && s.prep.n === n ? s.prep : null;
  // pesoTrabajo: el que dijiste al pedir arrimar sin peso conocido (G108).
  // G134 · Sin la siguiente preparada (iOS recargó la app en el descanso), R29 se calcula aquí con lo de hoy.
  const hoyEj = hechas.filter((x) => x.ejercicioId === slot.ej);
  const r29 = !prep && ultimaHoy ? G.siguienteSerie({ hecha: ultimaHoy, repsObjetivo: p.reps[Math.min(n, p.reps.length - 1)] ?? slot.repMin, repMin: slot.repMin, repMax: slot.repMax, tipo: ej.tipo, escalon, mejorReciente: mejorReciente(slot.ej, undefined, comoHago(slot.ej, slot)), cuerpo: cuerpoDe(slot.ej), anteriores: hoyEj.slice(0, -1) }) : null;
  // G222 · Con el cuerpo y sin nada apuntado, sin lastre (0): no hace falta preguntarlo.
  let peso = prep?.peso ?? r29?.peso ?? ultimaHoy?.peso ?? p.peso ?? pesoTrabajo ?? (lastre ? 0 : null);
  let reps = prep?.reps ?? r29?.reps ?? p.reps[Math.min(n, p.reps.length - 1)] ?? slot.repMin;
  let rir = null;   // G105: la reserva no viene marcada; la eliges al acabar la serie
  let falloPeso = false;   // G271: al fallo con más peso (las de reserva, en kilos)
  let fallo = prep ? !!prep.fallo : falloDe(s, i, n); // R27: al fallo si lo dice «Cómo aprietas» (G178) o si lo eliges tú en esta serie (G106)
  // Moliendo a medias (iOS recargó la app a mitad de la serie) o pedido desde un aviso («¿Hecha?» abre «¿Cómo fue?»).
  const enMolienda = s.moliendo && s.moliendo.i === i && s.moliendo.n === n ? s.moliendo : null;
  if (enMolienda) { peso = enMolienda.peso; reps = enMolienda.reps; fallo = !!enMolienda.fallo; falloPeso = !!enMolienda.falloPeso; }
  else if (fallo && !prep && reps != null) reps += extraFallo(p.rir);   // G263 · al fallo por «Cómo aprietas»: las de reserva también
  // G124 · Arrimando a medias (iOS recargó la app a mitad de una piedra): vuelve a Arrimando con esa piedra.
  const piedraEnCurso = enMolienda?.piedra ? enMolienda : null;
  const momento0 = params.momento ?? (enMolienda ? (window.gofioIr === 'como' ? 'como' : 'moliendo') : 'ahora');
  window.gofioIr = null;
  // R28 · Arrimar (G115): las piedras antes de la primera serie de trabajo, recalculadas con lo que ya levantaste.
  const trabajo = piedraEnCurso ? piedraEnCurso.trabajo : peso;
  const repsTrabajo = piedraEnCurso ? piedraEnCurso.repsTrabajo : reps;
  const piedrasHechas = (s.calentamientos ?? []).filter((c) => c.i === i);
  const estilo = n === 0 ? G.estiloArrimar(historialArrimar(slot.ej, s.id)) : null;
  // Si tu jeito es no arrimar aquí, Gofio no lo propone; pero si lo pides tú («Arrimar»), salen las piedras de siempre.
  const estiloUsado = arr === true && estilo?.n === 0 ? null : estilo;
  const ar = n === 0 && trabajo != null ? G.arrimar({ trabajo, escalon, tipo: ej.tipo, repsObjetivo: repsTrabajo, lastre, hechas: piedrasHechas, estilo: estiloUsado }) : { piedras: [], plan: [], vasFuerte: false };
  const sePuedeArrimar = n === 0 && !piedrasHechas.length && (trabajo == null || G.arrimar({ trabajo, escalon, tipo: ej.tipo, repsObjetivo: repsTrabajo, lastre }).plan.length > 0);
  const saltado = (s.arrimarSaltado ?? []).includes(i);
  // G227 · Con el músculo ya caliente de otro ejercicio de hoy, no se propone arrimar (si lo pides, sí).
  const caliente = n === 0 && G.yaCaliente(slot.ej, seriesDe(s.id));
  const arrimando = (momento0 === 'ahora' || !!piedraEnCurso) && n === 0 && !saltado && arr !== false && ar.piedras.length > 0
    && (arr === true || piedrasHechas.length > 0 || (estilo?.n !== 0 && !caliente));
  const totalPiedras = piedrasHechas.length + ar.piedras.length;
  if (arrimando && !piedraEnCurso) { peso = ar.piedras[0].peso; reps = ar.piedras[0].reps; }
  const vasFuerte = !arrimando && n === 0 && ar.vasFuerte && piedrasHechas.length > 0 && !prep?.arrimada;
  let repsMeta = reps; const pesoMeta = peso;   // G263: repsMeta se mueve con «al fallo»
  // G263 · Lo que la siguiente serie toma como objetivo es el de siempre (con margen): las de más del fallo eran de esta.
  // G271 · Al fallo con más peso, las repes que tocaban son las de siempre: no hay reserva que quitar.
  const repsConMargen = () => (fallo && !falloPeso && repsMeta != null ? Math.max(1, repsMeta - extraFallo(p.rir)) : repsMeta);
  let aviso = avisoDe(p, slot, n);
  // G134 · A mitad del ejercicio manda lo de hoy (R29), no lo que decía el plan al empezar.
  const s29 = (prep ?? r29)?.senal;
  if ((n > 0 || prep?.arrimada) && s29 && !slot.diaMalo) {
    const w = prep?.peso ?? r29?.peso;
    aviso = { ...aviso, ...({ baja: { icono: 'baja', corto: `Baja a ${kg(w)} kg` }, sube: { icono: 'sube', corto: `Sube a ${kg(w)} kg` }, mas: { icono: 'sube', corto: 'Una más' }, igual: { icono: 'igual', corto: 'Mismo peso' } })[s29] };
  }
  const record = mejorAntes(slot.ej, s.id);
  const restoTotal = s.plan.reduce((acc, _, k) => acc + Math.max(0, s.plan[k].series - seriesDelHueco(s, k).length), 0);
  const esUltima = restoTotal === 1;
  const ultimaDelEj = n === slot.series - 1;
  const animoTxt = arrimando ? G.animo(slot.ej, 'arrimando') : G.animo(slot.ej, 'moliendo', { ultima: ultimaDelEj && n > 0 });
  // v1.1 (tablero 50) · Superserie: en cuál de los dos estás y, si eres el primero, lo que viene sin descanso.
  const par = G.parDe(s.plan, i);
  const parPendiente = par >= 0 && seriesDelHueco(s, par).length < s.plan[par].series;
  const parTxt = par >= 0 ? `Superserie · ${par > i ? 1 : 2} de 2` : '';
  const sinDescanso = (() => {
    if (par !== i + 1 || !parPendiente || arrimando) return '';
    const otro = s.plan[par], eo = G.ejercicio(otro.ej), po = prescripcion(otro), no = seriesDelHueco(s, par).length;
    const w = seriesDelHueco(s, par).filter((x) => x.ejercicioId === otro.ej).at(-1)?.peso ?? po.peso;
    const r = po.reps[Math.min(no, po.reps.length - 1)] ?? otro.repMin;
    return `<div class="sin-descanso"><span aria-hidden="true">${iconoMaterial(eo)}</span><span><small>Sin descanso, después</small><b>${esc(nombreCorto(eo))}${w != null ? ` · ${kg(w)} kg × ${r}` : ` · ${r} repes`}</b></span></div>`;
  })();
  // v1.1 (tablero 50) · La descendente: en la última serie del ejercicio (o en todas, si en tu rutina lo marcaste «siempre»).
  const conBajada = !arrimando && !slot.diaMalo && (slot.bajada === 'siempre' || ultimaDelEj);
  const bajadaAbierta = slot.bajada === 'siempre' || slot.bajada === 'ultima' && ultimaDelEj;

  const rep = rango(slot.repMin, slot.repMax);
  const unidad = unidadPeso(ej);
  // G123 · Con discos, lo que va en cada lado («25 por lado»): sin echar cuentas.
  const unidadAhora = (w) => { const l = G.porLado(w, escalon); return l != null ? `kg <span class="por-lado">· ${kg(l)} por lado</span>` : unidad; };
  // G106 · En «Ahora» todo se toca: − y + con tu escalón (o una rep), y el número abre el teclado. Solo esta serie.
  const mini = (que, dir) => `<button class="mini" type="button" data-a="${que}" data-dir="${dir}" data-son="${dir}" aria-label="${que === 'peso' ? (dir > 0 ? 'Sumar el escalón' : 'Restar el escalón') : (dir > 0 ? 'Una rep más' : 'Una rep menos')}">${icono(dir > 0 ? 'mas' : 'menos')}</button>`;
  const ahoraNumeros = peso == null
    ? `<b class="titular ahora-texto">Un peso que te deje ${rep}</b><p class="ahora-pista">Lo apuntas al acabar.</p>`
    : `<div class="papel-nums">
        <div class="papel-col"><button class="ahora-num" type="button" data-escribir-peso-a data-son="0" aria-label="Escribir el peso"><b class="cifra ahora-peso num" data-ahora-peso>${kg(peso)}</b></button><span class="unidad" data-ahora-unidad>${unidadAhora(peso)}</span><div class="papel-pasos">${mini('peso', -1)}${mini('peso', 1)}</div></div>
        <div class="papel-col"><button class="ahora-num" type="button" data-escribir-reps-a data-son="0" aria-label="Escribir las reps"><b class="cifra ahora-reps num" data-ahora-reps><i class="por" aria-hidden="true">×</i><span data-ahora-reps-v>${reps}</span></b></button><span class="unidad">${ej.unilateral ? 'por lado' : 'repeticiones'}</span><div class="papel-pasos">${mini('reps', -1)}${mini('reps', 1)}</div></div>
      </div>`;
  const dejaTxt = dejaLargo(p.rir);
  const buscabas = `Buscabas ${slot.repMin === slot.repMax ? slot.repMin : `de ${slot.repMin} a ${slot.repMax}`}`;
  // G146 · Debajo del papel, lo de la última vez (si la hay), para no tener que abrir la libreta.
  const uvS = p.otraVez?.series ?? [];
  const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : `${xs[0]}`);
  // G259 · Si cambiaste de peso entre series, cada una con el suyo: «con 60, 55, 50 y 50 kg, hiciste 4, 5, 8 y 6».
  const pesosUv = uvS.map((x) => x.peso), mismoPeso = pesosUv.every((w) => w === pesosUv[0]);
  const conPeso = uvS[0]?.peso ? `, con ${mismoPeso ? kg(uvS[0].peso) : lista(pesosUv.map((w) => kg(w)))} kg,` : '';
  const ultimaTxt = !arrimando && uvS.length ? `La última vez${conPeso} hiciste ${lista(uvS.map((x) => x.reps))}.` : '';
  // Las piedras de Arrimar, de la chica a la grande (levantamiento de la piedra, Turismo de Gran Canaria).
  const esc_ = (w) => 0.78 + 0.4 * Math.min(1, w / (trabajo || 1));
  const filaPiedras = arrimando ? `<div class="piedras" role="img" aria-label="Arrimar: piedra ${piedrasHechas.length + 1} de ${totalPiedras}, y luego ${kg(trabajo)} kg">
      ${piedrasHechas.map((c) => piedra(kg(c.peso), `× ${c.reps}`, 'hecha', esc_(c.peso))).join('')}
      ${ar.piedras.map((c, k) => piedra(kg(c.peso), `× ${c.reps}`, k === 0 ? 'ahora' : 'luego', esc_(c.peso))).join('')}
      <span class="piedras-flecha" aria-hidden="true">→</span>${piedra(kg(trabajo), `× ${repsTrabajo}`, 'trabajo', 1.18)}</div>` : '';
  const cabezaAviso = arrimando
    ? `<button class="aviso-serie ahora-solo" type="button" data-aviso aria-label="Arrimar: ${totalPiedras} piedras. Ver por qué"><span>Para ir entrando</span><b class="por-que">¿Por qué?</b></button>`
    : vasFuerte
      ? `<div class="senal-fuerte ahora-solo"><b class="titular">¡Vas fuerte!</b><span>Directo a la de trabajo.</span><button class="enlace" type="button" data-aviso>¿Por qué?</button></div>`
      : `<button class="aviso-serie ahora-solo" type="button" data-aviso aria-label="${esc(aviso.texto)}. Ver por qué"><span data-aviso-txt>${esc(aviso.corto)}</span><b class="por-que">¿Por qué?</b></button>`;
  // G178 · Debajo del nombre limpio, cómo lo haces: el material y la primera etiqueta. Se toca para cambiarlo.
  const tieneComo = G.opcionesDe(ej).length > 0 || G.hermanos(ej.id).length > 1;
  const comoLinea = () => { const c = comoHago(slot.ej, slot).split(', ')[0]; return `${G.varianteDe(ej)}${c ? `, ${c}` : ''}`; };   // G187: con el lado
  const nodo = el(`<section class="serie rd-fuerza${arrimando ? ' arrimando' : ''}" data-momento="${momento0}" aria-labelledby="titulo-serie">
    <div class="serie-cabeza">
      <button class="volver" type="button" data-volver>${icono('atras')}Hoy</button>
      <button class="cabeza-granos" type="button" data-granos ${n ? '' : 'disabled'} aria-label="${n} de ${total} series. Tocar para corregir una">${granos(n, total, -1, { ahora: !arrimando, clase: 'millo-tenue' })}</button>
    </div>
    ${parTxt ? `<p class="serie-par ahora-solo moliendo-tambien como-tambien">${esc(parTxt)}</p>` : ''}
    <h1 class="titular serie-titulo ahora-solo moliendo-tambien" id="titulo-serie">${arrimando ? 'Arrimar' : esc(nombreCorto(ej))}</h1>
    ${arrimando || !tieneComo ? `<p class="serie-material ahora-solo moliendo-tambien">${iconoMaterial(ej)}<span>${arrimando ? `${esc(nombreCorto(ej))}, ${esc(materialDe(ej).toLowerCase())}. Piedra ${piedrasHechas.length + 1} de ${totalPiedras}.` : `${esc(materialDe(ej))}. Serie ${Math.min(n + 1, total)} de ${total}.`}</span></p>`
      : `<button class="serie-material como-pildora ahora-solo moliendo-tambien" type="button" data-como data-son="0" aria-label="Cómo lo haces: ${esc(comoLinea())}. Cambiar">${iconoMaterial(ej)}<span data-como-txt>${esc(comoLinea())}</span><b>Cambiar</b></button>`}
    ${cabezaAviso}
    ${filaPiedras}
    <div class="ahora rd-papel ahora-solo moliendo-tambien" data-ahora>
      <span class="ahora-etiqueta">${arrimando ? 'Con calma' : 'Vas a por'}</span>
      ${ahoraNumeros}
      ${arrimando ? '<p class="papel-abajo">Suave: no cuenta como serie</p>' : `<p class="ahora-cambio" data-ahora-cambio hidden></p><button class="ahora-deja papel-abajo${fallo ? ' fallo' : ''}${djDescubrir()}" type="button" data-deja data-son="pop" aria-label="Reserva: ${esc(fallo ? 'al fallo' : dejaTxt)}. Cambiar">${djHtml(fallo ? 'Al fallo' : dejaTxt)}</button>`}
    </div>
    <div class="rd-zona ahora-solo">${ultimaTxt ? `<p class="zona-ultima">${esc(ultimaTxt)}</p>` : ''}${ej.unilateral && !arrimando ? `<p class="zona-ultima zona-lados">Un lado y luego el otro: el descanso, al acabar los dos. En tu semana cuenta una.</p>` : ''}${!arrimando && sePuedeArrimar ? `<button class="zona-pildora" type="button" data-arrimar>${icono('piedra')}Arrimar antes</button>` : ''}${sinDescanso}</div>
    <div class="moliendo moliendo-solo" aria-live="polite">
      <p class="moliendo-que"><b class="cifra num" data-mol-que>${peso == null ? rep : `${kg(peso)} × ${reps}`}</b><span data-mol-deja>${arrimando ? 'ligera' : fallo ? 'al fallo' : esc(deja(p.rir))}</span></p>
      <span class="moliendo-etiqueta">${arrimando ? `Arrimando, piedra ${piedrasHechas.length + 1} de ${totalPiedras}` : 'Moliendo'}</span>
      <div class="moliendo-muela" aria-hidden="true"><img src="iconos/disco-millo.svg" alt="" width="240" height="240" draggable="false"></div>
      <p class="titular moliendo-animo" data-animo>${esc(animoTxt)}</p>
      ${ajuste('pistaMoliendo') || arrimando ? '' : '<p class="moliendo-pista">Apaga el móvil si quieres: al volver, «Hecha».</p>'}
    </div>
    <div class="como-cabeza como-solo">
      <h2 class="titular">¿Cómo fue?</h2>
      <p class="ej-linea">${ejEnLinea(ej)}</p>
    </div>
    <div class="numeros rd-papel como-solo" data-numeros>
      <div class="contador">
        <button class="redondo" type="button" data-peso="-1" data-son="-1" aria-label="Restar el escalón">${icono('menos')}</button>
        <div class="valor"><button type="button" data-escribir-peso data-son="0" aria-label="Escribir el peso"><span class="cifra peso num" data-v-peso>${peso == null ? '—' : kg(peso)}</span></button><span class="unidad">${unidad}</span></div>
        <button class="redondo" type="button" data-peso="1" data-son="1" aria-label="Sumar el escalón">${icono('mas')}</button>
      </div>
      <div class="contador">
        <button class="redondo" type="button" data-reps="-1" data-son="-1" aria-label="Una rep menos">${icono('menos')}</button>
        <div class="valor"><button type="button" data-escribir-reps data-son="0" aria-label="Escribir las reps"><span class="cifra reps num" data-v-reps>${reps}</span></button><span class="unidad">${ej.unilateral ? 'por lado' : 'repeticiones'}</span></div>
        <button class="redondo" type="button" data-reps="1" data-son="1" aria-label="Una rep más">${icono('mas')}</button>
      </div>
      <p class="como-pista papel-abajo" data-como-pista>${esc(buscabas)}</p>
      <span class="papel-sobre">Lo que hiciste</span>
      <button class="enlace como-aun-no" type="button" data-aun-no>Aún no la hice</button>
    </div>
    ${conBajada ? `<div class="bajada como-solo" data-bajada ${bajadaAbierta ? '' : 'hidden'}><b>La bajada</b><p>Quita una cuarta parte y sigue sin descansar, hasta que no salga otra.</p><div data-bajadas></div><button class="enlace bajada-otra" type="button" data-otra-bajada>+ Otra bajada</button><p class="bajada-nota">Cuenta media serie más en tu semana.</p></div>
    <button class="enlace bajada-abrir como-solo" type="button" data-abrir-bajada ${bajadaAbierta ? 'hidden' : ''}>+ La bajada</button>` : ''}
    <div class="pie-fuerza como-solo">
      <div class="pie-chips fila-pregunta"><h3 class="titular" id="rir-t">¿Cuántas te quedaban?</h3></div>
      <div class="fila-accion rir-botones" role="group" aria-labelledby="rir-t">${G.BOTONES_RIR.map((v) => `<button type="button" data-rir="${v}" data-son="none" aria-pressed="false" aria-label="${v === 0 ? '0, al fallo' : v === 4 ? '4 o más, sobrado' : v}"><b>${v === 4 ? '4+' : v}</b>${v === 0 ? '<small>al fallo</small>' : v === 4 ? '<small>sobrado</small>' : ''}</button>`).join('')}</div>
    </div>
    <div class="pie-fuerza moliendo-solo">
      <div class="pie-chips">
        <button class="chip" type="button" data-libreta>La libreta</button>
        <button class="chip" type="button" data-aun-no-mol>Aún no</button>
        <button class="chip" type="button" data-molesta>Me molesta</button>
        ${arrimando ? '<button class="chip" type="button" data-saltar-piedras>Saltar las piedras</button>' : `<button class="chip" type="button" data-cambiar>${icono('cambiar')}Otra maña</button>`}
        <button class="chip" type="button" data-terminar>${icono('fin')}Terminar</button>
      </div>
      <div class="fila-accion">${PUNTOS}<button class="boton boton-hecha" type="button" data-hecha data-son="none">Hecha</button></div>
    </div>
    <div class="pie-fuerza ahora-solo">
      <div class="pie-chips"><button class="chip" type="button" data-libreta>La libreta</button>${arrimando ? `
        <button class="chip" type="button" data-saltar-piedras>Saltar las piedras</button>
        <button class="chip" type="button" data-cambiar>${icono('cambiar')}Otra maña</button>
        <button class="chip" type="button" data-molesta>Me molesta</button>
        <button class="chip" type="button" data-terminar>${icono('fin')}Terminar</button>` : `
        <button class="chip" type="button" data-una-mas>${icono('grano')}La ñapa</button>
        <button class="chip" type="button" data-cambiar>${icono('cambiar')}Otra maña</button>
        <button class="chip" type="button" data-nota>${icono('nota')}Nota</button>
        <button class="chip" type="button" data-lista>${icono('lista')}Ejercicios</button>
        <button class="chip" type="button" data-molesta>Me molesta</button>
        <button class="chip" type="button" data-terminar>${icono('fin')}Terminar</button>
        ${n > 0 ? '<button class="chip" type="button" data-deshacer>Borrar la última</button>' : ''}`}
      </div>
      <div class="fila-accion">${PUNTOS}${arrimando
        ? '<button class="boton boton-brega" type="button" data-a-piedra data-son="none">A la piedra</button>'
        : `<button class="boton boton-brega" type="button" data-brega data-son="none">¡A la brega!</button>`}</div>
    </div>
  </section>`);

  nodo.querySelectorAll('[data-opciones]').forEach((b) => { b.onclick = () => hojaOpciones(b.closest('.pie-fuerza')); });
  const vPeso = nodo.querySelector('[data-v-peso]');
  const vReps = nodo.querySelector('[data-v-reps]');
  const avTxt = nodo.querySelector('[data-aviso-txt]');
  const molQue = nodo.querySelector('[data-mol-que]');
  const bote = (x) => { if (!reduceMovimiento()) x.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'cubic-bezier(.22,1,.36,1)' }); };
  // «¡Fuerte marca!» (G78): si lo que vas a guardar supera tu mejor fuerza estimada en este ejercicio (R11).
  let marca = false;
  function mirarMarca() {
    vReps.classList.toggle('cambiado', reps !== repsMeta); vPeso.classList.toggle('cambiado', pesoMeta != null && peso !== pesoMeta);
    const ahora = peso != null && record > 0 && G.e1rm(peso, reps, rir ?? 0) > record + 0.01;
    // En «Ahora» y en Moliendo aún no has levantado nada: la marca se celebra al guardar, no antes (G106).
    if (nodo.dataset.momento !== 'como' || ahora === marca) return;
    marca = ahora;
    vReps.classList.toggle('marca', marca);
    const pista = nodo.querySelector('[data-como-pista]');
    pista.innerHTML = marca ? `${icono('marca')}¡Fuerte marca!` : esc(buscabas);
    pista.classList.toggle('marca', marca);
    if (marca && !reduceMovimiento()) pista.animate([{ transform: 'scale(.9)', opacity: 0 }, { transform: 'scale(1.04)', opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  }
  const ahoraPesoEl = nodo.querySelector('[data-ahora-peso]'), ahoraRepsV = nodo.querySelector('[data-ahora-reps-v]');
  const cambioEl = nodo.querySelector('[data-ahora-cambio]');
  // La regla del vistazo (G116): lo cambiado, en millo; lo que decía Gofio, tachado al lado. Sin frases.
  function pintarCambio() {
    encajar(ahoraPesoEl); encajar(molQue, { caja: nodo.querySelector('.moliendo') });
    const cp = pesoMeta != null && peso !== pesoMeta, cr = reps !== repsMeta;
    ahoraPesoEl?.classList.toggle('cambiado', cp); nodo.querySelector('[data-ahora-reps]')?.classList.toggle('cambiado', cr);
    if (molQue) molQue.textContent = peso == null ? rep : `${kg(peso)} × ${reps}`;
    if (!cambioEl) return;
    const txt = cp && cr ? `${kg(pesoMeta)} × ${repsMeta}` : cp ? `${kg(pesoMeta)} kg` : cr ? `× ${repsMeta}` : '';
    const antes = !cambioEl.hidden;
    cambioEl.innerHTML = txt ? `Gofio: <s>${esc(txt)}</s>` : ''; cambioEl.hidden = !txt;
    if (txt && !antes && !reduceMovimiento()) cambioEl.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
  const pintarPeso = () => {
    vPeso.textContent = peso == null ? '—' : kg(peso); bote(vPeso);
    if (ahoraPesoEl && peso != null) { ahoraPesoEl.textContent = kg(peso); bote(ahoraPesoEl); }
    const ua = nodo.querySelector('[data-ahora-unidad]'); if (ua && peso != null) ua.innerHTML = unidadAhora(peso);
    pintarCambio(); mirarMarca();
  };
  const pintarReps = () => {
    vReps.textContent = reps; bote(vReps);
    if (ahoraRepsV) { ahoraRepsV.textContent = reps; bote(ahoraRepsV); }
    pintarCambio(); mirarMarca();
  };
  // −/+ : un toque, un escalón (o una rep); mantenido, repite y, al rato, de cuatro en cuatro (G106).
  function pasoPeso(dir, veces = 1) {
    if (peso == null) peso = (PESO_DE_PARTIDA[lastre ? 'lastre' : ej.equipo] ?? 10) * (modoMancuernas(ej) === 'dos' ? 2 : 1);
    else for (let k = 0; k < veces; k++) peso = Math.max(0, G.siguienteEscalon(peso, escalon, dir));
    pintarPeso();
  }
  function pasoReps(dir, veces = 1) { reps = Math.max(0, Math.min(60, reps + dir * veces)); pintarReps(); }

  nodo.querySelector('[data-volver]').onclick = () => nav.volver();
  nodo.querySelectorAll('[data-peso]').forEach((b) => repetir(b, (v) => pasoPeso(Number(b.dataset.peso), v)));
  nodo.querySelectorAll('[data-a="peso"]').forEach((b) => repetir(b, (v) => pasoPeso(Number(b.dataset.dir), v)));
  nodo.querySelectorAll('[data-a="reps"]').forEach((b) => repetir(b, (v) => pasoReps(Number(b.dataset.dir), v)));
  async function escribirPeso() {
    const v = await pedirNumero({ titulo: lastre ? 'Lastre' : 'Peso', sub: lastre ? 'Kilos extra (0 sin lastre).' : ({ una: 'Kilos de la mancuerna.', dos: 'Kilos de las dos juntas.', cada: 'Kilos de cada mancuerna.' })[modoMancuernas(ej)] ?? 'Kilos en total.', valor: peso ?? '' });
    if (v != null) { peso = v; pintarPeso(); }
  }
  nodo.querySelector('[data-escribir-peso]').onclick = escribirPeso;
  nodo.querySelector('[data-escribir-peso-a]')?.addEventListener('click', escribirPeso);
  // G106 en «Ahora» y, desde G136, también en «¿Cómo fue?»: el número de las reps se toca para escribirlo.
  async function escribirReps() {
    const v = await pedirNumero({ titulo: 'Reps', valor: reps, unidad: 'reps', decimal: false });
    if (v != null) { reps = Math.max(0, Math.min(60, Math.round(v))); pintarReps(); }
  }
  nodo.querySelector('[data-escribir-reps-a]')?.addEventListener('click', escribirReps);
  nodo.querySelector('[data-escribir-reps]')?.addEventListener('click', escribirReps);
  nodo.querySelectorAll('[data-reps]').forEach((b) => repetir(b, (v) => pasoReps(Number(b.dataset.reps), v)));
  // R27 · La píldora de la reserva: deja lo de Gofio o al fallo, solo esta serie.
  const pildora = nodo.querySelector('[data-deja]');
  let base = null;   // G271: lo de Gofio sin el fallo (peso, repes y meta), de donde salen las tres formas
  pildora?.addEventListener('click', () => {
    if (!ajuste('reservaDescubierta')) { ponerAjuste('reservaDescubierta', true); nodo.querySelectorAll('.ahora-deja.descubre').forEach((x) => x.classList.remove('descubre')); }
    const nota = G.falloBienVisto(slot.ej) ? 'Donde mejor va: la última, en máquina o aislamiento.' : 'En libres pesados, mejor con alguien que te ayude.';
    // G263 · Lo que cambia de verdad: con el mismo peso, las reps de reserva también. G271 · O esas repes, en kilos: más peso y
    // las repes que tocaban (o las que salgan, dentro de tu rango). Las dos valen igual: llegar al fallo es lo que cuenta.
    const ex = extraFallo(p.rir);
    const menos = (x) => (x != null ? Math.max(1, x - ex) : x);
    if (!base) base = !fallo ? { peso, reps, repsMeta } : falloPeso ? { peso: pesoMeta, reps: repsMeta, repsMeta } : { peso, reps: menos(reps), repsMeta: menos(repsMeta) };
    const b0 = base;
    const masPeso = b0.peso && b0.reps != null ? G.falloConMasPeso({ peso: b0.peso, reps: b0.reps, reserva: ex, repMin: slot.repMin, escalon }) : null;
    const queFallo = () => (b0.peso ? `Con ${kg(b0.peso)} kg, unas ${b0.reps + ex} en vez de ${b0.reps}` : 'Hasta que no salga ni un fisco más');
    const quePeso = () => `Con ${kg(masPeso.peso)} kg, unas ${masPeso.reps}${masPeso.reps === b0.reps ? ', las que tocaban' : masPeso.bajoRango ? ': bajo tu rango, vale igual' : ''}`;
    const modo = !fallo ? 0 : falloPeso ? 2 : 1;
    const { nodo: h, cerrar } = hoja(`<h2>¿Hasta dónde?</h2><p class="sub">Solo esta serie.</p>
      <ul class="opciones elegir">
        <li><button type="button" data-f="0" aria-pressed="${modo === 0}"><span class="que"><b>${esc(dejaTxt)}</b><span>Lo que dice Gofio</span></span></button></li>
        <li><button type="button" data-f="1" aria-pressed="${modo === 1}"><span class="que"><b>Al fallo, más repes</b><span>${esc(queFallo())}</span></span></button></li>
        ${masPeso ? `<li><button type="button" data-f="2" aria-pressed="${modo === 2}"><span class="que"><b>Al fallo, más peso</b><span>${esc(quePeso())}</span></span></button></li>` : ''}
      </ul><p class="sub nota-hoja">Las dos formas de ir al fallo valen igual: más repes o más peso, lo que cuenta es llegar. Al fallo no hace falta para crecer, ni resta. ${nota}</p>`);
    escalonar(h.querySelectorAll('.opciones li'), { desde: 100, retraso: 40 });
    h.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => {
      const f = Number(b.dataset.f);
      fallo = f > 0; falloPeso = f === 2;
      // G263 · G271: siempre desde lo de Gofio (sin el fallo), para que ir y volver entre las tres no acumule.
      if (f === 2) { peso = masPeso.peso; reps = masPeso.reps; repsMeta = b0.repsMeta; }
      else { peso = b0.peso; reps = b0.reps != null ? b0.reps + (f === 1 ? ex : 0) : reps; repsMeta = b0.repsMeta != null ? b0.repsMeta + (f === 1 ? ex : 0) : repsMeta; }
      pintarPeso(); pintarReps();
      pildora.innerHTML = djHtml(fallo ? 'Al fallo' : dejaTxt); pildora.classList.toggle('fallo', fallo);
      pildora.setAttribute('aria-label', `Reserva: ${fallo ? 'al fallo' : dejaTxt}. Cambiar`);
      const md = nodo.querySelector('[data-mol-deja]'); if (md) md.textContent = fallo ? 'al fallo' : deja(p.rir);
      vibrar(); cerrar(); setTimeout(() => pop(pildora, 1.12), 180);
    }));
  });
  let guardando = false;
  // G105 · Tocar la reserva la elige y guarda la serie (dos toques por serie: «Hecha» y la reserva).
  nodo.querySelectorAll('[data-rir]').forEach((b) => b.addEventListener('click', async () => {
    if (guardando) return;
    rir = Number(b.dataset.rir);
    nodo.querySelectorAll('[data-rir]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (!reduceMovimiento()) b.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    mirarMarca();
    await guardar();
  }));

  // ── Los tiempos de la serie (G115): Ahora → «¡A la brega!» → Moliendo → «Hecha» → «¿Cómo fue?» ──
  const ahoraPeso = nodo.querySelector('[data-ahora-peso]'), ahoraReps = nodo.querySelector('[data-ahora-reps]');
  const muelaMol = nodo.querySelector('.moliendo-muela');
  let giro = null;
  function girarMuela(si) {
    giro?.cancel(); giro = null;
    if (si && !reduceMovimiento()) giro = muelaMol.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 14000, iterations: Infinity });
  }
  async function entrarMolienda() {
    if (arrimando) {   // G124 · Arrimando: se recuerda la piedra (por si iOS recarga), sin aviso «¿Hecha?»
      s.moliendo = { i, n, peso, reps, piedra: true, trabajo, repsTrabajo, desde: s.moliendo?.desde ?? Date.now() };
      await guardarSesion(s); return;
    }
    s.moliendo = { i, n, peso, reps, fallo, falloPeso, desde: s.moliendo?.desde ?? Date.now() };
    delete s.prep;
    await guardarSesion(s);
    molienda({ hasta: Date.now() + 180000, titulo: '¿Hecha? Apunta cómo fue.', cuerpo: `${ej.nombre}, serie ${n + 1}: ${peso == null ? rep : `${kg(peso)} × ${reps}`}` });
  }
  async function salirMolienda() {
    if (!arrimando) molienda(null);
    if (s.moliendo) { delete s.moliendo; await guardarSesion(s); }
  }
  function aMomento(m) {
    const desdeP = ahoraPeso?.getBoundingClientRect(), desdeR = ahoraReps?.getBoundingClientRect();
    const de = nodo.dataset.momento;
    nodo.dataset.momento = m;
    nodo.scrollTop = 0;
    girarMuela(m === 'moliendo');
    if (m === 'moliendo') entrarMolienda(); else if (de === 'moliendo') salirMolienda();
    if (reduceMovimiento()) return;
    const curva = 'cubic-bezier(.22,1,.36,1)';
    nodo.querySelector('[data-rir="0"]')?.classList.toggle('sugerida', m === 'como' && fallo);
    const aparece = (els, desde, y = 10) => els.filter(Boolean).forEach((x, k) => x.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: 360, delay: desde + k * 40, easing: curva, fill: 'backwards' }));
    if (m === 'como') {
      const flip = (desde, hacia) => {
        if (!desde || !hacia || !desde.height) return;
        const r = hacia.getBoundingClientRect();
        const dx = desde.left + desde.width / 2 - (r.left + r.width / 2), dy = desde.top + desde.height / 2 - (r.top + r.height / 2);
        hacia.animate([{ transform: `translate(${dx}px,${dy}px) scale(${desde.height / r.height})` }, { transform: 'none' }], { duration: 480, easing: curva });
      };
      if (de === 'ahora') { flip(desdeP, vPeso); flip(desdeR, vReps); } else aparece([vPeso, vReps], 60, 18);
      aparece([...nodo.querySelectorAll('.como-cabeza > *')], 0, -10);
      // G146 · El papel se queda quieto (es el mismo): solo cambia su fila de arriba y lo de abajo. Las cinco respuestas
      // entran una a una, con un rebote corto.
      aparece([...nodo.querySelectorAll('.papel-sobre, .como-aun-no')], 80, 0);
      aparece([nodo.querySelector('.fila-pregunta h3')], 160, 10);
      nodo.querySelectorAll('.rir-botones button').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(14px) scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 220 + k * 45, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
      latido(nodo.querySelector('.numeros.rd-papel'));
    } else if (m === 'moliendo') {
      aparece([nodo.querySelector('.ahora-etiqueta')], 0, -6);
      latido(nodo.querySelector('.ahora.rd-papel'));
      muelaMol.animate([{ opacity: 0, transform: 'scale(.6) rotate(-90deg)' }, { opacity: 1, transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.34,1.3,.64,1)', fill: 'backwards' });
      aparece([nodo.querySelector('.moliendo-animo'), nodo.querySelector('.moliendo-pista'), nodo.querySelector('.pie-fuerza.moliendo-solo .rd-puntos'), nodo.querySelector('[data-hecha]')], 260, 14);
    } else {
      // Vuelves a «Ahora» (aún no la hiciste): el papel sigue donde estaba; entra lo de alrededor.
      aparece([nodo.querySelector('.aviso-serie > span'), nodo.querySelector('.senal-fuerte')], 0, -6);
      escalonar(nodo.querySelectorAll('.piedras, .rd-zona > *, .pie-fuerza.ahora-solo .rd-puntos, .pie-fuerza.ahora-solo .boton'), { desde: 60, retraso: 45 });
      latido(nodo.querySelector('.ahora.rd-papel'));
    }
  }
  // G146 · El papel no se mueve de sitio, pero «respira» un instante al cambiar de momento: se nota que es el mismo.
  function latido(x) { if (x && !reduceMovimiento()) x.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.012)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }); }
  // «¡A la brega!» (G115): la cortinilla de la serie y, detrás, Moliendo.
  nodo.querySelector('[data-brega]')?.addEventListener('click', async (e) => {
    const b = e.currentTarget; if (b.dataset.va) return; b.dataset.va = '1';
    S.suena('tambor'); vibrarTambor();
    await aLaBrega({ hechas: n, total: slot.series, alCambiar: () => { aMomento('moliendo'); S.suena('moliendo', 0.1); } });
    delete b.dataset.va;
  });
  // «Hecha» → «¿Cómo fue?». La primera vez se aprende y la pista de Moliendo ya no vuelve.
  nodo.querySelector('[data-hecha]').onclick = () => {
    if (arrimando) { piedraHecha(); return; }
    S.suena('hecha'); vibrarTambor();
    if (!ajuste('pistaMoliendo')) { ponerAjuste('pistaMoliendo', true); nodo.querySelector('.moliendo-pista')?.remove(); }
    aMomento('como');
  };
  nodo.querySelector('[data-aun-no-mol]').onclick = () => { S.toque(-1); aMomento('ahora'); };
  // «‹ Aún no la he hecho»: si venías de Moliendo, a Moliendo; si no, a «Ahora».
  nodo.querySelector('[data-aun-no]').onclick = () => { S.toque(-1); aMomento(s.moliendo ? 'moliendo' : 'ahora'); };
  // Un aviso «¿Hecha?» tocado con la app ya abierta en Moliendo: a «¿Cómo fue?».
  const alAviso = (e) => {
    if (e.detail !== 'como' || !nodo.isConnected) return;
    if (nodo.dataset.momento === 'moliendo') aMomento('como');
    if (nodo.dataset.momento === 'como') { e.preventDefault(); window.gofioIr = null; }
  };
  window.addEventListener('gofio:ir', alAviso);

  // G124 · «A la piedra»: Arrimando, como Moliendo pero sin cortinilla (esas son para «A moler» y «¡A la brega!»).
  nodo.querySelector('[data-a-piedra]')?.addEventListener('click', () => {
    S.toque('piedra'); vibrar(); aMomento('moliendo'); S.suena('moliendo', 0.08);
  });
  // R28 · Una piedra hecha: se guarda en la sesión (no cuenta) y el molinero recalcula las que quedan.
  async function piedraHecha() {
    if (guardando) return; guardando = true;
    s.calentamientos = [...(s.calentamientos ?? []), { i, peso, reps, ts: Date.now() }];
    delete s.moliendo;
    await guardarSesion(s);
    S.suena('piedra', 0, Math.min(1, (peso ?? 0) / (trabajo || 1))); vibrar();
    const ahoraP = nodo.querySelector('.piedra.pd-ahora');
    if (ahoraP && !reduceMovimiento()) {
      ahoraP.classList.replace('pd-ahora', 'pd-hecha');
      await ahoraP.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-14px) scale(1.12)', offset: 0.45 }, { transform: 'translateY(0) scale(1)' }], { duration: 300, easing: 'cubic-bezier(.34,1.56,.64,1)' }).finished;
    } else await espera(120);
    nav.reemplazar('serie', { sesionId: s.id, i, arr: true, anima: true, pesoTrabajo: trabajo }, { sinAnimacion: true });
  }
  nodo.querySelectorAll('[data-saltar-piedras]').forEach((b) => b.addEventListener('click', async () => {
    s.arrimarSaltado = [...new Set([...(s.arrimarSaltado ?? []), i])];
    delete s.moliendo;
    await guardarSesion(s); S.toque('aire');
    nav.reemplazar('serie', { sesionId: s.id, i, arr: false, anima: true, pesoTrabajo: trabajo }, { sinAnimacion: true });
  }));
  nodo.querySelector('[data-arrimar]')?.addEventListener('click', async () => {
    let w = trabajo;
    // Sin peso conocido (primera vez), las piedras salen del que vayas a mover en las de trabajo (G108).
    if (w == null) {
      const v = await pedirNumero({ titulo: '¿Con cuánto vas?', sub: 'El peso de las series de trabajo.', valor: '' });
      if (v == null) return;
      w = v;
      if (!G.arrimar({ trabajo: w, escalon, tipo: ej.tipo, repsObjetivo: repsTrabajo, lastre }).piedras.length) { avisar('Con ese peso no hace falta arrimar.'); return; }
    }
    s.arrimarSaltado = (s.arrimarSaltado ?? []).filter((x) => x !== i);
    await guardarSesion(s);
    S.toque('aire'); nav.reemplazar('serie', { sesionId: s.id, i, arr: true, anima: true, pesoTrabajo: w }, { sinAnimacion: true });
  });
  // «La ñapa» (G115): una serie más, de regalo, para este ejercicio y solo hoy.
  nodo.querySelector('[data-una-mas]')?.addEventListener('click', async () => {
    slot.series += 1; slot.extra = (slot.extra ?? 0) + 1;
    await guardarSesion(s);
    const cab = nodo.querySelector('.serie-cabeza .granos');
    if (cab) cab.outerHTML = granos(n, slot.series, -1, { ahora: true, clase: 'millo-tenue' });
    [...nodo.querySelectorAll('.serie-cabeza .grano')].at(-1)?.classList.add('cae');
    S.suena('punado'); vibrar(); avisoTope();
  });
  function avisoTope() {
    const v = G.volumen(s.plan);
    const m = Object.entries(ej.musculos).find(([, f]) => f === 1)?.[0];
    if (m && v[m] > G.TOPE_SESION) avisar(`${musculoCorto(m).replace(/^./, (c) => c.toUpperCase())}: ya van ${String(v[m]).replace('.', ',')} hoy.`);
  }
  // El porqué y el historial, en la libreta (G115-G116).
  // G186 · La libreta, siempre a mano: el primer chip del pie en la serie, moliendo y en el descanso.
  nodo.querySelectorAll('[data-aviso], [data-libreta]').forEach((b) => b.addEventListener('click', () => abrirLibreta({
    // A mitad del ejercicio el porqué es el de hoy (R29): lo que acabas de hacer, no lo que decía el plan al empezar
    // (antes seguía diciendo «Primera vez» con la primera serie ya apuntada).
    ejId: slot.ej, porque: prep?.arrimada && !arrimando
      ? [`<b>Fue arrimar.</b> Hiciste ${kg(prep.arrimada.peso)} × ${prep.arrimada.reps} y te sobraban ${prep.arrimada.sobraban >= 10 ? '10 o más' : prep.arrimada.sobraban ?? '4 o más'}: no cuenta como serie. ${prep.peso > prep.arrimada.peso
        ? `${kg(prep.peso)} kg es lo que tu fuerza de ahora dice para ${prep.reps} repes, sin subir más de una cuarta parte de golpe. Si se queda corto, súbelo con +.`
        : 'Gofio no sube el peso por su cuenta: no pasa de un 10 % sobre tu mejor fuerza reciente. Súbelo tú con +.'}`]
      : n > 0 && ultimaHoy && (prep ?? r29) && !slot.diaMalo && !arrimando
      ? [porqueSenal(prep ?? r29, ultimaHoy)[0]]
      : porqueSerie({ p, slot, arrimando, vasFuerte, piedrasHechas, trabajo, ar }),
  })));

  // v1.1 · Las bajadas de esta serie (descendente): cada una, una cuarta parte menos que la anterior; las reps las pones tú.
  const bajadas = [];
  const cajaB = nodo.querySelector('[data-bajadas]');
  const pintaBajadas = () => {
    if (!cajaB) return;
    cajaB.innerHTML = bajadas.map((b, k) => `<div class="bajada-fila" data-k="${k}"><span class="bajada-peso"><b class="cifra num">${kg(b.peso)}</b><small>${lastre ? 'kg de lastre' : 'kg'}</small></span><span class="a-paso"><button type="button" data-br="-1" data-son="-1" aria-label="Una rep menos">${icono('menos')}</button><b class="cifra num">${b.reps}</b><button type="button" data-br="1" data-son="1" aria-label="Una rep más">${icono('mas')}</button></span>${k ? `<button class="enlace bajada-quitar" type="button" data-bq aria-label="Quitar esta bajada">×</button>` : ''}</div>`).join('');
    cajaB.querySelectorAll('.bajada-fila').forEach((f) => {
      const b = bajadas[Number(f.dataset.k)];
      f.querySelectorAll('[data-br]').forEach((x) => { x.onclick = () => { b.reps = Math.max(1, Math.min(40, b.reps + Number(x.dataset.br))); vibrar(); pintaBajadas(); }; });
      f.querySelector('[data-bq]')?.addEventListener('click', () => { bajadas.splice(Number(f.dataset.k), 1); vibrar(); pintaBajadas(); });
    });
  };
  const otraBajada = () => {
    const de = bajadas.at(-1)?.peso ?? peso;
    if (!(de > 0)) { avisar('Primero el peso de la serie.'); return false; }
    const w = G.pesoBajada(de, escalon);
    if (!(w > 0) || w >= de) { avisar('No se puede bajar más con este material.'); return false; }
    bajadas.push({ peso: w, reps: Math.max(1, Math.round((bajadas.at(-1)?.reps ?? reps) * 0.7)) });
    pintaBajadas(); return true;
  };
  nodo.querySelector('[data-abrir-bajada]')?.addEventListener('click', (e) => {
    if (!otraBajada()) return;
    e.currentTarget.hidden = true; const c = nodo.querySelector('[data-bajada]'); c.hidden = false; vibrar();
    if (!reduceMovimiento()) c.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
  });
  nodo.querySelector('[data-otra-bajada]')?.addEventListener('click', () => { if (otraBajada()) vibrar(); });
  if (nodo.querySelector('[data-bajada]') && !nodo.querySelector('[data-bajada]').hidden && peso > 0) otraBajada();

  async function guardar() {
    if (guardando) return;
    let sobraban = null;   // «¿Cuántas más?», si la serie fue sobrada
    if (peso == null) { await escribirPeso(); if (peso == null) { nodo.querySelectorAll('[data-rir]').forEach((x) => x.setAttribute('aria-pressed', 'false')); return; } }
    // R29 v1.8 (G174) · Sobrada: «4 o más» y con mucho margen. Tú decides si cuenta o si fue arrimar (no en descarga,
    // vuelta o día malo, donde el margen es a propósito).
    if (!p.descarga && !['larga', 'media'].includes(p.vuelta) && !slot.diaMalo
      && G.serieSobrada({ reps, rir }, { repsObjetivo: repsConMargen(), repMin: slot.repMin, repMax: slot.repMax, tipo: ej.tipo })) {
      const que = await new Promise((ok) => {
        // v1.9 (G183) · «4 o más» no decía cuánto sobraba: aquí se pregunta, y la siguiente sale de ese número.
        const { nodo: h, cerrar } = hoja(`<h2>Ibas sobrado</h2><p class="sub">${kg(peso)} kg × ${reps} y te quedaban muchas. ¿Cuántas más?</p>
          <div class="fila-chips como-chips cuantas-mas">${[4, 5, 6, 8, 10].map((v) => `<button class="chip" type="button" data-mas="${v}" aria-pressed="${v === 4}" data-son="pop">${v === 10 ? '10 o más' : v}</button>`).join('')}</div>
          <p class="sub nota-hoja">Si fue arrimar, no cuenta como serie y la repites con más peso.</p>
          <div class="botones"><button class="boton" type="button" data-v="cuenta" data-son="barrido">Cuenta como serie</button><button class="boton plano grande" type="button" data-v="arrimar">Fue arrimar</button></div>`,
        { alCerrar: (v) => ok(v ?? null) });
        sobraban = 4;
        h.querySelectorAll('[data-mas]').forEach((b) => { b.onclick = () => { sobraban = Number(b.dataset.mas); h.querySelectorAll('[data-mas]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); vibrar(); }; });
        h.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => cerrar(b.dataset.v); });
      });
      if (!que) { nodo.querySelectorAll('[data-rir]').forEach((x) => x.setAttribute('aria-pressed', 'false')); return; }
      if (que === 'arrimar') {
        guardando = true; vibrar(); S.suena('piedra', 0, 1);
        molienda(null); delete s.moliendo;
        s.calentamientos = [...(s.calentamientos ?? []), { i, peso, reps, ts: Date.now(), sobrada: true }];
        const r = G.siguienteSerie({ hecha: { peso, reps, rir, sobraban }, repsObjetivo: repsConMargen(), repMin: slot.repMin, repMax: slot.repMax, tipo: ej.tipo, escalon, mejorReciente: mejorReciente(slot.ej, undefined, comoHago(slot.ej, slot)), cuerpo: cuerpoDe(slot.ej), anteriores: seriesDelHueco(s, i) });
        s.prep = conFallo({ i, n, peso: r.peso, reps: r.reps, fallo: falloDe(s, i, n), senal: r.senal, gofio: { peso: r.peso, reps: r.reps }, arrimada: { peso, reps, sobraban } }, slot.ej);
        await guardarSesion(s);
        nav.reemplazar('serie', { sesionId: s.id, i, arr: false, anima: true }, { sinAnimacion: true });
        return;
      }
    }
    guardando = true;
    vibrar();
    S.suena('guardar');
    if (marca) S.suena('marca', 0.45);
    const fueMarca = marca;
    if (fueMarca) await espera(520);
    // Storyboard «guardar serie»: los números se hacen grano, el grano vuela a su hueco y cae con un destello.
    const vuelo = hacerseGrano(nodo.querySelector('[data-numeros]'), nodo.querySelectorAll('.serie-cabeza .grano')[n]);
    molienda(null); delete s.moliendo;
    await guardarSerie(s, i, { peso, reps, rir, sobraban, fallo, bajadas: nodo.querySelector('[data-bajada]')?.hidden === false ? bajadas : null });   // G263: si ibas al fallo a propósito
    // R29 · La siguiente del mismo ejercicio, ya preparada con la que acabas de hacer (se cambia en el descanso).
    if (n + 1 < slot.series) {
      const objetivo = p.reps[Math.min(n + 1, p.reps.length - 1)] ?? slot.repMin;
      const r = G.siguienteSerie({ hecha: { peso, reps, rir, sobraban }, repsObjetivo: objetivo, repMin: slot.repMin, repMax: slot.repMax, tipo: ej.tipo, escalon, mejorReciente: mejorReciente(slot.ej, undefined, comoHago(slot.ej, slot)), cuerpo: cuerpoDe(slot.ej), anteriores: seriesDelHueco(s, i).slice(0, -1) });
      s.prep = conFallo({ i, n: n + 1, peso: r.peso, reps: r.reps, fallo: falloDe(s, i, n + 1), senal: r.senal, gofio: { peso: r.peso, reps: r.reps } }, slot.ej);
    } else delete s.prep;
    await vuelo;
    // v1.1 (tablero 50) · Superserie: del primero al segundo sin descanso; tras el segundo, el descanso y vuelta al primero.
    const j = G.parDe(s.plan, i);
    const pendJ = j >= 0 && seriesDelHueco(s, j).length < s.plan[j].series;
    if (j === i + 1 && pendJ) {
      await guardarSesion(s);
      nav.reemplazar('serie', { sesionId: s.id, i: j, anima: true }, { duracion: 240 });
      return;
    }
    let sig = seriesDelHueco(s, i).length < slot.series ? i : siguienteTras(s, i);
    if (j === i - 1 && pendJ) sig = j;
    // Tablero 51 · En la molienda libre no se acaba sola: vuelves a la lista para añadir lo siguiente o terminar.
    if (sig === -1 && s.libre) { delete s.prep; await guardarSesion(s); nav.reemplazar('libre', { sesionId: s.id }, { duracion: 380 }); return; }
    if (sig === -1) {
      await terminarSesion(s); mantenerEncendida(false);
      nav.reemplazar('hecho', { sesionId: s.id }, { duracion: 380 });
      return;
    }
    const tDesc = j >= 0 ? Math.max(descansoDe(slot.ej, slot), descansoDe(s.plan[j].ej, s.plan[j])) : descansoDe(slot.ej, slot);
    s.descanso = { hasta: Date.now() + tDesc * 1000, total: tDesc, siguiente: sig, desde: i, marca: fueMarca, ...(j >= 0 ? { par: true } : {}) };
    await guardarSesion(s);
    nav.reemplazar('descanso', { sesionId: s.id, entrada: true }, { duracion: 240 });
  }

  nodo.querySelector('[data-deshacer]')?.addEventListener('click', async () => {
    const ok = await confirmarHoja({ titulo: '¿Borrar la última?', texto: `${kg(ultimaHueco.peso)} kg × ${ultimaHueco.reps}, te quedaban ${ultimaHueco.rir === 4 ? '4 o más' : ultimaHueco.rir}.`, si: 'Borrar', no: 'Dejarla' });
    if (ok) { await borrarSerie(ultimaHueco); delete s.prep; await guardarSesion(s); nav.refrescar(); }
  });
  const _nota = nodo.querySelector('[data-nota]'); if (_nota) _nota.onclick = () => {
    const nota = estado.notas[slot.ej]?.texto;
    const { nodo: h, cerrar } = hoja(`<h2>Nota</h2><p class="sub">${esc(ej.nombre)}: asiento, agarre, máquina…</p>
      <textarea aria-label="Nota" maxlength="400" enterkeyhint="done">${esc(nota ?? '')}</textarea><div class="botones"><button class="boton" type="button">Guardar</button></div>`);
    h.querySelector('.boton').onclick = async () => { await ponerNota(slot.ej, h.querySelector('textarea').value); cerrar(); };
  };
  // «Otra maña» (R22). En «Ahora» se repinta; en Moliendo, la serie que estabas moliendo era del otro: vuelta a «Ahora».
  const alCambiar = async () => {
    if (nodo.dataset.momento === 'moliendo') { molienda(null); delete s.moliendo; await guardarSesion(s); }
    nav.reemplazar('serie', { sesionId: s.id, i, anima: true }, { sinAnimacion: true });
  };
  nodo.querySelectorAll('[data-cambiar]').forEach((b) => { b.onclick = () => otraMana(s, i, alCambiar); });
  // G188 · «Me molesta»: dónde, y cambiar por uno que no lo cargue, bajar el peso (en «Ahora») o dejarlo por hoy.
  nodo.querySelectorAll('[data-molesta]').forEach((b) => { b.onclick = () => hojaMolesta({
    ejId: slot.ej,
    alCambiar: async (id) => { await cambiarEnMolienda(s, i, id, alCambiar); S.toque('barrido'); setTimeout(alCambiar, 200); },
    alBajar: nodo.dataset.momento === 'ahora' && peso != null ? () => nodo.querySelector('[data-a="peso"][data-dir="-1"]')?.click() : null,
    alDejar: async () => {
      if (nodo.dataset.momento === 'moliendo') { molienda(null); delete s.moliendo; }
      hastaAqui(s, i);
      const sig = siguienteHueco(s, i);
      await guardarSesion(s);
      if (sig === -1) { await dejarloSinPreguntar(s, nav); return; }
      nav.reemplazar('serie', { sesionId: s.id, i: sig, anima: true }, { sinAnimacion: true });
    },
  }); });
  // G184 · Con lastre la cuenta necesita tu peso: si no lo hay (ni apuntado ni en el perfil), se pide; como mucho, una vez al día.
  if (ej.lastre && !arrimando && !hechas.length && !pesoCuerpo() && ajuste('cuerpoPreguntado') !== s.fecha) setTimeout(() => { if (nodo.isConnected && !document.querySelector('.hoja')) hojaCuerpo({ fecha: s.fecha, alGuardar: alCambiar }); }, 700);
  nodo.querySelector('[data-como]')?.addEventListener('click', () => hojaComo(slot.ej, {
    hueco: slot,
    alCambiar: () => { const t = nodo.querySelector('[data-como-txt]'); if (t) t.textContent = comoLinea(); nodo.querySelector('[data-como]').setAttribute('aria-label', `Cómo lo haces: ${comoLinea()}. Cambiar`); },
    // G183 · Con otro agarre el peso de partida es otro (la última vez que lo hiciste así): al cerrar, la serie se vuelve a preparar.
    alCerrar: (cambio) => { if (cambio && !hechas.length && nodo.dataset.momento !== 'moliendo') setTimeout(alCambiar, 150); },
    alMaterial: async (id) => { await cambiaEj(s, i, id); S.toque('barrido'); setTimeout(alCambiar, 200); },
  }));
  // G124 · «La molienda de hoy»: el orden, «Luego», «Quitar por hoy», ir a otro ejercicio y añadir (la tolva).
  const _lista = nodo.querySelector('[data-lista]'); if (_lista) _lista.onclick = () => hojaMolienda(s, {
    actual: i,
    alElegir: (k) => { if (k !== i) nav.reemplazar('serie', { sesionId: s.id, i: k, anima: true }, { sinAnimacion: true }); },
    alQuitado: async (k, cerrar) => {
      if (k !== i) return;
      const sig = siguienteHueco(s, i);
      cerrar();
      if (sig === -1) { await dejarloSinPreguntar(s, nav); return; }
      setTimeout(() => nav.reemplazar('serie', { sesionId: s.id, i: sig, anima: true }, { sinAnimacion: true }), 220);
    },
    alCambiar: (k) => otraMana(s, k, () => nav.reemplazar('serie', { sesionId: s.id, i: k, anima: true }, { sinAnimacion: true })),
    alTolva: () => aLaTolva(s, nav),
  });
  // G124 · Los granos de arriba se tocan: abren la serie más cercana al dedo para corregirla o borrarla.
  nodo.querySelector('[data-granos]')?.addEventListener('click', (e) => {
    const g = granoTocado(e.currentTarget, e.clientX); if (g < 0) return;
    S.toque('pop'); hojaSerie(s, i, g, { alCambiar: () => nav.refrescar() });
  });
  nodo.querySelectorAll('[data-terminar]').forEach((b) => { b.onclick = () => dejarlo(s, nav); });

  return {
    nodo, pestana: null, cinta: false,
    alEntrar() {
      mantenerEncendida(true);
      requestAnimationFrame(() => {
        ajustarTitulo(nodo.querySelector('.serie-titulo'), { max: window.innerHeight < 700 ? 40 : 64, min: 30, lineas: 1, alto: 0.95 });
        encajar(nodo.querySelector('[data-ahora-peso]')); encajar(molQue, { caja: nodo.querySelector('.moliendo') });
        vigilarChips(nodo);
      });
      if (momento0 === 'moliendo') { girarMuela(true); entrarMolienda(); }
      if (anima && !reduceMovimiento()) {
        // G146 · Un ejercicio nuevo: el título entra desde la izquierda, el papel sube entero (con su fila de arriba) y
        // luego llegan lo de debajo y el pie. Las cifras dan un bote al posarse.
        const curva = 'cubic-bezier(.22,1,.36,1)';
        nodo.querySelectorAll('.serie-titulo, .serie-material').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateX(-18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: k * 60, easing: curva, fill: 'backwards' }));
        nodo.querySelectorAll('.aviso-serie, .senal-fuerte, .ahora.rd-papel').forEach((x) => x.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 90, easing: curva, fill: 'backwards' }));
        nodo.querySelectorAll('.ahora .papel-col .cifra').forEach((x, k) => x.animate([{ transform: 'scale(.82)' }, { transform: 'scale(1.06)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 460, delay: 240 + k * 70, easing: curva, fill: 'backwards' }));
        escalonar(nodo.querySelectorAll('.piedras, .rd-zona > *, .pie-fuerza.ahora-solo .rd-puntos, .pie-fuerza.ahora-solo .boton'), { desde: 300, retraso: 55 });
      }
      if (vasFuerte && !reduceMovimiento()) {
        const sf = nodo.querySelector('.senal-fuerte b');
        sf?.animate([{ transform: 'scale(1.4)', opacity: 0 }, { transform: 'scale(.96)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
        S.suena('marca');
      }
    },
    alSalir() { girarMuela(false); window.removeEventListener('gofio:ir', alAviso); vigilarChips(nodo, false); },
  };
}

/** −/+ que se mantienen: repiten y, al rato, de cuatro en cuatro (G106: «para el que lo ve claro»). */
function repetir(b, paso) {
  let t = null, k = 0;
  const parar = () => { clearTimeout(t); clearInterval(t); t = null; };
  b.addEventListener('pointerdown', () => {
    parar(); k = 0;
    t = setTimeout(() => { b.dataset.repetido = '1'; t = setInterval(() => { k++; paso(k > 8 ? 4 : 1); S.toque(Number(b.dataset.dir ?? b.dataset.peso ?? b.dataset.reps) > 0 ? 1 : -1); }, 110); }, 420);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => b.addEventListener(ev, parar));
  b.addEventListener('click', (e) => {
    if (b.dataset.repetido) { delete b.dataset.repetido; e.stopImmediatePropagation(); return; }
    paso(1); vibrar();
  });
}

/** Hoja de sí/no con la voz de Gofio (los dos botones grandes del lienzo). */
/** «Otra maña» (R22) para el hueco k: lo del mismo patrón primero, luego lo que comparte músculo. */
export function otraMana(s, k, alCambiar) {
  const slot = s.plan[k];
  const actual = G.ejercicio(slot.ej);
  const sust = G.sustitutos(slot.original ?? slot.ej).filter((x) => x.id !== slot.ej);
  // G187 · Una fila por movimiento. Primero, el mismo movimiento con otro material o lado; luego, el mismo patrón; luego, el músculo.
  const mismoMov = G.hermanos(slot.ej).filter((x) => x.id !== slot.ej);
  const enMismo = new Set(mismoMov.map((x) => x.id));
  const patron = G.movimientos(sust.filter((x) => x.mismoPatron && !enMismo.has(x.id)).map((x) => G.ejercicio(x.id)));
  const musculo = G.movimientos(sust.filter((x) => !x.mismoPatron).map((x) => G.ejercicio(x.id)));
  const grupo = (titulo, attr) => `<h3 class="hoja-grupo">${titulo}</h3><ul data-${attr}></ul>`;
  const { nodo: h, cerrar } = hoja(`<h2>Otra maña</h2><p class="sub">¿Máquina ocupada? Mismo trabajo.</p>
    ${slot.original ? `<ul class="opciones"><li><button type="button" data-vuelta>${iconoMaterial(G.ejercicio(slot.original))}<span class="que"><b>El de tu rutina</b><span>${esc(nombreCorto(G.ejercicio(slot.original)))}, ${esc(G.varianteDe(G.ejercicio(slot.original)).toLowerCase())}</span></span></button></li></ul>` : ''}
    ${mismoMov.length ? grupo(`${esc(nombreCorto(actual))}, de otra forma`, 'mismo') : ''}${patron.length ? grupo('El mismo movimiento', 'patron') : ''}${musculo.length ? grupo('El mismo músculo', 'musculo') : ''}`);
  const elegir = async (id) => { cerrar(); vibrar(); S.toque('barrido'); await cambiarEnMolienda(s, k, id, alCambiar); setTimeout(alCambiar, 200); };
  buscadorEjercicios(h, h.querySelector('.sub'), { excluir: [slot.ej], alElegir: elegir, textoBoton: () => 'Cambiar a este' });   // G261
  if (mismoMov.length) listaMovimientos(h.querySelector('[data-mismo]'), [{ id: actual.id, nombre: nombreCorto(actual), variantes: G.hermanos(slot.ej) }], { alElegir: elegir, textoBoton: (v) => (v.id === slot.ej ? 'Seguir con este' : 'Cambiar a este'), preferida: slot.ej });
  if (patron.length) listaMovimientos(h.querySelector('[data-patron]'), patron, { alElegir: elegir, textoBoton: () => 'Cambiar a este' });
  if (musculo.length) listaMovimientos(h.querySelector('[data-musculo]'), musculo, { alElegir: elegir, textoBoton: () => 'Cambiar a este' });
  h.querySelector('[data-vuelta]')?.addEventListener('click', () => elegir(slot.original));
  escalonar(h.querySelectorAll('.mov-fila, [data-vuelta]'), { desde: 120, retraso: 30 });
}
/**
 * G266 · Cambiar un ejercicio en plena molienda (Otra maña, Me molesta): el cambio (con el rango que le toca, G264) y, si el
 * nuevo repite el movimiento de otro hueco sin empezar, ese pasa a uno del movimiento que se fue (con «Deshacer»).
 */
export async function cambiarEnMolienda(s, k, id, alCambiar = () => {}) {
  const antes = s.plan[k].ej;
  await cambiaEj(s, k, id);
  const empezados = new Set(seriesDe(s.id).map((x) => x.slot));
  const r = G.reequilibrar(s.plan, k, antes, { empezados, conHistoria: ultimasVeces() });
  if (!r) return null;
  await cambiaEj(s, r.j, r.a);
  avisarReparto(r, id, async () => { await cambiaEj(s, r.j, r.de); alCambiar(); });
  return r;
}
/** id → la última vez que lo hiciste (ms), para elegir el que ya haces. */
export const ultimasVeces = () => { const m = new Map(); for (const x of estado.series) m.set(x.ejercicioId, Math.max(m.get(x.ejercicioId) ?? 0, x.ts)); return m; };
export function avisarReparto(r, id, deshacer) {
  const min = (t) => t.charAt(0).toLowerCase() + t.slice(1), ej = (x) => G.ejercicio(x);
  avisar(`${nombreCorto(ej(r.de))} pasa a ${min(nombreCorto(ej(r.a)))} (${min(G.varianteDe(ej(r.a)))}): ${min(nombreCorto(ej(id)))} ya trabaja lo mismo.`, { texto: 'Deshacer', hacer: deshacer });
}
/** Cambiar el ejercicio del hueco k por otro (R22), solo en esta molienda. Lo preparado y las piedras eran del de antes. */
export async function cambiaEj(s, k, id) {
  const slot = s.plan[k];
  slot.original = slot.original ?? slot.ej;
  // G264 · Otra maña no es solo cambiar el nombre: si cambia el movimiento, el rango es el del nuevo (de tu rutina o el suyo).
  // Se guarda el del hueco para volver a él si vuelves al de la rutina.
  if (!slot.rangoRutina) slot.rangoRutina = { repMin: slot.repMin, repMax: slot.repMax };
  const c = G.cambiarHueco({ ...slot, ej: slot.original, ...slot.rangoRutina }, id, undefined, { rangoDe: rangoEnTuRutina });
  slot.ej = id; slot.repMin = c.repMin; slot.repMax = c.repMax;
  if (slot.ej === slot.original) { delete slot.original; delete slot.rangoRutina; }
  if (s.prep?.i === k) delete s.prep;
  s.calentamientos = (s.calentamientos ?? []).filter((c) => c.i !== k);
  await guardarSesion(s);
}

/** «Chacho, ¿lo dejas aquí?» (G78): terminar la molienda desde cualquier momento (G118). */
export async function dejarlo(s, nav, antes = () => {}) {
  const hay = estado.series.some((x) => x.sesionId === s.id);
  const hechasSes = estado.series.filter((x) => x.sesionId === s.id).length;
  const totalSes = s.plan.reduce((a, x) => a + x.series, 0);
  const ok = await confirmarHoja({
    titulo: 'Chacho, ¿lo dejas aquí?', texto: hay ? 'Lo que falte se queda. Gofio lo recalcula para la próxima.' : 'No has guardado ninguna serie: no cuenta.',
    extra: `<div class="granos-sesion" role="img" aria-label="${hechasSes} de ${totalSes} series">${Array.from({ length: totalSes }, (_, k) => grano(k < hechasSes)).join('')}</div>`,
    si: 'Sí, a casa', no: 'Sigo moliendo',
  });
  if (!ok) return;
  antes();
  molienda(null); descansoEnCurso(null); delete s.moliendo; delete s.prep; delete s.descanso;
  const r = await terminarSesion(s); mantenerEncendida(false);
  if (r) nav.reemplazar('hecho', { sesionId: s.id }); else nav.ir('hoy', {}, { modo: 'pestana' });
}

/** Sin nada pendiente (quitaste lo último que quedaba): a casa, sin preguntar si hay series; si no, se deshace. */
async function dejarloSinPreguntar(s, nav) {
  molienda(null); descansoEnCurso(null); delete s.moliendo; delete s.prep; delete s.descanso;
  const r = await terminarSesion(s); mantenerEncendida(false);
  if (r) nav.reemplazar('hecho', { sesionId: s.id }); else nav.ir('hoy', {}, { modo: 'pestana' });
}

function confirmarHoja({ titulo, texto, extra = '', si, no }) {
  return new Promise((ok) => {
    const { nodo, cerrar } = hoja(`<h2>${esc(titulo)}</h2><p class="sub">${esc(texto)}</p>${extra}
      <div class="botones"><button class="boton" data-si data-son="barrido">${esc(si)}</button><button class="boton plano grande" data-no>${esc(no)}</button></div>`,
    { alCerrar: (v) => ok(!!v) });
    nodo.querySelector('[data-si]').onclick = () => cerrar(true);
    nodo.querySelector('[data-no]').onclick = () => cerrar(false);
    if (!reduceMovimiento()) nodo.querySelectorAll('.granos-sesion .grano').forEach((g, k) => g.animate([{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 200 + k * 25, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
  });
}

/**
 * «A la tolva» (G106): añadir un ejercicio al final de la sesión, por grupo y con su rango (R25). Si un músculo principal
 * pasa de ~11 series ese día (R10), Gofio lo dice, pero no lo impide.
 */
function aLaTolva(s, nav) {
  hojaTolva({ plan: s.plan, alElegir: async (nuevo) => {
    s.plan.push(nuevo);
    await guardarSesion(s);
    avisar(`${G.ejercicio(nuevo.ej).nombre}, a la tolva.`, { texto: 'Ir ahora', hacer: () => nav.reemplazar('serie', { sesionId: s.id, i: s.plan.length - 1 }) });
  } });
}
/**
 * La hoja «A la tolva», para la molienda en marcha y para Hoy (G166): `plan` es lo que ya hay hoy; `alElegir` recibe el hueco nuevo.
 * v1.1 (tablero 49) · Dos formas: tocas el cuerpo (salen los ejercicios de ese músculo) o por grupo, como antes.
 */
export function hojaTolva({ plan, alElegir, grupo = 'pecho', sub = 'Va al final de hoy.' }) {
  const enPlan = plan.map((x) => x.ej);
  const g = (id) => G.GRUPOS.find(([x]) => x === id);
  const v = G.volumen(plan);
  let modo = ajuste('tolvaModo') === 'grupo' ? 'grupo' : 'cuerpo';
  let musculo = null;
  // G187 · Una fila por movimiento: al tocarla se abren el material, el lado, las series y las repes.
  const movsDe = (gr) => G.movimientos(G.ejerciciosDeGrupo(gr, enPlan));
  const tope = (m) => (v[m] + 3 > G.TOPE_SESION ? `${esc(musculoCorto(m).replace(/^./, (c) => c.toUpperCase()))} ya lleva ${String(v[m]).replace('.', ',')} hoy. Pasado de ${G.TOPE_SESION}, lo que sobra muele poco ese día.` : '');
  const notaDe = (gr) => tope(g(gr)[2].reduce((x, y) => (v[y] > v[x] ? y : x), g(gr)[2][0]));   // R10, para el músculo del grupo que más lleva hoy
  const { nodo: h, cerrar } = hoja(`<h2>A la tolva</h2><p class="sub">${esc(sub)} Toca lo que quieres trabajar.</p>
    <div class="segmento tolva-modo" role="radiogroup" aria-label="Cómo buscar"><button type="button" role="radio" data-modo="cuerpo" aria-checked="${modo === 'cuerpo'}" data-son="pop">Por el cuerpo</button><button type="button" role="radio" data-modo="grupo" aria-checked="${modo === 'grupo'}" data-son="pop">Por grupo</button></div>
    <div data-modo-cuerpo ${modo === 'cuerpo' ? '' : 'hidden'}><div class="rd-cuerpo crear-cuerpo tolva-cuerpo" data-reordenable><div class="figs" data-fig></div></div>
      <div class="tolva-musculo" data-musculo-cab hidden><b data-musculo-nombre></b><span>Toca otra vez para quitarlo</span></div></div>
    <div class="fila-chips grupos-tolva" role="tablist" ${modo === 'grupo' ? '' : 'hidden'}>${G.GRUPOS.map(([id, nombre]) => `<button class="chip" type="button" role="tab" data-g="${id}" aria-pressed="${id === grupo}" aria-selected="${id === grupo}" data-son="pop">${nombre}</button>`).join('')}</div>
    <ul data-tolva></ul><p class="sub nota-hoja" data-tolva-nota hidden></p>
    <button class="tolva-crear" type="button" data-crear><span>¿No está?</span><b>Crea el tuyo</b></button>`);
  const ul = h.querySelector('[data-tolva]'), nota = h.querySelector('[data-tolva-nota]'), fig = h.querySelector('[data-fig]');
  const elegir = async (id, cfg) => { cerrar(); S.toque('barrido'); vibrar(); await alElegir({ ...G.slotNuevo(id), ...cfg }); };
  buscadorEjercicios(h, h.querySelector('.sub'), { excluir: enPlan, alElegir: elegir, conSeries: true, textoBoton: () => 'Añadir' });   // G261
  const pintaGrupo = (desde) => {
    listaMovimientos(ul, movsDe(grupo), { alElegir: elegir, conSeries: true, textoBoton: () => 'Añadir' });
    const n = notaDe(grupo); nota.innerHTML = n; nota.hidden = !n;
    escalonar(ul.querySelectorAll('.mov-fila'), { desde, retraso: 26 });
  };
  // Por el cuerpo: el músculo tocado en millo; debajo, sus ejercicios con el material y lo que más trabajan.
  let dibujo = null;
  const pintaCuerpo = async (tocada = null, desde = 0) => {
    dibujo = dibujo ?? (await import('../cuerpo.js')).cuerpo;
    const w = Math.max(84, Math.min(innerHeight < 700 ? 92 : 112, Math.floor((h.querySelector('.tolva-cuerpo').clientWidth - 44) / 2)));
    const ps = musculo ? G.PARTES_DE[musculo] : [];
    fig.innerHTML = dibujo(sexo(), 'frente', { principal: ps, ancho: w }) + dibujo(sexo(), 'espalda', { principal: ps, ancho: w });
    if (tocada && !reduceMovimiento()) fig.querySelectorAll(ps.map((p) => `[data-m="${p}"]`).join(',') || 'x').forEach((n) => { n.style.transformBox = 'fill-box'; n.style.transformOrigin = 'center'; n.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.05)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.34,1.56,.64,1)' }); });
    const cab = h.querySelector('[data-musculo-cab]');
    cab.hidden = !musculo;
    if (!musculo) { ul.innerHTML = ''; nota.hidden = true; return; }
    h.querySelector('[data-musculo-nombre]').textContent = ({ dorsal: 'Espalda', 'hombro-anterior': 'Hombro de delante', 'hombro-lateral': 'Hombro de lado', 'hombro-posterior': 'Hombro de atrás' })[musculo] ?? G.NOMBRE_MUSCULO[musculo];
    const princ = (e) => Object.entries(e.musculos).filter(([, f]) => f === 1).map(([x]) => x);
    listaMovimientos(ul, G.movimientos(G.ejerciciosDeMusculo(musculo, enPlan)), { alElegir: elegir, conSeries: true, textoBoton: () => 'Añadir',
      sub: (m) => { const v0 = m.variantes[0], otros = princ(v0).filter((x) => x !== musculo); const mats = [...new Set(m.variantes.map((x) => x.equipo))].map((x) => G.MATERIALES.find(([k]) => k === x)?.[1] ?? x); return `${mats.join(', ')}${otros.length ? `. También ${otros.map((x) => G.NOMBRE_MUSCULO[x].toLowerCase()).join(' y ')}` : ''}`; } });
    const n = tope(musculo); nota.innerHTML = n; nota.hidden = !n;
    escalonar(ul.querySelectorAll('.mov-fila'), { desde, retraso: 26 });
  };
  fig.addEventListener('click', (e) => {
    const p = e.target.closest?.('[data-m]')?.dataset.m; const m = p ? G.MUSCULO_DE[p] : null; if (!m) return;
    musculo = musculo === m ? null : m;
    S.toque(musculo ? 'pop' : 'barrido'); vibrar(); pintaCuerpo(p);
  });
  const ponModo = (m) => {
    modo = m; ponerAjuste('tolvaModo', m);
    h.querySelectorAll('[data-modo]').forEach((x) => x.setAttribute('aria-checked', String(x.dataset.modo === m)));
    h.querySelector('[data-modo-cuerpo]').hidden = m !== 'cuerpo';
    h.querySelector('.grupos-tolva').hidden = m !== 'grupo';
    if (m === 'grupo') pintaGrupo(0); else pintaCuerpo(null, 0);
    aparecer(m === 'grupo' ? h.querySelector('.grupos-tolva') : h.querySelector('[data-modo-cuerpo]'), { y: 8 });
  };
  h.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.modo !== modo) { vibrar(); ponModo(b.dataset.modo); } }));
  if (modo === 'grupo') pintaGrupo(100); else requestAnimationFrame(() => pintaCuerpo(null, 100));
  h.querySelector('[data-crear]').onclick = () => { const base = musculo && modo === 'cuerpo' ? G.ejerciciosDeMusculo(musculo, enPlan)[0]?.id ?? G.ejerciciosDeMusculo(musculo)[0]?.id : G.ejerciciosDeGrupo(grupo, enPlan)[0]?.id ?? G.ejerciciosDeGrupo(grupo)[0]?.id; cerrar(); setTimeout(() => hojaCrear({ parecidoA: base, alCrear: async (e) => { if (e) { vibrar(); await alElegir(G.slotNuevo(e.id)); } } }), 220); };
  h.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.g === grupo) return;
    grupo = b.dataset.g;
    h.querySelectorAll('[data-g]').forEach((x) => { x.setAttribute('aria-pressed', String(x === b)); x.setAttribute('aria-selected', String(x === b)); });
    b.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: reduceMovimiento() ? 'auto' : 'smooth' });
    vibrar(); pintaGrupo(0);
  }));
}
const sexo = () => (ajuste('perfil')?.sexo === 'mujer' ? 'mujer' : 'hombre');

/** Storyboard «guardar serie» (G84): 0-150 ms los números se encogen en un grano; 150-500 ms vuela en arco a su hueco;
 *  500 ms cae con un rebote corto y un destello que se apaga. */
async function hacerseGrano(numeros, hueco) {
  if (!numeros || !hueco || reduceMovimiento()) {
    hueco?.querySelector('path')?.setAttribute('class', 'lleno'); hueco?.classList.remove('late');
    await espera(200); return;
  }
  const r = numeros.getBoundingClientRect();
  const x0 = r.left + r.width / 2, y0 = r.top + 120;
  await numeros.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.3)' }], { duration: 160, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' }).finished;
  const h = hueco.getBoundingClientRect(), x1 = h.left + h.width / 2, y1 = h.top + h.height / 2;
  const v = document.createElement('div'); v.className = 'volador'; v.innerHTML = grano(true);
  v.style.left = `${x0}px`; v.style.top = `${y0}px`; document.body.append(v);
  const cx = (x0 + x1) / 2 + 30, cy = Math.min(y0, y1) - 80;
  const pts = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12, x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    pts.push({ transform: `translate(${x - x0}px,${y - y0}px) rotate(${t * 220}deg) scale(${1 - t * 0.55})` });
  }
  await v.animate(pts, { duration: 340, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished;
  v.remove();
  hueco.querySelector('path')?.setAttribute('class', 'lleno'); hueco.classList.remove('late');
  hueco.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  const d = document.createElement('div'); d.className = 'destello'; d.style.left = `${x1}px`; d.style.top = `${y1}px`; document.body.append(d);
  d.animate([{ opacity: 1, transform: 'scale(.5)' }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 420, easing: 'ease-out' }).finished.then(() => d.remove());
  vibrar();
  await espera(160);
}

// ── El descanso (G79, G115-G117): soltar, preparar la siguiente y reanimarse ──────
const F3 = ['Embúllate.', 'Arriba, que vuelve la piedra.', 'Al terrero.'];
let ultimaFrase = '';
/** Una frase al azar, nunca la misma dos veces seguidas. */
const elige = (l) => { let f; do { f = l[Math.floor(Math.random() * l.length)]; } while (f === ultimaFrase && l.length > 1); ultimaFrase = f; return f; };
/** La señal de la siguiente (R29), con la regla del vistazo: una palabra y una flecha. */
const SENALES = { igual: ['igual', 'Igual'], sube: ['sube', 'Sube'], baja: ['baja', 'Baja'], mas: ['mas', 'Una más'] };
const NG = 24; // granos de la corona

/** El porqué de la señal, para la libreta (la teoría de R29; en pantalla solo va la palabra). */
function porqueSenal(prep, ultima) {
  const qued = ultima ? (ultima.rir === 4 ? '4 o más' : ultima.rir) : null;
  const de = ultima ? `Hiciste ${kg(ultima.peso)} × ${ultima.reps} y te quedaban ${qued}.` : '';
  const t = {
    sube: `<b>Sube.</b> ${de} Te sobró margen: el peso sube hasta el que tu fuerza de hoy dice para las repes que tocan, sin pasar de un 10 % sobre tu mejor fuerza reciente.`,
    mas: `<b>Una más.</b> ${de} Te sobró margen, pero aún no estás arriba del rango: mismo peso y una rep más.`,
    baja: `<b>Baja.</b> ${de} Costó más de lo que tocaba: el peso baja hasta el que hoy te deja llegar a las repes. Cuanto más corto te quedaste, más baja.`,
    igual: `<b>Igual.</b> ${de} Fue justo lo que tocaba: repite.`,
  };
  return [t[prep?.senal ?? 'igual'], 'Lo que dejes aquí es lo que sale al empezar. Solo esta serie.'];
}

export function descansoPantalla(params, nav) {
  const { sesionId } = params;
  const s = sesionPorId(sesionId);
  const d = s?.descanso;
  if (!s || !d) return seriePantalla({ sesionId, i: s?.actual ?? 0 }, nav);
  const desde = s.plan[d.desde], sig = s.plan[d.siguiente];
  const ejDesde = G.ejercicio(desde.ej), ejSig = G.ejercicio(sig.ej);
  const hechasDesde = seriesDelHueco(s, d.desde);
  const hechasSig = seriesDelHueco(s, d.siguiente).length;
  const pSig = prescripcion(sig);
  const ultima = hechasDesde.at(-1);
  // El mismo ejercicio (si en el descanso lo cambias por otra maña, ya no: entra su «Ahora», con sus piedras si tocan).
  const mismoHueco = d.siguiente === d.desde;
  const mismo = mismoHueco && (!ultima || ultima.ejercicioId === sig.ej);
  const escSig = escalonDe(sig.ej);
  const lastreSig = !!ejSig.lastre;
  const objetivoSig = pSig.reps[Math.min(hechasSig, pSig.reps.length - 1)] ?? sig.repMin;
  // «Lo molido» (G115): acabas un ejercicio. Resumen, la ñapa y lo que viene.
  const molido = !mismoHueco && hechasDesde.length >= desde.series;

  // R29 · La siguiente del mismo ejercicio, preparada (la dejó guardar(); si no está, se calcula ahora).
  let prep = null;
  if (mismo) {
    prep = s.prep && s.prep.i === d.siguiente && s.prep.n === hechasSig ? s.prep : null;
    if (!prep && ultima) {
      const r = G.siguienteSerie({ hecha: ultima, repsObjetivo: objetivoSig, repMin: sig.repMin, repMax: sig.repMax, tipo: ejSig.tipo, escalon: escSig, mejorReciente: mejorReciente(sig.ej, undefined, comoHago(sig.ej, sig)), cuerpo: cuerpoDe(sig.ej), anteriores: hechasDesde.slice(0, -1) });
      prep = s.prep = conFallo({ i: d.siguiente, n: hechasSig, peso: r.peso, reps: r.reps, fallo: falloDe(s, d.siguiente, hechasSig), senal: r.senal, gofio: { peso: r.peso, reps: r.reps } }, s.plan[d.siguiente].ej);
      guardarSesion(s);
    }
    if (prep && !prep.gofio) prep.gofio = { peso: prep.peso, reps: prep.reps };
  }
  // Lo que viene, si es otro ejercicio: su peso y, si toca arrimar (R28, con tu jeito), sus piedras.
  const pesoOtro = seriesDelHueco(s, d.siguiente).filter((x) => x.ejercicioId === sig.ej).at(-1)?.peso ?? pSig.peso;
  const arOtro = !mismo && hechasSig === 0 && pesoOtro != null ? (() => {
    const estilo = G.estiloArrimar(historialArrimar(sig.ej, s.id));
    const a = G.arrimar({ trabajo: pesoOtro, escalon: escSig, tipo: ejSig.tipo, repsObjetivo: objetivoSig, lastre: lastreSig, hechas: (s.calentamientos ?? []).filter((c) => c.i === d.siguiente), estilo });
    return estilo?.n === 0 || (s.arrimarSaltado ?? []).includes(d.siguiente) || G.yaCaliente(sig.ej, seriesDe(s.id)) ? { piedras: [] } : a;
  })() : { piedras: [] };
  const queSig = () => (mismo && prep ? `${kg(prep.peso)} × ${prep.reps}` : pesoOtro != null ? `${kg(pesoOtro)} × ${objetivoSig}` : `${objetivoSig} reps`);

  // Las frases del segundo tramo, solo si son verdad (concepto, sección 2).
  const F2 = ['La siguiente, con jeito.'];
  if (mismo && ultima && prep?.senal === 'igual') F2.push('Misma maña, mismo peso.');
  if (mismo && ultima && ultima.rir >= 1 && ultima.rir <= 3 && prep?.senal === 'igual') F2.push(`${ultima.rir === 1 ? 'Te quedaba 1' : `Te quedaban ${ultima.rir}`}. Busca lo mismo.`);
  if (mismo && ultima) {
    const record = mejorAntes(sig.ej, s.id);
    if (record > 0 && G.e1rm(ultima.peso, ultima.reps, ultima.rir) <= record && G.e1rm(ultima.peso, ultima.reps + 1, ultima.rir) > record) F2.push('Un fisco más y es marca.');
  }
  if (!mismo) F2.push('Ve preparando la máquina.');

  // ── Piezas ──
  const muelaHTML = (clase = '') => `<div class="muela-descanso ${clase}" aria-hidden="true">${coronaGranos(NG)}<img src="iconos/disco-millo.svg" alt="" width="300" height="300" draggable="false"></div>`;
  const relojHTML = `<p class="cifra descanso-reloj num" data-reloj role="timer" aria-label="Tiempo de descanso">${mmss(d.total)}</p>`;
  const [senalIco, senalTxt] = SENALES[prep?.senal ?? 'igual'];
  const dejaSig = deja(pSig.rir);
  // G120 · La siguiente, en una línea (la regla del vistazo también en el descanso). Tocarla abre la hoja para cambiarla.
  const lineaSig = prep ? `<button class="linea-sig" type="button" data-linea-sig data-son="0" aria-label="La siguiente: serie ${hechasSig + 1}. Tocar para cambiarla">
      <span class="ls-texto"><span class="ts-etiqueta">La siguiente, serie ${hechasSig + 1}</span>
        <span class="ls-que"><b class="cifra num" data-ls-que>${kg(prep.peso)} × ${prep.reps}</b><span data-ls-deja>${prep.fallo ? 'al fallo' : esc(dejaSig)}</span></span></span>
      <span class="ts-senal senal-${prep.senal}">${icono(senalIco === 'mas' ? 'sube' : senalIco)}${senalTxt}</span>${icono('sigue', 'class="ls-flecha"')}
    </button>` : '';
  // G134 · «Vas cayendo»: bajas el peso en cada serie y aun así no llegas. Se dice una vez, sin regañar.
  // Va en el sitio de la frase de ánimo (una línea), para que el pie no se mueva (G119).
  const cayendo = mismo && prep && G.vasCayendo(hechasDesde, { repMin: desde.repMin, repsObjetivo: objetivoSig })
    ? `Empezaste por encima. Quédate en ${kg(prep.peso)} kg.` : '';
  const parSig = G.parDe(s.plan, d.siguiente) === d.siguiente + 1 && seriesDelHueco(s, d.siguiente + 1).length < s.plan[d.siguiente + 1].series ? G.ejercicio(s.plan[d.siguiente + 1].ej) : null;
  const loQueViene = `<div class="lo-que-viene" data-lqv><span class="ts-etiqueta">Lo que viene</span><span class="lqv-fila"><span class="lqv-ej">${iconoMaterial(ejSig)}<b class="lqv-nombre">${esc(nombreCorto(ejSig))}<small>${parSig ? `y sin parar, ${esc(nombreCorto(parSig).toLowerCase())}` : materialDe(ejSig)}</small></b></span><b class="cifra lqv-que">${esc(queSig())}</b></span></div>`;
  // Lo molido (G120): una tarjeta con dos datos. Si la fuerza sube, cuánto; si no, tu mejor serie de hoy. Y la próxima vez.
  let resumen = '';
  if (molido) {
    // G228 · Si a mitad cambiaste de maña (barra → mancuernas), cuenta solo lo del ejercicio con el que acabaste:
    // mezclar 50 kg de barra con 22 kg de mancuerna daba «+5 % de fuerza» y «Empieza en 52,5 kg» para las mancuernas.
    const delEj = hechasDesde.filter((x) => x.ejercicioId === desde.ej);
    const hechasDesde_ = delEj.length ? delEj : hechasDesde;
    const mejor = hechasDesde_.reduce((m, x) => (G.e1rm(x.peso, x.reps, x.rir) > G.e1rm(m.peso, m.reps, m.rir) ? x : m), hechasDesde_[0]);
    const antes = mejorAntes(desde.ej, s.id);
    const pct = antes > 0 ? Math.round((G.e1rm(mejor.peso, mejor.reps, mejor.rir) / antes - 1) * 100) : null;
    const pesoTrabajo = hechasDesde_.at(-1).peso;
    const px = G.proximaVez({ peso: pesoTrabajo, series: hechasDesde_.map((x) => ({ peso: x.peso, reps: x.reps, rir: x.rir })), repMin: desde.repMin, repMax: desde.repMax, tipo: ejDesde.tipo, escalon: escalonDe(desde.ej), previstas: desde.series + (desde.quitadas ?? 0) - (desde.extra ?? 0) });
    // G134 · Si fuiste cambiando el peso, la próxima empieza por lo que dice tu primera serie.
    const proxima = px.mixto ? `Empieza en ${kg(px.peso)} kg` : px.accion === 'subir' ? `${icono('sube')}${kg(px.peso)} kg` : px.accion === 'bajar' ? `${icono('baja')}${kg(px.peso)} kg` : `${kg(px.peso)} kg, una más`;
    const dato = pct != null && pct >= 1
      ? `<p class="mol-fuerza">${icono('sube')}+${pct} % de fuerza</p>`
      : `<p class="mol-mejor"><span>Tu mejor serie</span><b class="cifra num">${kg(mejor.peso)} × ${mejor.reps}</b></p>`;
    resumen = `<div class="tarjeta-molido">
      <div><h2 class="titular molido-titulo">Lo molido</h2><p class="molido-ej ej-linea">${ejEnLinea(ejDesde)}</p></div>
      ${dato}
      <p class="mol-proxima"><span>La próxima</span><b>${proxima}</b></p>
    </div>`;
  }
  // G146 · El papel de la siguiente, en el mismo sitio que en la serie. Con el mismo ejercicio se cambia aquí mismo
  // (antes, en una hoja); si lo que viene es otro ejercicio, se lee y se cambia al llegar a su serie.
  const vivo = !!(mismo && prep);
  const SENAL_FRASE = { igual: 'Igual que antes', sube: 'Sube', baja: 'Baja', mas: 'Una rep más' };
  const colPapel = (que, v, u) => `<div class="papel-col"><button class="ahora-num" type="button" ${vivo ? `data-pp-escribir="${que}" data-son="0" aria-label="Escribir ${que === 'peso' ? 'el peso' : 'las reps'}"` : 'disabled'}><b class="cifra num ahora-${que}" data-pp-${que}>${v}</b></button><span class="unidad">${u}</span>
      <div class="papel-pasos"${vivo ? '' : ' aria-hidden="true"'}>${[-1, 1].map((dir) => `<button class="mini" type="button" ${vivo ? `data-pp="${que}" data-dir="${dir}" data-son="${dir}" aria-label="${que === 'peso' ? (dir > 0 ? 'Sumar el escalón' : 'Restar el escalón') : (dir > 0 ? 'Una rep más' : 'Una rep menos')}"` : 'disabled tabindex="-1"'}>${icono(dir > 0 ? 'mas' : 'menos')}</button>`).join('')}</div></div>`;
  const pesoPapel = vivo ? prep.peso : pesoOtro, repsPapel = vivo ? prep.reps : objetivoSig;
  const nPiedras = arOtro.piedras.length;
  const papelSig = `<div class="rd-papel${vivo ? '' : ' quieto'}" data-papel>
      <div class="papel-arriba"><span class="papel-sobre">${vivo ? `La siguiente: serie ${hechasSig + 1} de ${sig.series}` : `Ahora viene: ${esc(nombreCorto(ejSig))}, ${esc(materialDe(ejSig).toLowerCase())}`}</span>${vivo ? `<button class="por-que" type="button" data-por-que data-son="0">${SENAL_FRASE[prep.senal] ?? 'Igual que antes'}</button>` : ''}</div>
      ${pesoPapel == null ? `<b class="titular ahora-texto">Un peso que te deje ${objetivoSig}</b><p class="ahora-pista">Lo apuntas al acabar.</p>`
        : `<div class="papel-nums">${colPapel('peso', kg(pesoPapel), lastreSig ? 'kg de lastre' : 'kg')}${colPapel('reps', repsPapel, ejSig.unilateral ? 'por lado' : 'repeticiones')}</div>`}
      ${vivo ? `<button class="ahora-cambio" type="button" data-pp-volver data-son="-1" hidden></button><button class="ahora-deja papel-abajo${djDescubrir()}" type="button" data-pp-deja data-son="pop"></button>`
        : `<p class="papel-abajo">${nPiedras ? `Antes, ${nPiedras === 1 ? '1 piedra' : `${nPiedras} piedras`} para arrimar` : esc(dejaLargo(pSig.rir))}</p>`}
    </div>`;
  const quedTxt = ultima ? (ultima.rir === 4 ? 'te quedaban 4 o más' : ultima.rir === 0 ? 'fuiste al fallo' : ultima.rir === 1 ? 'te quedaba 1' : `te quedaban ${ultima.rir}`) : '';
  const parTxt = d.par && !molido ? '<p class="zona-ultima zona-par">El descanso va después del par: cada uno descansa mientras haces el otro.</p>' : '';
  const zonaTxt = molido ? '' : ultima ? `<p class="zona-ultima">Serie ${hechasDesde.length}${mismo ? '' : ` de ${esc(nombreCorto(ejDesde).toLowerCase())}`}: ${ultima.peso ? `${kg(ultima.peso)} × ` : ''}${ultima.reps}, y ${quedTxt}.</p>` : '';
  // G124 · «Hasta aquí» (haces 3 de 4 y pasas al siguiente) y «Ejercicios» también en el descanso. Para borrar o
  // corregir una serie, sus granos de arriba (y «Borrar la última» sigue en la hoja de la siguiente).
  const chips = molido
    ? `<button class="chip" type="button" data-libreta>La libreta</button>
        <button class="chip" type="button" data-nyapa data-son="none">${icono('grano')}La ñapa</button>
        <button class="chip" type="button" data-d-lista>${icono('lista')}Ejercicios</button>
        <button class="chip" type="button" data-d-cambiar>${icono('cambiar')}Otra maña</button>
        <button class="chip" type="button" data-d-terminar>${icono('fin')}Terminar</button>`
    : `<button class="chip" type="button" data-libreta>La libreta</button>
        ${mismoHueco ? '<button class="chip" type="button" data-hasta-aqui>Hasta aquí</button>' : ''}
        ${ultima && mismo ? '<button class="chip" type="button" data-d-borrar>Borrar la última</button>' : ''}
        <button class="chip" type="button" data-d-lista>${icono('lista')}Ejercicios</button>
        <button class="chip" type="button" data-d-cambiar>${icono('cambiar')}Otra maña</button>
        <button class="chip" type="button" data-d-terminar>${icono('fin')}Terminar</button>`;

  const nodo = el(`<section class="descanso rd-fuerza rd-descanso${molido ? ' lo-molido' : ''}${mismo ? '' : ' otro-ej'}" aria-labelledby="titulo-descanso">
    <div class="luz" aria-hidden="true"></div>
    <h1 class="oculto" id="titulo-descanso">${molido ? 'Lo molido' : 'Descanso'}</h1>
    <div class="serie-cabeza">
      <button class="volver" type="button" data-volver>${icono('atras')}Hoy</button>
      <button class="cabeza-granos" type="button" data-granos ${hechasDesde.length ? '' : 'disabled'} aria-label="${hechasDesde.length} de ${desde.series} series. Tocar para corregir una">${granos(hechasDesde.length, desde.series, -1, { clase: 'millo-tenue' })}</button>
    </div>
    <div class="rd-reloj">${relojHTML}<div class="puntos" data-puntos aria-hidden="true"><span></span><span></span><span></span></div><button class="rd-mas30" type="button" data-mas data-son="aire" aria-label="Treinta segundos más">+30 s</button></div>
    <p class="serie-material">${iconoMaterial(mismo ? ejSig : ejDesde)}<span>${molido ? `${esc(nombreCorto(ejDesde))}, molido.` : mismo ? `${esc(nombreCorto(ejSig))}, ${esc(materialDe(ejSig).toLowerCase())}.` : d.par ? `Superserie: ${esc(nombreCorto(ejDesde).toLowerCase())} y ${esc(nombreCorto(ejSig).toLowerCase())}.` : `${esc(nombreCorto(ejDesde))}. Lo dejas aquí.`}</span></p>
    ${papelSig}
    <div class="rd-zona rd-descanso-zona">
      <div class="zona-texto">${zonaTxt}${parTxt}${molido ? resumen : ''}<p class="titular descanso-frase suelta" data-frase aria-live="polite"></p></div>
      ${muelaHTML()}
    </div>
    <div class="pie-fuerza">
      <div class="pie-chips">
        ${chips}
      </div>
      <div class="fila-accion descanso-accion">${PUNTOS}
        <button class="boton ${mismo ? 'boton-brega' : ''}" type="button" data-ya data-son="none">${mismo ? '¡A la brega!' : 'Al siguiente'}</button>
      </div>
    </div>
  </section>`);
  nodo.querySelector('[data-opciones]').onclick = (e) => hojaOpciones(e.currentTarget.closest('.pie-fuerza'));

  const muela = nodo.querySelector('.muela-descanso img');
  const cgs = [...nodo.querySelectorAll('.corona-granos .cg')];
  const reloj = nodo.querySelector('[data-reloj]');
  const frase = nodo.querySelector('[data-frase]');
  const puntos = nodo.querySelector('[data-puntos]');
  const linea = nodo.querySelector('[data-linea-sig]');
  const quieto = reduceMovimiento();
  let tramo = -1, raf = 0, ultimoSeg = -1, acabado = false, llenos = -1;

  function ponFrase(f, clase = '') {
    frase.className = `titular descanso-frase ${clase}`;
    if (quieto) { frase.textContent = f; return; }
    frase.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }).finished.then(() => {
      frase.textContent = f;
      frase.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
    });
  }
  function ponTramo(t, quedan) {
    if (t === tramo) return;
    tramo = t;
    nodo.classList.toggle('mira', t === 1); nodo.classList.toggle('reanima', t === 2);
    // Soltar (G115): la frase va con lo que acabas de mover; «Suelta los brazos» no sale tras un día de pierna.
    if (t === 0) { const f = cayendo || G.animo(desde.ej, 'soltar', { evitar: ultimaFrase }); ultimaFrase = f; ponFrase(f, cayendo ? 'cayendo' : 'suelta'); }
    if (t === 1) ponFrase(elige(F2));
    if (t === 2) { ponFrase(elige(F3)); S.suena('sube', 0, Math.max(1, quedan)); }
    avisoServidor();
  }
  // Para los avisos si sales de la app (G79): la frase de la reanimación y la siguiente serie.
  function avisoServidor() {
    descansoEnCurso({ hasta: d.hasta, frase: F3[0], siguiente: `Te toca ${mismo ? `la serie ${hechasSig + 1} de ${ejSig.nombre.toLowerCase()}` : ejSig.nombre.toLowerCase()}: ${queSig()}.` });
  }
  // La corona: un grano por cada 1/24 del descanso; se van moliendo y vuelven con +30.
  function pintarCorona(quedan, total) {
    const n = Math.max(0, Math.min(NG, Math.ceil(NG * quedan / total)));
    if (n === llenos) return;
    const antes = llenos; llenos = n;
    cgs.forEach((g, k) => g.classList.toggle('cg-molido', k >= n));
    if (antes > n && antes !== -1 && cgs[n] && !quieto) cgs[n].animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
  }
  function cuadro() {
    const quedanMs = d.hasta - Date.now();
    const quedan = Math.max(0, quedanMs / 1000);
    const total = d.total;
    const transc = total - quedan;
    ponTramo(quedan <= 10 ? 2 : transc >= total / 3 ? 1 : 0, quedan);
    // La muela: una vuelta en todo el descanso (mide el tiempo, lineal); en los últimos 10 s acelera (G79).
    const extra = quedan < 10 ? 13 * (10 - quedan) ** 2 : 0;
    if (!quieto) muela.style.transform = `rotate(${360 * transc / total + extra}deg)${quedan < 10 && quedan > 0 ? ` scale(${1 + (10 - quedan) * 0.006})` : ''}`;
    pintarCorona(quedan, total);
    const seg = Math.ceil(quedan);
    if (seg !== ultimoSeg) {
      const primero = ultimoSeg === -1;
      ultimoSeg = seg; reloj.textContent = mmss(quedan);
      if (!primero && seg > 3) S.reloj(seg, seg <= 10);
      if (!primero && seg <= 3 && seg >= 1) S.suena('chacara', 0, 0.75 + (3 - seg) * 0.12);
      puntos.style.opacity = seg <= 3 && seg >= 1 ? 1 : 0;
      puntos.querySelectorAll('span').forEach((p, k) => p.classList.toggle('on', seg <= 3 && k < 4 - seg));
    }
    if (quedanMs <= 0) { fin(); return; }
    raf = requestAnimationFrame(cuadro);
  }
  // Empezar: con el mismo ejercicio, tambor, «¡A LA BREGA!» y directo a Moliendo con lo preparado (G115).
  // Con otro, a su «Ahora» (y sus piedras, si tocan).
  async function empezar({ solo = false } = {}) {
    await guardarPrep(true);
    delete s.descanso; await guardarSesion(s);
    if (mismo || solo) {
      S.suena('tambor'); vibrarTambor();
      await aLaBrega({ hechas: hechasSig, total: sig.series, alCambiar: () => nav.reemplazar('serie', { sesionId: s.id, i: d.siguiente, ...(mismo ? { momento: 'moliendo' } : {}) }, { sinAnimacion: true }) });
    } else {
      S.toque('barrido'); vibrar();
      nav.reemplazar('serie', { sesionId: s.id, i: d.siguiente, anima: true }, { duracion: 260 });
    }
  }
  // G96 · Al llegar a cero ya no hay que tocar nada. Si la app no está a la vista (has salido), se espera a que vuelvas.
  function fin() {
    if (acabado) return; acabado = true;
    S.ambienteOff(); S.pararReanima();
    reloj.textContent = '0:00'; puntos.style.opacity = 0; pintarCorona(0, 1);
    descansoEnCurso(null);
    const ir = () => { if (nodo.isConnected) empezar({ solo: true }); };
    if (document.hidden) document.addEventListener('visibilitychange', function vuelta() { if (!document.hidden) { document.removeEventListener('visibilitychange', vuelta); ir(); } });
    else ir();
  }
  const parar = () => { cancelAnimationFrame(raf); S.ambienteOff(); S.pararReanima(); descansoEnCurso(null); };

  // ── La tarjeta de la siguiente (R29, G115): se cambia aquí y la serie sale con eso ──
  let tPrep = 0, sucio = false;
  async function guardarPrep(ya = false) {
    clearTimeout(tPrep);
    if (!sucio) return;
    if (ya) { sucio = false; await guardarSesion(s); return; }
    tPrep = setTimeout(() => { sucio = false; guardarSesion(s); }, 450);
  }
  // La línea de la siguiente: lo cambiado, en millo (lo de Gofio, en la hoja).
  function pintarLinea() {
    if (!linea) return;
    const q = linea.querySelector('[data-ls-que]');
    q.textContent = `${kg(prep.peso)} × ${prep.reps}`;
    q.classList.toggle('cambiado', prep.peso !== prep.gofio.peso || prep.reps !== prep.gofio.reps);
    linea.querySelector('[data-ls-deja]').textContent = prep.fallo ? 'al fallo' : dejaSig;
    encajar(q, { caja: linea.querySelector('.ls-texto') });
  }
  // G120 · La hoja «La siguiente»: peso, reps, deja o al fallo, volver a lo de Gofio y borrar la última. Solo esta serie.
  function hojaSiguiente() {
    const minis = (que) => [-1, 1].map((dir) => `<button class="redondo" type="button" data-hs="${que}" data-dir="${dir}" data-son="${dir}" aria-label="${que === 'peso' ? (dir > 0 ? 'Sumar el escalón' : 'Restar el escalón') : (dir > 0 ? 'Una rep más' : 'Una rep menos')}">${icono(dir > 0 ? 'mas' : 'menos')}</button>`);
    const [mp, Mp] = minis('peso'), [mr, Mr] = minis('reps');
    const { nodo: h, cerrar } = hoja(`<div class="hoja-siguiente"><h2>La siguiente</h2><p class="sub">Serie ${hechasSig + 1} de ${esc(ejSig.nombre)}. Solo esta serie.</p>
      <div class="contador">${mp}<div class="valor"><button type="button" data-hs-peso data-son="0" aria-label="Escribir el peso"><span class="cifra peso num" data-hv-peso></span></button><span class="unidad">${lastreSig ? 'kg de lastre' : 'kg'}</span></div>${Mp}</div>
      <div class="contador">${mr}<div class="valor"><button type="button" data-hs-reps data-son="0" aria-label="Escribir las reps"><span class="cifra reps num" data-hv-reps></span></button><span class="unidad">reps</span></div>${Mr}</div>
      <div class="segmentado hs-deja" role="radiogroup" aria-label="Hasta dónde">
        <button type="button" role="radio" data-hs-fallo="0" data-son="pop">${esc(dejaSig.replace(/^d/, 'D'))}</button>
        <button type="button" role="radio" data-hs-fallo="1" data-son="pop">Al fallo</button><span class="seg-fondo" aria-hidden="true"></span></div>
      <div class="hs-gofio" data-hs-gofio hidden><span data-hs-gofio-txt></span><button class="enlace" type="button" data-hs-volver data-son="-1">${icono('cambiar')}Volver a lo de Gofio</button></div>
      ${ultima ? `<button class="enlace hs-borrar" type="button" data-hs-borrar>Borrar la última (${kg(ultima.peso)} × ${ultima.reps})</button>` : ''}
      <button class="boton hs-listo" type="button" data-hs-listo data-son="none">Listo</button></div>`);
    const vP = h.querySelector('[data-hv-peso]'), vR = h.querySelector('[data-hv-reps]');
    const seg = h.querySelector('.hs-deja'), fondo = seg.querySelector('.seg-fondo');
    const bote = (x) => { if (!quieto) x.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'cubic-bezier(.22,1,.36,1)' }); };
    const colocar = (animar) => {
      const b = seg.querySelector(`[data-hs-fallo="${prep.fallo ? 1 : 0}"]`);
      seg.querySelectorAll('[data-hs-fallo]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      const x = b.offsetLeft;
      if (animar && !quieto) fondo.animate([{ transform: fondo.style.transform || 'none' }, { transform: `translateX(${x - 4}px)` }], { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' });
      fondo.style.transform = `translateX(${x - 4}px)`; fondo.style.width = `${b.offsetWidth}px`;
    };
    const pintar = (que) => {
      vP.textContent = kg(prep.peso); vR.textContent = prep.reps;
      const cp = prep.peso !== prep.gofio.peso, cr = prep.reps !== prep.gofio.reps;
      vP.classList.toggle('cambiado', cp); vR.classList.toggle('cambiado', cr);
      if (que) bote(que === 'peso' ? vP : vR);
      const g = h.querySelector('[data-hs-gofio]'), antes = !g.hidden;
      g.hidden = !(cp || cr);
      h.querySelector('[data-hs-gofio-txt]').innerHTML = `Gofio: <s>${kg(prep.gofio.peso)} × ${prep.gofio.reps}</s>`;
      if (!g.hidden && !antes && !quieto) g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      encajar(vP, { caja: vP.closest('.valor') });
      pintarLinea(); sucio = true; guardarPrep(); if (tramo >= 0) avisoServidor();
    };
    const paso = (que, dir, veces = 1) => {
      if (que === 'peso') for (let k = 0; k < veces; k++) prep.peso = Math.max(0, G.siguienteEscalon(prep.peso, escSig, dir));
      else prep.reps = Math.max(1, Math.min(60, prep.reps + dir * veces));
      pintar(que);
    };
    h.querySelectorAll('[data-hs]').forEach((b) => repetir(b, (v) => paso(b.dataset.hs, Number(b.dataset.dir), v)));
    h.querySelector('[data-hs-peso]').onclick = async () => {
      const v = await pedirNumero({ titulo: lastreSig ? 'Lastre' : 'Peso', sub: 'Para la siguiente.', valor: prep.peso });
      if (v != null) { prep.peso = v; pintar('peso'); }
    };
    h.querySelector('[data-hs-reps]').onclick = async () => {
      const v = await pedirNumero({ titulo: 'Reps', sub: 'Para la siguiente.', valor: prep.reps, unidad: 'reps', decimal: false });
      if (v != null) { prep.reps = Math.max(1, Math.min(60, Math.round(v))); pintar('reps'); }
    };
    seg.querySelectorAll('[data-hs-fallo]').forEach((b) => b.addEventListener('click', () => {
      const f = b.dataset.hsFallo === '1'; if (f === prep.fallo) return;
      const d = (f ? 1 : -1) * extraFallo(pSig.rir); prep.fallo = f; prep.reps = Math.max(1, prep.reps + d); prep.gofio = { ...prep.gofio, reps: Math.max(1, prep.gofio.reps + d) };   // G263
      vibrar(); colocar(true); pintar('reps'); pintarLinea(); sucio = true; guardarPrep();
    }));
    h.querySelector('[data-hs-volver]').onclick = () => { prep.peso = prep.gofio.peso; prep.reps = prep.gofio.reps; vibrar(); pintar('peso'); };
    h.querySelector('[data-hs-borrar]')?.addEventListener('click', async () => {
      cerrar(); await espera(260);
      const ok = await confirmarHoja({ titulo: '¿Borrar la última?', texto: `${kg(ultima.peso)} kg × ${ultima.reps}, te quedaban ${ultima.rir === 4 ? '4 o más' : ultima.rir}. Vuelves a esa serie.`, si: 'Borrar', no: 'Dejarla' });
      if (ok) borrarUltima();
    });
    h.querySelector('[data-hs-listo]').onclick = () => { S.toque(0); vibrar(); guardarPrep(true); cerrar(); };
    pintar(); requestAnimationFrame(() => colocar(false));
    escalonar(h.querySelectorAll('.hoja-siguiente > *'), { desde: 80, retraso: 30 });
  }
  linea?.addEventListener('click', hojaSiguiente);
  // G146 · El papel de la siguiente: − y +, tocar el número para escribirlo, la reserva y volver a lo de Gofio.
  const ppPeso = nodo.querySelector('[data-pp-peso]'), ppReps = nodo.querySelector('[data-pp-reps]');
  function pintarPapel(que) {
    if (!vivo || !ppPeso) return;
    ppPeso.textContent = kg(prep.peso); ppReps.textContent = prep.reps;
    const cp = prep.peso !== prep.gofio.peso, cr = prep.reps !== prep.gofio.reps;
    ppPeso.classList.toggle('cambiado', cp); ppReps.classList.toggle('cambiado', cr);
    if (que && !quieto) (que === 'peso' ? ppPeso : ppReps).animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'cubic-bezier(.22,1,.36,1)' });
    const v = nodo.querySelector('[data-pp-volver]');
    v.hidden = !(cp || cr); v.innerHTML = `Gofio: <s>${kg(prep.gofio.peso)} × ${prep.gofio.reps}</s>. <u>Volver</u>`;
    const dj = nodo.querySelector('[data-pp-deja]');
    dj.innerHTML = djHtml(prep.fallo ? 'Al fallo' : dejaLargo(pSig.rir)); dj.classList.toggle('fallo', !!prep.fallo);
    dj.setAttribute('aria-label', `Reserva: ${prep.fallo ? 'al fallo' : dejaLargo(pSig.rir)}. Cambiar`);
    encajar(ppPeso);
  }
  const cambiaPrep = (que) => { pintarPapel(que); sucio = true; guardarPrep(); if (tramo >= 0) avisoServidor(); };
  if (vivo) {
    nodo.querySelectorAll('[data-pp]').forEach((b) => repetir(b, (veces) => {
      const que = b.dataset.pp, dir = Number(b.dataset.dir);
      if (que === 'peso') for (let k = 0; k < veces; k++) prep.peso = Math.max(0, G.siguienteEscalon(prep.peso, escSig, dir));
      else prep.reps = Math.max(1, Math.min(60, prep.reps + dir * veces));
      cambiaPrep(que);
    }));
    nodo.querySelector('[data-pp-escribir="peso"]').onclick = async () => {
      const v = await pedirNumero({ titulo: lastreSig ? 'Lastre' : 'Peso', sub: 'Para la siguiente.', valor: prep.peso });
      if (v != null) { prep.peso = v; cambiaPrep('peso'); }
    };
    nodo.querySelector('[data-pp-escribir="reps"]').onclick = async () => {
      const v = await pedirNumero({ titulo: 'Reps', sub: 'Para la siguiente.', valor: prep.reps, unidad: 'reps', decimal: false });
      if (v != null) { prep.reps = Math.max(1, Math.min(60, Math.round(v))); cambiaPrep('reps'); }
    };
    nodo.querySelector('[data-pp-deja]').onclick = (e) => { prep.fallo = !prep.fallo; const d = (prep.fallo ? 1 : -1) * extraFallo(pSig.rir); prep.reps = Math.max(1, prep.reps + d); prep.gofio = { ...prep.gofio, reps: Math.max(1, prep.gofio.reps + d) }; vibrar(); cambiaPrep('reps'); if (!ajuste('reservaDescubierta')) ponerAjuste('reservaDescubierta', true); e.currentTarget.classList.remove('descubre'); pop(e.currentTarget, 1.08); };
    nodo.querySelector('[data-pp-volver]').onclick = () => { prep.peso = prep.gofio.peso; prep.reps = prep.gofio.reps; vibrar(); cambiaPrep('peso'); };
    nodo.querySelector('[data-por-que]').onclick = () => nodo.querySelector('[data-libreta]').click();
    pintarPapel();
  }
  async function borrarUltima() {
    acabado = true; parar();
    await borrarSerie(ultima); delete s.descanso; delete s.prep; await guardarSesion(s);
    nav.reemplazar('serie', { sesionId: s.id, i: d.desde, anima: true }, { duracion: 240 });
  }
  nodo.querySelector('[data-libreta]').onclick = () => abrirLibreta({
    ejId: mismo ? sig.ej : desde.ej,
    porque: mismo ? porqueSenal(prep, ultima) : [`<b>${esc(ejDesde.nombre)}:</b> ${hechasDesde.length} ${hechasDesde.length === 1 ? 'serie' : 'series'} hoy.`],
    pestana: molido ? 'molino' : 'porque',
  });

  // G118 · En mitad del ejercicio: cambiar lo que viene (máquina ocupada), borrar la última si te equivocaste, o terminar.
  nodo.querySelector('[data-d-cambiar]').onclick = () => otraMana(s, d.siguiente, () => { parar(); nav.reemplazar('descanso', { sesionId: s.id }, { sinAnimacion: true }); });
  nodo.querySelector('[data-d-borrar]')?.addEventListener('click', async () => {
    const ok = await confirmarHoja({ titulo: '¿Borrar la última?', texto: `${kg(ultima.peso)} kg × ${ultima.reps}, te quedaban ${ultima.rir === 4 ? '4 o más' : ultima.rir}. Vuelves a esa serie.`, si: 'Borrar', no: 'Dejarla' });
    if (ok) borrarUltima();
  });
  nodo.querySelector('[data-d-terminar]').onclick = () => dejarlo(s, nav, () => { acabado = true; parar(); });
  // El descanso sigue contando: se repinta con lo que viene nuevo (Lo molido si acabaste el ejercicio).
  const repintar = () => { parar(); nav.reemplazar('descanso', { sesionId: s.id }, { sinAnimacion: true }); };
  const aCasaSiNoQueda = async () => {
    if (siguienteHueco(s, d.siguiente) !== -1) return false;
    acabado = true; parar(); await dejarloSinPreguntar(s, nav); return true;
  };
  // G124 · «Hasta aquí»: este ejercicio se queda con las series hechas y pasas al siguiente.
  nodo.querySelector('[data-hasta-aqui]')?.addEventListener('click', async () => {
    hastaAqui(s, d.desde);
    const sigH = siguienteTras(s, d.desde);
    S.toque('barrido'); vibrar();
    if (sigH === -1) { acabado = true; parar(); await guardarSesion(s); await dejarloSinPreguntar(s, nav); return; }
    d.siguiente = sigH; await guardarSesion(s);
    repintar();
  });
  nodo.querySelector('[data-d-lista]').onclick = () => hojaMolienda(s, {
    actual: d.siguiente,
    alElegir: async (k) => { d.siguiente = k; if (s.prep && s.prep.i !== k) delete s.prep; await guardarSesion(s); repintar(); },
    alQuitado: async (k, cerrar) => {
      if (seriesDelHueco(s, d.siguiente).length < s.plan[d.siguiente].series) return;
      cerrar();
      const sigH = siguienteHueco(s, d.siguiente);
      if (sigH === -1) { await guardarSesion(s); await aCasaSiNoQueda(); return; }
      d.siguiente = sigH; await guardarSesion(s); setTimeout(repintar, 220);
    },
    alCambiar: (k) => otraMana(s, k, repintar),
    alTolva: () => aLaTolva(s, nav),
  });
  nodo.querySelector('[data-granos]')?.addEventListener('click', (e) => {
    const g = granoTocado(e.currentTarget, e.clientX); if (g < 0) return;
    S.toque('pop'); hojaSerie(s, d.desde, g, { alCambiar: async () => { if (s.prep?.i === d.desde) { delete s.prep; await guardarSesion(s); } repintar(); } });
  });

  // «La ñapa» (G115): una serie más de regalo, preparada con la última. El descanso sigue contando.
  nodo.querySelector('[data-nyapa]')?.addEventListener('click', async (e) => {
    const b = e.currentTarget; if (b.dataset.va) return; b.dataset.va = '1';
    desde.series += 1; desde.extra = (desde.extra ?? 0) + 1;
    const pD = prescripcion(desde);
    const r = G.siguienteSerie({ hecha: ultima, repsObjetivo: pD.reps[Math.min(hechasDesde.length, pD.reps.length - 1)] ?? desde.repMin, repMin: desde.repMin, repMax: desde.repMax, tipo: ejDesde.tipo, escalon: escalonDe(desde.ej), mejorReciente: mejorReciente(desde.ej, undefined, comoHago(desde.ej, desde)), cuerpo: cuerpoDe(desde.ej), anteriores: hechasDesde.slice(0, -1) });
    s.prep = conFallo({ i: d.desde, n: hechasDesde.length, peso: r.peso, reps: r.reps, fallo: falloDe(s, d.desde, hechasDesde.length), senal: r.senal, gofio: { peso: r.peso, reps: r.reps } }, s.plan[d.desde].ej);
    d.siguiente = d.desde;
    await guardarSesion(s);
    S.suena('punado'); vibrar();
    const v = G.volumen(s.plan);
    const m = Object.entries(ejDesde.musculos).find(([, f]) => f === 1)?.[0];
    if (m && v[m] > G.TOPE_SESION) avisar(`${musculoCorto(m).replace(/^./, (c) => c.toUpperCase())}: ya van ${String(v[m]).replace('.', ',')} hoy.`);
    if (!quieto) await nodo.querySelector('.tarjeta-molido').animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished;
    parar();
    nav.reemplazar('descanso', { sesionId: s.id, nyapa: true }, { sinAnimacion: true });
  });

  nodo.querySelector('[data-volver]').onclick = async () => { await guardarPrep(true); nav.volver(); };
  // +30 con una pintadera: se estampa (G115) y la corona recupera sus granos.
  const pinta = nodo.querySelector('[data-mas]');
  pinta.onclick = async () => {
    S.pararReanima();
    d.hasta += 30000; d.total += 30;
    if (!quieto) {
      pinta.animate([{ transform: 'scale(1)' }, { transform: 'scale(.9)', offset: 0.35 }, { transform: 'scale(1.08)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      const h = document.createElement('span'); h.className = 'pt-huella'; pinta.append(h);
      h.animate([{ opacity: 0.7, transform: 'scale(.7)' }, { opacity: 0, transform: 'scale(1.7)' }], { duration: 520, delay: 140, easing: 'ease-out', fill: 'both' }).finished.then(() => h.remove());
    }
    if (!quieto) reloj.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' });
    if (acabado) return;
    if (tramo === 2 && (d.hasta - Date.now()) / 1000 > 10) tramo = -1;
    vibrar(); await guardarSesion(s); avisoServidor();
  };
  nodo.querySelector('[data-ya]').onclick = (e) => {
    const b = e.currentTarget; if (b.dataset.va) return; b.dataset.va = '1';
    acabado = true; parar(); empezar();
  };
  return {
    nodo, pestana: null, cinta: false,
    alEntrar(o = {}) {
      mantenerEncendida(true); cancelAnimationFrame(raf);
      requestAnimationFrame(() => { pintarLinea(); nodo.querySelectorAll('.lqv-que, .mol-mejor b, .mol-proxima b').forEach((b) => encajar(b)); vigilarChips(nodo); });
      if (d.hasta > Date.now()) setTimeout(() => S.ambienteOn(), 500);
      raf = requestAnimationFrame(cuadro);
      if (quieto || o.refresco) return;
      if (params.entrada) {
        params.entrada = false;
        S.suena('rodar');
        // La muela llega rodando desde la derecha y frena largo en el centro (storyboard, 600-1000 ms).
        nodo.querySelector('.muela-descanso').animate([{ translate: '120vw 0', rotate: '540deg' }, { translate: '0 0', rotate: '0deg' }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' });
        cgs.forEach((g, k) => g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 380 + k * 14, fill: 'backwards' }));
        // G146 · El reloj llega con un bote; las cifras del papel cambian a las de la siguiente dando una vuelta corta;
        // y entran, una tras otra, la línea de arriba, lo hecho, «+30 s» y el pie.
        reloj.animate([{ opacity: 0, transform: 'translateY(-10px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
        nodo.querySelectorAll('[data-papel] .papel-col .cifra').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 120 + k * 70, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
        escalonar(nodo.querySelectorAll('.papel-arriba > *, .serie-material, .rd-mas30, .zona-texto > *, .descanso-accion > *'), { desde: 200, retraso: 45 });
      }
      if (params.nyapa) {
        params.nyapa = false;
        // El grano de regalo cae en su hueco y la tarjeta de la siguiente sube.
        [...nodo.querySelectorAll('.cabeza-granos .grano')].at(-1)?.animate([{ transform: 'translateY(-22px) scale(1.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' });
        escalonar(nodo.querySelectorAll('[data-papel] .papel-col .cifra, .papel-arriba > *'), { desde: 60, retraso: 50 });
      }
    },
    alSalir() { parar(); guardarPrep(true); vigilarChips(nodo, false); },
  };
}
