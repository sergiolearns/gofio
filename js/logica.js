// Une el cerebro (las reglas) con los datos guardados: qué toca hoy, cuánto peso, qué viene después.
import * as G from './cerebro/index.js';
import * as D from './datos.js';

export const estado = { ajustes: {}, sesiones: [], series: [], notas: {}, pesos: [], comidas: [], alimentos: [], ollas: [], dias: {}, pasos: {}, predicciones: [], revisiones: [] };

// R24 · Descanso entre series (libro v1.1): 2:30 en multiarticulares y 1:30 en aislamiento por defecto.
export const DESCANSO_POR_DEFECTO = { multi: 150, aislamiento: 90 };

export const ajuste = (clave) => {
  const a = estado.ajustes;
  switch (clave) {
    case 'plantilla': return a.plantilla ?? G.PLANTILLA_SERGIO;
    case 'escalones': return { ...G.ESCALONES_POR_DEFECTO, ...(a.escalones ?? {}) };
    // G123 · El material del gimnasio. Si venías de los escalones de antes, se respetan mancuernas, placas, poleas y lastre.
    case 'material': {
      const v = a.escalones ?? {};
      const viejo = Object.fromEntries([['mancuernas', v.mancuernas], ['placas', v.maquina], ['polea', v.polea], ['lastre', v.lastre]].filter(([, x]) => x != null));
      return { ...G.MATERIAL_POR_DEFECTO, ...viejo, ...(a.material ?? {}) };
    }
    case 'cargas': return a.cargas ?? {};   // G123 · «Se carga con» de cada máquina: { ejId: 'discos' | 'placas' }
    case 'descanso': return { ...DESCANSO_POR_DEFECTO, ...(a.descanso ?? {}) };
    case 'minutos': return a.minutos ?? 75;
    case 'objetivo': return a.objetivo ?? 'recomposicion';
    case 'diasPorSemana': return a.diasPorSemana ?? null;
    case 'cargasIniciales': return a.cargasIniciales ?? {};
    case 'perfil': return a.perfil ?? {};
    case 'recordatorio': return a.recordatorio ?? true;
    case 'tostar': return a.tostar ?? true;            // R30: Tostar antes de moler (G115)
    case 'tostarModo': return a.tostarModo ?? 'cuerpo';
    case 'comoLoHago': return a.comoLoHago ?? {};        // G178 · agarre, manos, pies… de cada ejercicio: { ejId: { agarre: 'Neutro' } }
    case 'esfuerzo': return a.esfuerzo ?? 'margen';       // G178 · cómo aprietas: 'margen' | 'tope' | 'ultima'
    case 'esfuerzoPor': return a.esfuerzoPor ?? {};       // G178 · y por ejercicio, si lo cambiaste en su ficha: { ejId: 'tope' }
    case 'misEjercicios': return a.misEjercicios ?? [];   // G178 · los ejercicios creados por ti
    case 'cuidar': return { partes: [], nota: '', ...(a.cuidar ?? {}) };   // G188 · lo que te molesta o tienes que cuidar
    default: return a[clave];
  }
};
export async function ponerAjuste(clave, valor) { estado.ajustes[clave] = valor; await D.ponerAjuste(clave, valor); }

export async function arrancar() {
  // G182 · Lo guardado con ejercicios que ya se unieron a otro (jalón estrecho neutro…) se traduce aquí, sin reescribir nada.
  Object.assign(estado, G.ponerAlDia(await D.cargar()));
  // G178 · Tus ejercicios entran en el catálogo antes de pintar nada.
  for (const e of ajuste('misEjercicios')) { try { G.registrarEjercicio(e); } catch { /* uno roto no tumba la app */ } }
}
/** G178 · Cómo haces un ejercicio (en una frase), y guardarlo. */
/** Lo elegido para un ejercicio: lo tuyo manda; si no, lo que trae el hueco de la rutina (mientras no lo hayas cambiado por otro). */
export const comoElegido = (ejId, hueco = null) => ({ ...(hueco?.como && !hueco.original ? hueco.como : {}), ...(ajuste('comoLoHago')[ejId] ?? {}) });
export const comoHago = (ejId, hueco = null) => G.comoTexto(G.ejercicio(ejId), comoElegido(ejId, hueco));
export async function ponerComo(ejId, clave, valor) { const t = { ...ajuste('comoLoHago') }; t[ejId] = { ...(t[ejId] ?? {}), [clave]: valor }; await ponerAjuste('comoLoHago', t); }
/** G178 · Cómo aprietas en un ejercicio: lo suyo si lo cambiaste en su ficha; si no, lo de todos. */
/** G201 · Con «Empiezo», el primer mes es «con margen» (⚪). */
export const esfuerzoFijo = () => G.esfuerzoFijo(ajuste('nivel'), ajuste('inicioFecha'), hoy());
export const modoEsfuerzo = (ejId) => (esfuerzoFijo() ? 'margen' : ajuste('esfuerzoPor')[ejId] ?? ajuste('esfuerzo'));
export async function ponerEsfuerzo(modo, ejId = null) {
  if (!ejId) return ponerAjuste('esfuerzo', modo);
  const t = { ...ajuste('esfuerzoPor') }; if (modo == null) delete t[ejId]; else t[ejId] = modo;
  return ponerAjuste('esfuerzoPor', t);
}
/** G178 · Guardar un ejercicio propio (nuevo o cambiado). */
export async function guardarEjercicioPropio(def) {
  const e = G.ejercicioPropio({ id: def.id ?? `mio-${Date.now().toString(36)}`, ...def });
  G.registrarEjercicio(e);
  await ponerAjuste('misEjercicios', [...ajuste('misEjercicios').filter((x) => x.id !== e.id), e]);
  return e;
}
/** G182 · Borrar un ejercicio tuyo: deja de salir en las listas. Lo apuntado con él se conserva. */
export async function borrarEjercicioPropio(id) {
  const e = ajuste('misEjercicios').find((x) => x.id === id); if (!e) return;
  const oculto = { ...e, oculto: true };
  G.registrarEjercicio(oculto);
  await ponerAjuste('misEjercicios', ajuste('misEjercicios').map((x) => (x.id === id ? oculto : x)));
}
export const misEjercicios = () => ajuste('misEjercicios').filter((e) => !e.oculto);

export const hoy = () => G.hoyLocal();
export const sesionesHechas = () => estado.sesiones.filter((s) => s.estado === 'hecha');
export const sesionEnCurso = () => estado.sesiones.find((s) => s.estado === 'en-curso') ?? null;
export const seriesDe = (sesionId) => estado.series.filter((s) => s.sesionId === sesionId);
const idsHechas = () => new Set(sesionesHechas().map((s) => s.id));
export const seriesHechas = () => { const ids = idsHechas(); return estado.series.filter((s) => ids.has(s.sesionId)); };
// G229 · Mancuernas «las dos juntas»: quien apunta la suma de las dos (Ajustes). Los pesos se guardan como los apuntas;
// lo que cambia es el salto (el doble: cada mancuerna sube a la vez) y el texto. Por defecto, cada una.
export const mancuernasJuntas = () => ajuste('mancuernasJuntas') === true;
const juntasEn = (ej) => ej?.equipo === 'mancuernas' && !G.unaMancuerna(ej) && mancuernasJuntas();
/** G259 · Cómo se apunta el peso de unas mancuernas: 'una' (una sola mancuerna), 'dos' (las dos juntas), 'cada' o null. */
export const modoMancuernas = (ej) => (ej?.equipo !== 'mancuernas' ? null : G.unaMancuerna(ej) ? 'una' : mancuernasJuntas() ? 'dos' : 'cada');
export const escalonDe = (ejId) => {
  const ej = G.ejercicio(ejId), e = G.escalonDeEjercicio(ej, ajuste('material'), ajuste('cargas')[ejId]);
  if (!juntasEn(ej)) return e;
  return Array.isArray(e) ? e.map((x) => x * 2) : typeof e === 'number' ? e * 2 : e;
};
/** La unidad del peso de un ejercicio, como se apunta. */
export const unidadPeso = (ej) => (ej.lastre ? 'kg de lastre' : ({ una: 'kg la mancuerna', dos: 'kg las dos', cada: 'kg cada mancuerna' })[modoMancuernas(ej)] ?? 'kg');
/** «cada una» o «las dos», detrás de un peso de mancuernas. */
export const cadaUna = (ej) => ({ dos: ' las dos', cada: ' cada una' })[modoMancuernas(ej)] ?? '';
/** G259 · Las series con mancuernas que hay guardadas (también las de una molienda a medias). */
export const seriesConMancuernas = () => estado.series.filter((x) => { const e = G.ejercicio(x.ejercicioId); return e?.equipo === 'mancuernas' && !G.unaMancuerna(e) && x.peso != null; });
/**
 * G259 · Cambiar «Mancuernas: apuntas las dos juntas». Lo guardado no lleva cómo se apuntó, así que se pregunta: `antes`
 * es cómo estaban apuntadas hasta hoy ('cada' o 'dos'). Si no coincide con lo nuevo, se pasan todas (series, bajadas y
 * pesos de partida) a lo nuevo: ×2 de cada una a las dos, ÷2 al revés. Si coincide, no se toca nada (solo se corrige la
 * etiqueta). Antes el interruptor solo cambiaba la etiqueta: «50 kg las dos» se leía como «50 kg cada una».
 */
export async function cambiarModoMancuernas(juntas, antes) {
  const f = antes === (juntas ? 'cada' : 'dos') ? (juntas ? 2 : 0.5) : 1;
  let n = 0;
  if (f !== 1) {
    const r = (w) => Math.round(w * f * 100) / 100;
    for (const x of seriesConMancuernas()) {
      x.peso = r(x.peso);
      if (x.bajadas?.length) x.bajadas = x.bajadas.map((b) => ({ ...b, peso: b.peso != null ? r(b.peso) : b.peso }));
      await D.guardar('series', x); n++;
    }
    const ci = { ...ajuste('cargasIniciales') };
    for (const k of Object.keys(ci)) { const e = G.ejercicio(k); if (e?.equipo === 'mancuernas' && !G.unaMancuerna(e) && ci[k] != null) ci[k] = r(ci[k]); }
    await ponerAjuste('cargasIniciales', ci);
  }
  await ponerAjuste('mancuernasJuntas', juntas);
  await ponerAjuste('planFijo', null);
  return { convertidas: n, factor: f };
}
/** G123 · Cómo se carga un ejercicio ('discos', 'placas' o null si no es una máquina). */
export const cargaDe = (ejId) => { const e = G.ejercicio(ejId); return e.equipo === 'maquina' ? (ajuste('cargas')[ejId] ?? e.carga ?? 'placas') : null; };
// G201 · En tu rutina hecha a mano, cada ejercicio puede llevar su descanso: «largo» o «corto» (los dos de Ajustes).
export const descansoDe = (ejId, slot = null) => ajuste('descanso')[slot?.descanso ? (slot.descanso === 'largo' ? 'multi' : 'aislamiento') : G.ejercicio(ejId).tipo === 'multi' ? 'multi' : 'aislamiento'];

/**
 * La última vez que se hizo un ejercicio (en una sesión terminada): sus series en orden.
 * G183 · Con `como` («agarre neutro, manos juntas») se mira la última vez que se hizo ASÍ: el peso no es el mismo con otro
 * agarre. Si nunca se hizo así, vale la última de cualquier forma y se avisa (`otroComo`: cómo fue esa vez). Una serie
 * antigua sin etiqueta vale para cualquiera: no se sabe cómo se hizo.
 */
export function ultimaVez(ejId, antesDe = Infinity, { sinDiaMalo = false, como = null } = {}) {
  if (como) {
    const asi = G.hechoAsi(como);
    if (estado.series.some((x) => x.ejercicioId === ejId && idsHechas().has(x.sesionId) && x.ts < antesDe && asi(x))) return ultimaVezDe(ejId, antesDe, sinDiaMalo, asi);
    const uv = ultimaVezDe(ejId, antesDe, sinDiaMalo, () => true);
    return uv ? { ...uv, otroComo: uv.series.at(-1).como ?? '' } : null;
  }
  return ultimaVezDe(ejId, antesDe, sinDiaMalo, () => true);
}
function ultimaVezDe(ejId, antesDe, sinDiaMalo, vale) {
  let ids = idsHechas();
  // R21: un día malo lleva más margen a propósito; para progresar (R12) se mira la última sesión normal, si la hay.
  // Lo mismo con la semana de descarga (R13): su −10 % y su margen no hacen subir ni bajar el peso de después.
  if (sinDiaMalo) {
    const normales = new Set(sesionesHechas().filter((x) => x.modo !== 'dia-malo' && x.modo !== 'descarga').map((x) => x.id));
    if (estado.series.some((x) => x.ejercicioId === ejId && normales.has(x.sesionId) && x.ts < antesDe && vale(x))) ids = normales;
  }
  const s = estado.series.filter((x) => x.ejercicioId === ejId && ids.has(x.sesionId) && x.ts < antesDe && vale(x));
  if (!s.length) return null;
  const sesionId = s[s.length - 1].sesionId;
  const series = s.filter((x) => x.sesionId === sesionId).sort((a, b) => a.ts - b.ts);
  // G136 · Las series que tocaban esa vez (sin la ñapa, con las que dejaste sin hacer): R12 solo sube si las hiciste todas.
  const hueco = estado.sesiones.find((x) => x.id === sesionId)?.plan?.[series[0].slot];
  const previstas = hueco ? hueco.series + (hueco.quitadas ?? 0) - (hueco.extra ?? 0) : null;
  return { sesionId, fecha: series[0].fecha, peso: series[series.length - 1].peso, series, previstas };
}

/** R14 · La vuelta según las fechas de sesiones terminadas. */
export const vueltaHoy = () => G.vuelta(sesionesHechas().map((s) => s.fecha), hoy(), { inicioSuave: G.empiezaSuave(ajuste('nivel')) });

/**
 * La prescripción de un ejercicio: peso, repeticiones de cada serie y RIR objetivo.
 * R12 (doble progresión) sobre la última vez → R14 (vuelta) → R21 (día malo) si toca.
 */
export function prescripcion(slot, vuelta = vueltaHoy()) {
  const ej = G.ejercicio(slot.ej);
  const escalon = escalonDe(slot.ej);
  const uv = ultimaVez(slot.ej, Infinity, { sinDiaMalo: true, como: comoHago(slot.ej, slot) });   // G183 · la última vez que lo hiciste así
  let p;
  if (uv) {
    const r = G.proximaVez({ peso: uv.peso, series: uv.series, repMin: slot.repMin, repMax: slot.repMax, tipo: ej.tipo, escalon, previstas: uv.previstas });
    p = { peso: r.peso, accion: r.accion, rir: r.rir, reps: Array.from({ length: slot.series }, (_, i) => r.reps[i] ?? r.reps[r.reps.length - 1] ?? slot.repMin), otraVez: uv };
  } else {
    const inicial = ajuste('cargasIniciales')[slot.ej];
    p = { peso: inicial ?? null, accion: inicial != null ? 'inicial' : 'primera', rir: G.rirObjetivo(ej.tipo), reps: Array(slot.series).fill(slot.repMin), otraVez: null };
    // G187 (R22 v1.10) · Primera vez con esta variante: si hiciste otra del mismo movimiento y hay estudio que las relacione,
    // el primer peso sale de ahí (redondeado hacia abajo a lo que se monta). Si no, lo pones tú.
    if (inicial == null) {
      const otras = new Set(G.hermanos(slot.ej).filter((h) => h.id !== slot.ej).map((h) => h.id));
      const ult = estado.series.filter((x) => otras.has(x.ejercicioId) && x.peso != null && idsHechas().has(x.sesionId)).sort((a, b) => b.ts - a.ts)[0];
      // G229 · Con «las dos juntas», la cuenta se hace con el peso de cada una y se devuelve como lo apuntas.
      const aCada = (id, w) => (juntasEn(G.ejercicio(id)) ? w / 2 : w), deCada = (id, w) => (w != null && juntasEn(G.ejercicio(id)) ? w * 2 : w);
      const conv = ult ? deCada(slot.ej, G.pesoDesde(ult.ejercicioId, aCada(ult.ejercicioId, ult.peso), slot.ej)) : null;
      if (conv != null && conv > 0) {
        const peso = G.redondearAEscalon(conv, escalon, 'abajo');
        if (peso > 0) p = { ...p, peso, accion: 'desde', desde: { ej: ult.ejercicioId, peso: ult.peso, reps: ult.reps } };
      }
    }
  }
  p.series = slot.series;
  // v1.13 (G215) · Si la vuelta general es suave pero este ejercicio lleva semanas sin hacerse, manda la de este ejercicio.
  if (uv && (vuelta.tipo === 'normal' || vuelta.tipo === 'media')) {
    const ve = G.vueltaEjercicio(uv.fecha, hoy());
    if (ve.tipo === 'larga-ej' || (ve.tipo === 'media' && vuelta.tipo === 'normal')) vuelta = { ...vuelta, ...ve };
  }
  let conVuelta = G.aplicarVuelta(p, vuelta, escalon);
  // R13 · Semana de descarga: la mitad de series, −10 % y dos más de margen (no se suma a una vuelta larga, que ya afloja).
  if (descargaActiva() && vuelta.tipo !== 'larga' && !slot.diaMalo) conVuelta = { ...G.aplicarDescarga(conVuelta, escalon), descarga: true };
  if (vuelta.tipo === 'larga' || conVuelta.descarga) conVuelta.reps = conVuelta.reps.slice(0, conVuelta.series);
  if (slot.diaMalo) { conVuelta.rir = slot.rir; conVuelta.series = slot.series; conVuelta.reps = conVuelta.reps.slice(0, slot.series); }
  return { ...conVuelta, vuelta: vuelta.tipo };
}

/** R15 · Qué toca hoy (y el porqué), con la plantilla del usuario. */
export function planDeHoy(fecha = hoy(), ahora = Date.now()) {
  const plantilla = ajuste('plantilla');
  // v1.13 (G215) · El plan del día se fija la primera vez que lo ves: no cambia a media tarde porque pasen horas. Se vuelve
  // a calcular si cambia algo de verdad (una molienda nueva o apuntada, tu rutina, los días o los minutos).
  const huella = `${fecha}|${sesionesHechas().map((s) => s.id).join(',').length}|${sesionesHechas().length}|${JSON.stringify(plantilla).length}|${ajuste('diasPorSemana')}|${ajuste('minutos')}`;
  const fijo = estado.ajustes.planFijo;
  let plan;
  if (fecha === hoy() && fijo?.huella === huella && fijo.plan) plan = fijo.plan;
  else {
    plan = G.planificar({
      plantilla, series: seriesHechas(), sesiones: sesionesHechas(), hoy: fecha, ahora,
      diasPorSemana: ajuste('diasPorSemana'), diasPorDefecto: ajuste('diasDisponibles') ?? 3, minutos: ajuste('minutos'), porSerie: ritmo(),
      quedoSinHacer: quedoSinHacer(fecha),
    });
    if (fecha === hoy()) { try { ponerAjuste('planFijo', { huella, plan: JSON.parse(JSON.stringify(plan)) }); } catch { /* sin guardar, se calcula otra vez */ } }
  }
  // v1.13 (G215) · «Hoy, descanso»: la propuesta de siempre va dentro, para «Entrenar igual».
  if (plan.tipo === 'descanso') {
    const pr = plan.propuesta;
    const ejs = pr.tipo === 'combinada' ? pr.ejercicios : G.diaDe(plantilla, pr.diaId).ejercicios.filter((e) => !(pr.fuera ?? []).includes(e.ej));
    return { ...plan, nombre: 'Hoy, descanso', ejercicios: [], propuesta: { ...pr, nombre: pr.tipo === 'combinada' ? pr.nombre ?? 'A tu medida' : G.diaDe(plantilla, pr.diaId).nombre, ejercicios: ejs } };
  }
  // G133 · Del día de la plantilla salen los ejercicios cuyos músculos principales aún se recuperan.
  const ejercicios = plan.tipo === 'combinada' ? plan.ejercicios : G.diaDe(plantilla, plan.diaId).ejercicios.filter((e) => !(plan.fuera ?? []).includes(e.ej));
  return { ...plan, nombre: plan.tipo === 'combinada' ? plan.nombre ?? 'A tu medida' : G.diaDe(plantilla, plan.diaId).nombre, ejercicios };
}

/** G268 · Tus minutos por serie, medidos en tus moliendas (3 sin historial). */
export const ritmo = () => G.ritmoPorSerie(sesionesHechas(), seriesHechas());
/** G133 · Lo que se quedó sin hacer (series pendientes o quitadas). G269: de toda tu semana rodante, no solo de la última sesión. */
export const quedoSinHacer = (fecha = hoy()) => G.quedoEnVentana({ sesiones: sesionesHechas(), series: seriesHechas(), hoy: fecha }).map((q) => q.ej);

// Nombres cortos para hablar de tú a tú.
const CORTO = { pecho: 'pecho', dorsal: 'espalda', 'hombro-anterior': 'hombro', 'hombro-lateral': 'hombro', 'hombro-posterior': 'hombro de atrás',
  biceps: 'bíceps', triceps: 'tríceps', cuadriceps: 'cuádriceps', isquios: 'isquios', gluteo: 'glúteo', gemelos: 'gemelos', abdomen: 'abdomen',
  trapecio: 'trapecio', lumbares: 'lumbares', antebrazo: 'antebrazo', aductores: 'aductores', tibial: 'tibial' };
export const musculoCorto = (m) => CORTO[m] ?? m;

// Lo que va corto, dicho como en casa (El alma: «Te toca: la pierna va corta estos días.»).
const VA_CORTO = { pecho: 'el pecho va corto', dorsal: 'la espalda va corta', 'hombro-anterior': 'el hombro va corto', 'hombro-lateral': 'el hombro va corto',
  'hombro-posterior': 'el hombro de atrás va corto', biceps: 'el bíceps va corto', triceps: 'el tríceps va corto', cuadriceps: 'la pierna va corta',
  isquios: 'la pierna va corta', gluteo: 'el glúteo va corto', gemelos: 'los gemelos van cortos', abdomen: 'el abdomen va corto',
  trapecio: 'el trapecio va corto', lumbares: 'los lumbares van cortos', antebrazo: 'el antebrazo va corto', aductores: 'los aductores van cortos', tibial: 'el tibial va corto' };

/** G133 · Qué se está recuperando, dicho corto: lo que ha sacado ejercicios de hoy (G136: «la pierna» solo si es la pierna). */
export function frasePierna(plan) {
  const PIERNA = ['cuadriceps', 'isquios', 'gluteo'];
  const rec = plan.recuperando ?? [];
  const culpables = [...new Set((plan.fuera ?? []).flatMap((id) => Object.entries(G.ejercicio(id).musculos).filter(([m, f]) => f >= 1 && rec.includes(m)).map(([m]) => m)))];
  const ms = culpables.length ? culpables : rec;
  if (ms.length && ms.every((m) => PIERNA.includes(m))) return 'la pierna';
  return ms.some((m) => PIERNA.includes(m)) ? 'lo de estos días' : 'lo de ayer';
}
/** R15.8 · El porqué en una frase corta. */
/** G269 · «los gemelos del sábado y el abdomen del viernes». */
export function listaQuedo(quedo, fecha = hoy()) {
  const cuando = (f) => (G.diasEntre(f, fecha) === 1 ? 'de ayer' : `del ${G.NOMBRE_DIA[G.diaSemana(f)]}`);
  const xs = quedo.map((q) => { const e = G.ejercicio(q.ej); const m = Object.entries(e.musculos).find(([, f]) => f === 1)?.[0];
    return `${m ? (DEL[m] ?? musculoCorto(m)) : G.nombreCorto(e).toLowerCase()} ${cuando(q.fecha)}`; });
  return xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0];
}
const DEL = { pecho: 'el pecho', dorsal: 'la espalda', 'hombro-anterior': 'el hombro', 'hombro-lateral': 'el hombro', 'hombro-posterior': 'el hombro de atrás',
  biceps: 'el bíceps', triceps: 'el tríceps', cuadriceps: 'el cuádriceps', isquios: 'los isquios', gluteo: 'el glúteo', gemelos: 'los gemelos', abdomen: 'el abdomen',
  trapecio: 'el trapecio', lumbares: 'los lumbares', antebrazo: 'el antebrazo', aductores: 'los aductores', tibial: 'el tibial' };
export function porQue(plan) {
  const { musculo } = plan.motivo ?? {};
  if (plan.razon === 'semana-hecha') return plan.tusDias ? `En estos 7 días ya hiciste tus ${plan.tusDias}: lo de hoy, de regalo.` : 'En estos 7 días ya hiciste casi todo: lo de hoy, de regalo.';
  if (plan.razon === 'reparto') return `Con ${plan.tusDias} días a la semana, mejor repartidos: hoy toca aire.`;
  if (plan.razon === 'todo-cansado' || plan.tipo === 'descanso') return 'Todo se recupera aún: hoy tocaría descansar.';
  if (!musculo) return 'En estos 7 días ya hiciste casi todo: lo de hoy, de regalo.';
  if (plan.razon === 'recuperacion') return `A tu medida, con lo fresco: ${frasePierna(plan)} aún se recupera.`;
  // G269 · Tu día con lo que te quedó estos días.
  if (plan.tipo === 'dia' && plan.quedo?.length && !plan.fuera?.length) return `Te toca: ${VA_CORTO[musculo] ?? `${musculoCorto(musculo)} va corto`}. Y te quedó ${listaQuedo(plan.quedo)}.`;
  if (plan.tipo === 'dia' && plan.fuera?.length) {
    const n = plan.fuera.map((id) => G.ejercicio(id).nombre.toLowerCase());
    return `Hoy sin ${n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} ni ${n.at(-1)}`}: ${frasePierna(plan)} aún se recupera.`;
  }
  // v1.15 (G219) · A tu medida: tus días repetían lo que ya hiciste; hoy, lo que más te falta.
  if (plan.tipo === 'combinada') return `A tu medida: ${VA_CORTO[musculo] ?? `${musculoCorto(musculo)} va corto`} y tus días repetían lo que ya hiciste.`;
  return `Te toca: ${VA_CORTO[musculo] ?? `${musculoCorto(musculo)} va corto`} estos días.`;
}

/** Empieza una sesión con una lista de ejercicios. */
export async function empezarSesion({ diaId, nombre, ejercicios, modo = 'normal', libre = false }) {
  const vuelta = vueltaHoy();
  const s = {
    id: D.id(), fecha: hoy(), diaId, nombre, modo, vuelta: vuelta.tipo, inicio: Date.now(), fin: null, estado: 'en-curso',
    plan: ejercicios.map((e) => ({ ej: e.ej, series: e.series, repMin: e.repMin, repMax: e.repMax, ...(e.original ? { original: e.original } : {}), ...(e.como ? { como: e.como } : {}), ...(e.descanso ? { descanso: e.descanso } : {}), ...(e.anadido ? { anadido: true } : {}), ...(e.diaMalo ? { diaMalo: true, rir: e.rir } : {}), ...(e.bajada ? { bajada: e.bajada } : {}) })),
    ...(libre ? { libre: true } : {}),
  };
  // v1.1 (tablero 50) · Las superseries de tu rutina se quedan si los dos siguen juntos en la lista de hoy.
  ejercicios.forEach((e, k) => { if (e.conSiguiente && ejercicios[k + 1] && (e.conSiguiente === true || e.conSiguiente === ejercicios[k + 1].ej || e.conSiguiente === ejercicios[k + 1].original)) s.plan[k].conSiguiente = s.plan[k + 1].ej; });
  // La vuelta larga recorta series desde el principio (R14); la descarga, a la mitad (R13).
  if (vuelta.tipo === 'larga') s.plan = s.plan.map((p) => ({ ...p, series: Math.max(1, Math.round(p.series * vuelta.factorSeries)) }));
  else if (descargaActiva() && modo !== 'dia-malo') { s.modo = 'descarga'; s.plan = s.plan.map((p) => ({ ...p, series: Math.max(1, Math.round(p.series / 2)) })); }
  estado.sesiones.push(s);
  await D.guardar('sesiones', s);
  return s;
}
export async function guardarSesion(s) { await D.guardar('sesiones', s); }

/** Series ya hechas en un hueco (slot) de la sesión. */
export const seriesDelHueco = (sesion, i) => seriesDe(sesion.id).filter((x) => x.slot === i).sort((a, b) => a.ts - b.ts);
/**
 * G124 · El orden de la molienda: s.orden (lo que arrastras en «La molienda de hoy») sin perder ningún hueco. Los huecos
 * no se mueven en s.plan (las series guardadas apuntan a su número); solo cambia el orden en que se hacen.
 */
export function ordenDe(sesion) {
  const n = sesion.plan.length;
  const o = [...new Set((sesion.orden ?? []).filter((k) => Number.isInteger(k) && k >= 0 && k < n))];
  for (let k = 0; k < n; k++) if (!o.includes(k)) o.push(k);
  return o;
}
/** Un hueco que sigue en la molienda (los quitados por hoy, sin series, ya no se ven). */
export const huecoVivo = (sesion, k) => sesion.plan[k].series > 0 || seriesDelHueco(sesion, k).length > 0;
const pendiente = (sesion, i) => seriesDelHueco(sesion, i).length < sesion.plan[i].series;
/** El siguiente hueco con series pendientes, en el orden de la molienda, empezando por `desde` (incluido). */
export function siguienteHueco(sesion, desde = 0) {
  const o = ordenDe(sesion);
  const p = Math.max(0, o.indexOf(desde));
  for (let k = 0; k < o.length; k++) {
    const i = o[(p + k) % o.length];
    if (pendiente(sesion, i)) return i;
  }
  return -1;
}
/** El siguiente pendiente después de `i` (sin contarlo, salvo que sea el único que queda). */
export function siguienteTras(sesion, i) {
  const o = ordenDe(sesion);
  const p = o.indexOf(i);
  for (let k = 1; k <= o.length; k++) {
    const j = o[(p + k) % o.length];
    if (pendiente(sesion, j)) return j;
  }
  return -1;
}
/** G124 · «Hasta aquí»: el ejercicio se queda con las series hechas (lo que falte, la semana lo reparte). */
export function hastaAqui(sesion, k) {
  const h = seriesDelHueco(sesion, k).length;
  const slot = sesion.plan[k];
  if (slot.series > h) { slot.quitadas = (slot.quitadas ?? 0) + slot.series - h; slot.series = h; }
  if (sesion.prep?.i === k) delete sesion.prep;
}
/** G124 · «Quitar por hoy» dentro de la molienda: lo mismo que «Hasta aquí» (si no hay series, desaparece de la lista). */
export const quitarPorHoy = hastaAqui;
/** G124 · «Luego»: el ejercicio va al final del orden. */
export function mandarAlFinal(sesion, k) { sesion.orden = [...ordenDe(sesion).filter((x) => x !== k), k]; }

export async function guardarSerie(sesion, i, { peso, reps, rir, sobraban = null, bajadas = null, fallo = false }) {
  const s = { id: D.id(), sesionId: sesion.id, slot: i, ejercicioId: sesion.plan[i].ej, fecha: sesion.fecha, ts: Date.now(), peso, reps, rir };
  if (bajadas?.length) s.bajadas = bajadas.map((b) => ({ peso: b.peso, reps: b.reps }));   // v1.1 · la descendente (tablero 50)
  if (fallo && rir === 0) s.fallo = true;   // G263 · al fallo a propósito: la próxima vez no se lee como «no pudo con más»
  if (sobraban > 4) s.sobraban = sobraban;   // G183 · «¿Cuántas más?»: lo usa la siguiente serie (R29); la fuerza estimada sigue con el 4
  const como = comoHago(s.ejercicioId, sesion.plan?.[i]); if (como) s.como = como;   // G178 · el agarre, las manos o los pies de esa serie
  estado.series.push(s);
  await D.guardar('series', s);
  return s;
}
/** G124 · Corregir una serie ya guardada (tocando sus granos): peso, reps o reserva. */
export async function cambiarSerie(serie, { peso, reps, rir }) {
  Object.assign(serie, { peso, reps, rir });
  await D.guardar('series', serie);
}
export async function borrarSerie(serie) {
  estado.series = estado.series.filter((s) => s.id !== serie.id);
  await D.borrar('series', serie.id);
}

/**
 * G137, G139 (tablero 23) · «No era este»: a qué hueco van las series del hueco k si en realidad eran de `aEj`.
 * Si ese ejercicio ya está en la molienda (otro hueco), van con él y el hueco k se queda como no hecho; si no,
 * el hueco k pasa a ser de ese ejercicio. Pura, para probarla.
 */
export function destinoDe(sesion, k, aEj) {
  const otro = (sesion.plan ?? []).findIndex((p, i) => i !== k && p.ej === aEj);
  return otro >= 0 ? { slot: otro, cambiaPlan: false } : { slot: k, cambiaPlan: true };
}
/** G264 · El rango con el que está un ejercicio en tu rutina (el primero que aparezca), o null si no está. */
export function rangoEnTuRutina(ejId) {
  for (const d of ajuste('plantilla')?.dias ?? []) for (const e of d.ejercicios ?? []) if (e.ej === ejId && e.repMin != null) return { repMin: e.repMin, repMax: e.repMax };
  return null;
}
/** Lo que le pasa al hueco del plan cuando sus series eran de otro ejercicio: igual que «Otra maña» (recuerda el de la rutina). */
export function huecoCorregido(hueco, aEj) {
  const p = { ...G.cambiarHueco(hueco, aEj, undefined, { rangoDe: rangoEnTuRutina }), original: hueco.original ?? hueco.ej };
  if (p.original === aEj) delete p.original;
  return p;
}
/** G137, G139 (tablero 23) · «No era este»: las series de un hueco de una molienda pasan a otro ejercicio. Devuelve cuántas. */
export async function moverSeries(sesion, k, aEj) {
  const ss = seriesDelHueco(sesion, k);
  if (!ss.length || ss[0].ejercicioId === aEj) return 0;
  const { slot, cambiaPlan } = destinoDe(sesion, k, aEj);
  for (const x of ss) { x.ejercicioId = aEj; x.slot = slot; await D.guardar('series', x); }
  if (cambiaPlan && sesion.plan?.[k]) sesion.plan[k] = huecoCorregido(sesion.plan[k], aEj);
  await D.guardar('sesiones', sesion);
  return ss.length;
}
/** G137, G139 (tablero 23) · Borrar una molienda entera, con sus series. */
export async function borrarSesion(sesion) {
  for (const x of seriesDe(sesion.id)) await D.borrar('series', x.id);
  estado.series = estado.series.filter((x) => x.sesionId !== sesion.id);
  estado.sesiones = estado.sesiones.filter((x) => x.id !== sesion.id);
  await D.borrar('sesiones', sesion.id);
}

/**
 * G140 · «Moliendas pasadas»: las moliendas hechas, agrupadas por mes, de la más reciente a la más vieja. Pura.
 * De cada una: cuántas series, cuántos minutos y qué ejercicios (en el orden en que se hicieron).
 */
export function historial(sesiones, series) {
  const porSesion = new Map();
  for (const x of series) { if (!porSesion.has(x.sesionId)) porSesion.set(x.sesionId, []); porSesion.get(x.sesionId).push(x); }
  const meses = new Map();
  for (const s of [...sesiones].filter((x) => x.estado === 'hecha').sort((a, b) => b.inicio - a.inicio)) {
    const ss = (porSesion.get(s.id) ?? []).sort((a, b) => a.ts - b.ts);
    const mes = s.fecha.slice(0, 7);
    if (!meses.has(mes)) meses.set(mes, []);
    meses.get(mes).push({ id: s.id, fecha: s.fecha, nombre: s.nombre, series: ss.length,
      minutos: Math.max(1, Math.round(((s.fin ?? s.inicio) - s.inicio) / 60000)), ejercicios: [...new Set(ss.map((x) => x.ejercicioId))] });
  }
  return [...meses.entries()].map(([mes, lista]) => ({ mes, sesiones: lista }));
}

/** Deshace una sesión empezada sin ninguna serie (no cuenta como entreno). */
export async function descartarSesion(sesion) {
  estado.sesiones = estado.sesiones.filter((s) => s.id !== sesion.id);
  await D.borrar('sesiones', sesion.id);
}

export async function terminarSesion(sesion) {
  if (!seriesDe(sesion.id).length) { // sin series: no cuenta como entreno
    estado.sesiones = estado.sesiones.filter((s) => s.id !== sesion.id);
    await D.borrar('sesiones', sesion.id);
    return null;
  }
  sesion.estado = 'hecha'; sesion.fin = Date.now();
  await D.guardar('sesiones', sesion);
  return sesion;
}

/** G136 · Horas que una molienda de otro día tiene que llevar quieta para darla por olvidada (⚪ diseño de Gofio). */
export const HORAS_OLVIDO = 4;
/**
 * G136 · Una molienda que se quedó abierta de otro día (te fuiste sin «Terminar») se cierra sola con lo hecho y con la
 * hora de su última serie; sin series, se deshace. Si la empezaste ayer y sigues en ella pasada la medianoche no se
 * toca: solo cuando lleva más de 4 horas quieta. Devuelve la sesión cerrada (o null si no había nada que cerrar).
 */
export function cerrarOlvidada(ahora = Date.now()) {
  const s = sesionEnCurso();
  if (!s || s.fecha >= hoy()) return null;
  const ss = seriesDe(s.id);
  const ultima = Math.max(s.inicio ?? 0, s.moliendo?.desde ?? 0, ...ss.map((x) => x.ts), ...(s.calentamientos ?? []).map((c) => c.ts ?? 0));
  if (ahora - ultima < HORAS_OLVIDO * 3600000) return null;
  delete s.moliendo; delete s.prep; delete s.descanso;
  if (!ss.length) { estado.sesiones = estado.sesiones.filter((x) => x.id !== s.id); D.borrar('sesiones', s.id); return null; }
  s.estado = 'hecha'; s.fin = Math.max(...ss.map((x) => x.ts)); s.cerradaSola = true;
  D.guardar('sesiones', s);
  return s;
}

/** G124 · «Me faltó algo: seguir moliendo»: la molienda terminada hoy vuelve a estar en curso, tal como la dejaste. */
export async function seguirMoliendo(sesion) {
  if (sesion.fecha !== hoy() || sesionEnCurso()) return false;
  sesion.estado = 'en-curso'; sesion.fin = null;
  await D.guardar('sesiones', sesion);
  return true;
}
/** ¿Le queda algo pendiente a una molienda (series sin hacer)? */
export const quedaAlgo = (sesion) => sesion.plan.some((x, k) => seriesDelHueco(sesion, k).length < x.series);

export async function ponerNota(ejId, texto) {
  if (!texto?.trim()) { delete estado.notas[ejId]; await D.borrar('notas', ejId); return; }
  const n = { ejercicioId: ejId, texto: texto.trim(), ts: Date.now() };
  estado.notas[ejId] = n; await D.guardar('notas', n);
}

/** Resumen de una sesión terminada (para «Molienda hecha» y «Mi semana»). */
export function resumen(sesion) {
  const ss = seriesDe(sesion.id);
  const minutos = Math.max(1, Math.round(((sesion.fin ?? Date.now()) - sesion.inicio) / 60000));
  const ejercicios = [...new Set(ss.map((s) => s.ejercicioId))];
  // Lo mejor de hoy: la mayor subida de fuerza estimada (R11) frente a la vez anterior.
  let mejor = null;
  for (const ej of ejercicios) {
    const mias = ss.filter((s) => s.ejercicioId === ej);
    const hoyE = G.mejorE1rm(mias);
    const antes = ultimaVez(ej, Math.min(...mias.map((s) => s.ts)));
    const previo = antes ? G.mejorE1rm(antes.series) : null;
    const historico = Math.max(0, ...estado.series.filter((s) => s.ejercicioId === ej && s.sesionId !== sesion.id && s.ts < mias[0].ts).map((s) => G.e1rm(s.peso, s.reps, s.rir)));
    const delta = previo != null ? hoyE - previo : null;
    const marca = historico > 0 && hoyE > historico + 0.01;
    const cand = { ej, hoyE, delta, marca, top: mias.reduce((a, b) => (G.e1rm(b.peso, b.reps, b.rir) > G.e1rm(a.peso, a.reps, a.rir) ? b : a)) };
    if (delta != null && (!mejor || delta > (mejor.delta ?? -Infinity))) mejor = cand;
  }
  return { series: ss.length, minutos, ejercicios: ejercicios.length, mejor, duro: ss.length >= 20 || minutos >= 70 || sesion.modo === 'dia-malo' };
}

// ── v0.2 · Progresión ──────────────────────────────────────────────────────────

/** R13 · ¿Hay una semana de descarga en marcha? (la empieza Sergio desde Progreso; dura 7 días). */
export function descargaActiva(fecha = hoy()) {
  const d = ajuste('descarga');
  return !!d && fecha >= d.desde && fecha <= d.hasta;
}
export async function empezarDescarga() {
  await ponerAjuste('descarga', { desde: hoy(), hasta: G.sumarDias(hoy(), G.DIAS_DESCARGA - 1) });
}
export async function terminarDescarga() { await ponerAjuste('descarga', null); }
export async function apartarDescarga() { await ponerAjuste('descargaApartada', hoy()); }

/** Las sesiones que cuentan para la tendencia de fuerza: las normales (sin día malo ni descarga, como en R12). */
const sesionesNormales = () => new Set(sesionesHechas().filter((x) => x.modo !== 'dia-malo' && x.modo !== 'descarga').map((x) => x.id));

/**
 * R11 + R12 · La fuerza de cada ejercicio hecho en las últimas `semanas` semanas: su serie por sesión, su estado,
 * su fuerza de ahora y cuánto ha cambiado en esa ventana (diseño de Gofio: 6 semanas).
 */
export function fuerzaEjercicios(semanas = 6, fecha = hoy()) {
  const desde = G.sumarDias(fecha, -7 * semanas + 1);
  const normales = sesionesNormales();
  const porEj = new Map();
  for (const s of estado.series) {
    if (!normales.has(s.sesionId)) continue;
    if (!porEj.has(s.ejercicioId)) porEj.set(s.ejercicioId, []);
    porEj.get(s.ejercicioId).push(s);
  }
  const res = [];
  const fechasGym = sesionesHechas().map((x) => x.fecha);
  for (const [ej, xs] of porEj) {
    const todas = G.fuerzaPorSesion(xs);
    const ventana = todas.filter((x) => x.fecha >= desde);
    if (!ventana.length) continue;
    const estadoF = G.estadoFuerza(todas, fechasGym);
    res.push({ ej, sesiones: ventana, todas, estado: estadoF, ahora: ventana.at(-1).e1rm, cambio: ventana.length > 1 ? ventana.at(-1).e1rm - ventana[0].e1rm : null, ultima: ventana.at(-1).fecha });
  }
  // Primero lo que se hizo hace menos.
  return res.sort((a, b) => (a.ultima < b.ultima ? 1 : a.ultima > b.ultima ? -1 : 0));
}

/** R13 · ¿Toca proponer una descarga? (y no si ya está en marcha o se apartó hace menos de una semana). */
export function propuestaDescarga(fuerza = fuerzaEjercicios()) {
  if (descargaActiva()) return null;
  const apartada = ajuste('descargaApartada');
  if (apartada && G.diasEntre(apartada, hoy()) < 7) return null;
  const hechas = sesionesHechas();
  const r = G.senalesDescarga({
    atascados: fuerza.filter((f) => f.estado === 'atascado').length,
    sensaciones: hechas.map((x) => x.sensacion ?? null),
    fechas: hechas.map((x) => x.fecha), hoy: hoy(),
  });
  return r.proponer ? r : null;
}

/** Guarda cómo dejó una molienda (R13.2): 'entero', 'molido' o 'molesta'. */
export async function ponerSensacion(sesion, valor) { sesion.sensacion = valor; await D.guardar('sesiones', sesion); }

/** Una copia editable de la plantilla (la de Sergio vive en el código: se copia a Ajustes al primer cambio). */
const plantillaEditable = () => JSON.parse(JSON.stringify(ajuste('plantilla')));
/** R12 → R22 · Cambia un ejercicio atascado por otro del mismo patrón en toda la plantilla. */
export async function cambiarEnPlantilla(viejo, nuevo) {
  const p = plantillaEditable();
  for (const d of p.dias) for (const e of d.ejercicios) if (e.ej === viejo) e.ej = nuevo;
  await ponerAjuste('plantilla', p);
}
/** R12 · Baja el rango de repeticiones de un ejercicio atascado en toda la plantilla. */
export async function cambiarRango(ej, { repMin, repMax }) {
  const p = plantillaEditable();
  for (const d of p.dias) for (const e of d.ejercicios) if (e.ej === ej) { e.repMin = repMin; e.repMax = repMax; }
  await ponerAjuste('plantilla', p);
}
/** El rango que tiene un ejercicio en la plantilla (el primero que aparece). */
export const rangoEnPlantilla = (ej) => ajuste('plantilla').dias.flatMap((d) => d.ejercicios).find((e) => e.ej === ej) ?? null;
/** El hueco de plantilla de un ejercicio, para pedir su prescripción (R12) desde Progreso. */
export const huecoDe = (ej) => { const e = rangoEnPlantilla(ej); return e ? { ...e } : { ej, series: 3, repMin: 8, repMax: 12 }; };

// ── La brega (G115-G117): lo que el molinero necesita saber de tu historial ──
/** Tu jeito al arrimar: las últimas 3 moliendas hechas con ese ejercicio, con su peso de trabajo y sus piedras. */
export function historialArrimar(ejId, sesionId = null) {
  const out = [];
  for (const s of [...sesionesHechas()].reverse()) {
    if (s.id === sesionId) continue;
    const k = (s.plan ?? []).findIndex((p) => p.ej === ejId);
    if (k < 0) continue;
    const trabajo = seriesDe(s.id).filter((x) => x.slot === k).sort((a, b) => a.ts - b.ts)[0]?.peso;
    if (!(trabajo > 0)) continue;
    out.push({ trabajo, piedras: (s.calentamientos ?? []).filter((c) => c.i === k).map((c) => ({ peso: c.peso, reps: c.reps })) });
    if (out.length >= 3) break;
  }
  return out;
}
/** Ley 7 · Tu mejor fuerza estimada con ese ejercicio en las últimas 6 semanas (0 si no hay). */
/** G183 · Tus kilos, para los ejercicios con lastre (R29 v1.9): el último peso apuntado; si no hay, el del perfil; si no, 0. */
export const pesoCuerpo = () => estado.pesos.slice().sort((a, b) => (a.fecha < b.fecha ? -1 : 1)).at(-1)?.kg ?? (Number(ajuste('perfil')?.peso) || 0);
export const cuerpoDe = (ejId) => (G.ejercicio(ejId).lastre ? pesoCuerpo() : 0);
export function mejorReciente(ejId, hoyF = hoy(), como = null) {
  const desde = G.sumarDias(hoyF, -42), c = cuerpoDe(ejId);
  return estado.series.filter((x) => x.ejercicioId === ejId && x.fecha >= desde && G.hechoAsi(como)(x)).reduce((m, x) => Math.max(m, G.e1rm(x.peso + c, x.reps, x.rir)), 0);
}

// ── v1.1 · Terminarla (G214-G216) ──────────────────────────────────────────────────────────────────────────

/** Tablero 49 · Lo que Gofio propone para una rutina (o la tuya), con tus minutos y lo que cuidas. */
export const propuestas = (plantilla = ajuste('plantilla')) => G.propuestasRutina(plantilla, { minutos: ajuste('minutos'), porSerie: ritmo(), cuidar: ajuste('cuidar').partes });
export const enfocarRutina = (plantilla, foco) => G.enfocar(plantilla, foco, { minutos: ajuste('minutos'), porSerie: ritmo(), cuidar: ajuste('cuidar').partes });

/** Tablero 51 · Molienda libre: empiezas en blanco y añades con la tolva. Cuenta como cualquier molienda. */
export async function empezarLibre() {
  return empezarSesion({ diaId: null, nombre: 'Molienda libre', ejercicios: [], libre: true });
}

/** Tablero 51 · Hasta cuándo se puede apuntar un entreno de otro día: el lunes de la semana pasada (G216). */
export const primerDiaApuntable = (fecha = hoy()) => G.sumarDias(G.lunesDe(fecha), -7);
/**
 * Tablero 51 · Apuntar un entreno de otro día: solo los números, sin descansos ni avisos. Cuenta en esa semana, en tus pesos
 * y en la recuperación. `ejercicios`: [{ ej, repMin?, repMax?, series: [{ peso, reps }] }]. La reserva no se sabe: va vacía.
 */
export async function apuntarOtroDia({ fecha, diaId = null, nombre = 'Molienda apuntada', ejercicios }) {
  if (fecha < primerDiaApuntable() || fecha > hoy()) throw new Error('Solo se puede apuntar de la semana pasada a hoy.');
  const conSeries = ejercicios.filter((e) => e.series.some((x) => x.reps > 0));
  if (!conSeries.length) return null;
  const inicio = new Date(`${fecha}T18:00:00`).getTime();
  const nSeries = conSeries.reduce((n, e) => n + e.series.filter((x) => x.reps > 0).length, 0);
  const s = {
    id: D.id(), fecha, diaId, nombre, modo: 'normal', vuelta: 'normal', inicio, fin: inicio + Math.max(1, Math.round(G.minutosDe(conSeries.map((e) => ({ ej: e.ej, series: e.series.length }))))) * 60000,
    estado: 'hecha', apuntada: true,
    plan: conSeries.map((e) => { const b = G.slotNuevo(e.ej); return { ej: e.ej, series: e.series.filter((x) => x.reps > 0).length, repMin: e.repMin ?? b.repMin, repMax: e.repMax ?? b.repMax }; }),
  };
  let t = inicio;
  const nuevas = [];
  conSeries.forEach((e, k) => e.series.filter((x) => x.reps > 0).forEach((x) => {
    t += Math.round((s.fin - inicio) / Math.max(1, nSeries));
    nuevas.push({ id: D.id(), sesionId: s.id, slot: k, ejercicioId: e.ej, fecha, ts: t, peso: x.peso ?? null, reps: x.reps, rir: null, apuntada: true });
  }));
  estado.sesiones.push(s); estado.sesiones.sort((a, b) => a.inicio - b.inicio);
  estado.series.push(...nuevas); estado.series.sort((a, b) => a.ts - b.ts);
  await D.guardar('sesiones', s);
  for (const x of nuevas) await D.guardar('series', x);
  return s;
}

/** Tablero 52 · Ideas de Gofio: cambiar algún ejercicio (encendido) y una semana a tope (apagada al empezar, G216). */
export const ideasCambio = () => ajuste('ideaCambio') !== false;
export const ideasTope = () => ajuste('ideaTope') === true;
/** La semana a tope en marcha: la última serie de cada ejercicio, al fallo. */
export function topeActivo(fecha = hoy()) { const t = ajuste('tope'); return !!t && fecha >= t.desde && fecha <= t.hasta; }
/** La idea de cambiar un ejercicio, para la molienda de hoy (`enHoy`: sus ejercicios). */
export function ideaCambioHoy(enHoy) {
  if (!ideasCambio()) return null;
  return G.ideaCambio({ plantilla: ajuste('plantilla'), series: seriesHechas(), hoy: hoy(), ultima: ajuste('ideaCambioUltima') ?? null, cuidar: ajuste('cuidar').partes, enHoy });
}
export async function aceptarCambio(idea) {
  await cambiarEnPlantilla(idea.viejo, idea.nuevo);
  await ponerAjuste('ideaCambioUltima', hoy());
}
export const apartarCambio = () => ponerAjuste('ideaCambioUltima', hoy());
export function ideaTopeHoy() {
  if (!ideasTope()) return null;
  const t = ajuste('tope');
  return G.ideaTope({ fechas: sesionesHechas().map((s) => s.fecha), hoy: hoy(), ultima: ajuste('ideaTopeUltima') ?? (t ? t.hasta : null), activa: topeActivo() || (t && t.desde > hoy()), descarga: descargaActiva() || (ajuste('descarga')?.desde > hoy()) });
}
export async function aceptarTope(idea) {
  await ponerAjuste('tope', { desde: idea.desde, hasta: idea.hasta });
  await ponerAjuste('descarga', idea.descarga);   // R13 · la semana suave de después
  await ponerAjuste('ideaTopeUltima', idea.hasta);
}
export const apartarTope = () => ponerAjuste('ideaTopeUltima', hoy());
