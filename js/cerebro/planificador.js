// R15 · El planificador de la semana flexible (versión 1.1 del libro; desde la 1.15, la semana rodante: G219).
import { IDS_MUSCULOS } from './musculos.js';
import { CATALOGO, ejercicio } from './ejercicios.js';
import { volumen, volumenPlantilla, TOPE_SESION } from './volumen.js';
import { lunesDe, diasEntre, sumarDias } from './fechas.js';
import { recuperacion, principalesCansados } from './recuperacion.js';
import { sustitutos } from './sustituciones.js';
import { EJERCICIOS, hermanos } from './ejercicios.js';
import { cambiarHueco, slotNuevo } from './marcha.js';
import { minutosDe } from './dia-malo.js';

const HORA = 3600000;
const r5 = (x) => Math.round(x * 2) / 2;

/**
 * R15 · Media de sesiones por semana en las últimas 4 semanas completas (para estimar las que quedan).
 * Sin historial, los días que dijo en el primer arranque (o 3). Diseño de Gofio (⚪).
 */
export function mediaSemanal(fechas, hoy, semanas = 4, porDefecto = 3) {
  const lunes = lunesDe(hoy);
  const desde = sumarDias(lunes, -7 * semanas);
  const dias = new Set(fechas.filter((f) => f >= desde && f < lunes));
  if (!fechas.some((f) => f < lunes)) return porDefecto;
  return dias.size / semanas;
}

/**
 * R15 · Qué sesión toca hoy.
 * @param {object} p
 * @param {object} p.plantilla       plantilla ideal (R15.1: define el objetivo semanal por músculo con R9)
 * @param {object[]} p.series        series hechas: {ejercicioId, fecha, ts}
 * @param {object[]} p.sesiones      sesiones hechas: {fecha, diaId}
 * @param {string} p.hoy             'AAAA-MM-DD'
 * @param {number} p.ahora           marca de tiempo (ms) para la frescura de 48 h
 * @param {number|null} p.diasPorSemana  lo que Sergio cree que irá; null = su media (R15.4)
 * @param {number} p.minutos         duración de la sesión (R15.7: ≈ 3 min por serie)
 */
// v1.13 (G215) · «Hoy, descanso»: si por lo que aún se recupera lo fresco no llega a 9 series (unos 30 minutos), Gofio
// propone descansar, y con «Entrenar igual» se hace la propuesta de siempre (`propuesta`). El 9 es criterio de Gofio (⚪).
export const SERIES_MINIMAS = 9;
export function planificar(p) {
  const plan = planificarDia(p);
  const dia = plan.diaId ? p.plantilla.dias.find((d) => d.id === plan.diaId) : null;
  const frescas = plan.tipo === 'combinada' ? plan.ejercicios.reduce((n, e) => n + e.series, 0)
    : plan.razon === 'todo-cansado' ? 0 : dia.ejercicios.filter((e) => !(plan.fuera ?? []).includes(e.ej)).reduce((n, e) => n + e.series, 0);
  const total = dia ? dia.ejercicios.reduce((n, e) => n + e.series, 0) : frescas;
  // Solo cuando falta por cansancio: una rutina corta de por sí no es motivo para descansar.
  const porCansancio = plan.recuperando.length > 0 && (plan.razon === 'todo-cansado' || plan.razon === 'recuperacion' || (plan.fuera ?? []).length > 0);
  if (porCansancio && frescas < Math.min(SERIES_MINIMAS, total)) return { ...plan, tipo: 'descanso', razon: 'descanso', frescas, propuesta: plan };
  // v1.13 (G215) · Días de más: si ya fuiste los días que esperabas y la semana está cumplida (le faltan 4 series o menos
  // en total), hoy toca descanso; con «Entrenar igual», la propuesta de siempre. Si aún falta, el día extra va a lo que más falta.
  const falta = Object.values(plan.deuda).reduce((n, x) => n + x, 0);
  // v1.15 (G220) · Si en los últimos 7 días ya fuiste los días que dijiste que puedes ir (Ajustes), descanso: tus descansos son los tuyos.
  const tusDias = p.diasPorSemana ?? p.diasPorDefecto ?? null;
  if (tusDias && plan.hechas >= tusDias) return { ...plan, tipo: 'descanso', razon: 'semana-hecha', frescas, propuesta: plan, tusDias };
  // v1.15 (G219) · Y si en esos 7 días ya hiciste casi todo (faltan 4 series o menos), también.
  if (plan.hechas >= 2 && falta <= 4) return { ...plan, tipo: 'descanso', razon: 'semana-hecha', frescas, propuesta: plan };
  // Con pocos días (3 o menos), repartidos: 7 entre tus días, hacia abajo (2 días: cada 3; 3 días: en días alternos).
  // Con 4 o más, seguidos si hace falta. Con «Entrenar igual», la propuesta (⚪ criterio de Gofio).
  const espacio = tusDias ? Math.floor(7 / tusDias) : 1;
  const ultimaFecha = (p.sesiones ?? []).filter((x) => x.fecha < p.hoy).map((x) => x.fecha).sort().pop();
  if (espacio >= 2 && ultimaFecha && diasEntre(ultimaFecha, p.hoy) < espacio) return { ...plan, tipo: 'descanso', razon: 'reparto', frescas, propuesta: plan, tusDias, vuelves: sumarDias(ultimaFecha, espacio) };
  return plan;
}
// v1.15 (G219) · La semana rodante. «Tu semana» son los 7 días antes de hoy, no de lunes a domingo: Gofio no cuenta
// cuántos días te quedan ni da por hecho que hoy es «el último». Cada día puede ser de entreno; lo que toca sale de lo que
// te falta en esos 7 días y de lo que está fresco. Si no vas, se recalcula al día siguiente. El lunes a domingo queda
// solo para ver cómo vas (Mi semana, la revisión del domingo).
export const VENTANA = 7;
// Un día de tu rutina gana mientras rinda al menos el 75 % de lo que rendiría una molienda a tu medida (⚪ criterio de
// Gofio): así se respeta tu rutina y la de a medida sale cuando tus días encajan mal (lo de ellos ya lo hiciste, o se recupera).
export const PREFERENCIA_RUTINA = 0.75;

function planificarDia({ plantilla, series = [], sesiones = [], hoy, ahora, minutos, porSerie = 3, quedoSinHacer = [], quedo = null, catalogo = CATALOGO }) {
  const desde = sumarDias(hoy, -(VENTANA - 1));
  const semana = series.filter((s) => s.fecha >= desde && s.fecha < hoy);
  const sesSemana = sesiones.filter((s) => s.fecha >= desde && s.fecha < hoy);
  // G219 · Lo que ya hiciste estos 7 días: la de a medida busca otra cosa del mismo movimiento (variedad).
  const yaHechos = new Set(semana.map((s) => s.ejercicioId));
  // 1 · Deuda por músculo = objetivo semanal − series fraccionales hechas en los últimos 7 días.
  const objetivo = volumenPlantilla(plantilla, catalogo);
  const hecho = volumen(semana.map((s) => ({ ejercicioId: s.ejercicioId, rir: s.rir, bajadas: s.bajadas })), catalogo);
  const deuda = {}, relativa = {};
  for (const m of IDS_MUSCULOS) {
    deuda[m] = Math.max(0, objetivo[m] - hecho[m]);
    relativa[m] = objetivo[m] > 0 ? deuda[m] / objetivo[m] : 0;
  }
  // 2 · Frescura: ≥6 series fraccionales en las últimas 48 h = «cansado» (pesa la mitad).
  const t = ahora ?? Date.parse(hoy + 'T12:00:00');
  const recientes = volumen(series.filter((s) => s.ts != null && t - s.ts < 48 * HORA && t - s.ts >= 0)
    .map((s) => ({ ejercicioId: s.ejercicioId })), catalogo);
  // R15.9 (v1.7, G133) · Un músculo trabajado fuerte como principal que aún se recupera no cuenta hoy (frescura 0).
  const rec = recuperacion(series, t, catalogo);
  const frescura = Object.fromEntries(IDS_MUSCULOS.map((m) => [m, rec[m].recuperando ? 0 : recientes[m] >= 6 ? 0.5 : 1]));
  // 3 · Puntuación = Σ min(lo que da, la deuda) × frescura × deuda relativa (gana lo que va más atrasado y está fresco).
  const aporteDia = Object.fromEntries(plantilla.dias.map((d) => [d.id, volumen(d.ejercicios, catalogo)]));
  const puntuar = (ap) => IDS_MUSCULOS.reduce((s, m) => s + Math.min(ap[m], deuda[m]) * frescura[m] * relativa[m], 0);
  const puntuaciones = Object.fromEntries(plantilla.dias.map((d) => [d.id, puntuar(aporteDia[d.id])]));
  const hechas = new Set(sesSemana.map((s) => s.fecha)).size;
  const hechosIds = new Set(sesSemana.map((s) => s.diaId));
  const pendientes = plantilla.dias.filter((d) => !hechosIds.has(d.id));
  // La rotación: el día que sigue al último que hiciste (de cuando sea). Desempata.
  const ultima = [...sesiones].filter((s) => s.fecha < hoy && plantilla.dias.some((d) => d.id === s.diaId))
    .sort((a, b) => (a.fecha < b.fecha ? -1 : 1)).pop();
  const orden = plantilla.dias.map((d) => d.id);
  const desdeRot = ultima ? (orden.indexOf(ultima.diaId) + 1) % orden.length : 0;
  const rotacion = [...orden.slice(desdeRot), ...orden.slice(0, desdeRot)];
  const ayer = sesiones.find((s) => diasEntre(s.fecha, hoy) === 1);
  const recuperando = IDS_MUSCULOS.filter((m) => rec[m].recuperando);
  const base = { deuda, objetivo, hecho, frescura, puntuaciones, hechas, ventana: desde, pendientes: pendientes.map((d) => d.id), ayer: ayer?.diaId ?? null, recuperacion: rec, recuperando };
  const mins = minutos ?? plantilla.minutos ?? 75;

  // 4 · Cada día de tu rutina, sin lo que aún se recupera, y lo que da hoy.
  const dias = rotacion.map((id) => {
    const dia = plantilla.dias.find((d) => d.id === id);
    const fuera = dia.ejercicios.filter((e) => principalesCansados(e.ej, rec, catalogo).length > 0);
    const quedan = dia.ejercicios.filter((e) => !fuera.includes(e));
    // Lo que daría con todo por hacer y todo fresco: para saber si hoy rinde o repite lo que ya hiciste.
    const ideal = IDS_MUSCULOS.reduce((s, m) => s + (objetivo[m] > 0 ? aporteDia[id][m] : 0), 0);
    return { id, fuera, series: quedan.reduce((n, e) => n + e.series, 0), total: dia.ejercicios.reduce((n, e) => n + e.series, 0), p: puntuar(volumen(quedan, catalogo)), ideal };
  });
  // El mejor día: primero los que no has hecho en estos 7 días (para no repetir el mismo día seguido); entre ellos, el de
  // la rotación, salvo que otro dé claramente más (un 20 %: así ningún día de tu rutina se queda sin hacer).
  const sinHacer = dias.filter((d) => !hechosIds.has(d.id) && d.series > 0);
  const pool = sinHacer.length ? sinHacer : dias;
  // Sin nada hecho aún, se empieza por el día 1 de tu rutina.
  let mejor = ultima ? pool.reduce((b, x) => (x.p > b.p * 1.2 + 1e-9 ? x : b), pool[0]) : pool[0];
  // v1.15 (G220) · Y si un día de tu rutina lleva 14 días sin hacerse (con historial de al menos 14), le toca a él,
  // salvo que hoy diera menos de la mitad que el mejor (⚪ criterio de Gofio: que ningún día se quede olvidado).
  const primera = sesiones.map((s) => s.fecha).filter((f) => f < hoy).sort()[0];
  if (primera && diasEntre(primera, hoy) >= OLVIDO) {
    const ultimaDe = (id) => sesiones.filter((s) => s.diaId === id && s.fecha < hoy).map((s) => s.fecha).sort().pop();
    const olvidado = pool.find((x) => { const u = ultimaDe(x.id); return (!u || diasEntre(u, hoy) >= OLVIDO) && x.p >= mejor.p * 0.5; });
    if (olvidado) mejor = olvidado;
  }
  // 5 · A tu medida: lo más atrasado y fresco de toda tu rutina, hasta llenar tu tiempo (R15.7).
  const medida = sesionCombinada({ pendientes: plantilla.dias, deuda, relativa, frescura, minutos: mins, porSerie, quedoSinHacer, yaHechos, catalogo });
  const pMedida = medida.length ? puntuar(volumen(medida, catalogo)) : 0;
  const sMedida = medida.reduce((n, e) => n + e.series, 0);
  const motivoDia = (d) => motivo(volumen(plantilla.dias.find((x) => x.id === d.id).ejercicios.filter((e) => !d.fuera.includes(e)), catalogo), deuda, relativa, frescura);
  // G136 · Nada fresco: nunca una sesión vacía. Se enseña el día entero y se dice que hoy tocaría descansar.
  if (!mejor.series && !sMedida) {
    const d = plantilla.dias.find((x) => x.id === rotacion[0]);
    return { ...base, tipo: 'dia', diaId: d.id, razon: 'todo-cansado', fuera: [], cansado: d.ejercicios.map((e) => e.ej), motivo: motivo(aporteDia[d.id], deuda, relativa, frescura) };
  }
  // 6 · Tu día gana mientras rinda: si da menos del 75 % de lo que daría con todo por hacer (porque repite lo que ya
  // hiciste estos días o porque parte se recupera) y la de a medida da más, la de a medida. También si tu día se queda
  // en menos de la mitad por lo que se recupera.
  const diaMedio = mejor.fuera.length && mejor.series < mejor.total / 2 && sMedida >= mejor.series;
  // Se compara lo que rinde cada una frente a lo que daría con todo por hacer (así una de solo multiarticulares no gana
  // por sumar más fraccionales).
  const idealDe = (ap) => IDS_MUSCULOS.reduce((s, m) => s + (objetivo[m] > 0 ? ap[m] : 0), 0);
  const rinde = (p, ideal) => (ideal > 0 ? p / ideal : 0);
  const repite = pMedida > mejor.p + 1e-9 && rinde(mejor.p, mejor.ideal) < PREFERENCIA_RUTINA * rinde(pMedida, idealDe(volumen(medida, catalogo))) - 1e-9;
  if (sMedida && (repite || diaMedio)) {
    const razon = recuperando.length && (diaMedio || dias.some((d) => d.fuera.length)) ? 'recuperacion' : 'medida';
    return { ...base, tipo: 'combinada', diaId: null, razon, nombre: nombreMedida(medida, catalogo), ejercicios: medida, fuera: mejor.fuera.map((e) => e.ej),
      motivo: motivo(volumen(medida, catalogo), deuda, relativa, frescura) };
  }
  const plan = { ...base, tipo: 'dia', diaId: mejor.id, razon: mejor.id === rotacion[0] ? 'rotacion' : 'puntuacion', fuera: mejor.fuera.map((e) => e.ej), motivo: motivoDia(mejor) };
  // 7 · G269 · Lo que te quedó estos 7 días: si está fresco, aún falta y tu día no lo trae, Gofio te propone sumarlo.
  const pend = quedo ?? quedoEnVentana({ sesiones, series, hoy, catalogo });
  if (!pend.length) return plan;
  const delDia = plantilla.dias.find((d) => d.id === mejor.id).ejercicios.filter((e) => !mejor.fuera.includes(e));
  const propuesto = loQueQuedo({ dia: delDia, quedo: pend, deuda, relativa, frescura, catalogo });
  return propuesto.length ? { ...plan, quedo: propuesto } : plan;
}

// ── G269 · Lo que te quedó ────────────────────────────────────────────────────────────────────────────
// Antes Gofio solo miraba lo que se quedó sin hacer en la última sesión, y solo si salía una de a medida: si tocaba un
// día de tu rutina, lo que dejaste (los gemelos del sábado, el abdomen del viernes) no volvía. Ahora, lo de toda tu semana
// rodante: lo que planeaste y no hiciste (series pendientes o quitadas), salvo lo que hiciste después (el mismo ejercicio
// u otro del mismo movimiento). Menos de 2 series pendientes no vuelven (⚪ criterio de Gofio: una suelta no merece la máquina).
export const MIN_QUEDO = 2;
export function quedoEnVentana({ sesiones = [], series = [], hoy, catalogo = CATALOGO }) {
  const desde = sumarDias(hoy, -(VENTANA - 1));
  const enVentana = sesiones.filter((s) => s.fecha >= desde && s.fecha < hoy && s.plan?.length).sort((a, b) => (a.inicio ?? 0) - (b.inicio ?? 0) || (a.fecha < b.fecha ? -1 : 1));
  const patronDe = (id) => (catalogo[id] ?? ejercicio(id, catalogo))?.patron;
  const porId = new Map();
  for (const s of enVentana) {
    const suyas = series.filter((x) => x.sesionId === s.id);
    s.plan.forEach((p, k) => {
      const hechas = suyas.filter((x) => x.slot === k).length;
      const faltan = (p.series ?? 0) + (p.quitadas ?? 0) - hechas;
      // Lo que hiciste después, en esa sesión o en otra (el mismo ejercicio u otro de su movimiento), ya lo cubre.
      const t = Math.max(0, ...suyas.filter((x) => x.slot === k).map((x) => x.ts ?? 0), s.inicio ?? 0);
      const despues = series.some((x) => x.ts > t && x.fecha >= desde && x.fecha < hoy && (x.ejercicioId === p.ej || patronDe(x.ejercicioId) === patronDe(p.ej))
        && !(x.sesionId === s.id && x.slot === k));
      if (faltan >= MIN_QUEDO && !despues) porId.set(p.ej, { ej: p.ej, series: faltan, repMin: p.repMin, repMax: p.repMax, fecha: s.fecha });
      else porId.delete(p.ej);
    });
  }
  return [...porId.values()];
}

// Lo que te quedó y Gofio te propone sumar a tu día (G269, con «Añadir a hoy»: tu día no cambia solo): lo que está fresco
// (ninguno de sus principales se recupera), aún le falta a alguno de sus principales después de tu día y no es del mismo
// movimiento que algo de tu día. Como mucho 2 ejercicios (⚪: más máquinas, más paseos), los que más aportan: el músculo que
// más falta, fresco y atrasado, por minuto (a una mano, la serie dura un tercio más). Con el músculo que más falta y no con la
// suma, para que un multiarticular no gane solo por repartirse en más músculos.
export const MAX_QUEDO = 2;
export function loQueQuedo({ dia, quedo, deuda, relativa, frescura, catalogo = CATALOGO }) {
  const ej = (id) => catalogo[id] ?? ejercicio(id, catalogo);
  const ap = volumen(dia, catalogo);
  const patrones = new Set(dia.map((e) => ej(e.ej)?.patron));
  const vale = (e) => Math.max(0, ...Object.entries(e.musculos).map(([m, f]) => f * frescura[m] * (relativa[m] || 0)
    * (ap[m] < deuda[m] ? Math.min(1, (deuda[m] - ap[m]) / f) : 0))) / (e.unilateral ? 4 / 3 : 1);
  return quedo.filter((q) => {
    const e = ej(q.ej); if (!e || patrones.has(e.patron) || dia.some((x) => x.ej === q.ej)) return false;
    const princ = Object.entries(e.musculos).filter(([, f]) => f === 1).map(([m]) => m);
    return princ.every((m) => frescura[m] > 0) && princ.some((m) => frescura[m] === 1 && deuda[m] - ap[m] >= 1);
  }).map((q) => { const b = slotNuevo(q.ej, catalogo); const e = ej(q.ej);
    // Las series: las que te quedaron, sin pasar de lo que aún le falta a su músculo principal.
    const falta = Math.max(...Object.entries(e.musculos).filter(([, f]) => f === 1).map(([m]) => deuda[m] - ap[m]));
    return { ej: q.ej, series: Math.max(MIN_QUEDO, Math.min(q.series, Math.round(falta))), repMin: q.repMin ?? b.repMin, repMax: q.repMax ?? b.repMax, fecha: q.fecha, v: vale(e) }; })
    .sort((a, b) => b.v - a.v).slice(0, MAX_QUEDO).map(({ v, ...x }) => x);
}

/** G219 · El nombre de una molienda a tu medida según lo que lleva: brazo, brazo y hombro, pierna, torso o cuerpo entero. */
const GRUPO_NOMBRE = { pierna: ['cuadriceps', 'isquios', 'gluteo', 'gemelos', 'aductores', 'tibial'], brazo: ['biceps', 'triceps', 'antebrazo'], hombro: ['hombro-anterior', 'hombro-lateral', 'hombro-posterior'], torso: ['pecho', 'dorsal', 'trapecio', 'lumbares'] };
export function nombreMedida(ejercicios, catalogo = CATALOGO) {
  const v = volumen(ejercicios, catalogo);
  const suma = (ms) => ms.reduce((s, m) => s + (v[m] ?? 0), 0);
  const g = Object.fromEntries(Object.entries(GRUPO_NOMBRE).map(([k, ms]) => [k, suma(ms)]));
  const total = Object.values(g).reduce((s, x) => s + x, 0) || 1;
  if (g.brazo / total >= 0.45) return g.hombro / total >= 0.2 ? 'Brazo y hombro' : 'Brazo';
  if (g.pierna / total >= 0.6) return 'Pierna';
  if ((g.torso + g.hombro + g.brazo) / total >= 0.8) return 'Torso';
  return 'Cuerpo entero';
}

/** R15.8 · El porqué: el músculo al que más ayuda la sesión elegida y cuántas series le faltan. */
function motivo(ap, deuda, relativa, frescura) {
  let m = null, mejor = -1;
  for (const k of IDS_MUSCULOS) {
    const v = Math.min(ap[k], deuda[k]) * frescura[k] * (relativa[k] || 0);
    if (v > mejor) { mejor = v; m = k; }
  }
  return { musculo: mejor > 0 ? m : null, faltan: m ? r5(deuda[m]) : 0 };
}

/**
 * R15.7 · Sesión combinada: los multiarticulares de los músculos más atrasados, hasta llenar el tiempo
 * (≈ 3 min por serie) y sin pasar de ~11 fraccionales por músculo (R10). Si sobra tiempo, aislamiento.
 * No entra un ejercicio cuyos músculos principales estén todos cansados (R15.2), ni dos del mismo patrón.
 */
export function sesionCombinada({ pendientes, deuda, relativa, frescura, minutos = 75, porSerie = 3, quedoSinHacer = [], yaHechos = new Set(), lista = EJERCICIOS, catalogo = CATALOGO }) {
  const maxSeries = Math.floor(minutos / porSerie);   // G268: con tu ritmo
  const resto = { ...deuda };
  const carga = Object.fromEntries(IDS_MUSCULOS.map((m) => [m, 0]));
  const vistos = new Set();
  const base = pendientes.flatMap((d) => d.ejercicios).filter((e) => !vistos.has(e.ej) && vistos.add(e.ej));
  // G219 · Variedad: lo que ya hiciste esta semana se cambia por otro del mismo movimiento que no hayas hecho (R22:
  // mismo patrón y músculos parecidos; mejor un ejercicio distinto que el mismo con otro material, como en G216). Si no
  // hay ninguno, puede entrar igual, pero detrás de lo que no has hecho.
  const usados = new Set(base.map((e) => e.ej));
  const candidatos = base.map((e) => {
    if (!yaHechos.has(e.ej)) return e;
    const her = new Set(hermanos(e.ej, lista, catalogo).map((x) => x.id));
    const alt = sustitutos(e.ej, lista, catalogo)
      .filter((x) => x.mismoPatron && x.parecido >= 0.8 && !x.oculto && !x.propio && !yaHechos.has(x.id) && !usados.has(x.id) && catalogo[x.id])
      .sort((a, b) => her.has(a.id) - her.has(b.id) || b.parecido - a.parecido)[0];
    if (!alt) return { ...e, repetido: true };
    usados.add(alt.id);
    return { ...e, ej: alt.id, variedadDe: e.ej };
  });
  const elegidos = [];
  let total = 0;
  // G133 · Lo que se quedó sin hacer la última vez pasa delante (si sus músculos están frescos).
  const extra = (e) => (quedoSinHacer.includes(e.ej) ? 1.5 : 1) * (e.repetido ? 0.6 : 1);   // G219: lo repetido, detrás
  const ganancia = (e, n) => extra(e) * Object.entries(ejercicio(e.ej, catalogo).musculos)
    .reduce((s, [m, f]) => s + Math.min(f * n, resto[m]) * frescura[m] * (relativa[m] || 0), 0);
  const cabe = (e, n) => Object.entries(ejercicio(e.ej, catalogo).musculos).every(([m, f]) => carga[m] + f * n <= TOPE_SESION + 1e-9);
  for (const tipo of ['multi', 'aislamiento']) {
    for (;;) {
      let best = null;
      for (const e of candidatos) {
        const ej = ejercicio(e.ej, catalogo);
        if (elegidos.some((x) => x.ej === e.ej || ejercicio(x.ej, catalogo).patron === ej.patron) || ej.tipo !== tipo) continue;
        // No se repite como músculo principal uno que está cansado (R15.2), ni entra si alguno de sus principales
        // aún se recupera (R15.9, G133: nada de hack dos días seguidos).
        const principales = Object.entries(ej.musculos).filter(([, f]) => f === 1);
        if (principales.every(([m]) => frescura[m] < 1) || principales.some(([m]) => frescura[m] === 0)) continue;
        let n = Math.min(e.series, maxSeries - total);
        while (n > 0 && !cabe(e, n)) n--;
        if (n < 2) continue;
        const g = ganancia(e, n) / n; // rendimiento por serie
        if (g > 0 && (!best || g > best.g)) best = { e, n, g };
      }
      if (!best) break;
      const { repetido, ...sinMarca } = best.e;
      elegidos.push({ ...sinMarca, series: best.n });
      total += best.n;
      for (const [m, f] of Object.entries(ejercicio(best.e.ej, catalogo).musculos)) { carga[m] += f * best.n; resto[m] = Math.max(0, resto[m] - f * best.n); }
      if (total >= maxSeries) break;
    }
  }
  return elegidos;
}

// ── G219 · Variedad en tus días ────────────────────────────────────────────────────────────────────────
// Si un ejercicio de hoy lo hiciste hace 3 días o menos, Gofio te propone otro del mismo movimiento que no hayas hecho
// estos 7 días (R22: mismo patrón y músculos parecidos; mejor uno distinto que el mismo con otro material, G216). Los
// músculos y las series no cambian, así que la cuenta de la semana tampoco. Si eliges el de tu rutina, se respeta.
// Los 3 días son criterio de Gofio (⚪): lo justo para no repetir la prensa del jueves el sábado.
export const DIAS_VARIEDAD = 3;
export const OLVIDO = 14; // días sin hacer un día de tu rutina para que le toque (⚪ G220)
export function variar(ejercicios, series, hoy, { lista = EJERCICIOS, catalogo = CATALOGO } = {}) {
  const ultima = new Map();
  for (const s of series) if (s.fecha < hoy && (!ultima.has(s.ejercicioId) || s.fecha > ultima.get(s.ejercicioId))) ultima.set(s.ejercicioId, s.fecha);
  const desde = sumarDias(hoy, -(VENTANA - 1));
  const usados = new Set(ejercicios.map((e) => e.ej));
  return ejercicios.map((e) => {
    const f = ultima.get(e.ej);
    if (!f || diasEntre(f, hoy) > DIAS_VARIEDAD || !catalogo[e.ej]) return e;
    const her = new Set(hermanos(e.ej, lista, catalogo).map((x) => x.id));
    const alt = sustitutos(e.ej, lista, catalogo)
      .filter((x) => x.mismoPatron && x.parecido >= 0.8 && !x.oculto && !x.propio && catalogo[x.id] && !usados.has(x.id) && !(ultima.get(x.id) >= desde))
      .sort((a, b) => her.has(a.id) - her.has(b.id) || b.parecido - a.parecido)[0];
    if (!alt) return e;
    usados.add(alt.id);
    return { ...cambiarHueco(e, alt.id, catalogo), original: e.ej, variando: { de: e.ej, fecha: f } };
  });
}
