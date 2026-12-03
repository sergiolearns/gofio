// v0.4 · Los pasos, las predicciones y la revisión del domingo, sobre el cerebro (R16, R18) y los datos del teléfono.
// Nada sale del teléfono: los pasos llegan por el portapapeles (el Atajo «Pasos a Gofio», G190).
import * as G from './cerebro/index.js';
import * as D from './datos.js';
import { estado, ajuste, hoy, ponerAjuste, sesionesHechas, fuerzaEjercicios, propuestaDescarga, rangoEnPlantilla, escalonDe } from './logica.js';
import * as C from './comida/cocina.js';

// El Atajo «Pasos a Gofio», compartido por iCloud por Sergio el 3 dic 2026 (gratis, G194).
export const ENLACE_ATAJO = 'https://www.icloud.com/shortcuts/e408ae1b63624400ba513cd23990c3b9';

// ── Los pasos ────────────────────────────────────────────
export const pasos = () => estado.pasos;
export const pasosDe = (fecha) => estado.pasos[fecha] ?? null;
export const ayer = () => G.sumarDias(hoy(), -1);
async function guardarDia(fecha, n) {
  estado.pasos[fecha] = n;
  await D.guardar('pasos', { fecha, pasos: n, ts: Date.now() });
}
/** Pega lo que copió el Atajo. Devuelve los días que trae (para dibujarlos) o el error. */
export async function pegar(texto) {
  const r = G.leerPasos(texto);
  if (r.error) return r;
  const { cambian, nuevos } = G.fundirPasos(estado.pasos, r.dias);
  for (const d of cambian) await guardarDia(d.fecha, d.pasos);
  await asentarObjetivo();
  return { dias: r.dias, cambian: cambian.length, nuevos };
}
/** «Escríbelos tú»: un número para un día (vale lo que escribas, aunque sea menos). */
export async function apuntar(fecha, n) {
  await guardarDia(fecha, Math.max(0, Math.min(G.PASOS_MAX_DIA, Math.round(n))));
  await asentarObjetivo();
}

/** Tu objetivo y tu meta (R16). ajuste 'pasos' = { meta, objetivo, desde }. */
export const cfgPasos = () => ({ meta: null, objetivo: null, desde: null, ...(ajuste('pasos') ?? {}) });
/** La primera vez que hay 4 días, el objetivo de partida se guarda; luego solo lo mueve el domingo (o tu meta). */
async function asentarObjetivo() {
  const c = cfgPasos();
  if (c.objetivo != null) return;
  const o = G.objetivoInicial(estado.pasos, ayer(), c.meta);
  if (o.objetivo != null) await ponerAjuste('pasos', { ...c, objetivo: o.objetivo, desde: hoy() });
}
export async function ponerMeta(meta) {
  const c = cfgPasos();
  const m = meta > 0 ? Math.round(meta / 250) * 250 : null;
  await ponerAjuste('pasos', { ...c, meta: m, objetivo: c.objetivo == null ? null : Math.min(c.objetivo, G.topePasos(m)) });
  await asentarObjetivo();
}
/** Lo que enseña Tus pasos: ayer, la media, el objetivo y la semana. */
export function resumenPasos(fecha = hoy()) {
  const c = cfgPasos();
  const a = G.sumarDias(fecha, -1);
  const m = G.mediaPasos(estado.pasos, a);
  const ini = c.objetivo == null ? G.objetivoInicial(estado.pasos, a, c.meta) : null;
  const semana = Array.from({ length: 7 }, (_, k) => { const f = G.sumarDias(a, k - 6); return { fecha: f, pasos: estado.pasos[f] ?? null }; });
  // Con 4 días ya hay objetivo: se enseña y se guarda (la primera vez, sin esperar a pegar).
  const objetivo = c.objetivo ?? ini?.objetivo ?? null;
  if (c.objetivo == null && objetivo != null) asentarObjetivo();
  return { ayer: estado.pasos[a] ?? null, hoy: estado.pasos[fecha] ?? null, media: m.media, n: m.n, objetivo, meta: c.meta, tope: G.topePasos(c.meta), faltan: ini?.faltan ?? 0,
    semana, encima: objetivo ? semana.filter((d) => d.pasos != null && d.pasos >= objetivo).length : 0, hay: Object.keys(estado.pasos).length > 0 };
}
/** ¿Sale «Pega tus pasos» en Hoy? Solo si alguna vez pegaste (no insiste a quien no usa el Atajo) y falta. */
export function pideP(fecha = hoy(), hora = new Date().getHours()) {
  if (!Object.keys(estado.pasos).length) return false;
  if (G.diasSinPasos(estado.pasos, fecha) > 14) return false;
  return G.faltaPegar(estado.pasos, fecha, hora);
}

// ── Las predicciones (R18) ───────────────────────────────
export const prediccionPeso = (fecha = hoy()) => G.predecirPeso(C.pesajes(), fecha);
export const cuandoLlegas = (meta, fecha = hoy()) => G.cuandoLlegas(C.pesajes(), fecha, meta);
const rirDe = (ej) => { const r = G.rirObjetivo(G.ejercicio(ej).tipo); return (r.min + r.max) / 2; };
const escalonNum = (ej) => escalonDe(ej) ?? 2.5;
/** Lo que vas a mover en un ejercicio, a 3 y 6 semanas (con las sesiones normales de las últimas 8). */
export function prediccionFuerza(ej, fecha = hoy()) {
  const f = fuerzaEjercicios(8, fecha).find((x) => x.ej === ej);
  const reps = rangoEnPlantilla(ej)?.repMin ?? 8;
  if (!f) return { listo: false, faltan: G.MIN_SESIONES_FUERZA, n: 0, reps };
  const rir = rirDe(ej);
  const pasado = f.todas.filter((s) => s.fecha >= G.sumarDias(fecha, -G.VENTANA_FUERZA + 1)).map((s) => ({ fecha: s.fecha, v: G.pesoPara(s.e1rm, reps, rir) }));
  return { ...G.predecirFuerza(f.todas, fecha, { reps, rir, escalon: escalonNum(ej) }), reps, pasado };
}

// ── La revisión del domingo ──────────────────────────────
export const revisadas = () => estado.revisiones.map((r) => r.lunes);
export const semanaPendiente = (ahora = new Date()) => G.semanaARevisar(G.hoyLocal(ahora), ahora.getHours(), revisadas());
const tendEn = (t, f) => t.filter((x) => x.fecha <= f).at(-1)?.tendencia ?? null;

/** El real de una predicción vencida: la tendencia de ese día (o el más cercano antes) o la fuerza pasada a peso. */
function realDe(p) {
  if (p.tipo === 'peso') {
    const t = G.tendencia(C.pesajes());
    const x = t.filter((v) => v.fecha <= p.fecha && v.fecha >= G.sumarDias(p.fecha, -7)).at(-1);
    return x ? Math.round(x.tendencia * 10) / 10 : null;
  }
  const f = fuerzaEjercicios(8, p.fecha).find((x) => x.ej === p.ej);
  const s = f?.todas.filter((v) => v.fecha <= p.fecha && v.fecha >= G.sumarDias(p.fecha, -14)).at(-1);
  return s ? G.cercano(G.pesoPara(s.e1rm, p.reps, rirDe(p.ej)), escalonNum(p.ej)) : null;
}

/** Junta la semana y lo que cambia. No guarda nada hasta «¡Vale!». */
export function revision(lunes) {
  const dias = G.diasDe(lunes), domingo = dias[6];
  const ses = sesionesHechas().filter((s) => s.fecha >= lunes && s.fecha <= domingo);
  const planDias = ajuste('diasPorSemana') ?? ajuste('plantilla').dias.length;
  const apuntados = dias.filter((f) => C.comidasDe(f).length > 0).length;
  const t = G.tendencia(C.pesajes());
  const pDesde = tendEn(t, G.sumarDias(lunes, -1)), pHasta = tendEn(t, domingo);
  const pesajesSemana = C.pesajes().filter((p) => p.fecha >= lunes && p.fecha <= domingo).length;
  const pasosSemana = dias.map((f) => estado.pasos[f]).filter((v) => v != null);
  const mediaPasos = pasosSemana.length ? Math.round(pasosSemana.reduce((s, v) => s + v, 0) / pasosSemana.length) : null;
  const c = cfgPasos();
  // Marcas: ejercicios cuya mejor fuerza de la semana supera a todo lo anterior.
  const marcas = fuerzaEjercicios(52, domingo).filter((f) => {
    const antes = f.todas.filter((x) => x.fecha < lunes), esta = f.todas.filter((x) => x.fecha >= lunes && x.fecha <= domingo);
    return antes.length && esta.length && Math.max(...esta.map((x) => x.e1rm)) > Math.max(...antes.map((x) => x.e1rm)) + 1e-9;
  }).map((f) => f.ej);
  const semana = {
    entrenos: { hechos: ses.length, de: planDias, nombres: [...new Set(ses.map((s) => s.nombre).filter(Boolean))] },
    comida: { apuntados },
    peso: { cambio: pDesde != null && pHasta != null && pesajesSemana ? Math.round((pHasta - pDesde) * 10) / 10 : null, pesajes: pesajesSemana },
    pasos: { media: mediaPasos, dias: pasosSemana.length, encima: c.objetivo ? pasosSemana.filter((v) => v >= c.objetivo).length : 0 },
    marcas,
  };
  // Lo que cambia.
  const cambios = [];
  const kAhora = C.objetivos(domingo).kcal, kAntes = C.objetivos(G.sumarDias(domingo, -7)).kcal;
  if (kAhora && !C.sinNumeros()) cambios.push({ que: 'calorias', antes: kAntes?.centro ?? null, ahora: kAhora.centro });
  const nuevoObj = c.objetivo != null ? G.siguienteObjetivo(c.objetivo, mediaPasos, c.meta) : null;
  if (c.objetivo != null) cambios.push({ que: 'pasos', antes: c.objetivo, ahora: nuevoObj, siempre: true, llego: semana.pasos.encima, dias: pasosSemana.length });
  for (const f of fuerzaEjercicios(6, domingo).filter((x) => x.estado === 'atascado')) cambios.push({ que: 'atascado', ej: f.ej, antes: 0, ahora: 1 });
  const desc = propuestaDescarga();
  cambios.push({ que: 'descarga', antes: 0, ahora: desc ? 1 : 0, siempre: true, semanas: desc?.semanasSeguidas });
  // Las predicciones que vencían.
  const vencidas = estado.predicciones.filter((p) => !p.resultado && p.fecha <= domingo).map((p) => {
    const real = realDe(p);
    return { ...p, real, resultado: G.comprobar(p, real) ?? 'sin-dato' };
  });
  return { lunes, domingo, semana, cambios: G.cambios(cambios), vencidas, aciertos: G.aciertos([...estado.predicciones.filter((p) => p.resultado), ...vencidas.filter((v) => v.resultado !== 'sin-dato')]) };
}

/** «¡Vale!»: se aplica el objetivo de pasos, se apuntan las vencidas y las predicciones nuevas, y la semana queda revisada. */
export async function cerrarRevision(r) {
  const c = cfgPasos();
  const p = r.cambios.find((x) => x.que === 'pasos');
  if (p && p.ahora !== c.objetivo) await ponerAjuste('pasos', { ...c, objetivo: p.ahora, desde: hoy() });
  for (const v of r.vencidas) {
    const viejo = estado.predicciones.find((x) => x.id === v.id);
    Object.assign(viejo, { real: v.real, resultado: v.resultado, comprobada: hoy() });
    await D.guardar('predicciones', viejo);
  }
  // Nuevas: el peso a 4 semanas y la fuerza a 6 de los ejercicios con datos.
  const nuevas = [];
  const pp = prediccionPeso(r.domingo);
  if (pp.listo) { const x = pp.puntos[0]; nuevas.push({ tipo: 'peso', fecha: x.fecha, medio: x.medio, bajo: x.bajo, alto: x.alto }); }
  for (const f of fuerzaEjercicios(8, r.domingo)) {
    const pf = prediccionFuerza(f.ej, r.domingo);
    if (pf.listo) { const x = pf.puntos.at(-1); nuevas.push({ tipo: 'fuerza', ej: f.ej, reps: pf.reps, fecha: x.fecha, medio: x.medio, bajo: x.bajo, alto: x.alto }); }
  }
  for (const n of nuevas) {
    const obj = { id: D.id(), hecha: r.domingo, ts: Date.now(), ...n };
    estado.predicciones.push(obj); await D.guardar('predicciones', obj);
  }
  const rev = { lunes: r.lunes, ts: Date.now(), semana: r.semana, cambios: r.cambios.map(({ que, ej, antes, ahora }) => ({ que, ej, antes, ahora })) };
  estado.revisiones.push(rev); await D.guardar('revisiones', rev);
}
