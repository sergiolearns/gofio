// Primer arranque: portada → objetivo → tu semana → rutina (la tuya o la que propone Gofio, R25) → datos → pesos.
// También: «Instálala» (abierta en Safari) y los huecos honestos de lo que llega más adelante.
import * as G from '../cerebro/index.js';
import { ajuste, ponerAjuste } from '../logica.js';
import { pedirPersistencia } from '../datos.js';
import { el, esc, icono, vibrar, grano, escalonar, pop, avisar, cuandoRevelada, reduceMovimiento, ajustarTitulo, colocarGrano, GRANO_GRANDE, VOLVER_ABAJO } from '../ui.js';
import * as S from '../sonidos.js';
import { formularioCargas, guardarCargas, importarCopia } from './ajustes.js';
import { hojaCuidar } from './ejercicio.js';   // G188

const TOTAL = 5;
// G75 · El progreso se cuenta con granos: los pasos hechos, llenos; el de ahora cae a su hueco.
const progresoGranos = (paso) => `<div class="pasos-arranque" role="img" aria-label="Paso ${paso} de ${TOTAL}">${Array.from({ length: TOTAL }, (_, i) => grano(i < paso, i === paso - 1 ? 'cae' : '')).join('')}</div>`;
// Cabecera de cada paso: «‹ Atrás» (al inicio, o a Ajustes si vienes de ahí) y los granos de progreso (G53).
let desdeAjustesActual = false;
// Con el rediseño (tablero 32), los pasos son de la casa: el grano grande arriba, con «Atrás», los granos y el titular encima.
// «lema»: la frase que explica el paso va dentro del grano, debajo del titular; nunca suelta entre el grano y la lista.
const cabeza = (paso, titulo, lema = '') => `${GRANO_GRANDE}<div class="rd-cab"><div class="cabeza-paso"><button class="volver" type="button" data-atras>${icono('atras')}${paso === 1 ? (desdeAjustesActual ? 'Ajustes' : 'Inicio') : 'Atrás'}</button>${progresoGranos(paso)}</div>
  <h1 class="titular b-tit" id="titulo-paso">${titulo}</h1>${lema ? `<p class="b-lema">${lema}</p>` : ''}</div>`;
// La opción elegida lleva su círculo lleno.
const marca = '<i class="ob-radio" aria-hidden="true"></i>';
const pie = (t, extra = '') => `<div class="relleno"></div><div class="pie-fijo con-atras">${VOLVER_ABAJO}<button class="boton" type="button" data-sig ${extra}>${t}</button></div>`;
const rutinaGofio = () => G.proponerRutina({ dias: ajuste('diasDisponibles') ?? 3, minutos: ajuste('minutos'), objetivo: ajuste('objetivo') });

export function bienvenidaPantalla({ paso = 0, desdeAjustes = false } = {}, nav) {
  const perfil = ajuste('perfil');
  desdeAjustesActual = desdeAjustes;
  const siguiente = (n) => nav.ir('bienvenida', { paso: n, desdeAjustes }, { modo: 'empuja' });
  let cuerpo = '';

  if (paso === 0) {
    cuerpo = `<div class="bienvenida-disco" aria-hidden="true"><img src="iconos/disco-millo.svg" alt="" width="740" height="740"></div>
      <div class="portada-pie">
        <img class="bienvenida-logo" src="iconos/gofio-logo-oscuro.svg" alt="Gofio" width="184" height="75">
        <h1 class="titular bienvenida-lema">La fuerza<br><span>se muele.</span></h1>
        <div class="portada-granos" role="img" aria-label="Siete granos de millo: tres llenos">${Array.from({ length: 7 }, (_, i) => grano(i < 3)).join('')}</div>
        <div class="portada-acciones">
          <button class="boton" type="button" data-sig>Empezar</button>
          <p class="legal">Sin cuenta. Todo se queda en tu móvil.</p>
          <button class="enlace" type="button" data-importar>Tengo una copia</button>
        </div>
      </div>`;
  } else if (paso === 1) {
    const actual = ajuste('objetivo');
    cuerpo = `${cabeza(1, '¿A qué vienes?')}
      <div class="elecciones primero" role="radiogroup" aria-label="Objetivo">${Object.entries(G.OBJETIVOS).map(([id, o]) => `
        <button class="tarjeta-eleccion" type="button" role="radio" aria-checked="${id === actual}" data-objetivo="${id}">${marca}<span><b>${o.nombre}</b><span class="d">${o.texto}</span></span></button>`).join('')}</div>
      <p class="b-nota">Lo cambias cuando quieras.</p>
      ${pie('Seguir')}`;
  } else if (paso === 2) {
    const dias = ajuste('diasDisponibles') ?? 3, min = ajuste('minutos');
    cuerpo = `${cabeza(2, '¿Cuánto puedes venir?')}
      <h2 class="p-h2 primero">Días a la semana</h2>
      <div class="b-fichas dias" role="radiogroup" aria-label="Días a la semana">${[1, 2, 3, 4, 5, 6].map((d) => `<button type="button" role="radio" aria-pressed="${d === dias}" aria-checked="${d === dias}" data-dias="${d}" data-son="pop">${d}</button>`).join('')}</div>
      <h2 class="p-h2">Minutos por sesión</h2>
      <div class="b-fichas" role="radiogroup" aria-label="Minutos por sesión">${[45, 60, 75, 90].map((m) => `<button type="button" role="radio" aria-pressed="${m === min}" aria-checked="${m === min}" data-min="${m}" data-son="pop">${m}</button>`).join('')}</div>
      <p class="b-nota">¿Una semana vienes menos? Se reajusta sola.</p>
      ${pie('Seguir')}`;
  } else if (paso === 3) {
    const actual = ajuste('plantilla');
    const propuesta = rutinaGofio();
    const eleccion = actual.propuesta ? 'gofio' : 'tuya';
    const vista = vistaRutina(eleccion === 'gofio' ? propuesta : actual);
    cuerpo = `${cabeza(3, 'Tu rutina.')}
      <div class="elecciones primero" role="radiogroup" aria-label="Rutina">
        <button class="tarjeta-eleccion" type="button" role="radio" aria-checked="${eleccion === 'gofio'}" data-rutina="gofio">${marca}<span><b>Que me la arme Gofio</b><span class="d">${esc(G.REPARTOS[Math.min(6, Math.max(1, ajuste('diasDisponibles') ?? 3))].nombre)}. ${propuesta.dias.length} ${propuesta.dias.length === 1 ? 'día' : 'días'}, ${propuesta.minutos} minutos.</span></span></button>
        <button class="tarjeta-eleccion" type="button" role="radio" aria-checked="${eleccion === 'tuya'}" data-rutina="tuya">${marca}<span><b>La mía</b><span class="d">${esc(G.PLANTILLA_SERGIO.nombre.replace('Rutina de Sergio · ', ''))}: ${G.PLANTILLA_SERGIO.dias.map((d) => esc(d.nombre)).join(', ')}.</span></span></button>
      </div>
      <div class="vista-rutina" data-vista>${vista}</div>
      ${pie(desdeAjustes ? 'Guardar' : 'Seguir')}`;
  } else if (paso === 4) {
    const campo = (k, t, u, modo) => `<label class="b-campo"><span>${t}</span><span class="campo-u"><input class="campo" data-perfil="${k}" inputmode="${modo}" placeholder="—" value="${perfil[k] ?? ''}" aria-label="${t}"><small>${u}</small></span></label>`;
    cuerpo = `${cabeza(4, 'Sobre ti.', 'Opcional. Para tu proteína y tu gasto en reposo.')}
      <div class="b-campos primero">${campo('peso', 'Peso', 'kg', 'decimal')}${campo('altura', 'Altura', 'cm', 'numeric')}${campo('edad', 'Edad', 'años', 'numeric')}</div>
      <button class="enlace b-cuidar" type="button" data-cuidar>¿Algo que cuidar? Una molestia o una lesión</button>
      ${pie('Seguir')}`;
  } else {
    cuerpo = `${cabeza(5, '¿Sabes tus pesos?', 'Pon los que sepas. El resto, en la primera serie.')}
      <div class="b-campos cargas primero">${formularioCargas()}</div>
      ${pie('Listo', 'data-son="none"')}`;
  }

  const nodo = el(`<section class="bienvenida${paso > 0 ? ' con-pie rd-casa rd-paso' : ''}"${paso > 0 ? ' aria-labelledby="titulo-paso"' : ''}>${cuerpo}</section>`);
  // El titular cabe en dos líneas y el grano se coloca debajo: en estos pasos acaba antes, porque lo que sigue es una lista.
  const medir = () => { if (!nodo.isConnected || paso === 0) return; ajustarTitulo(nodo.querySelector('.b-tit'), { max: innerHeight < 700 ? 40 : 64, min: 32, lineas: 2, alto: 0.92 }); colocarGrano(nodo, '.rd-cab', { lista: true }); };

  // Elegir con tarjetas y chips: la selección se mueve con un pop.
  const marcar = (sel, b) => { nodo.querySelectorAll(sel).forEach((x) => { x.setAttribute('aria-checked', String(x === b)); x.setAttribute('aria-pressed', String(x === b)); }); pop(b, 1.04); vibrar(); };
  nodo.querySelectorAll('[data-objetivo]').forEach((b) => b.addEventListener('click', () => { marcar('[data-objetivo]', b); ponerAjuste('objetivo', b.dataset.objetivo); }));
  nodo.querySelectorAll('[data-dias]').forEach((b) => b.addEventListener('click', () => { marcar('[data-dias]', b); ponerAjuste('diasDisponibles', Number(b.dataset.dias)); }));
  nodo.querySelectorAll('[data-min]').forEach((b) => b.addEventListener('click', () => { marcar('[data-min]', b); ponerAjuste('minutos', Number(b.dataset.min)); }));
  let rutina = paso === 3 ? (ajuste('plantilla').propuesta ? 'gofio' : 'tuya') : null;
  nodo.querySelectorAll('[data-rutina]').forEach((b) => b.addEventListener('click', () => {
    marcar('[data-rutina]', b); rutina = b.dataset.rutina;
    const v = nodo.querySelector('[data-vista]');
    v.innerHTML = vistaRutina(rutina === 'gofio' ? rutinaGofio() : G.PLANTILLA_SERGIO);
    escalonar(v.children, { retraso: 30, desde: 0 });
  }));
  nodo.querySelector('[data-cuidar]')?.addEventListener('click', () => hojaCuidar());   // G188 · Algo que cuidar
  nodo.querySelector('[data-importar]')?.addEventListener('click', () => importarCopia(async () => { await ponerAjuste('inicioHecho', true); nav.ir('hoy', {}, { modo: 'pestana' }); }));

  nodo.querySelector('[data-atras]')?.addEventListener('click', () => { vibrar(); nav.volver(); });

  // Con el teclado abierto, el primer toque solo lo cerraba y movía el botón: el toque se perdía («a veces no responde»).
  const sig = nodo.querySelector('[data-sig]');
  sig.addEventListener('pointerdown', (e) => { if (document.activeElement?.matches?.('input, textarea')) e.preventDefault(); });
  sig.onclick = async () => {
    if (sig.dataset.va) return; sig.dataset.va = '1';
    document.activeElement?.blur?.();
    try { await alSeguir(); } catch (e) { console.error(e); avisar('Algo falló. Prueba otra vez.'); } finally { delete sig.dataset.va; }
  };
  async function alSeguir() {
    vibrar();
    if (paso === 3) {
      await ponerAjuste('plantilla', rutina === 'gofio' ? rutinaGofio() : null);
      if (desdeAjustes) { avisar('Rutina lista.'); nav.ir('ajustes', {}, { modo: 'pestana' }); return; }
    }
    if (paso === 4) {
      const p = {}; nodo.querySelectorAll('[data-perfil]').forEach((i) => { const v = parseFloat(i.value.replace(',', '.')); if (Number.isFinite(v)) p[i.dataset.perfil] = v; });
      await ponerAjuste('perfil', p);
    }
    if (paso === 5) {
      await guardarCargas(nodo);
      await ponerAjuste('inicioHecho', true);
      pedirPersistencia();
      // G108 · Al acabar, a casa (Hoy): Gofio se configura antes de llegar al gimnasio. «A moler» ya está en Hoy.
      S.suena('muelaHoy');
      nav.ir('hoy', {}, { modo: 'pestana', duracion: 380 });
      return;
    }
    siguiente(paso + 1);
  }
  return {
    nodo, pestana: null, sinGesto: paso === 0, cinta: false, clara: paso > 0,
    alEntrar() {
      medir(); requestAnimationFrame(medir);
      if (paso > 0 && !reduceMovimiento()) {
        const sal = 'cubic-bezier(.22,1,.36,1)';
        nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: sal });
        nodo.querySelectorAll('.b-tit, .b-lema').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 80 + k * 70, easing: sal, fill: 'backwards' }));
        escalonar(nodo.querySelectorAll('.tarjeta-eleccion, .p-h2, .b-fichas, .b-nota, .vista-rutina > *, .b-campo, .b-campos .mat-titulo, .b-campos .fila'), { desde: 160, retraso: 36 });
        nodo.querySelector('.pie-fijo .boton')?.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 260, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards' });
        return;
      }
      // G75 · El disco de la portada sigue el giro que trae la muela de la cortinilla y frena largo, sin parón.
      // Arranca cuando la cortinilla se abre (antes giraba detrás de ella y al verse ya estaba quieto).
      const disco = nodo.querySelector('.bienvenida-disco img');
      if (disco && !reduceMovimiento()) {
        if (!window.gofioRevelada) disco.style.transform = 'rotate(-80deg)';
        cuandoRevelada(() => {
          disco.animate([{ transform: 'rotate(-80deg)' }, { transform: 'rotate(0deg)' }], { duration: 1800, easing: 'cubic-bezier(.16,1,.3,1)' });
          disco.style.transform = '';
          escalonar(nodo.querySelectorAll('.portada-pie > *, .portada-granos .grano'), { desde: 160, retraso: 50 });
        });
      }
    },
  };
}

/** Vista previa de una rutina: los días con sus ejercicios y cuánto suma cada músculo. */
function vistaRutina(p) {
  const r = G.porQueRutina(p);
  const prin = ['pecho', 'dorsal', 'hombro-lateral', 'biceps', 'triceps', 'cuadriceps', 'isquios'].map((m) => r.volumen[m]);
  const min = Math.min(...prin), max = Math.max(...prin);
  const n = (x) => String(x).replace('.', ',');
  return `<ul class="b-dias">${p.dias.map((d) => { const xs = d.ejercicios.map((e) => G.nombreCorto(G.ejercicio(e.ej))); const t = xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs.join(''); return `<li><b>${esc(d.nombre)}</b><small>${esc(t[0].toUpperCase() + t.slice(1).toLowerCase())}.</small></li>`; }).join('')}</ul>
    <p class="b-suma">De ${n(min)} a ${n(max)} series por músculo a la semana. Unos ${Math.max(...r.porSesion) * 3} minutos por sesión.</p>`;
}

export function instalarPantalla(_, nav) {
  const nodo = el(`<section class="instalar rd-casa rd-instalar" aria-labelledby="titulo-instalar">
    ${GRANO_GRANDE}
    <div class="rd-cab"><img class="i-logo" src="iconos/gofio-logo-claro.svg" alt="Gofio" width="132" height="54">
      <h1 class="titular b-tit" id="titulo-instalar">Instálala.</h1>
      <p class="b-lema">Así funciona sin internet y guarda tus datos.</p></div>
    <h2 class="p-h2 primero">En tres toques</h2>
    <ol class="i-pasos">
      <li><i aria-hidden="true">1</i><span>Toca ${icono('compartir')} <b>Compartir</b>.</span></li>
      <li><i aria-hidden="true">2</i><span><b>Añadir a pantalla de inicio</b>.</span></li>
      <li><i aria-hidden="true">3</i><span>Ábrela desde el icono.</span></li>
    </ol>
    <div class="relleno"></div>
    <button class="i-seguir" type="button" data-seguir>Seguir en Safari</button>
  </section>`);
  nodo.querySelector('[data-seguir]').onclick = () => {
    sessionStorage.setItem('gofio-seguir-safari', '1');
    nav.ir(ajuste('inicioHecho') ? 'hoy' : 'bienvenida', {}, { modo: 'pestana' });
  };
  const medir = () => { if (nodo.isConnected) colocarGrano(nodo, '.rd-cab', { lista: true }); };
  return {
    nodo, pestana: null, sinGesto: true, clara: true, cinta: false,
    alEntrar() {
      medir(); requestAnimationFrame(medir);
      if (reduceMovimiento()) return;
      const sal = 'cubic-bezier(.22,1,.36,1)';
      nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: sal });
      nodo.querySelectorAll('.rd-cab > *').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 60 + k * 70, easing: sal, fill: 'backwards' }));
      escalonar(nodo.querySelectorAll('.p-h2, .i-pasos li, .i-seguir'), { desde: 240, retraso: 90 });
      // Los números de los pasos dan un bote al llegar, uno detrás de otro.
      nodo.querySelectorAll('.i-pasos i').forEach((x, k) => x.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.12)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 420, delay: 330 + k * 90, easing: 'ease-out', fill: 'backwards' }));
    },
  };
}

// Los huecos honestos (lienzo: Huecos.dc.html; G86): su icono en grande, una frase con voz de Gofio y en qué versión llegan.
const DIBUJO = {
  progreso: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#3A3531" d="M3 9.5L12 3l9 6.5v2.6L12 5.6l-9 6.5zM3 14.7l9-6.5l9 6.5v2.6l-9-6.5l-9 6.5z"/><path class="sube" fill="#D4922B" d="M3 19.9l9-6.5l9 6.5V22.5l-9-6.5l-9 6.5z"/></svg>`,
  comida: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1B1917" d="M2.5 5h19v2.2h-19zM4 8.4h16c0 4.2-3.6 7.4-8 7.4s-8-3.2-8-7.4z"/><g fill="#B8422E"><circle class="piedra" cx="6" cy="19.7" r="2.2"/><circle class="piedra" cx="12" cy="19.7" r="2.2"/><circle class="piedra" cx="18" cy="19.7" r="2.2"/></g></svg>`,
};
const hueco = (pestana, titulo, frase, texto, version) => () => {
  const clara = pestana === 'comida';
  const nodo = el(`<section class="hueco-pantalla"><h1 class="titular grande">${titulo}</h1>
    <div class="hueco-dibujo">${DIBUJO[pestana]}</div>
    <div class="hueco-texto"><h2 class="titular" style="color:var(--${clara ? 'almagre' : 'millo'})">${frase}</h2><p>${texto}</p><small>${version}</small></div></section>`);
  return {
    nodo, pestana, clara,
    alEntrar() {
      escalonar(nodo.querySelectorAll('.hueco-texto > *'), { desde: 120, retraso: 80 });
      if (reduceMovimiento()) return;
      // Progreso: el último ángulo sube una vez. Comida: las tres piedras se encienden de una en una.
      nodo.querySelector('.sube')?.animate([{ transform: 'translateY(4px)', opacity: 0 }, { transform: 'translateY(-1.5px)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: 250, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      nodo.querySelectorAll('.piedra').forEach((p, k) => p.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 300, delay: 300 + k * 220, easing: 'ease-out', fill: 'backwards' }));
    },
  };
};
const progresoHueco = hueco('progreso', 'Progreso', 'Aún moliendo.', 'Aquí verás cómo le coges el jeito a cada ejercicio: tu fuerza, con su gráfica. Las series de hoy ya cuentan.', 'Llega con la v0.2 · Progresión.');
