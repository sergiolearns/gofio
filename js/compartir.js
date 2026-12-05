// v1.2 (tablero 53, G223-G224) · Compartir la molienda: una imagen para redes, dibujada en el móvil (sin servidor).
// Historia (9:16) o publicación (4:5); oscura o millo; sale lo que marques. Tu peso, tu comida y tus pasos, nunca.
// Abajo, la dirección de Gofio: cada imagen es publicidad gratis. Se pasa a la hoja de compartir del iPhone.
import * as G from './cerebro/index.js';
import { seriesDe, resumen } from './logica.js';
import { esc, hoja, vibrar, avisar, nombreCorto } from './ui.js';

const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MES3 = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const kgT = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
export const COLORES = { basalto: '#1B1917', basalto2: '#25221F', basalto3: '#3A3531', harina: '#F1E6D2', harina2: '#E6D8BF', harinaTexto: '#F3EADB', piedra: '#A89D8F', tierra: '#6E6357', millo: '#D4922B', almagre: '#B8422E', crema: '#FFF0E1' };
const C = COLORES;

/** Lo que sale de una molienda, ya contado. Nada de peso del cuerpo, comida ni pasos. */
export function datosMolienda(s) {
  const ss = seriesDe(s.id).sort((a, b) => a.ts - b.ts);
  const r = resumen(s);
  const porEj = [];
  for (const x of ss) { let e = porEj.find((y) => y.ej === x.ejercicioId); if (!e) { e = { ej: x.ejercicioId, series: [] }; porEj.push(e); } e.series.push(x); }
  const top = (e) => e.series.reduce((a, b) => (G.e1rm(b.peso, b.reps, b.rir) > G.e1rm(a.peso, a.reps, a.rir) ? b : a));
  const marcaEj = r.mejor?.marca ? r.mejor.ej : null;
  const ejercicios = porEj.map((e) => { const t = top(e); return { nombre: nombreCorto(G.ejercicio(e.ej)), valor: t.peso ? `${kgT(t.peso)} × ${t.reps}` : `${t.reps} reps`, marca: e.ej === marcaEj }; });
  const m = ejercicios.find((e) => e.marca);
  const [a, mm, d] = s.fecha.split('-').map(Number);
  const dia = G.NOMBRE_DIA[G.diaSemana(s.fecha)];
  return {
    fecha: `${dia[0].toUpperCase() + dia.slice(1)} ${d} de ${MES[mm - 1]}`, dia: d, mes: MES3[mm - 1], anio: a,
    nombre: s.nombre ?? 'Molienda', granos: ss.length, minutos: r.minutos, kilos: Math.round(ss.reduce((n, x) => n + (x.peso ?? 0) * x.reps, 0)),
    marca: m ? `${m.nombre}, ${m.valor}` : null, ejercicios,
  };
}

// ── El dibujo ──────────────────────────────────────────────────────────────
// Los títulos y las cifras, con la Bricolage estrecha ya fijada en el archivo: el canvas de Safari no aplica «condensed».
const fuente = (peso, px, titulo = false) => `${peso} ${px}px ${titulo ? '"Bricolage Condensada", "Arial Narrow"' : '"Hanken Grotesk"'}, sans-serif`;
function poner(ctx, peso, px, titulo = false) {
  ctx.font = fuente(peso, px, titulo);
}
/**
 * Cuánto bajar una cifra grande para que su centro caiga en el del texto de al lado (en la misma línea base,
 * la cifra, más alta, se ve subida). El centro del texto, entre la x y la mayúscula, que es como se lee.
 */
function bajar(ctx, [pt, xt, tt], [pc, xc, tc]) {
  const alto = (c) => { const m = ctx.measureText(c); return m.actualBoundingBoxAscent ?? 0; };
  poner(ctx, pt, xt, tt); const centroTexto = (alto('x') + alto('H')) / 4;
  poner(ctx, pc, xc, tc); const centroCifra = alto('0') / 2;
  return Math.round(centroCifra - centroTexto);
}
function grano(ctx, x, y, w, color, hueco = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-14 * Math.PI / 180);
  ctx.beginPath(); ctx.ellipse(0, 0, w / 2, w * 0.6, 0, 0, Math.PI * 2);
  if (hueco) { ctx.lineWidth = w * 0.16; ctx.strokeStyle = color; ctx.stroke(); } else { ctx.fillStyle = color; ctx.fill(); }
  ctx.restore();
}
function redondo(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
/** El sello de tinta: almagre, aros de harina, la fecha dentro y «HECHO GOFIO · FUERZA DE MOLINO» alrededor. */
function sello(ctx, cx, cy, r, rot, dia, mes) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot * Math.PI / 180);
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = r * 0.18; ctx.shadowOffsetY = r * 0.06;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = C.almagre; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = C.harina; ctx.lineWidth = r * 0.032;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.915, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.553, 0, Math.PI * 2); ctx.stroke();
  // El texto del aro, letra a letra.
  const txt = 'HECHO GOFIO · FUERZA DE MOLINO · ';
  poner(ctx, 800, r * 0.2, true); ctx.fillStyle = C.harina; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const radio = r * 0.735, total = Math.PI * 2;
  const anchos = [...txt].map((c) => ctx.measureText(c).width + r * 0.03);
  const suma = anchos.reduce((a, b) => a + b, 0);
  let ang = -Math.PI / 2;
  [...txt].forEach((c, k) => {
    const da = (anchos[k] / suma) * total;
    ctx.save(); ctx.rotate(ang + da / 2 + Math.PI / 2); ctx.fillText(c, 0, -radio); ctx.restore();
    ang += da;
  });
  poner(ctx, 800, r * 0.49, true); ctx.fillText(String(dia), 0, -r * 0.02);
  poner(ctx, 800, r * 0.14); ctx.fillText(mes.split('').join(' '), 0, r * 0.33);
  // Algún hueco de tinta.
  ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,.5)';
  for (const [x, y, rr] of [[-0.55, 0.4, 0.023], [0.49, -0.62, 0.017], [0.66, 0.42, 0.028], [-0.21, -0.74, 0.015], [0.13, 0.7, 0.019]]) { ctx.beginPath(); ctx.arc(x * r, y * r, rr * r, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
/** Escribe y devuelve el ancho. */
function texto(ctx, t, x, y, { peso = 400, px = 36, titulo = false, color = C.basalto, alinear = 'left', base = 'alphabetic' } = {}) {
  poner(ctx, peso, px, titulo); ctx.fillStyle = color; ctx.textAlign = alinear; ctx.textBaseline = base; ctx.fillText(t, x, y);
  return ctx.measureText(t).width;
}
/** Corta un nombre largo con «…» para que quepa en `ancho`. */
function cabe(ctx, t, ancho) { if (ctx.measureText(t).width <= ancho) return t; let s = t; while (s.length > 1 && ctx.measureText(`${s}…`).width > ancho) s = s.slice(0, -1); return `${s.trimEnd()}…`; }

const logos = {};
function logo(clara) {
  const src = clara ? 'iconos/gofio-logo-claro.svg' : 'iconos/gofio-logo-oscuro.svg';
  return (logos[src] ??= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
}

/**
 * Dibuja la imagen. `formato`: 'historia' (1080×1920) o 'publicacion' (1080×1350); `mano`: 'oscura' o 'millo';
 * `ver`: { cifras, marca, ejercicios }. Devuelve el canvas.
 */
export async function dibujar(d, { formato = 'historia', mano = 'oscura', ver = { cifras: true, marca: true, ejercicios: true } } = {}) {
  try { await Promise.all([document.fonts.load(fuente(800, 100, true)), document.fonts.load(fuente(700, 40)), document.fonts.load(fuente(400, 40))]); } catch { /* sin letras: las del sistema */ }
  const W = 1080, H = formato === 'historia' ? 1920 : 1350;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const clara = mano === 'millo';
  const fondo = clara ? C.harina : C.basalto, tinta = clara ? C.basalto : C.harinaTexto, suave = clara ? C.tierra : C.piedra, raya = clara ? '#E2D3B8' : C.basalto3;
  ctx.fillStyle = fondo; ctx.fillRect(0, 0, W, H);
  const M = 78;   // el margen
  const ejs = ver.ejercicios ? d.ejercicios.slice(0, formato === 'historia' ? (ver.cifras ? 6 : 8) : 8) : [];
  const masEjs = ver.ejercicios ? d.ejercicios.length - ejs.length : 0;

  if (formato === 'historia') {
    // El grano grande de millo, arriba a la derecha.
    ctx.save(); ctx.translate(1010, 70); ctx.rotate(-14 * Math.PI / 180); ctx.beginPath(); ctx.ellipse(0, 0, 450, 410, 0, 0, Math.PI * 2); ctx.fillStyle = C.millo; ctx.fill(); ctx.restore();
    texto(ctx, d.fecha, M, 120, { peso: 700, px: 39, color: tinta });
    sello(ctx, 830, 380, 170, -12, d.dia, d.mes);
    const conLista = ejs.length > 0;
    let y = conLista ? 600 : 720;
    const tpx = conLista ? 150 : 196;
    texto(ctx, 'Molienda', M, y, { peso: 800, px: tpx, titulo: true, color: tinta });
    y += tpx * 0.9; texto(ctx, 'hecha.', M, y, { peso: 800, px: tpx, titulo: true, color: tinta });
    // La píldora con el nombre.
    y += 50; poner(ctx, 800, 39); const wp = Math.min(W - 2 * M, ctx.measureText(d.nombre).width + 72);
    redondo(ctx, M, y, wp, 84, 42); ctx.fillStyle = C.millo; ctx.fill();
    poner(ctx, 800, 39); texto(ctx, cabe(ctx, d.nombre, wp - 72), M + 36, y + 42, { peso: 800, px: 39, color: C.basalto, base: 'middle' });
    y += 84 + 70;
    if (ver.cifras) {
      const cifras = [[String(d.granos), d.granos === 1 ? 'grano' : 'granos'], [String(d.minutos), d.minutos === 1 ? 'minuto' : 'minutos'], ...(d.kilos ? [[mil(d.kilos), 'kg molidos']] : [])];
      let x = M;
      for (const [n, t] of cifras) { const w = texto(ctx, n, x, y + 100, { peso: 800, px: 132, titulo: true, color: tinta }); texto(ctx, t, x, y + 150, { peso: 500, px: 36, color: suave }); x += Math.max(w, 160) + 66; }
      y += 200;
      // Un grano por serie.
      const g = 30, paso = 45; let gx = M + g / 2, gy = y + 20;
      for (let k = 0; k < Math.min(d.granos, 60); k++) { if (gx > W - M - g / 2) { gx = M + g / 2; gy += paso * 1.15; } grano(ctx, gx, gy, g, C.millo); gx += paso; }
      y = gy + 70;
    }
    if (conLista) {
      for (const e of ejs) {
        y += 62;
        poner(ctx, 500, 39); const nom = cabe(ctx, e.nombre, W - 2 * M - 300);
        const wn = texto(ctx, nom, M, y, { peso: 500, px: 39, color: tinta });
        if (e.marca && ver.marca) { poner(ctx, 800, 26); const wm = ctx.measureText('MARCA NUEVA').width + 36; redondo(ctx, M + wn + 18, y - 36, wm, 46, 23); ctx.fillStyle = C.almagre; ctx.fill(); texto(ctx, 'MARCA NUEVA', M + wn + 36, y - 13, { peso: 800, px: 26, color: C.crema, base: 'middle' }); }
        texto(ctx, e.valor, W - M, y + bajar(ctx, [500, 39, false], [800, 54, true]), { peso: 800, px: 54, titulo: true, color: tinta, alinear: 'right' });
        ctx.fillStyle = raya; ctx.fillRect(M, y + 22, W - 2 * M, 2);
      }
      if (masEjs > 0) { y += 56; texto(ctx, `y ${masEjs} más`, M, y, { peso: 500, px: 33, color: suave }); }
    } else if (ver.marca && d.marca) {
      y += 10; redondo(ctx, M, y, W - 2 * M, 170, 48); ctx.fillStyle = C.almagre; ctx.fill();
      texto(ctx, 'MARCA NUEVA', M + 42, y + 58, { peso: 800, px: 33, color: C.crema });
      poner(ctx, 800, 72, true); texto(ctx, cabe(ctx, d.marca, W - 2 * M - 84), M + 42, y + 132, { peso: 800, px: 72, titulo: true, color: C.crema });
    }
  } else {
    // Publicación: la franja de millo arriba con su curva y una tarjeta oscura con lo molido.
    ctx.fillStyle = C.millo; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 560); ctx.bezierCurveTo(W * 0.7, 700, W * 0.3, 690, 0, 610); ctx.closePath(); ctx.fill();
    texto(ctx, d.fecha, M, 110, { peso: 700, px: 36, color: C.basalto });
    texto(ctx, 'Molienda', M, 290, { peso: 800, px: 170, titulo: true, color: C.basalto });
    texto(ctx, 'hecha.', M, 443, { peso: 800, px: 170, titulo: true, color: C.basalto });
    sello(ctx, 850, 240, 150, 8, d.dia, d.mes);
    poner(ctx, 800, 36); const wp = Math.min(560, ctx.measureText(d.nombre).width + 64);
    redondo(ctx, M, 490, wp, 76, 38); ctx.fillStyle = C.basalto; ctx.fill();
    poner(ctx, 800, 36); texto(ctx, cabe(ctx, d.nombre, wp - 64), M + 32, 528, { peso: 800, px: 36, color: C.millo, base: 'middle' });
    const tx = 46, ty = 610, tw = W - 92;
    const filas = (ver.cifras ? 1 : 0), alto = 60 + (ver.cifras ? 250 : 0) + (ver.marca && d.marca ? 70 : 0) + (ejs.length ? 60 : 0);
    redondo(ctx, tx, ty, tw, Math.max(alto, 200), 56); ctx.fillStyle = clara ? C.basalto : C.basalto2; ctx.fill();
    let y = ty + 40;
    if (filas) {
      const cifras = [[String(d.granos), 'granos'], [String(d.minutos), 'minutos'], ...(d.kilos ? [[mil(d.kilos), 'kg molidos']] : [])];
      let x = tx + 50;
      for (const [n, t] of cifras) { const w = texto(ctx, n, x, y + 100, { peso: 800, px: 120, titulo: true, color: C.harinaTexto }); texto(ctx, t, x, y + 145, { peso: 500, px: 32, color: C.piedra }); x += Math.max(w, 140) + 60; }
      let gx = tx + 64, gy = y + 200; for (let k = 0; k < Math.min(d.granos, 30); k++) { grano(ctx, gx, gy, 26, C.millo); gx += 38; if (gx > tx + tw - 50) { gx = tx + 64; gy += 44; } }
      y += 250;
    }
    if (ver.marca && d.marca) { ctx.fillStyle = C.basalto3; ctx.fillRect(tx + 50, y, tw - 100, 2); y += 56; const w = texto(ctx, 'Marca nueva: ', tx + 50, y, { peso: 800, px: 36, color: C.millo }); poner(ctx, 500, 36); texto(ctx, cabe(ctx, d.marca, tw - 100 - w), tx + 50 + w, y, { peso: 500, px: 36, color: C.harinaTexto }); y += 14; }
    if (ejs.length) {
      // Los nombres que quepan en una línea; el resto, «y N más».
      y += 46; poner(ctx, 500, 31);
      const todos = d.ejercicios.map((e) => e.nombre); let n = todos.length, linea = todos.join(' · ');
      while (n > 1 && ctx.measureText(linea).width > tw - 100) { n -= 1; linea = `${todos.slice(0, n).join(' · ')} y ${todos.length - n} más`; }
      texto(ctx, cabe(ctx, linea, tw - 100), tx + 50, y, { peso: 500, px: 31, color: C.piedra });
    }
  }
  // El pie: Gofio y la dirección (publicidad gratis).
  const lg = await logo(clara);
  const pie = H - 70;
  if (lg) ctx.drawImage(lg, M, pie - 92, 92 * (2237 / 918), 92);
  else texto(ctx, 'gofio', M, pie, { peso: 800, px: 96, titulo: true, color: tinta });
  const pieTinta = tinta, pieSuave = suave;
  texto(ctx, 'Entrena con ciencia, gratis', W - M, pie - 42, { peso: 500, px: 31, color: pieSuave, alinear: 'right' });
  texto(ctx, 'gofio.sergiolearns.com', W - M, pie, { peso: 800, px: 33, color: pieTinta, alinear: 'right' });
  return cv;
}

/** Pasa la imagen a la hoja de compartir (o la descarga, donde no se pueda). Llamar desde el toque. */
export async function compartirArchivo(blob, nombre, titulo = 'Gofio') {
  const f = new File([blob], nombre, { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], title: titulo }); return 'compartida'; } catch (e) { if (e?.name === 'AbortError') return 'cancelada'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  return 'descargada';
}

/** La hoja: cómo sale (historia o publicación, oscura o millo), qué sale, la vista previa y «Compartir». */
export function hojaCompartir(s) {
  vibrar();
  const d = datosMolienda(s);
  const o = { formato: 'historia', mano: 'oscura', ver: { cifras: true, marca: !!d.marca, ejercicios: true } };
  const seg = (k, opciones) => `<div class="cp-seg" role="radiogroup">${opciones.map(([v, t]) => `<button type="button" role="radio" data-${k}="${v}" aria-checked="${o[k] === v}">${t}</button>`).join('')}</div>`;
  const chk = (k, t, sub = '', deshab = false) => `<label class="cp-chk${deshab ? ' apagada' : ''}"><input type="checkbox" data-ver="${k}" ${o.ver[k] ? 'checked' : ''} ${deshab ? 'disabled' : ''}><i aria-hidden="true"></i><span><b>${t}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></label>`;
  const { nodo, cerrar } = hoja(`<div class="cp">
    <h2>Compartir la molienda</h2>
    <div class="cp-segs">${seg('formato', [['historia', 'Historia'], ['publicacion', 'Publicación']])}${seg('mano', [['oscura', 'Oscura'], ['millo', 'Millo']])}</div>
    <div class="cp-vista"><img alt="Vista previa de la imagen" data-vista></div>
    <div class="cp-chks">${chk('cifras', 'Granos, minutos y kilos')}${chk('marca', 'La marca nueva', d.marca ?? 'Hoy no hubo', !d.marca)}${chk('ejercicios', 'Los ejercicios', 'Con su mejor serie')}</div>
    <p class="cp-nota">Tu peso, tu comida y tus pasos no salen nunca.</p>
    <button class="boton cp-boton" type="button" data-compartir data-son="none">Compartir</button>
  </div>`);
  let blob = null, turno = 0;
  const pintar = async () => {
    const t = ++turno; blob = null;
    const btn = nodo.querySelector('[data-compartir]'); btn.disabled = true;
    const cv = await dibujar(d, o);
    if (t !== turno) return;
    nodo.querySelector('[data-vista]').src = cv.toDataURL('image/jpeg', 0.82);
    nodo.querySelector('.cp-vista').dataset.formato = o.formato;
    cv.toBlob((b) => { if (t === turno) { blob = b; btn.disabled = false; } }, 'image/png');
  };
  nodo.querySelectorAll('[data-formato], [data-mano]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.formato ? 'formato' : 'mano'; o[k] = b.dataset[k]; vibrar();
    nodo.querySelectorAll(`[data-${k}]`).forEach((x) => x.setAttribute('aria-checked', String(x.dataset[k] === o[k])));
    pintar();
  }));
  nodo.querySelectorAll('[data-ver]').forEach((c) => c.addEventListener('change', () => { o.ver[c.dataset.ver] = c.checked; vibrar(); pintar(); }));
  nodo.querySelector('[data-compartir]').addEventListener('click', async () => {
    if (!blob) return;
    const r = await compartirArchivo(blob, `gofio-molienda-${s.fecha}.png`, 'Molienda hecha');
    if (r === 'descargada') avisar('Imagen guardada.');
    if (r !== 'cancelada') cerrar();
  });
  pintar();
}

// ── v1.2 (tablero 54) · «Tu mes» y «Tu año»: la imagen del periodo ───────────────────────────────
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const NUM = ['Ninguna', 'Una', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez'];
const d2 = (n) => String(n).padStart(2, '0');
const finMes = (a, m) => G.sumarDias(`${m === 12 ? a + 1 : a}-${d2(m === 12 ? 1 : m + 1)}-01`, -1);

/** Dibuja «Tu mes» o «Tu año» (historia, 1080×1920). `p`: lo de datosPeriodo (pantallas/moliendas.js). */
export async function dibujarPeriodo(p, { mano = 'oscura' } = {}) {
  try { await Promise.all([document.fonts.load(fuente(800, 100, true)), document.fonts.load(fuente(700, 40)), document.fonts.load(fuente(400, 40))]); } catch { /* */ }
  const W = 1080, H = 1920, M = 78;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const clara = mano === 'millo';
  const fondo = clara ? C.harina : C.basalto, tinta = clara ? C.basalto : C.harinaTexto, suave = clara ? C.tierra : C.piedra, apagado = clara ? '#DCCDB2' : C.basalto3;
  ctx.fillStyle = fondo; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(1110, -60); ctx.rotate(12 * Math.PI / 180); ctx.beginPath(); ctx.ellipse(0, 0, 280, 240, 0, 0, Math.PI * 2); ctx.fillStyle = C.millo; ctx.fill(); ctx.restore();
  const mes = p.vista === 'mes';
  texto(ctx, mes ? `Tu ${MESES_L[p.m - 1]} en Gofio` : `Tu ${p.a} en Gofio`, M, 130, { peso: 800, px: 39, color: clara ? C.almagre : C.millo });
  const n = p.moliendas, tit = `${n <= 10 ? NUM[n] : n} ${n === 1 ? 'molienda' : 'moliendas'}.`;
  poner(ctx, 800, 170, true); const tpx = Math.min(170, 170 * (W - 2 * M) / ctx.measureText(tit).width);
  texto(ctx, tit, M, 320, { peso: 800, px: tpx, titulo: true, color: tinta });
  const sub = !mes && p.primera && p.primera.startsWith(`${p.a}-`) ? `Desde el ${Number(p.primera.slice(8))} de ${MESES_L[Number(p.primera.slice(5, 7)) - 1]}. Moliendo ${p.semanas.con} de ${p.semanas.total} semanas.` : `Moliendo ${p.semanas.con} de ${p.semanas.total} semanas.`;
  texto(ctx, sub, M, 395, { peso: 500, px: 39, color: suave });
  let y = 480;
  if (mes) {
    const cw = (W - 2 * M) / 7, r = 44;
    'LMXJVSD'.split('').forEach((l, k) => texto(ctx, l, M + cw * k + cw / 2, y, { peso: 700, px: 30, color: suave, alinear: 'center' }));
    y += 40;
    const primero = `${p.a}-${d2(p.m)}-01`, total = Number(finMes(p.a, p.m).slice(8)), hueco = G.diaSemana(primero);
    for (let k = 1; k <= total; k++) {
      const pos = hueco + k - 1, col = pos % 7, fila = Math.floor(pos / 7);
      const cx = M + cw * col + cw / 2, cy = y + 70 + fila * 132, f = `${p.a}-${d2(p.m)}-${d2(k)}`;
      const on = p.dias.has(f), luego = f > p.hoy;
      if (on) grano(ctx, cx, cy, r * 2, C.millo);
      else if (!luego) grano(ctx, cx, cy, r * 2, apagado, true);
      texto(ctx, String(k), cx, cy + 2, { peso: 800, px: 40, titulo: true, color: on ? C.basalto : luego ? apagado : suave, alinear: 'center', base: 'middle' });
    }
    y += 70 + Math.ceil((hueco + total) / 7) * 132;
  } else {
    const cw = (W - 2 * M) / 4, g = 21, paso = 30;
    for (let k = 0; k < 12; k++) {
      const x0 = M + (k % 4) * cw, y0 = y + Math.floor(k / 4) * 290;
      texto(ctx, MESES_L[k].slice(0, 3), x0, y0, { peso: 700, px: 30, color: suave });
      const primero = `${p.a}-${d2(k + 1)}-01`, total = Number(finMes(p.a, k + 1).slice(8)), hueco = G.diaSemana(primero);
      for (let dd = 1; dd <= total; dd++) {
        const pos = hueco + dd - 1, f = `${p.a}-${d2(k + 1)}-${d2(dd)}`;
        if (f > p.hoy) continue;
        grano(ctx, x0 + g / 2 + (pos % 7) * paso, y0 + 40 + Math.floor(pos / 7) * (paso + 6), g, p.dias.has(f) ? C.millo : apagado);
      }
    }
    y += 3 * 290;
  }
  // Las cifras.
  y += 40;
  const cifras = mes ? [[mil(p.granos), 'granos'], [mil(p.kilos), 'kg molidos'], [String(p.marcas), p.marcas === 1 ? 'marca nueva' : 'marcas nuevas']]
    : [[mil(p.granos), 'granos'], [`${mil(p.kilos / 1000)} t`, 'molidas'], [String(p.marcas), p.marcas === 1 ? 'marca nueva' : 'marcas nuevas']];
  let x = M;
  for (const [nn, t] of cifras) { const w = texto(ctx, nn, x, y + 100, { peso: 800, px: 120, titulo: true, color: tinta }); texto(ctx, t, x, y + 148, { peso: 500, px: 34, color: suave }); x += Math.max(w, 200) + 60; }
  y += 200;
  if (p.subio && y < H - 380) {
    redondo(ctx, M, y, W - 2 * M, 170, 48); ctx.fillStyle = C.almagre; ctx.fill();
    texto(ctx, 'LO QUE MÁS SUBIÓ', M + 42, y + 58, { peso: 800, px: 31, color: C.crema });
    poner(ctx, 800, 72, true); texto(ctx, cabe(ctx, `${p.subio.nombre}, +${p.subio.kg} kg`, W - 2 * M - 84), M + 42, y + 132, { peso: 800, px: 72, titulo: true, color: C.crema });
  }
  const lg = await logo(clara), pie = H - 70;
  if (lg) ctx.drawImage(lg, M, pie - 92, 92 * (2237 / 918), 92); else texto(ctx, 'gofio', M, pie, { peso: 800, px: 96, titulo: true, color: tinta });
  texto(ctx, 'Entrena con ciencia, gratis', W - M, pie - 42, { peso: 500, px: 31, color: suave, alinear: 'right' });
  texto(ctx, 'gofio.sergiolearns.com', W - M, pie, { peso: 800, px: 33, color: tinta, alinear: 'right' });
  return cv;
}

/** La hoja de «Tu mes» / «Tu año»: oscura o millo, la vista previa y «Compartir». */
export function hojaPeriodo(p) {
  vibrar();
  const o = { mano: 'oscura' };
  const titulo = p.vista === 'mes' ? `Tu ${MESES_L[p.m - 1]}` : `Tu ${p.a}`;
  const { nodo, cerrar } = hoja(`<div class="cp">
    <h2>${esc(titulo)}</h2>
    <div class="cp-segs"><div class="cp-seg" role="radiogroup"><button type="button" role="radio" data-mano="oscura" aria-checked="true">Oscura</button><button type="button" role="radio" data-mano="millo" aria-checked="false">Millo</button></div></div>
    <div class="cp-vista" data-formato="historia"><img alt="Vista previa de la imagen" data-vista></div>
    <button class="boton cp-boton" type="button" data-compartir data-son="none">Compartir</button>
  </div>`);
  let blob = null, turno = 0;
  const pintar = async () => {
    const t = ++turno; blob = null; const btn = nodo.querySelector('[data-compartir]'); btn.disabled = true;
    const cv = await dibujarPeriodo(p, o); if (t !== turno) return;
    nodo.querySelector('[data-vista]').src = cv.toDataURL('image/jpeg', 0.82);
    cv.toBlob((b) => { if (t === turno) { blob = b; btn.disabled = false; } }, 'image/png');
  };
  nodo.querySelectorAll('[data-mano]').forEach((b) => b.addEventListener('click', () => {
    o.mano = b.dataset.mano; vibrar(); nodo.querySelectorAll('[data-mano]').forEach((x) => x.setAttribute('aria-checked', String(x.dataset.mano === o.mano))); pintar();
  }));
  nodo.querySelector('[data-compartir]').addEventListener('click', async () => {
    if (!blob) return;
    const r = await compartirArchivo(blob, `gofio-${p.vista === 'mes' ? `${p.a}-${d2(p.m)}` : p.a}.png`, titulo);
    if (r === 'descargada') avisar('Imagen guardada.');
    if (r !== 'cancelada') cerrar();
  });
  pintar();
}
