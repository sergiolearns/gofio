// v1.1 · Tu rutina con el cuerpo (tablero 49, G214, G216): lo que Gofio propone para equilibrarla y «Enfocar».
// Gofio te lo dice y lo propone; no cambia nada solo (G214). Ningún número nuevo: la franja y los mínimos son R9 (y el
// objetivo de cada músculo de R25), el tope por sesión es R10, los minutos son R15.7 y el máximo de 5 series por
// ejercicio es el del generador (R25).
import { IDS_MUSCULOS, MENORES } from './musculos.js';
import { CATALOGO, EJERCICIOS, ejercicio } from './ejercicios.js';
import { volumen, TOPE_SESION, FRANJA } from './volumen.js';
import { objetivoSemanal } from './generador.js';
import { minutosDe } from './dia-malo.js';
import { zonasQueCarga } from './sustituciones.js';
import { redondearAEscalon } from './progresion.js';

export const MAX_SERIES_EJ = 5;        // R25
export const MIN_SERIES_EJ = 2;        // R25
export const MARGEN_TIEMPO = 10;       // G270 (⚪): un día pasa de tu tiempo si se va más de 10 min
export const OBJETIVO_ENFOQUE = 18;    // R9: cerca de lo alto de la franja (10-20)
export const MINIMO_RESTO = FRANJA.min; // R9: lo demás, en su mínimo (10)

const copia = (x) => JSON.parse(JSON.stringify(x));
const semana = (p, cat) => volumen(p.dias.flatMap((d) => d.ejercicios), cat);
const principales = (id, cat) => Object.entries(ejercicio(id, cat).musculos).filter(([, f]) => f === 1).map(([m]) => m);
const cabeR10 = (ejs, cat) => !IDS_MUSCULOS.some((m) => volumen(ejs, cat)[m] > TOPE_SESION);
/** Los minutos de un día de la rutina (R15.7; en superserie, el segundo cuenta la mitad). */
export const minutosDia = (dia, cat = CATALOGO) => minutosDe(dia.ejercicios, cat);
/** El objetivo semanal de cada músculo para propuestas y barras: R25 (10 en los principales, 6 en los demás, 4 en los pequeños). */
export const objetivoMusculo = (m, dias = 3) => objetivoSemanal(m, dias);

/** Un ejercicio de aislamiento que sea solo de ese músculo, que no esté ya en la rutina ni cargue lo que cuidas. */
function aislamientoPara(m, p, { cuidar = [], lista = EJERCICIOS, catalogo = CATALOGO } = {}) {
  const ya = new Set(p.dias.flatMap((d) => d.ejercicios.map((e) => e.ej)));
  const ok = lista.filter((e) => !e.oculto && e.tipo === 'aislamiento' && e.musculos[m] === 1 && Object.keys(e.musculos).length === 1 && !ya.has(e.id)
    && !zonasQueCarga(e.id, cuidar, catalogo).length);
  // Primero los de dos lados y sin lastre (los más fáciles de meter en cualquier día).
  return ok.sort((a, b) => (a.unilateral ? 1 : 0) - (b.unilateral ? 1 : 0) || (a.lastre ? 1 : 0) - (b.lastre ? 1 : 0))[0] ?? null;
}
/** Qué día le va mejor a un ejercicio nuevo para `m`: el que ya trabaja algo ese músculo o sus vecinos, con tiempo y sin pasar R10. */
function mejorDia(p, nuevo, minutos, cat, porSerie = 3) {
  const ms = Object.keys(ejercicio(nuevo.ej, cat).musculos);
  const cands = p.dias.map((d, k) => {
    const prueba = [...d.ejercicios, nuevo];
    const afin = d.ejercicios.reduce((s, e) => s + ms.reduce((t, m) => t + (ejercicio(e.ej, cat).musculos[m] ?? 0), 0), 0);
    const mismoPatron = d.ejercicios.some((e) => ejercicio(e.ej, cat).patron === ejercicio(nuevo.ej, cat).patron);
    return { k, afin, mismoPatron, cabe: cabeR10(prueba, cat), min: minutosDe(prueba, cat, porSerie) };
  }).filter((x) => x.cabe && !x.mismoPatron);
  const conTiempo = cands.filter((x) => x.min <= minutos);
  // G270 · Si ninguno cabe en tu tiempo, solo uno que se pase poco (lo que avisa «no cabe»): no se propone alargar más un día largo.
  const pool = conTiempo.length ? conTiempo : cands.filter((x) => x.min <= minutos + MARGEN_TIEMPO);
  return pool.sort((a, b) => b.afin - a.afin || a.min - b.min)[0] ?? null;
}

/**
 * v1.1 · Lo que Gofio propone para tu rutina: lo que va corto (sube series a un ejercicio que ya lo trabaja o añade uno
 * pequeño) y lo que pasa de 20 (una serie menos de lo que más lo carga). Cada propuesta lleva sus cambios; tú decides.
 * `minutos`: los de cada sesión (Ajustes). `cuidar`: las partes marcadas en «Algo que cuidar» (G188).
 */
export function propuestasRutina(plantilla, { minutos = 75, porSerie = 3, cuidar = [], lista = EJERCICIOS, catalogo = CATALOGO, max = 4 } = {}) {
  const p = plantilla, d = p.dias.length, v = semana(p, catalogo);
  if (!d || !p.dias.some((x) => x.ejercicios.length)) return [];
  const out = [];
  const mins = (ejs) => minutosDe(ejs, catalogo, porSerie);   // G268: a tu ritmo
  // 0) G270 · Un día que, a tu ritmo, pasa de tu tiempo en más de 10 minutos (⚪): una serie menos de lo que más sobra en la
  // semana (frente a su objetivo, R25), nunca por debajo de 2 por ejercicio, hasta quedar en tu tiempo. Lo que no cabe, no se hace
  // (el 10 dic se quedaron el curl y el tríceps): mejor una serie menos en la rutina que un ejercicio entero fuera.
  p.dias.forEach((dia, k) => {
    const antes = mins(dia.ejercicios);
    if (antes <= minutos + MARGEN_TIEMPO) return;
    const q = copia(p), ejs = q.dias[k].ejercicios, quita = new Map();
    while (mins(ejs) > minutos + 1e-9) {
      const vq = semana(q, catalogo);
      const sobra = (e) => Math.max(...principales(e.ej, catalogo).map((m) => vq[m] - objetivoMusculo(m, d)), -99);
      const c = ejs.map((e, i) => ({ e, i })).filter(({ e }) => e.series > MIN_SERIES_EJ).sort((a, b) => sobra(b.e) - sobra(a.e) || b.e.series - a.e.series)[0];
      if (!c) break;
      c.e.series -= 1; quita.set(c.i, (quita.get(c.i) ?? 0) - 1);
    }
    const cambios = [...quita].map(([i, delta]) => ({ d: k, i, ej: ejs[i].ej, delta }));
    if (cambios.length) out.push({ id: `largo-${k}`, tipo: 'largo', dia: k, nombre: dia.nombre, antes: Math.round(antes), despues: Math.round(mins(ejs)), cambios, accion: 'Recortar' });
  });
  // 1) Lo que pasa de 20: una serie menos en cada ejercicio que lo tiene de principal (con 3 o más), hasta quedar en 20.
  for (const m of IDS_MUSCULOS.filter((x) => v[x] > FRANJA.max)) {
    const q = copia(p), cambios = [];
    const cands = q.dias.flatMap((dia, k) => dia.ejercicios.map((e, i) => ({ k, i, e }))).filter(({ e }) => ejercicio(e.ej, catalogo).musculos[m] === 1 && e.series > MIN_SERIES_EJ)
      .sort((a, b) => b.e.series - a.e.series);
    for (const c of cands) {
      if (semana(q, catalogo)[m] <= FRANJA.max) break;
      c.e.series -= 1; cambios.push({ d: c.k, i: c.i, ej: c.e.ej, delta: -1 });
    }
    if (cambios.length) out.push({ id: `pasa-${m}`, tipo: 'pasa', musculo: m, antes: v[m], despues: semana(q, catalogo)[m], cambios, accion: 'Cambiar' });
  }
  // 2) Lo que va corto frente a su objetivo (R25): primero los doce de siempre, luego los pequeños; el que más falta, antes.
  const cortos = IDS_MUSCULOS.map((m) => [m, objetivoMusculo(m, d) - v[m]]).filter(([, f]) => f > 0)
    .sort((a, b) => MENORES.includes(a[0]) - MENORES.includes(b[0]) || b[1] - a[1]);
  for (const [m, falta] of cortos) {
    if (out.length >= max) break;
    const q = copia(p), cambios = [];
    // a) Subir series a un ejercicio que ya lo trabaja de principal (el que menos lleva), sin pasar R10 ni el tiempo.
    const subir = q.dias.flatMap((dia, k) => dia.ejercicios.map((e, i) => ({ k, i, e, dia }))).filter(({ e }) => ejercicio(e.ej, catalogo).musculos[m] === 1 && e.series < MAX_SERIES_EJ)
      .sort((a, b) => a.e.series - b.e.series);
    for (const c of subir) {
      let puestas = 0;
      while (semana(q, catalogo)[m] < objetivoMusculo(m, d) && c.e.series < MAX_SERIES_EJ) {
        c.e.series += 1;
        if (!cabeR10(c.dia.ejercicios, catalogo) || mins(c.dia.ejercicios) > minutos + MARGEN_TIEMPO) { c.e.series -= 1; break; }
        puestas += 1;
      }
      if (puestas) cambios.push({ d: c.k, i: c.i, ej: c.e.ej, delta: puestas });
      if (semana(q, catalogo)[m] >= objetivoMusculo(m, d)) break;
    }
    // b) Si no llega, uno pequeño nuevo: 3 series (2 si falta poco), en el día que mejor le va.
    if (semana(q, catalogo)[m] < objetivoMusculo(m, d)) {
      const e = aislamientoPara(m, q, { cuidar, lista, catalogo });
      if (e) {
        const resta = objetivoMusculo(m, d) - semana(q, catalogo)[m];
        const [repMin, repMax] = e.lastre ? [8, 12] : [10, 15];   // R25
        const nuevo = { ej: e.id, series: resta <= 2 ? 2 : 3, repMin, repMax, descanso: 'corto' };
        const dia = mejorDia(q, nuevo, minutos, catalogo, porSerie);
        if (dia) { q.dias[dia.k].ejercicios.push(nuevo); cambios.push({ d: dia.k, ej: e.id, delta: nuevo.series, nuevo }); }
      }
    }
    if (!cambios.length) continue;
    const despues = semana(q, catalogo)[m];
    if (despues <= v[m]) continue;
    out.push({ id: `corto-${m}`, tipo: 'corto', musculo: m, antes: v[m], despues, falta, cambios, accion: cambios.some((c) => c.nuevo) ? 'Añadir' : 'Subir',
      minutos: Math.max(...q.dias.map((x) => mins(x.ejercicios))) });
  }
  return out.slice(0, max);
}

/** Aplica unos cambios (de una propuesta o de «Enfocar») a una copia de la rutina. Los índices son los de la rutina de entonces. */
export function aplicarCambios(plantilla, cambios) {
  const q = copia(plantilla);
  for (const c of cambios.filter((x) => !x.nuevo)) {
    const e = q.dias[c.d]?.ejercicios[c.i];
    if (e && e.ej === c.ej) e.series = Math.max(1, e.series + c.delta);
  }
  for (const c of cambios.filter((x) => x.nuevo)) q.dias[c.d]?.ejercicios.push({ ...c.nuevo });
  return q;
}

// ── Enfocar ──────────────────────────────────────────────────────────────────────────────────────
/** Lo que se puede enfocar (los chips del tablero 49) y sus músculos. */
export const FOCOS = [
  ['pecho', 'Pecho', ['pecho']], ['espalda', 'Espalda', ['dorsal']], ['hombro', 'Hombro', ['hombro-lateral', 'hombro-posterior']],
  ['brazos', 'Brazos', ['biceps', 'triceps']], ['pierna', 'Pierna', ['cuadriceps', 'isquios']], ['gluteo', 'Glúteo', ['gluteo']], ['abdomen', 'Abdomen', ['abdomen']],
];
export const musculosDeFoco = (foco) => FOCOS.find(([id]) => id === foco)?.[2] ?? [];

/**
 * v1.1 · Enfocar (tablero 49): lo elegido sube hacia lo alto de su franja (18) sin pasar R10 por sesión ni tus minutos. Lo
 * demás da lo justo: si hace falta sitio, cede series lo que va por encima de su mínimo (10), nunca por debajo. Primero
 * sube lo que ya tienes; si no cabe más, un ejercicio pequeño nuevo. Devuelve la rutina nueva y los cambios por ejercicio,
 * para enseñarlos antes de hacerlos.
 */
export function enfocar(plantilla, foco, { minutos = 75, porSerie = 3, cuidar = [], lista = EJERCICIOS, catalogo = CATALOGO } = {}) {
  const elegidos = Array.isArray(foco) ? foco : musculosDeFoco(foco);
  const ms = [...elegidos], nuevos = new Set();
  const q = copia(plantilla), v0 = semana(plantilla, catalogo);
  const limite = (k) => Math.max(minutos, minutosDe(plantilla.dias[k].ejercicios, catalogo, porSerie));
  const cabe = (k) => cabeR10(q.dias[k].ejercicios, catalogo) && minutosDe(q.dias[k].ejercicios, catalogo, porSerie) <= limite(k);
  // Quien puede ceder una serie en un día: no toca lo elegido, va por encima de 2 series y todo lo suyo sigue en 10 o más.
  const donante = (k) => {
    const v = semana(q, catalogo);
    return q.dias[k].ejercicios.map((e, i) => ({ e, i })).filter(({ e }) => {
      const t = ejercicio(e.ej, catalogo).musculos;
      if (e.series <= MIN_SERIES_EJ || Object.keys(t).some((m) => elegidos.includes(m))) return false;
      const pr = principales(e.ej, catalogo);
      return pr.length && pr.every((m) => !MENORES.includes(m) && v[m] - 1 >= MINIMO_RESTO);
    }).sort((a, b) => Math.max(...principales(b.e.ej, catalogo).map((m) => v[m])) - Math.max(...principales(a.e.ej, catalogo).map((m) => v[m])) || b.e.series - a.e.series)[0]?.e ?? null;
  };
  // Que quepa en el día k: si no cabe por tiempo, cede lo demás (hasta `max` series). Si aun así no, se deshace.
  const hacerSitio = (k, max = 3) => {
    const cedidas = [];
    while (!cabe(k) && cabeR10(q.dias[k].ejercicios, catalogo) && cedidas.length < max) {
      const d = donante(k); if (!d) break;
      d.series -= 1; cedidas.push(d);
    }
    if (cabe(k)) return true;
    for (const d of cedidas) d.series += 1;
    return false;
  };
  for (let vuelta = 0; vuelta < 120 && ms.length; vuelta++) {
    const v = semana(q, catalogo);
    const m = ms.filter((x) => v[x] < OBJETIVO_ENFOQUE).sort((a, b) => v[a] - v[b])[0];
    if (!m) break;
    // 1) Una serie más al que ya lo trabaja (el que menos lleva), haciendo sitio si hace falta.
    const cands = q.dias.flatMap((dia, k) => dia.ejercicios.map((e) => ({ k, e }))).filter(({ e }) => ejercicio(e.ej, catalogo).musculos[m] === 1 && e.series < MAX_SERIES_EJ)
      .sort((a, b) => a.e.series - b.e.series);
    let hecho = false;
    for (const { k, e } of cands) {
      e.series += 1;
      if (cabe(k) || hacerSitio(k, 1)) { hecho = true; break; }
      e.series -= 1;
    }
    if (hecho) continue;
    // 2) Uno pequeño nuevo (uno por músculo, como mucho: variar poco), en el día donde quepa (haciendo sitio si hace falta).
    const e = nuevos.has(m) ? null : aislamientoPara(m, q, { cuidar, lista, catalogo });
    if (e) {
      const [repMin, repMax] = e.lastre ? [8, 12] : [10, 15];   // R25
      const nuevo = { ej: e.id, series: 3, repMin, repMax, descanso: 'corto' };
      const dias = q.dias.map((x, k) => k).filter((k) => !q.dias[k].ejercicios.some((x) => ejercicio(x.ej, catalogo).patron === e.patron))
        .sort((a, b) => minutosDe(q.dias[a].ejercicios, catalogo, porSerie) - minutosDe(q.dias[b].ejercicios, catalogo, porSerie));
      for (const k of dias) {
        q.dias[k].ejercicios.push(nuevo);
        if (cabe(k) || hacerSitio(k, 3)) { hecho = true; nuevos.add(m); break; }
        q.dias[k].ejercicios.pop();
      }
    }
    if (!hecho) ms.splice(ms.indexOf(m), 1);
  }
  const v1 = semana(q, catalogo);
  return {
    musculos: elegidos, antes: Object.fromEntries(elegidos.map((m) => [m, v0[m]])), despues: Object.fromEntries(elegidos.map((m) => [m, v1[m]])),
    cambios: diferencias(plantilla, q), plantilla: q, minutos: Math.max(...q.dias.map((x) => minutosDe(x.ejercicios, catalogo, porSerie))),
  };
}

/** Los cambios entre dos rutinas, por ejercicio: { ej, delta, dias: [k…], nuevo }. Para «Lo que cambia». */
export function diferencias(antes, despues) {
  const t = new Map();
  despues.dias.forEach((dia, k) => dia.ejercicios.forEach((e, i) => {
    const a = antes.dias[k]?.ejercicios[i];
    const delta = a && a.ej === e.ej ? e.series - a.series : e.series;
    if (!delta) return;
    const x = t.get(e.ej) ?? { ej: e.ej, delta: 0, dias: [], nuevo: !(a && a.ej === e.ej) };
    x.delta += delta; x.dias.push(k); t.set(e.ej, x);
  }));
  return [...t.values()].sort((a, b) => b.delta - a.delta);
}

// ── Superseries (tablero 50) ─────────────────────────────────────────────────────────────────────────
/** El compañero de superserie de un hueco: el siguiente si este lleva `conSiguiente`, el anterior si ese lo lleva. −1 si va solo. */
export function parDe(ejercicios, i) {
  if (ejercicios[i]?.conSiguiente && ejercicios[i + 1]) return i + 1;
  if (i > 0 && ejercicios[i - 1]?.conSiguiente) return i - 1;
  return -1;
}
/** ¿Se pueden juntar el i y el siguiente? Los dos sueltos (sin otro par). */
export const sePuedenJuntar = (ejercicios, i) => i >= 0 && i + 1 < ejercicios.length && parDe(ejercicios, i) === -1 && parDe(ejercicios, i + 1) === -1;
// Músculos opuestos (agonista y antagonista): es lo que respalda el estudio (Zhang y cols. 2025). Con otros, se dice (G216).
const OPUESTOS = [['pecho', 'dorsal'], ['biceps', 'triceps'], ['cuadriceps', 'isquios'], ['hombro-anterior', 'hombro-posterior'], ['abdomen', 'lumbares'], ['gemelos', 'tibial']];
export function sonOpuestos(a, b, catalogo = CATALOGO) {
  const pa = principales(a, catalogo), pb = principales(b, catalogo);
  return OPUESTOS.some(([x, y]) => (pa.includes(x) && pb.includes(y)) || (pa.includes(y) && pb.includes(x)));
}

// ── La descendente (tablero 50) ───────────────────────────────────────────────────────────────────────
// Una cuarta parte menos: los estudios bajan entre un 20 y un 30 % (⚪ el 25 %), redondeado a lo que se monta (R12).
export const BAJADA = 0.25;
/** El peso de la bajada: una cuarta parte menos, a lo que se monta más cerca (nunca 0 ni el mismo peso). */
export function pesoBajada(peso, escalon) {
  if (!(peso > 0)) return 0;
  const meta = peso * (1 - BAJADA);
  const abajo = redondearAEscalon(meta, escalon, 'abajo'), arriba = redondearAEscalon(meta, escalon, 'arriba');
  // Lo que se monta más cerca de la cuarta parte (con placas el salto puede ser grande); nunca el mismo peso ni 0.
  const ok = [abajo, arriba].filter((w) => w > 0 && w < peso - 1e-9);
  if (!ok.length) return 0;
  // Si una de las dos baja al menos un 20 % (lo mínimo de los estudios) y la otra no, vale la que baja de verdad.
  const bajaBien = ok.filter((w) => w <= peso * 0.8 + 1e-9);
  return (bajaBien.length ? bajaBien : ok).sort((a, b) => Math.abs(a - meta) - Math.abs(b - meta) || a - b)[0];
}
