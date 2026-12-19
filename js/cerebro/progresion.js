// R12 · Progresión de cargas (doble progresión) y estancamiento.
import { rirObjetivo, e1rm } from './esfuerzo.js';

const r2 = (x) => Math.round(x * 100) / 100;

/**
 * R12 · Escalones de carga por material. Se configuran una vez en Ajustes («El material del gimnasio»).
 * Tres formas de escalón:
 *   - un número = paso fijo (kg): placas de máquina, poleas, lastre;
 *   - una lista = los pesos que existen de verdad (p. ej. las mancuernas del gimnasio);
 *   - { base, paso } = carga con discos a los dos lados (G123, libro 1.6): solo valen base + k·paso, con
 *     paso = 2 × el disco más pequeño que usas y base = la barra si se apunta con su peso (20 en la olímpica) o 0 si
 *     solo se apuntan los discos (Smith, máquinas de discos). Así nunca sale un peso que no se puede montar
 *     (57,5 en barra con discos de 2,5: 18,75 por lado).
 * Valores por defecto: diseño de Gofio (⚪), pensados para un gimnasio corriente; Sergio: discos de 2,5 (G123).
 */
export const MATERIAL_POR_DEFECTO = {
  disco: 2.5,       // el disco más pequeño que usas de verdad (hay de 1,25, pero pocos: G123)
  barra: 20,        // la barra olímpica, que se apunta con su peso
  barraZ: 10,       // la barra Z (press francés), también con su peso
  mancuernas: 2, placas: 5, polea: 2.5, lastre: 2.5,
};
/** Compatibilidad: los escalones de antes (0.1-0.2.20), por material. */
export const ESCALONES_POR_DEFECTO = {
  barra: 2.5, smith: 2.5, mancuernas: 2, maquina: 5, polea: 2.5, lastre: 2.5,
};

/** ¿Es un escalón de discos ({ base, paso })? */
export const esDiscos = (cfg) => !!cfg && typeof cfg === 'object' && !Array.isArray(cfg) && cfg.paso > 0;

/**
 * R12 (G123) · El escalón de un ejercicio con el material del gimnasio. `carga` = 'discos' o 'placas' (las máquinas:
 * se elige en la libreta; si no, la del catálogo).
 */
export function escalonDeEjercicio(ej, material = MATERIAL_POR_DEFECTO, carga = null) {
  const m = { ...MATERIAL_POR_DEFECTO, ...material };
  const paso = r2(2 * (m.disco > 0 ? m.disco : 2.5));
  switch (ej.equipo) {
    case 'barra': return { base: ej.barra === 'z' ? m.barraZ : m.barra, paso };
    case 'smith': return { base: 0, paso };
    case 'maquina': return (carga ?? ej.carga ?? 'placas') === 'discos' ? { base: 0, paso } : m.placas;
    case 'mancuernas': return m.mancuernas;
    case 'polea': return m.polea;
    case 'lastre': return m.lastre;
    default: return 2.5;
  }
}

/** R12 (G123) · Lo que va en cada lado con discos: (peso − base) / 2. Null si no es de discos o no cuadra. */
export function porLado(peso, cfg) {
  if (!esDiscos(cfg) || !(peso > cfg.base)) return null;
  return r2((peso - cfg.base) / 2);
}

/** R12 · Siguiente peso disponible hacia arriba (dir = +1) o hacia abajo (dir = −1). */
export function siguienteEscalon(peso, cfg, dir = 1) {
  if (Array.isArray(cfg)) {
    const v = [...cfg].sort((a, b) => a - b);
    if (dir > 0) return v.find((x) => x > peso + 1e-9) ?? peso;
    const abajo = v.filter((x) => x < peso - 1e-9);
    return abajo.length ? abajo[abajo.length - 1] : Math.min(peso, v[0] ?? 0);
  }
  if (esDiscos(cfg)) {
    const { base, paso } = cfg;
    if (dir > 0) return r2(peso < base ? base : base + (Math.floor((peso - base) / paso + 1e-9) + 1) * paso);
    if (peso <= base + 1e-9) return r2(Math.max(0, Math.min(peso, base)));
    return r2(Math.max(base, base + (Math.ceil((peso - base) / paso - 1e-9) - 1) * paso));
  }
  const paso = cfg > 0 ? cfg : 2.5;
  if (dir > 0) return r2(Math.floor(peso / paso + 1e-9) * paso + paso);
  return r2(Math.max(0, Math.ceil(peso / paso - 1e-9) * paso - paso));
}

/** R12 / R14 · Redondea un peso al escalón disponible más cercano por debajo (o por arriba). */
export function redondearAEscalon(peso, cfg, hacia = 'abajo') {
  if (Array.isArray(cfg)) {
    const v = [...cfg].sort((a, b) => a - b);
    if (hacia === 'abajo') return [...v].reverse().find((x) => x <= peso + 1e-9) ?? v[0] ?? 0;
    return v.find((x) => x >= peso - 1e-9) ?? v[v.length - 1] ?? peso;
  }
  if (esDiscos(cfg)) {
    const { base, paso } = cfg;
    if (peso <= base + 1e-9) return r2(base);   // por debajo de la barra, la barra sola
    const f = hacia === 'abajo' ? Math.floor : Math.ceil;
    return r2(base + f((peso - base) / paso + (hacia === 'abajo' ? 1e-9 : -1e-9)) * paso);
  }
  const paso = cfg > 0 ? cfg : 2.5;
  const f = hacia === 'abajo' ? Math.floor : Math.ceil;
  return r2(Math.max(0, f(peso / paso + (hacia === 'abajo' ? 1e-9 : -1e-9)) * paso));
}

/**
 * R12 (libro 1.4, G107) · Cuánto subir cuando toca: el salto que se adapta al peso. Al subir, la próxima vez se vuelve
 * a la parte baja del rango; el salto es el que deja la misma fuerza estimada (R11, Epley con la reserva) haciendo
 * repMin en vez de repMax, redondeado hacia abajo a lo que exista, y como poco un escalón. Con poco peso sale un
 * escalón; con mucho, varios (prensa 180 kg 10-12 con escalón 2,5 → 187,5).
 */
export function pesoDeSubida(peso, { repMin, repMax, tipo, escalon }) {
  const r = rirObjetivo(tipo);
  const rir = (r.min + r.max) / 2;
  const objetivo = peso * (1 + (repMax + rir) / 30) / (1 + (repMin + rir) / 30);
  const nuevo = redondearAEscalon(objetivo, escalon, 'abajo');
  return nuevo > peso + 1e-9 ? nuevo : siguienteEscalon(peso, escalon, +1);
}

/**
 * R12 · Doble progresión. Entrada: lo que se hizo la última vez con ese ejercicio.
 * @param {{peso:number, series:{reps:number, rir:number}[], repMin:number, repMax:number,
 *          tipo:'multi'|'aislamiento', escalon:number|number[]}} p
 * @returns {{accion:'subir'|'mantener'|'bajar', peso:number, reps:number[], rir:{min,max}}}
 *   reps = repeticiones objetivo para cada serie de la próxima vez.
 */
export function proximaVez({ peso, series, repMin, repMax, tipo, escalon, previstas = null }) {
  const rir = rirObjetivo(tipo);
  if (!series?.length) return { accion: 'mantener', peso, reps: [], rir };
  // G134 (afinado en G136) · Si cambiaste el peso entre series, la próxima vez se empieza con el peso que tu mejor
  // serie del día (la de más fuerza estimada, R11) dice que puedes mover haciendo repMin con la reserva objetivo.
  // Si fuiste bajando, la mejor es la primera (ni su peso, que no aguantaste, ni el de la última, que llevaba toda la
  // fatiga); si fuiste subiendo, es la última. Antes se miraba solo la primera, y al subir serie a serie salía bajo.
  const pesos = series.map((s) => s.peso).filter((p) => p > 0);
  if (pesos.length === series.length && Math.max(...pesos) - Math.min(...pesos) > 1e-9) {
    const fz = (s) => s.peso * (1 + (s.reps + Math.max(0, s.rir ?? rir.max)) / 30);
    const mejor = series.reduce((m, s) => (fz(s) > fz(m) + 1e-9 ? s : m), series[0]);
    const ideal = fz(mejor) / (1 + (repMin + rir.max) / 30);
    let nuevo = redondearAEscalon(ideal, escalon, 'abajo');
    if (!(nuevo > 0)) nuevo = Math.min(...pesos);
    const accion = nuevo > mejor.peso + 1e-9 ? 'subir' : nuevo < mejor.peso - 1e-9 ? 'ajustar' : 'mantener';
    return { accion, peso: nuevo, reps: series.map(() => repMin), rir, mixto: true, empezo: series[0].peso };
  }
  // 1) Todas las series en el tope del rango, con el RIR objetivo o con más margen → siguiente escalón y parte baja del rango.
  //    «Todas» son las que tocaban (G136): si hiciste 1 de 4 y lo dejaste, esa sola no sube el peso.
  // G263 · Una serie al fallo a propósito (`fallo`) no deja reserva por definición: cuenta si llegó al tope del rango.
  const todasArriba = series.every((s) => s.reps >= repMax && (s.rir >= rir.min || s.fallo === true)) && !(previstas > series.length);
  if (todasArriba) {
    const nuevo = pesoDeSubida(peso, { repMin, repMax, tipo, escalon });
    if (nuevo > peso) return { accion: 'subir', peso: nuevo, reps: series.map(() => repMin), rir };
  }
  // 3) RIR 0 sin llegar a la parte baja del rango → un escalón menos.
  const fallo = series.some((s) => s.rir === 0 && s.reps < repMin);
  if (fallo) {
    const nuevo = siguienteEscalon(peso, escalon, -1);
    return { accion: 'bajar', peso: nuevo, reps: series.map(() => repMin), rir };
  }
  // 2) Si no, mismo peso y una repetición más en la serie que se quedó más corta.
  const reps = series.map((s) => Math.min(Math.max(s.reps, repMin), repMax));
  let peor = 0;
  reps.forEach((r, i) => { if (r < reps[peor]) peor = i; });
  if (reps[peor] < repMax) reps[peor] += 1;
  return { accion: 'mantener', peso, reps, rir };
}

/**
 * R12 · Estancamiento: la e1RM (la mejor de cada sesión) no mejora en 3 sesiones seguidas de ese ejercicio.
 * @param {number[]} e1rmPorSesion de la más antigua a la más reciente.
 */
export function estancado(e1rmPorSesion, ventana = 3) {
  if (e1rmPorSesion.length < ventana + 1) return false;
  const antes = Math.max(...e1rmPorSesion.slice(0, -ventana));
  const ultimas = Math.max(...e1rmPorSesion.slice(-ventana));
  return ultimas <= antes + 1e-9;
}

export { e1rm };

/**
 * G271 · Al fallo con más peso. Llegar al fallo vale igual con el mismo peso y más repes que con más peso y menos repes
 * (Schoenfeld y cols. 2017; Lopez y cols. 2021: a igualdad de esfuerzo, el músculo crece parecido entre ~6 y 30 repes).
 * Las repes que ibas a dejar en reserva se vuelven peso: el peso con el que llegarías al fallo en las repes que tocaban
 * (fuerza estimada de R11, Epley), hacia abajo a lo que exista y, si no sube nada, un escalón. Con ese peso, las repes al fallo
 * que salen (hacia abajo). Pueden quedar hasta 3 por debajo de tu rango (con máquinas de 5 en 5 no hay escalón más fino), nunca
 * menos de 5 (⚪: por debajo, cada serie da menos músculo por el mismo cansancio). Si no, no se propone.
 * @returns {{peso:number, reps:number}|null}
 */
export const MIN_REPS_FALLO = 5;
export const BAJO_RANGO_FALLO = 3;
export function falloConMasPeso({ peso, reps, reserva, repMin, escalon }) {
  if (!(peso > 0) || !(reps > 0)) return null;
  const fuerza = peso * (1 + (reps + reserva) / 30);
  let nuevo = redondearAEscalon(fuerza / (1 + reps / 30), escalon, 'abajo');
  if (!(nuevo > peso + 1e-9)) nuevo = siguienteEscalon(peso, escalon, +1);
  const r = Math.floor(30 * (fuerza / nuevo - 1) + 1e-9);
  return r >= Math.max(MIN_REPS_FALLO, (repMin ?? 1) - BAJO_RANGO_FALLO) ? { peso: nuevo, reps: r, bajoRango: r < (repMin ?? 1) } : null;
}
