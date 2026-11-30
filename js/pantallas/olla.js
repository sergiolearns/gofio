// La olla (G8, R31; tablero 20, F): una receta de casa. Lo que echaste en crudo con su peso; la olla ya hecha, pesada
// («la pesé») o repartida («da para N raciones»); y tus medidas (un cucharón, un plato), pesadas una vez.
// Al guardarla, la olla al fuego del tablero 21 (en 3/4 y de barro, como el tostador).
import * as G from '../cerebro/index.js';
import { el, esc, num, icono, avisar, vibrar, confirmar, pedirNumero, hoja, reduceMovimiento, escalonar, encajar, colocarGrano, GRANO_GRANDE, VOLVER_ABAJO } from '../ui.js';
import { dibujo } from '../comida/dibujos.js';
import * as S from '../sonidos.js';
import * as C from '../comida/cocina.js';
import { esmayado } from './comida.js';
import { ollaAlFuego } from '../comida/fuego.js';

const miles = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const numero = (s) => { let t = String(s).trim(); t = /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t.replace(',', '.'); const v = parseFloat(t); return Number.isFinite(v) ? v : null; };

export function ollaPantalla(params = {}, nav) {
  const vieja = params.id ? C.misCosas().find((x) => x.id === params.id)?.olla : null;
  const o = vieja ? structuredClone(vieja) : { nombre: '', ingredientes: [], pesoCocinado: null, raciones: null, medidas: [], modo: 'pesada' };
  o.modo ??= o.pesoCocinado ? 'pesada' : o.raciones ? 'raciones' : 'pesada';
  const nodo = el('<section class="comida rd-casa rd-olla col" aria-label="La olla"></section>');
  const medir = () => { if (nodo.isConnected) colocarGrano(nodo, '.rd-cab', { lista: true }); };
  let nuevo = null; // el ingrediente o la medida recién añadidos: entran con un bote

  function cuenta() {
    const r = G.olla({ ingredientes: o.ingredientes, pesoCocinado: o.modo === 'pesada' ? o.pesoCocinado : null, raciones: o.modo === 'raciones' ? o.raciones : null });
    const sn = C.sinNumeros();
    if (!o.ingredientes.length) return '<p class="o-sale">Añade lo que echaste y Gofio hace la cuenta.</p>';
    if (r.por100) {
      const plato = (o.medidas ?? [])[0];
      return `<p class="o-sale">Sale a ${sn ? '' : `<b>${Math.round(r.por100.kcal)} kcal</b> y `}${num(r.por100.prot, 1)} g de proteína por 100 g.${plato ? ` Da para ${Math.floor(o.pesoCocinado / plato.g)} de «${esc(plato.nombre.toLowerCase())}».` : ''}</p>`;
    }
    if (r.porRacion) return `<p class="o-sale">Sale a ${sn ? '' : `<b>${Math.round(r.porRacion.kcal)} kcal</b> y `}${num(r.porRacion.prot, 0)} g de proteína por ración.</p>`;
    return `<p class="o-sale">Pon ${o.modo === 'pesada' ? 'cuánto pesa lo cocinado' : 'cuántas raciones salen'} y Gofio hace la cuenta.</p>`;
  }
  const total = () => (C.sinNumeros() || !o.ingredientes.length ? '' : `${miles(o.ingredientes.reduce((t, i) => t + i.por100.kcal * i.g / 100, 0))} kcal en total`);

  function pintar() {
    const sn = C.sinNumeros();
    const dib = (i) => i.dib ?? C.alimentoPorRef(i.ref)?.dib;
    nodo.innerHTML = `${GRANO_GRANDE}<div class="rd-cab"><div class="serie-cabeza"><button class="volver" type="button" data-volver>${icono('atras')}Comida</button></div>
      <p class="o-sobre">${vieja ? 'Tu olla' : 'Nueva olla'}</p>
      <input class="titular c-nombre" data-nombre placeholder="Sudado de pollo" value="${esc(o.nombre)}" aria-label="Nombre de la olla" autocomplete="off"></div>
      <div class="o-cab primero"><h2 class="p-h2">Lo que echaste, en crudo</h2><span data-total>${total()}</span></div>
      <ul class="o-lista">${o.ingredientes.map((i, k) => `<li data-fila="i${k}"><button type="button" class="o-nombre" data-ing="${k}" aria-label="${esc(i.nombre)}, ${miles(i.g)} gramos. Cambiar los gramos o quitarlo"><span class="c-dib" aria-hidden="true">${dibujo(dib(i), { tam: 32 })}</span><span class="o-txt"><b>${esc(i.nombre)}</b><small>${esc([C.FUENTE[i.fuente], sn ? null : `${miles(i.por100.kcal * i.g / 100)} kcal`].filter(Boolean).join(', '))}</small></span><span class="o-g"><b class="cifra num">${miles(i.g)}</b><small>g</small></span></button></li>`).join('')}</ul>
      <button class="c-anadir" type="button" data-anadir>${icono('mas')}Añadir ingrediente</button>
      <div class="rd-tarjeta o-hecha"><span class="rd-sobre">La olla, ya hecha</span>
        <div class="o-seg" role="radiogroup"><i class="o-seg-ficha" data-ficha aria-hidden="true"></i><button type="button" data-modo="pesada" aria-pressed="${o.modo === 'pesada'}">La pesé</button><button type="button" data-modo="raciones" aria-pressed="${o.modo === 'raciones'}">Da para raciones</button></div>
        ${o.modo === 'pesada' ? `<label class="o-dato"><span><b>Peso de lo cocinado</b><small>La olla llena menos la olla vacía.</small></span><span class="o-g"><input class="cifra num" data-cocinado inputmode="decimal" value="${o.pesoCocinado ? miles(o.pesoCocinado) : ''}" placeholder="—" aria-label="Peso de lo cocinado, en gramos"><small>g</small></span></label>`
          : `<label class="o-dato"><span><b>Raciones</b><small>Cuántos platos salen.</small></span><span class="o-g"><input class="cifra num" data-raciones inputmode="decimal" value="${o.raciones ?? ''}" placeholder="—" aria-label="Raciones"></span></label>`}
        <div data-cien>${cuenta()}</div></div>
      ${o.modo === 'pesada' ? `<div class="o-cab"><h2 class="p-h2">Tus medidas</h2></div>
      <ul class="o-lista">${(o.medidas ?? []).map((m, k) => `<li data-fila="m${k}"><button type="button" class="o-nombre" data-med="${k}" aria-label="${esc(m.nombre)}, ${miles(m.g)} gramos. Cambiar lo que pesa o quitarla"><span class="o-txt"><b>${esc(m.nombre)}</b><small>Pesado una vez.</small></span><span class="o-g"><b class="cifra num">${miles(m.g)}</b><small>g</small></span></button></li>`).join('')}</ul>
      <button class="c-anadir" type="button" data-medida>${icono('mas')}Medir ${o.medidas?.length ? 'otra' : 'una'}: un cucharón, un plato, un tupper</button>` : ''}
      ${vieja ? '<button class="c-anadir o-borrar" type="button" data-borrar>Borrar esta olla</button>' : ''}
      <div class="c-pie sin-pestanas con-atras">${VOLVER_ABAJO}<button class="boton" type="button" data-guardar data-son="none">Guardar la olla</button></div>`;
    conectar();
    medir(); ficha(false);
    if (nuevo && !reduceMovimiento()) nodo.querySelector(`[data-fila="${nuevo}"]`)?.animate([{ opacity: 0, transform: 'translateY(-14px) scale(.97)' }, { opacity: 1, transform: 'translateY(2px)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
    nuevo = null;
  }
  // La ficha clara del selector se desliza de un lado al otro (solo transform).
  function ficha(animar, de = null) {
    const f = nodo.querySelector('[data-ficha]'); if (!f) return;
    const x = o.modo === 'raciones' ? '100%' : '0%';
    f.style.transform = `translateX(${x})`;
    if (animar && de != null && !reduceMovimiento()) f.animate([{ transform: `translateX(${de})` }, { transform: `translateX(${x})` }], { duration: 320, easing: 'cubic-bezier(.32,.72,0,1)' });
  }
  const leer = () => {
    o.nombre = nodo.querySelector('[data-nombre]').value.trim();
    nodo.querySelectorAll('[data-g]').forEach((i) => { const v = numero(i.value); if (v != null) o.ingredientes[i.dataset.g].g = v; });
    nodo.querySelectorAll('[data-m]').forEach((i) => { const v = numero(i.value); if (v != null) o.medidas[i.dataset.m].g = v; });
    const c = nodo.querySelector('[data-cocinado]'); if (c) o.pesoCocinado = numero(c.value);
    const rr = nodo.querySelector('[data-raciones]'); if (rr) o.raciones = numero(rr.value);
  };
  function conectar() {
    nodo.querySelector('[data-volver]').addEventListener('click', () => nav.volver());
    nodo.querySelectorAll('input').forEach((i) => i.addEventListener('change', () => { leer(); if (i.matches('[data-g],[data-cocinado],[data-raciones],[data-m]')) pintarCien(); }));
    nodo.querySelector('[data-anadir]').addEventListener('click', () => {
      leer();
      esmayado({ modo: 'ingrediente', nav, alElegir: async (a) => {
        const g = await pedirNumero({ titulo: a.nombre, sub: 'Gramos, en crudo.', unidad: 'g', decimal: false });
        if (!(g > 0)) return;
        o.ingredientes.push({ ref: a.id, nombre: a.nombre, fuente: a.fuente, dib: a.dib, g, por100: { ...a.por100 } });
        nuevo = `i${o.ingredientes.length - 1}`;
        vibrar(); pintar();
      } });
    });
    // Tocar la fila abre su hoja: ahí se cambian los gramos o se quita (tablero 29). Al volver, la fila cambiada da un bote.
    const tras = async (li, quitada) => {
      if (quitada && li && !reduceMovimiento()) await li.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-36px)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      const y = nodo.scrollTop; pintar(); nodo.scrollTop = y;
    };
    nodo.querySelectorAll('[data-ing]').forEach((b) => b.addEventListener('click', () => {
      leer(); const k = Number(b.dataset.ing), i = o.ingredientes[k];
      hojaGramos({
        titulo: i.nombre, dib: i.dib ?? C.alimentoPorRef(i.ref)?.dib, g: i.g, por100: i.por100,
        sub: `${[C.FUENTE[i.fuente], C.sinNumeros() ? null : `${Math.round(i.por100.kcal)} kcal por 100 g`].filter(Boolean).join('. ')}. En crudo.`,
        quitar: 'Quitar de la olla',
        alGuardar: (g) => { i.g = g; nuevo = `i${k}`; tras(); },
        alQuitar: () => { o.ingredientes.splice(k, 1); tras(b.closest('li'), true); },
      });
    }));
    nodo.querySelectorAll('[data-med]').forEach((b) => b.addEventListener('click', () => {
      leer(); const k = Number(b.dataset.med), m = o.medidas[k];
      hojaGramos({
        titulo: m.nombre, g: m.g, sub: 'Lo que pesa llena, sin el cacharro.', paso: 5, quitar: 'Quitar esta medida',
        alGuardar: (g) => { m.g = g; nuevo = `m${k}`; tras(); },
        alQuitar: () => { o.medidas.splice(k, 1); tras(b.closest('li'), true); },
      });
    }));
    nodo.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => {
      if (o.modo === b.dataset.modo) return;
      leer(); const de = o.modo === 'raciones' ? '100%' : '0%'; o.modo = b.dataset.modo; vibrar();
      const y = nodo.scrollTop; pintar(); nodo.scrollTop = y; ficha(true, de);
      if (!reduceMovimiento()) nodo.querySelectorAll('.o-dato, [data-cien]').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 60 + k * 50, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
    }));
    nodo.querySelector('[data-medida]')?.addEventListener('click', () => { leer(); nuevaMedida((m) => { (o.medidas ??= []).push(m); nuevo = `m${o.medidas.length - 1}`; const y = nodo.scrollTop; pintar(); nodo.scrollTop = y; }); });
    nodo.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (!(await confirmar({ titulo: '¿Borrar esta olla?', texto: 'Lo que ya apuntaste se queda como estaba.', si: 'Borrar', peligro: true }))) return;
      await C.borrarOlla(vieja.id); nav.volver();
    });
    nodo.querySelector('[data-guardar]').addEventListener('click', guardar);
  }
  function pintarCien() {
    const n = nodo.querySelector('[data-cien]'); if (!n) return;
    n.innerHTML = cuenta();
    const t = nodo.querySelector('[data-total]'); if (t) t.textContent = total();
    if (!reduceMovimiento()) n.querySelector('b')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
  }
  async function guardar() {
    leer();
    if (!o.nombre) { avisar('Ponle nombre a la olla.'); nodo.querySelector('[data-nombre]').focus(); return; }
    if (!o.ingredientes.length) { avisar('Añade lo que echaste.'); return; }
    if (o.modo === 'pesada' && !(o.pesoCocinado > 0)) { avisar('Falta cuánto pesa lo cocinado.'); return; }
    if (o.modo === 'raciones' && !(o.raciones > 0)) { avisar('Falta cuántas raciones salen.'); return; }
    const x = { ...o, pesoCocinado: o.modo === 'pesada' ? o.pesoCocinado : null, raciones: o.modo === 'raciones' ? o.raciones : null };
    if (x.modo === 'raciones') x.medidas = [];
    await C.guardarOlla(x);
    await ollaAlFuego(x.nombre, x.ingredientes.length);
    nav.volver();
  }
  pintar();
  // Los dibujos de los ingredientes de una olla vieja salen de la base: si aún no estaba abierta, se repinta al llegar.
  if (o.ingredientes.some((i) => !i.dib) && !C.baseCargada()) C.cargarBase().then(() => { if (nodo.isConnected || !nodo.parentNode) { const y = nodo.scrollTop; leer(); pintar(); nodo.scrollTop = y; } }).catch(() => {});
  return {
    nodo, clara: true, cinta: false, soloBorde: true,   // volver pierde lo escrito: aquí, solo desde el borde o con el botón
    alEntrar({ refresco } = {}) {
      medir(); requestAnimationFrame(medir); ficha(false);
      if (refresco || reduceMovimiento()) return;
      const sal = 'cubic-bezier(.22,1,.36,1)';
      nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: sal });
      nodo.querySelectorAll('.rd-cab > *').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 60 + k * 60, easing: sal, fill: 'backwards' }));
      escalonar(nodo.querySelectorAll('.o-cab, .o-lista li, .c-anadir, .o-hecha'), { desde: 200, retraso: 40 });
      nodo.querySelector('.c-pie .boton')?.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 260, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards' });
    },
  };
}

function nuevaMedida(alGuardar) {
  const { nodo, cerrar } = hoja(`<h2>Una medida tuya</h2><p class="sub">Pésala una vez llena (sin el cacharro) y ya está.</p>
    <label class="c-campo nombre"><input class="c-texto" data-n placeholder="Un cucharón" autocomplete="off" aria-label="Nombre de la medida"></label>
    <label class="c-campo"><span>Lo que pesa</span><span class="c-v"><input class="c-v" data-g inputmode="decimal" placeholder="—" aria-label="Gramos"><small>g</small></span></label>
    <div class="botones"><button class="boton" type="button" data-ok>Guardar medida</button></div>`);
  nodo.querySelector('[data-ok]').addEventListener('click', () => {
    const n = nodo.querySelector('[data-n]').value.trim(); const g = numero(nodo.querySelector('[data-g]').value);
    if (!n || !(g > 0)) { avisar('Falta el nombre o los gramos.'); return; }
    cerrar(); alGuardar({ nombre: n, g });
  });
}

/**
 * La hoja de una fila de la olla (un ingrediente o una medida): la cifra en su papel, con − y + o escribiéndola, la
 * cuenta de lo que aporta y, abajo, quitarla. Misma forma que la ración de Comida.
 */
function hojaGramos({ titulo, sub, dib = null, g, por100 = null, paso = 10, quitar, alGuardar, alQuitar }) {
  const sn = C.sinNumeros();
  let v = Math.round(g) || paso;
  const { nodo, cerrar } = hoja(`<div class="rd-racion"><div class="r-cab">${dib ? `<span class="c-dib" aria-hidden="true">${dibujo(dib, { tam: 30 })}</span>` : ''}<h2>${esc(titulo)}</h2></div><p class="sub">${esc(sub)}</p>
    <div class="r-papel"><div class="r-cont"><button class="r-menos" type="button" data-menos data-son="-1" aria-label="Menos gramos">${icono('menos')}</button><div class="r-valor"><button type="button" data-escribir data-son="0" aria-label="Escribir los gramos"><span class="cifra num" data-cant></span></button><span class="r-unidad">gramos</span></div><button class="r-mas" type="button" data-mas data-son="1" aria-label="Más gramos">${icono('mas')}</button></div>
      ${por100 ? `<div class="c-res">${sn ? '' : '<span><b class="cifra num" data-kcal></b><small>kcal</small></span>'}<span class="p"><b class="cifra num" data-prot></b><small>g de proteína</small></span></div>` : ''}</div>
    <button class="boton" type="button" data-ok>Guardar</button>
    <button class="boton plano" type="button" data-quitar>${esc(quitar)}</button></div>`);
  const ver = (hacia = 0) => {
    const c = nodo.querySelector('[data-cant]'); c.textContent = miles(v);
    encajar(c, { min: 40, caja: c.closest('.r-valor') });
    const k = nodo.querySelector('[data-kcal]'), p = nodo.querySelector('[data-prot]');
    if (k) k.textContent = miles(por100.kcal * v / 100);
    if (p) p.textContent = Math.round((por100.prot ?? 0) * v / 100);
    if (hacia && !reduceMovimiento()) {
      c.animate([{ transform: `translateY(${hacia * 14}px) scale(.94)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
      [k, p].forEach((x) => x?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }));
    }
  };
  ver();
  const salto = () => (v < 50 ? Math.min(5, paso) : paso);
  nodo.querySelector('[data-menos]').onclick = () => { v = Math.max(salto(), Math.round((v - salto()) / salto()) * salto()); vibrar(); ver(-1); };
  nodo.querySelector('[data-mas]').onclick = () => { v = Math.round((v + salto()) / salto()) * salto(); vibrar(); ver(1); };
  nodo.querySelector('[data-escribir]').onclick = async () => { const x = await pedirNumero({ titulo, sub: 'Gramos.', valor: v, unidad: 'g', decimal: false }); if (x > 0) { v = Math.round(x); ver(1); } };
  nodo.querySelector('[data-ok]').onclick = () => { vibrar(); cerrar(); alGuardar(v); };
  nodo.querySelector('[data-quitar]').onclick = () => { vibrar(); cerrar(); alQuitar(); };
}
