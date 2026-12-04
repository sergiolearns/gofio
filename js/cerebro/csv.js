// v1.0 · Exportar a una tabla (G199, tablero 46). Un CSV por cosa, para abrirlo en Excel o en Google Sheets.
// Como lo abre Excel en España sin tocar nada: separado por punto y coma, coma decimal y la marca UTF-8 (BOM)
// para que lea bien las tildes. No inventa números: saca lo apuntado tal cual (y la tendencia del peso, R17).
import { tendencia } from './comida.js';

export const BOM = '﻿';
const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? '' : String(Math.round(Number(v) * 100) / 100).replace('.', ','));
const txt = (v) => {
  const s = v == null ? '' : String(v);
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** Junta cabecera y filas en un CSV (con BOM y finales de línea de Windows, como espera Excel). */
export function aCsv(cabecera, filas) {
  return BOM + [cabecera, ...filas].map((f) => f.join(';')).join('\r\n') + '\r\n';
}
const porFecha = (a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : (a.ts ?? 0) - (b.ts ?? 0));
const desdeOk = (desde) => (x) => !desde || x.fecha >= desde;

/**
 * Las series: una fila por serie, en orden. `info(id)` da { nombre, material } de cada ejercicio.
 * «quedaban» son las repes que te quedaban (la reserva); con «¿Cuántas más?» (G183), lo que dijiste.
 */
export function csvSeries(series, info, { desde = null } = {}) {
  const xs = series.filter(desdeOk(desde)).sort(porFecha);
  const n = {}; // número de serie dentro de cada ejercicio de cada molienda
  const filas = xs.map((s) => {
    const k = `${s.sesionId}|${s.slot ?? s.ejercicioId}`; n[k] = (n[k] ?? 0) + 1;
    const e = info(s.ejercicioId) ?? {};
    return [s.fecha, txt(e.nombre ?? s.ejercicioId), txt(e.material ?? ''), n[k], num(s.peso), num(s.reps), num(s.sobraban ?? s.rir), txt(s.como ?? '')];
  });
  return aCsv(['fecha', 'ejercicio', 'material', 'serie', 'kg', 'repes', 'quedaban', 'como'], filas);
}
/** Las comidas: una fila por cosa apuntada, con sus gramos, kcal, proteína, hidratos y grasa. */
export function csvComidas(comidas, { desde = null } = {}) {
  const filas = comidas.filter(desdeOk(desde)).sort(porFecha).map((c) => [c.fecha, txt(c.momento ?? ''), txt(c.nombre ?? ''), num(c.gramos), num(c.kcal), num(c.prot), num(c.hc), num(c.grasa)]);
  return aCsv(['fecha', 'momento', 'alimento', 'gramos', 'kcal', 'proteina', 'hidratos', 'grasa'], filas);
}
/** El peso: cada pesaje y su tendencia (R17, la media que usa Gofio). */
export function csvPeso(pesos, { desde = null } = {}) {
  const t = tendencia([...pesos].sort(porFecha).map(({ fecha, kg }) => ({ fecha, kg })));
  const filas = t.filter(desdeOk(desde)).map((p) => [p.fecha, num(p.kg), num(p.tendencia)]);
  return aCsv(['fecha', 'kg', 'tendencia'], filas);
}
/** Los pasos: uno por día. `pasos` es { fecha: pasos }. */
export function csvPasos(pasos, { desde = null } = {}) {
  const filas = Object.entries(pasos).map(([fecha, n]) => ({ fecha, n })).filter(desdeOk(desde)).sort(porFecha).map((p) => [p.fecha, num(p.n)]);
  return aCsv(['fecha', 'pasos'], filas);
}
/** Cuántas filas saldrían de cada cosa (para la hoja de exportar). */
export function filasDe({ series = [], comidas = [], pesos = [], pasos = {} }, desde = null) {
  const ok = desdeOk(desde);
  return { series: series.filter(ok).length, comidas: comidas.filter(ok).length, peso: pesos.filter(ok).length, pasos: Object.keys(pasos).filter((f) => !desde || f >= desde).length };
}
