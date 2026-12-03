// v0.4 · R16 · Los pasos: lo que trae el Atajo, el objetivo que sube y lo que gastan (libro 1.11).
import { sumarDias, diasEntre } from './fechas.js';
import { KCAL_POR_KG } from './comida.js';

const r0 = Math.round;
export const PASOS_MAX_DIA = 100000;   // más que esto no es un día de pasos: se descarta
export const DIAS_PARA_OBJETIVO = 4;   // R16: días con pasos en los últimos 7 para tener objetivo
export const SUBE_OBJETIVO = 1000;     // R16: la media + 1.000 al empezar; +1.000 cada semana que llegas
export const TOPE_SIN_META = 10000;    // R16: sin meta tuya, hasta 10.000 (Paluch 2022, menores de 60)
export const KM_POR_1000 = 0.82;       // R16: zancada 0,82 m (Schantz 2022)
export const KCAL_KG_KM = [0.55, 0.80];// R16: kcal netas por kg y km (Schantz 2022: 0,805 yendo al trabajo)

/**
 * Lo que copia el Atajo «Pasos a Gofio»: `GOFIO-PASOS v1;AAAA-MM-DD:pasos;…`. Si un día sale dos veces, vale el mayor.
 * @returns {{dias:{fecha:string,pasos:number}[]}|{error:'no-son-pasos'|'version'|'vacio'}}
 */
export function leerPasos(texto) {
  const t = String(texto ?? '').trim().replace(/\s+/g, '');
  const m = /^GOFIO-PASOSv(\d+);?(.*)$/i.exec(t);
  if (!m) return { error: 'no-son-pasos' };
  if (Number(m[1]) > 1) return { error: 'version' };
  const dias = new Map();
  for (const trozo of m[2].split(';')) {
    const x = /^(\d{4}-\d{2}-\d{2}):(\d+(?:[.,]\d+)?)$/.exec(trozo);
    if (!x) continue;
    const pasos = r0(Number(x[2].replace(',', '.')));
    if (!(pasos >= 0 && pasos <= PASOS_MAX_DIA)) continue;
    if (Number.isNaN(Date.parse(x[1]))) continue;
    dias.set(x[1], Math.max(dias.get(x[1]) ?? 0, pasos));
  }
  if (!dias.size) return { error: 'vacio' };
  return { dias: [...dias].map(([fecha, pasos]) => ({ fecha, pasos })).sort((a, b) => (a.fecha < b.fecha ? -1 : 1)) };
}

/**
 * Junta lo pegado con lo que ya había: por día, el número más alto (el Atajo de las 22:00 trae el día casi entero;
 * pegar a mediodía trae medio día). Devuelve los que cambian.
 * @param {Record<string, number>} antes fecha → pasos
 */
export function fundirPasos(antes, nuevos) {
  const cambian = nuevos.filter((d) => !(antes[d.fecha] >= d.pasos));
  return { cambian, nuevos: cambian.filter((d) => antes[d.fecha] == null).length };
}

/** Media de los días con pasos entre hasta − dias + 1 y hasta (hoy no cuenta: aún no ha acabado). */
export function mediaPasos(pasos, hasta, dias = 7) {
  const xs = [];
  for (let k = 0; k < dias; k += 1) { const v = pasos[sumarDias(hasta, -k)]; if (v != null) xs.push(v); }
  return { media: xs.length ? r0(xs.reduce((s, v) => s + v, 0) / xs.length) : null, n: xs.length };
}

const a250 = (x) => r0(x / 250) * 250;
export const topePasos = (meta) => (meta > 0 ? meta : TOPE_SIN_META);

/**
 * R16 · El objetivo de partida: con 4 días con pasos en los últimos 7, tu media + 1.000, redondeada a 250, hasta tu
 * meta (o 10.000). null si aún no hay datos.
 */
export function objetivoInicial(pasos, ayer, meta = null) {
  const { media, n } = mediaPasos(pasos, ayer);
  if (n < DIAS_PARA_OBJETIVO) return { objetivo: null, faltan: DIAS_PARA_OBJETIVO - n, n };
  return { objetivo: Math.min(topePasos(meta), a250(media + SUBE_OBJETIVO)), media, n };
}

/**
 * R16 · En la revisión del domingo: si la media de la semana (lunes-domingo) llegó al objetivo, sube 1.000 hasta tu
 * meta. Si no, se queda. Nunca baja por una semana floja (solo si tú bajas tu meta).
 */
export function siguienteObjetivo(objetivo, mediaSemana, meta = null) {
  const tope = topePasos(meta);
  if (objetivo == null) return null;
  if (objetivo > tope) return tope;
  if (mediaSemana != null && mediaSemana >= objetivo) return Math.min(tope, objetivo + SUBE_OBJETIVO);
  return objetivo;
}

/** R16 · Lo que gastan 1.000 pasos para tu peso, en kcal netas: peso × 0,82 km × (0,55 a 0,80). */
export function kcalPor1000(peso) {
  if (!(peso > 0)) return null;
  const min = peso * KM_POR_1000 * KCAL_KG_KM[0], max = peso * KM_POR_1000 * KCAL_KG_KM[1];
  return { min: r0(min), max: r0(max), medio: r0((min + max) / 2 / 5) * 5 };
}

/** R16, R18 · «¿Y si caminas más?»: lo que gastarías al día y lo que sería en un mes (30 días, R2: 6.500 kcal por kg). */
export function ySiCaminas(peso, extra) {
  const k = kcalPor1000(peso);
  if (!k || !(extra > 0)) return null;
  const f = extra / 1000;
  const dia = { min: r0(k.min * f / 5) * 5, max: r0(k.max * f / 5) * 5 };
  const mes = { min: Math.round(k.min * f * 30 / KCAL_POR_KG * 10) / 10, max: Math.round(k.max * f * 30 / KCAL_POR_KG * 10) / 10 };
  return { dia, mes };
}

/** ¿Hay que pegar hoy? Desde las 22:00 si ayer o hoy faltan, y por la mañana si falta ayer. */
export function faltaPegar(pasos, hoy, hora) {
  const ayer = sumarDias(hoy, -1);
  if (hora >= 22) return pasos[hoy] == null;
  return pasos[ayer] == null;
}

/** Días seguidos sin pasos hasta ayer (para no insistir si alguien no usa el Atajo). */
export const diasSinPasos = (pasos, hoy) => {
  const f = Object.keys(pasos).sort().at(-1);
  return f ? diasEntre(f, hoy) : Infinity;
};
