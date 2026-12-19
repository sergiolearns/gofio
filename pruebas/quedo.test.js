// G268 · Tu ritmo (minutos por serie medidos) · G269 · Lo que te quedó estos 7 días entra en tu día.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/cerebro/index.js';

const P = G.PLANTILLA_SERGIO;
const T = (fecha, h = 18, min = 0) => Date.parse(`${fecha}T${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}:00Z`);
/** Una sesión hecha de un día de la plantilla; `faltan`: {ej: series sin hacer}. Devuelve {sesion, series}. */
function sesion(diaId, fecha, { faltan = {}, minutos = 75, ejercicios = null } = {}) {
  const dia = ejercicios ? { ejercicios } : G.diaDe(P, diaId), id = `${diaId}-${fecha}`, t0 = T(fecha);
  const series = [];
  dia.ejercicios.forEach((e, k) => { for (let i = 0; i < e.series - (faltan[e.ej] ?? 0); i++) series.push({ sesionId: id, slot: k, ejercicioId: e.ej, fecha, ts: t0 + (series.length + 1) * 60000, rir: 1 }); });
  return { sesion: { id, fecha, diaId, estado: 'hecha', inicio: t0, fin: t0 + minutos * 60000, plan: dia.ejercicios.map((e) => ({ ...e })) }, series };
}
const juntar = (...xs) => ({ sesiones: xs.map((x) => x.sesion), series: xs.flatMap((x) => x.series) });

// ── G268 · Tu ritmo ─────────────────────────────────────────────────────────
test('G268 · sin historial, 3 min por serie (lo de siempre)', () => {
  assert.equal(G.ritmoPorSerie([], []), 3);
});

test('G268 · con tus moliendas: la mediana de minutos por serie (16 series en 78 min ≈ 4,9)', () => {
  const xs = [sesion('d2', '2026-12-12', { minutos: 78 }), sesion('d3', '2026-12-17', { minutos: 80 }), sesion('d4', '2026-12-18', { minutos: 92 })];
  const { sesiones, series } = juntar(...xs);
  // d2: 17 series en 78 → 4,6; d3: 17 en 80 → 4,7; d4: 20 en 92 → 4,6
  assert.equal(G.ritmoPorSerie(sesiones, series), 4.6);
  // Y con ese ritmo, 16 series son unos 74 minutos, no 48.
  assert.equal(Math.round(G.minutosDe([{ ej: 'prensa', series: 16 }], undefined, 4.6)), 74);
});

test('G268 · no cuentan las apuntadas a mano ni las cortas (te fuiste antes) ni las que se quedaron abiertas', () => {
  const a = sesion('d2', '2026-12-12', { minutos: 78 }), b = sesion('d3', '2026-12-17', { minutos: 80 });
  const apuntada = sesion('d4', '2026-12-18', { minutos: 20 }); apuntada.sesion.apuntada = true;
  const corta = sesion('d1', '2026-12-19', { minutos: 40, faltan: { 'dominadas-lastradas': 3, 'press-inclinado-mancuernas': 4, 'remo-maquina-pecho': 3, 'laterales-polea': 2 } });
  const abierta = sesion('d5', '2026-12-20', { minutos: 400 });
  const { sesiones, series } = juntar(a, b, apuntada, corta, abierta);
  assert.equal(G.ritmoPorSerie(sesiones, series), 4.6);
});

// ── G269 · Lo que te quedó ──────────────────────────────────────────────────
test('G269 · lo que te quedó en la semana rodante, no solo en la última sesión', () => {
  const jal = sesion('d4', '2026-12-18', { faltan: { 'crunch-polea': 3 } });
  const pie = sesion('d2', '2026-12-19', { faltan: { 'gemelos-prensa': 4, 'curl-femoral-tumbado': 3, prensa: 1 } });
  const q = G.quedoEnVentana({ ...juntar(jal, pie), hoy: '2026-12-20' });
  const ids = q.map((x) => x.ej).sort();
  // La prensa (1 serie) no vuelve: menos de 2.
  assert.deepEqual(ids, ['crunch-polea', 'curl-femoral-tumbado', 'gemelos-prensa']);
  assert.equal(q.find((x) => x.ej === 'gemelos-prensa').series, 4);
  assert.equal(q.find((x) => x.ej === 'crunch-polea').fecha, '2026-12-18');
});

test('G269 · si lo hiciste después (el mismo u otro del mismo movimiento), ya no te queda', () => {
  const tor = sesion('d1', '2026-12-15', { faltan: { 'curl-alterno': 3 } });
  const jal = sesion('d4', '2026-12-16');   // trae el curl en predicador: mismo movimiento
  const q = G.quedoEnVentana({ ...juntar(tor, jal), hoy: '2026-12-17' });
  assert.ok(!q.some((x) => x.ej === 'curl-alterno'));
});

test('G269 · lo de hace más de 7 días ya no cuenta', () => {
  const tor = sesion('d1', '2026-12-10', { faltan: { 'curl-alterno': 3 } });
  assert.deepEqual(G.quedoEnVentana({ ...juntar(tor), hoy: '2026-12-20' }), []);
});

test('G269 · la semana de Sergio: el domingo, tu torso, y te propone los gemelos de ayer y el abdomen del viernes', () => {
  // Como la hizo: empujes con press de banca y press francés en vez de fondos y francés en polea.
  const emp = sesion('d3', '2026-12-17', { ejercicios: [['press-inclinado-mancuernas', 4], ['press-banca', 3], ['laterales-mancuernas', 4], ['cruces-polea-baja', 3], ['press-frances', 3]].map(([ej, series]) => ({ ej, series, repMin: 8, repMax: 12 })) });
  const jal = sesion('d4', '2026-12-18', { faltan: { 'crunch-polea': 3, 'pajaros-mancuernas': 2 },
    ejercicios: [['remo-t-apoyo', 4], ['jalon-pecho', 3], ['pullover-polea', 3], ['pajaros-mancuernas', 4], ['curl-predicador', 3], ['crunch-polea', 3]].map(([ej, series]) => ({ ej, series, repMin: 8, repMax: 12 })) });
  const pie = sesion('d2', '2026-12-19', { faltan: { 'gemelos-prensa': 4, 'curl-femoral-tumbado': 3, prensa: 1 } });
  const { sesiones, series } = juntar(emp, jal, pie);
  const plan = G.planificar({ plantilla: P, series, sesiones, hoy: '2026-12-20', ahora: T('2026-12-20', 17), diasPorDefecto: 5, minutos: 75, porSerie: 4.5 });
  assert.equal(plan.tipo, 'dia'); assert.equal(plan.diaId, 'd1');
  // Los gemelos y el abdomen, frescos y sin hacer; el femoral no (los isquios se recuperan de ayer); como mucho dos.
  assert.deepEqual(plan.quedo.map((q) => q.ej).sort(), ['crunch-polea', 'gemelos-prensa']);
  assert.equal(plan.quedo.find((q) => q.ej === 'gemelos-prensa').series, 4);
  // Tu día no cambia solo: es una propuesta («Añadir a hoy»).
  assert.equal(plan.ejercicios, undefined);
});

const fresco = new Proxy({}, { get: () => 1 });
test('G269 · si tu día ya lo trae (mismo movimiento), no se propone', () => {
  const r = G.loQueQuedo({ dia: G.diaDe(P, 'd2').ejercicios, quedo: [{ ej: 'gemelos-prensa', series: 4, fecha: '2026-12-19' }],
    deuda: { gemelos: 4 }, relativa: { gemelos: 1 }, frescura: fresco });
  assert.deepEqual(r, []);
});

test('G269 · las series, las que te quedaron sin pasar de lo que aún le falta (y 2 como poco)', () => {
  const r = G.loQueQuedo({ dia: [], quedo: [{ ej: 'gemelos-prensa', series: 4, fecha: '2026-12-19' }], deuda: { gemelos: 2.2 }, relativa: { gemelos: 0.6 }, frescura: fresco });
  assert.equal(r[0].series, 2);
});

test('G269 · lo que se recupera no se propone (los isquios de ayer)', () => {
  const r = G.loQueQuedo({ dia: [{ ej: 'curl-alterno', series: 3 }], quedo: [{ ej: 'curl-femoral-tumbado', series: 3, fecha: '2026-12-19' }],
    deuda: { isquios: 6, biceps: 9 }, relativa: { isquios: 0.7, biceps: 0.6 }, frescura: new Proxy({ isquios: 0 }, { get: (o, k) => o[k] ?? 1 }) });
  assert.deepEqual(r, []);
});

// ── G270 · Un día que no cabe en tu tiempo ─────────────────────────────────
test('G270 · a tu ritmo (4,5), Torso y Jalones pasan de 75 min: Gofio propone recortarlos, nunca por debajo de 2', () => {
  const props = G.propuestasRutina(P, { minutos: 75, porSerie: 4.5, max: 9 }).filter((p) => p.tipo === 'largo');
  assert.deepEqual(props.map((p) => P.dias[p.dia].id).sort(), ['d1', 'd4']);
  for (const p of props) {
    const q = G.aplicarCambios(P, p.cambios);
    assert.ok(G.minutosDe(q.dias[p.dia].ejercicios, undefined, 4.5) <= 75 + 1e-9);
    assert.ok(q.dias[p.dia].ejercicios.every((e) => e.series >= 2));
  }
});

test('G270 · con 3 min por serie (sin historial), nada que recortar', () => {
  assert.equal(G.propuestasRutina(P, { minutos: 75 }).filter((p) => p.tipo === 'largo').length, 0);
});

// ── G271 · Al fallo con más peso ────────────────────────────────────────────
test('G271 · 50 kg × 10 dejando 2 → al fallo con más peso: 52,5 × 10 (las que tocaban)', () => {
  assert.deepEqual(G.falloConMasPeso({ peso: 50, reps: 10, reserva: 2, repMin: 8, escalon: 2.5 }), { peso: 52.5, reps: 10, bajoRango: false });
});
test('G271 · si el redondeo no sube, un escalón: y las repes que salgan', () => {
  // Máquina de 5 en 5: 40 × 12 dejando 1 → 41,1 → 40; se sube a 45 y salen 8 al fallo (aún en tu rango).
  assert.deepEqual(G.falloConMasPeso({ peso: 40, reps: 12, reserva: 1, repMin: 8, escalon: 5 }), { peso: 45, reps: 8, bajoRango: false });
});
test('G271 · la convergente de 5 en 5: 35 × 8 dejando 3 → 40 × 5 (algo por debajo de 8-10, cuenta); más abajo, no', () => {
  assert.deepEqual(G.falloConMasPeso({ peso: 35, reps: 8, reserva: 3, repMin: 8, escalon: 5 }), { peso: 40, reps: 5, bajoRango: true });
  assert.equal(G.falloConMasPeso({ peso: 20, reps: 8, reserva: 1, repMin: 8, escalon: 5 }), null);
  assert.equal(G.falloConMasPeso({ peso: 0, reps: 8, reserva: 2, repMin: 6, escalon: 2.5 }), null);
});
test('G271 · y la próxima vez Gofio lo entiende: más peso al fallo en el rango cuenta como tu mejor serie', () => {
  const r = G.proximaVez({ peso: 50, series: [{ peso: 50, reps: 10, rir: 2 }, { peso: 50, reps: 10, rir: 2 }, { peso: 52.5, reps: 10, rir: 0, fallo: true }], repMin: 8, repMax: 10, tipo: 'multi', escalon: 2.5 });
  assert.equal(r.mixto, true); assert.ok(r.peso >= 52.5, String(r.peso));
});
