// La cocina de Gofio (v0.3): el peso, lo que comes, tus alimentos y tus ollas, sobre el cerebro (R1-R8, R17, R31).
// Todo se guarda en el teléfono (IndexedDB). Lo único que sale es el código de barras hacia Open Food Facts (G127).
import * as G from '../cerebro/index.js';
import * as D from '../datos.js';
import { estado, ajuste, hoy, ponerAjuste } from '../logica.js';

const r0 = Math.round;

// ── El peso ──────────────────────────────────────────────
export const pesajes = () => G.pesajesPorDia(estado.pesos);
export const pesoDe = (fecha) => estado.pesos.filter((p) => p.fecha === fecha).at(-1) ?? null;
export async function apuntarPeso(kg, fecha = hoy()) {
  const viejo = pesoDe(fecha);
  const p = { id: viejo?.id ?? D.id(), fecha, kg: Math.round(kg * 10) / 10, ts: Date.now() };
  estado.pesos = estado.pesos.filter((x) => x.fecha !== fecha).concat(p);
  for (const x of estado.pesos.filter((x) => x.fecha === fecha && x.id !== p.id)) await D.borrar('pesos', x.id);
  await D.guardar('pesos', p);
  return p;
}
export async function borrarPeso(fecha) {
  for (const x of estado.pesos.filter((x) => x.fecha === fecha)) await D.borrar('pesos', x.id);
  estado.pesos = estado.pesos.filter((x) => x.fecha !== fecha);
}
/** Tu peso de verdad (R17): la tendencia de hoy, o el perfil si aún no te has pesado. */
export function pesoAhora() {
  const t = G.tendencia(pesajes());
  return t.at(-1)?.tendencia ?? ajuste('perfil').peso ?? null;
}
export const ritmoAhora = (fecha = hoy()) => G.ritmo(pesajes(), fecha);

// ── Lo que comes ─────────────────────────────────────────
export const comidasDe = (fecha) => estado.comidas.filter((c) => c.fecha === fecha);
export const totalesDe = (fecha) => G.redondear(G.sumar(comidasDe(fecha)));
export const aMedias = (fecha) => !!estado.dias[fecha]?.aMedias;
export async function marcarAMedias(fecha, si) {
  const d = { fecha, aMedias: !!si };
  estado.dias[fecha] = d;
  await D.guardar('dias', d);
}
/** Los días con algo apuntado, para R2. */
export function diasComida() {
  const m = new Map();
  for (const c of estado.comidas) m.set(c.fecha, (m.get(c.fecha) ?? 0) + (c.kcal ?? 0));
  return [...m].map(([fecha, kcal]) => ({ fecha, kcal, aMedias: aMedias(fecha) })).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
}
/** Apunta algo: guarda los totales de ese momento (si luego cambias el alimento, lo de ayer no cambia). */
export async function apuntar({ fecha = hoy(), momento, ref, nombre, dib, gramos, medida, por100 }) {
  const a = G.aporteDe(por100, gramos);
  const c = { id: D.id(), fecha, momento, ts: Date.now(), ref, nombre, dib, gramos: r0(gramos), medida, por100, kcal: a.kcal, prot: a.prot, hc: a.hc, grasa: a.grasa };
  estado.comidas.push(c); await D.guardar('comidas', c);
  usar(ref);
  return c;
}
export async function cambiarComida(c, { gramos, momento, medida, alimento }) {
  // v1.2.8 · Al cambiar de crudo a ya hecho (o al revés) cambia también el alimento y sus números.
  if (alimento && alimento.id !== c.ref) Object.assign(c, { ref: alimento.id, nombre: alimento.nombre, dib: alimento.dib, por100: { kcal: alimento.por100.kcal ?? 0, prot: alimento.por100.prot ?? 0, hc: alimento.por100.hc ?? 0, grasa: alimento.por100.grasa ?? 0 } });
  if (gramos != null) { Object.assign(c, G.aporteDe(c.por100, gramos)); c.gramos = r0(gramos); }
  if (momento) c.momento = momento;
  if (medida !== undefined) c.medida = medida;
  await D.guardar('comidas', c);
}
export async function borrarComida(c) {
  estado.comidas = estado.comidas.filter((x) => x.id !== c.id);
  await D.borrar('comidas', c.id);
}
// Lo que más usas sale primero (R31, «Cómo se adapta»).
function usar(ref) {
  if (!ref) return;
  const u = { ...(ajuste('usos') ?? {}) }; u[ref] = (u[ref] ?? 0) + 1;
  ponerAjuste('usos', u);
}
export const usos = () => ajuste('usos') ?? {};

// ── Lo que toca: gasto, calorías y proteína ──────────────
export function perfilCompleto() {
  const p = ajuste('perfil');
  return { ...p, peso: pesoAhora() ?? p.peso, sexo: p.sexo ?? 'hombre' };
}
export const gasto = (fecha = hoy()) => G.gastoReal(diasComida(), pesajes(), fecha);
/**
 * Lo del día. Las calorías solo con el gasto real (R2): antes, «come como siempre y apúntalo» (sin números
 * inventados, G47). La proteína (R7) sí desde el primer día, con tu peso.
 */
export function objetivos(fecha = hoy()) {
  const perfil = perfilCompleto();
  const objetivo = ajuste('objetivo');
  const g = gasto(fecha);
  const prot = G.proteina({ peso: perfil.peso, objetivo });
  let kcal = null;
  if (g.listo) {
    const reposo = G.gastoEnReposo(perfil);
    kcal = G.caloriasObjetivo({ gasto: g.kcal, objetivo, peso: perfil.peso, reposo, ritmoPct: ajuste('ritmo') });
    const sube = objetivo === 'perder-grasa' ? G.vigilarRitmo(pesajes(), fecha) : 0;
    if (sube > 0) kcal = { ...kcal, min: kcal.min + sube, max: kcal.max + sube, centro: kcal.centro + sube, subido: sube };
  }
  return { gasto: g, kcal, prot, inicial: G.gastoInicial(perfil), peso: perfil.peso };
}
export const sinNumeros = () => !!ajuste('sinNumeros');

// ── La base de alimentos (BEDCA, TCAC, USDA) ─────────────
let base = null, cargando = null;
const sinTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const FUENTE = { b: 'BEDCA', t: 'TCAC', u: 'USDA', off: 'Open Food Facts', tuyo: 'Tuyo', etiqueta: 'Tu etiqueta', olla: 'Tu olla' };
export function cargarBase() {
  if (base) return Promise.resolve(base);
  if (!cargando) cargando = fetch('datos/alimentos.json').then((r) => r.json()).then((j) => {
    base = {
      fuentes: j.fuentes, tamanos: j.tamanos,
      alimentos: j.alimentos.map(([id, nombre, kcal, prot, hc, grasa, f, dib, tam]) => ({ id, nombre, fuente: f, dib, tam, por100: { kcal, prot, hc, grasa }, clave: sinTildes(nombre) })),
    };
    base.porId = new Map(base.alimentos.map((a) => [a.id, a]));
    // v1.2.8 · Lo que tiene versión en crudo y ya hecha (arroz, pasta, papas, legumbres, carnes…): se apunta como lo pesaste.
    base.par = new Map();
    for (const [crudo, hecho] of j.pares ?? []) {
      const c = base.porId.get(crudo), h = base.porId.get(hecho);
      if (!c || !h) continue;
      const par = { crudo: c, hecho: h };
      base.par.set(crudo, par); base.par.set(hecho, par);
    }
    return base;
  }).catch((e) => { cargando = null; throw e; });
  return cargando;
}
export const baseCargada = () => base;
/** v1.2.8 · Su pareja en crudo o ya hecha, si la tiene: { crudo, hecho }. */
export const parDe = (a) => (a && base?.par?.get(a.id)) || null;

// ── Los productos del súper (Open Food Facts, vendidos en España; G132) ──
// Va aparte y se descarga la primera vez que buscas (unos megas): luego funciona sin conexión.
// Sale del volcado de Open Food Facts con herramientas/off-espana.py (G210): unos 107.000 productos, con su marca, los súper
// donde se venden y la ración de la etiqueta. Lo que no está aquí lo sigue encontrando el código de barras por internet.
export const SUPER = 'datos/super-es.json';
let superB = null, cargandoSuper = null;
export function cargarSuper() {
  if (superB) return Promise.resolve(superB);
  if (!SUPER) return Promise.reject(new Error('sin base del súper'));
  if (!cargandoSuper) cargandoSuper = fetch(SUPER).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => {
    const marcas = j.marcas, supers = j.supers ?? [];
    superB = { fecha: j.fecha, n: j.productos.length, productos: j.productos.map(([codigo, nombre, m, kcal, prot, hc, grasa, dib, pop, bits = 0, racion = 0]) => {
      const marca = m >= 0 ? marcas[m] : null;
      // Los súper donde se vende van en la clave: «mercadona yogur» encuentra los yogures de Mercadona.
      const donde = bits ? supers.filter((_, k) => bits & (1 << k)) : [];
      const medidas = racion > 0 ? [{ nombre: 'Ración del envase', g: racion }] : [];
      return { id: 'off:' + codigo, codigo, nombre, marca, donde, fuente: 'off', dib: dib || 'envase', pop: pop || 0, por100: { kcal, prot, hc, grasa }, medidas, clave: sinTildes(nombre + ' ' + (marca ?? '') + ' ' + donde.join(' ')) };
    }) };
    superB.porId = new Map(superB.productos.map((a) => [a.id, a]));
    return superB;
  }).catch((e) => { cargandoSuper = null; throw e; });
  return cargandoSuper;
}
export const superCargado = () => superB;
// Cómo se dice en casa (Canarias y Colombia) y cómo lo dice BEDCA.
const SINONIMOS = { papa: 'patata', papas: 'patata', guineo: 'platano', banano: 'platano', banana: 'platano', frijol: 'frijol judia', frijoles: 'frijol judia', habichuela: 'judia', millo: 'maiz', jugo: 'zumo', arveja: 'guisante', ahuyama: 'calabaza', durazno: 'melocoton', zapallo: 'calabaza', choclo: 'maiz', batata: 'boniato batata' };
/** Lo tuyo con la misma forma que lo de la base. */
export function misCosas() {
  const mios = estado.alimentos.map((a) => ({ id: a.id, nombre: a.nombre, fuente: a.fuente ?? 'tuyo', dib: a.dib ?? 'tuyo', por100: a.por100, marca: a.marca, clave: sinTildes(a.nombre + ' ' + (a.marca ?? '')), mio: true }));
  const ollas = estado.ollas.map((o) => ({ id: o.id, nombre: o.nombre, fuente: 'olla', dib: o.dib ?? 'olla', por100: porCienDeOlla(o), olla: o, clave: sinTildes(o.nombre), mio: true }));
  return [...ollas, ...mios];
}
export function alimentoPorRef(ref) {
  return misCosas().find((x) => x.id === ref) ?? base?.porId.get(ref) ?? superB?.porId.get(ref) ?? null;
}
/**
 * Busca en tus ollas, tus alimentos y la base. Cada palabra tiene que estar; gana lo que más usas y lo que empieza igual.
 * v1.2.8 · Lo crudo ya no gana siempre: solo en la olla ({ crudo: true }), donde se apunta lo que echas antes de cocinar.
 * Al comer, lo básico que tiene versión en crudo y ya hecha (arroz, pasta, papas, legumbres…) va antes que los platos.
 */
export function buscar(texto, max = 40, { crudo: preferirCrudo = false } = {}) {
  const q = sinTildes(texto.trim());
  if (!q) return [];
  const palabras = q.split(/\s+/).map((p) => [p, ...(SINONIMOS[p]?.split(' ') ?? [])]);
  const enteras = palabras.map((alts) => alts.map((p) => new RegExp(`(^|[^a-z])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`)));
  const todos = [...misCosas(), ...(base?.alimentos ?? []), ...(superB?.productos ?? [])];
  const u = usos();
  const res = [];
  for (const a of todos) {
    if (!palabras.every((alts) => alts.some((p) => a.clave.includes(p)))) continue;
    // Que el nombre empiece por una de tus palabras (con «hacendado yogur», el yogur antes que el bizcocho de yogur).
    const empieza = palabras.some((alts) => alts.some((p) => a.clave.startsWith(p)));
    const entera = enteras.every((alts) => alts.some((r) => r.test(a.clave)));
    // Lo genérico (BEDCA, TCAC, USDA) antes que un producto de marca, salvo que busques la marca o lo escanees mucho.
    // v1.2.8 · La marca, por palabra entera: «arroz» no es buscar la marca Guadiarroz, ni «papas» la marca Papas Duso.
    const enMarca = (m) => palabras.some((alts) => alts.some((p) => new RegExp(`(^|[^a-z])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(m)));
    const marca = (a.marca && enMarca(sinTildes(a.marca)) && !palabras.every((alts) => alts.some((p) => a.clave.startsWith(p))))
      || (a.donde?.length && a.donde.some((d) => enMarca(d)));
    res.push({ a, puntos: (a.mio ? 50 : 0) + (u[a.id] ?? 0) * 10 + (empieza ? 20 : 0) + (entera ? 15 : 0) + (preferirCrudo && /crud|fresc/.test(a.clave) ? 2 : 0) + (!preferirCrudo && parDe(a) ? 6 : 0) - a.clave.length / 20 + (a.fuente === 'off' ? (marca ? 12 : -8) + Math.min(6, Math.log10(1 + (a.pop ?? 0)) * 2) : 0) });
  }
  return res.sort((x, y) => y.puntos - x.puntos).slice(0, max).map((x) => x.a);
}
/** Lo último que apuntaste, sin repetir. */
export function loUltimo(n = 6) {
  const vistos = new Set(), res = [];
  for (const c of [...estado.comidas].reverse()) {
    if (!c.ref || vistos.has(c.ref)) continue;
    vistos.add(c.ref);
    const a = alimentoPorRef(c.ref) ?? { id: c.ref, nombre: c.nombre, dib: c.dib, por100: c.por100, fuente: '' };
    res.push({ a, gramos: c.gramos, medida: c.medida });
    if (res.length >= n) break;
  }
  return res;
}
export const tamanosDe = (a) => (a?.tam && base?.tamanos[a.tam]) || null;
/** G135 · Las medidas de un alimento: las tuyas (pesadas una vez) y la ración de su etiqueta. */
export function medidasDe(a) {
  const mias = (ajuste('medidas') ?? {})[a.id] ?? [];
  const propias = estado.alimentos.find((x) => x.id === a.id)?.medidas ?? a.medidas ?? [];
  const vistas = new Set();
  return [...mias, ...propias].filter((m) => m?.g > 0 && !vistas.has(m.nombre.toLowerCase()) && vistas.add(m.nombre.toLowerCase()));
}
export async function guardarMedida(a, m) {
  const todas = { ...(ajuste('medidas') ?? {}) };
  todas[a.id] = [...(todas[a.id] ?? []).filter((x) => x.nombre.toLowerCase() !== m.nombre.toLowerCase()), { nombre: m.nombre, g: Math.round(m.g * 10) / 10 }];
  await ponerAjuste('medidas', todas);
}
/** La ración de la etiqueta de Open Food Facts como medida («1 rebanada (27 g)» → «1 rebanada · 27 g»). */
export function racionEtiqueta(p) {
  const g = parseFloat(String(p.serving_quantity ?? '').replace(',', '.'));
  if (!(g > 0 && g < 2000)) return [];
  let n = String(p.serving_size ?? '').replace(/\(.*?\)/g, '').replace(/[0-9.,]+\s*(g|ml)\b/gi, '').trim();
  n = n.replace(/^1\s+/, '');
  if (!n || n.length > 24) n = 'Ración del envase';
  return [{ nombre: n[0].toUpperCase() + n.slice(1), g }];
}

// ── Tus alimentos y tus ollas ────────────────────────────
export async function guardarAlimento(a) {
  const x = { id: a.id ?? D.id(), ts: a.ts ?? Date.now(), dib: 'tuyo', fuente: 'tuyo', ...a };
  estado.alimentos = estado.alimentos.filter((y) => y.id !== x.id).concat(x);
  await D.guardar('alimentos', x);
  return x;
}
export async function borrarAlimento(id) { estado.alimentos = estado.alimentos.filter((y) => y.id !== id); await D.borrar('alimentos', id); }
export function porCienDeOlla(o) {
  const r = G.olla({ ingredientes: o.ingredientes, pesoCocinado: o.pesoCocinado, raciones: o.raciones });
  if (r.por100) return r.por100;
  // Sin pesar: una ración pesa lo crudo ÷ raciones (aprox.); se apunta por raciones, no por gramos.
  if (r.porRacion && r.crudo > 0) return Object.fromEntries(Object.entries(r.total).map(([k, v]) => [k, v * 100 / r.crudo]));
  return { kcal: 0, prot: 0, hc: 0, grasa: 0 };
}
/** Gramos de una ración de una olla sin pesar (para apuntar «1 ración»). */
export const gramosRacion = (o) => (o.raciones > 0 ? o.ingredientes.reduce((s, i) => s + (i.g ?? 0), 0) / o.raciones : null);
export async function guardarOlla(o) {
  const x = { id: o.id ?? D.id(), ts: o.ts ?? Date.now(), dib: 'olla', medidas: [], ...o };
  estado.ollas = estado.ollas.filter((y) => y.id !== x.id).concat(x);
  await D.guardar('ollas', x);
  return x;
}
export async function borrarOlla(id) { estado.ollas = estado.ollas.filter((y) => y.id !== id); await D.borrar('ollas', id); }

// ── Open Food Facts (G127: solo viaja el código) ─────────
export async function buscarCodigo(codigo) {
  const ya = estado.alimentos.find((a) => a.codigo === codigo);
  if (ya) return { ...ya, yaEra: true };
  try { await cargarSuper(); } catch { /* sin la base del súper, se pregunta a Open Food Facts */ }
  const local = superB?.porId.get('off:' + codigo);
  if (local) return { nombre: local.nombre, marca: local.marca, codigo, fuente: 'off', dib: local.dib, por100: { ...local.por100 } };
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(codigo)}.json?fields=product_name,product_name_es,brands,nutriments,quantity,serving_size,serving_quantity`;
  const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!r.ok) return null;
  const j = await r.json();
  const p = j.product; const n = p?.nutriments;
  if (!p || !n) return null;
  let kcal = n['energy-kcal_100g'];
  if (kcal == null && n['energy-kj_100g'] != null) kcal = G.kJaKcal(n['energy-kj_100g']);
  if (kcal == null && n.energy_100g != null) kcal = G.kJaKcal(n.energy_100g);
  if (kcal == null) return null;
  return {
    nombre: (p.product_name_es || p.product_name || 'Producto').trim(), marca: (p.brands ?? '').split(',')[0].trim() || null, codigo,
    fuente: 'off', dib: 'envase',
    por100: { kcal: r0(kcal), prot: n.proteins_100g ?? 0, hc: n.carbohydrates_100g ?? 0, grasa: n.fat_100g ?? 0 },
    medidas: racionEtiqueta(p),
  };
}

/**
 * Buscar en Open Food Facts por internet (G132): solo viaja lo que escribes, cuando lo pides con un toque.
 * Ellos dejan 10 búsquedas por minuto: Gofio no busca solo mientras escribes.
 */
export async function buscarEnOFF(texto) {
  const q = encodeURIComponent(texto.trim());
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=24&tagtype_0=countries&tag_contains_0=contains&tag_0=spain&fields=code,product_name,product_name_es,brands,nutriments,serving_size,serving_quantity`;
  const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error(String(r.status));
  const j = await r.json();
  return (j.products ?? []).map((p) => {
    const n = p.nutriments ?? {};
    let kcal = n['energy-kcal_100g'];
    if (kcal == null && n['energy-kj_100g'] != null) kcal = G.kJaKcal(n['energy-kj_100g']);
    if (kcal == null || !(p.product_name_es || p.product_name)) return null;
    return { id: 'off:' + p.code, codigo: p.code, nombre: (p.product_name_es || p.product_name).trim(), marca: (p.brands ?? '').split(',')[0].trim() || null, fuente: 'off', dib: 'envase',
      por100: { kcal: r0(kcal), prot: n.proteins_100g ?? 0, hc: n.carbohydrates_100g ?? 0, grasa: n.fat_100g ?? 0 }, medidas: racionEtiqueta(p) };
  }).filter(Boolean);
}

// ── La semana ────────────────────────────────────────────
export function semanaComida(lunes) {
  const dias = Array.from({ length: 7 }, (_, k) => G.sumarDias(lunes, k));
  const o = objetivos();
  const porDia = dias.map((f) => ({ fecha: f, ...totalesDe(f), apuntado: comidasDe(f).length > 0, aMedias: aMedias(f) }));
  const ap = porDia.filter((d) => d.apuntado);
  const pes = pesajes();
  const t = G.tendencia(pes);
  const tendEn = (f) => t.filter((x) => x.fecha <= f).at(-1)?.tendencia ?? null;
  return {
    dias: porDia, apuntados: ap.length,
    protMedia: ap.length ? r0(ap.reduce((s, d) => s + d.prot, 0) / ap.length) : null,
    kcalMedia: ap.length ? r0(ap.reduce((s, d) => s + d.kcal, 0) / ap.length) : null,
    protObjetivo: o.prot?.objetivo ?? null, kcal: o.kcal,
    pesoDesde: tendEn(G.sumarDias(lunes, -1)), pesoHasta: tendEn(dias[6]),
  };
}
