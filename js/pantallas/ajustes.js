// Ajustes: copia de seguridad (exportar e importar), escalones de carga, cómo entreno, mis datos, rutina y créditos.
import * as G from '../cerebro/index.js';
import * as D from '../datos.js';
import { estado, ajuste, ponerAjuste, arrancar, misEjercicios, sesionesHechas, propuestas, ideasCambio, ideasTope, topeActivo, mancuernasJuntas, modoMancuernas, seriesConMancuernas, cambiarModoMancuernas } from '../logica.js';
import { el, esc, kg, mmss, icono, hoja, confirmar, avisar, vibrar, escalonar, pop, reduceMovimiento, colocarGrano, GRANO_GRANDE, pedirNumero, nombreCorto, materialDe } from '../ui.js';
import * as P from '../pasos.js';
import { cambiarMeta, hojaAtajo } from './pasos.js';
import * as S from '../sonidos.js';
import { SERVIDOR, avisosPosibles, avisosActivos, encenderAvisos, apagarAvisos, domingoActivo, encenderDomingo, apagarDomingo, programarDomingo } from '../avisos.js';
import { hojaPalabras } from './palabras.js';
import { fuentes } from './comida.js';
import { hojaEsfuerzo, nombreModo, hojaMisEjercicios, hojaCuidar, textoCuidar } from './ejercicio.js';

export const VERSION = '1.2.11';

/** Exporta la copia completa: hoja de Compartir en el iPhone (Archivos, iCloud…) o descarga. */
export async function exportarCopia() {
  const copia = await D.exportar();
  const nombre = `gofio-${G.hoyLocal()}.json`;
  const blob = new Blob([JSON.stringify(copia, null, 1)], { type: 'application/json' });
  const archivo = new File([blob], nombre, { type: 'application/json' });
  let hecho = false;
  try {
    if (navigator.canShare?.({ files: [archivo] })) { await navigator.share({ files: [archivo], title: 'Copia de Gofio' }); hecho = true; }
  } catch (e) { if (e?.name === 'AbortError') return false; }
  if (!hecho) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  await ponerAjuste('ultimaCopia', new Date().toISOString());
  avisar('Al zurrón.');
  programarDomingo();   // el aviso del domingo ya no pide copia
  return true;
}

/** Importa una copia: enseña lo que trae antes de sustituir nada. */
export function importarCopia(alTerminar) {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = 'application/json,.json';
  input.onchange = async () => {
    const f = input.files?.[0]; if (!f) return;
    try {
      const { copia, resumen } = D.leerCopia(await f.text());
      const ok = await confirmar({
        titulo: '¿Importar esta copia?',
        texto: `${resumen.sesiones} sesiones y ${resumen.series} series${resumen.desde ? ` (${resumen.desde} – ${resumen.hasta})` : ''}${resumen.pesos || resumen.comidas ? `, ${resumen.pesos} pesajes y ${resumen.comidas} comidas` : ''}. Sustituye lo que hay ahora${resumen.esquema < 2 ? ' (es de antes de la comida: lo de comida se queda vacío)' : ''}.`,
        si: 'Importar', peligro: true,
      });
      if (!ok) return;
      await D.importar(copia); await arrancar();
      avisar('Copia importada'); alTerminar?.();
    } catch (e) { avisar(e.message || 'Ese archivo no vale'); }
  };
  input.click();
}

const leerEscalon = (t) => {
  const xs = String(t).split(/[;\s]+|,(?=\s)/).map((x) => parseFloat(x.replace(',', '.'))).filter((x) => Number.isFinite(x) && x >= 0);
  if (!xs.length) return null;
  return xs.length === 1 ? xs[0] : [...new Set(xs)].sort((a, b) => a - b);
};
const verEscalon = (v) => (Array.isArray(v) ? v.map(kg).join('; ') : kg(v));

/** G63 · La app instalada antes de la 0.1.7 conserva la barra translúcida (iOS la guarda al instalar). */
export const instalacionVieja = () => !!navigator.standalone && (window.gofioPantalla?.arriba ?? 0) > 0;

export function ajustesPantalla(_, nav) {
  const mat = ajuste('material');
  const desc = ajuste('descanso');
  const dps = ajuste('diasPorSemana');
  const ultima = ajuste('ultimaCopia');
  const plantilla = ajuste('plantilla');
  const nSes = estado.sesiones.filter((s) => s.estado === 'hecha').length;
  const objetivo = G.OBJETIVOS[ajuste('objetivo')]?.nombre ?? 'Recomposición';
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const fCopia = ultima ? G.hoyLocal(new Date(ultima)) : null;
  const haceCopia = fCopia ? G.diasEntre(fCopia, G.hoyLocal()) : null;
  // Tablero 46 · De cuándo es tu última copia.
  const copiaTxt = haceCopia == null ? 'Aún no tienes ninguna copia.' : haceCopia === 0 ? 'Tu última copia es de hoy.' : haceCopia === 1 ? 'Tu última copia es de ayer.' : `Tu última copia es del ${Number(fCopia.slice(8))} de ${MES[Number(fCopia.slice(5, 7)) - 1]}.`;
  const domingoSub = avisosPosibles() ? 'A las 20:00' : 'Solo con la app instalada';
  const sonidos = ajuste('sonidos') !== false, tictac = ajuste('tictac') !== false;
  const avisosOn = avisosActivos();
  const avisosSub = !SERVIDOR ? 'Pronto: falta montar el servidor' : !avisosPosibles() ? 'Solo con la app instalada en el iPhone' : '';
  const interruptor = (dato, on, extra = '') => `<span class="interruptor"><input type="checkbox" role="switch" ${dato} ${on ? 'checked' : ''} ${extra}><i></i></span>`;
  const disc = (v) => String(v).replace('.', ',');
  const manc = Array.isArray(mat.mancuernas) ? `mancuernas de ${mat.mancuernas.length} pesos` : `mancuernas de ${disc(mat.mancuernas)} en ${disc(mat.mancuernas)}`;
  const resumenEsc = `Discos de ${disc(mat.disco)}, barra de ${disc(mat.barra)} y ${manc}.`;
  const CHEV = icono('sigue', 'class="a-chev"');
  // Las piezas de una fila: el texto (con su línea pequeña), un interruptor, un paso de − y +, o una flecha.
  const txt = (t, sub = '', dato = '') => `<span class="a-txt"><b>${t}</b>${sub ? `<small ${dato}>${sub}</small>` : ''}</span>`;
  const paso = (k, v, etiqueta) => `<span class="a-paso"><button type="button" data-paso="${k}" data-d="-1" data-son="-1" aria-label="Menos ${etiqueta}">${icono('menos')}</button><b class="cifra num" data-v="${k}">${v}</b><button type="button" data-paso="${k}" data-d="1" data-son="1" aria-label="Más ${etiqueta}">${icono('mas')}</button></span>`;
  const p = ajuste('perfil');
  const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs.join(''));
  // G200 · «Medidas» era para nuestras pruebas: solo sale con ?prueba en la dirección (o si ya la habías pedido así).
  const conMedidas = /prueba/.test(location.search) || sessionStorage.getItem('gofio-medidas') === '1';
  if (/prueba/.test(location.search)) sessionStorage.setItem('gofio-medidas', '1');
  const cargasN = Object.keys(ajuste('cargasIniciales')).length;
  const nProps = propuestas(plantilla).length;   // v1.1 (tablero 49): cuántas propuestas hay para tu rutina

  const nodo = el(`<section class="ajustes rd-casa rd-ajustes" aria-labelledby="titulo-ajustes">
    ${GRANO_GRANDE}
    <div class="rd-cab"><h1 class="titular grande" id="titulo-ajustes">Ajustes</h1></div>

    <div class="rd-tarjeta a-zurron">
      <div class="a-z-cab"><span class="a-z-ic" aria-hidden="true">${icono('zurron')}</span><span class="a-txt"><b>Todo vive solo en este móvil</b><small data-copia-txt>${copiaTxt}</small></span></div>
      <div class="a-z-botones"><button class="a-pil millo" type="button" data-exportar>Guardar copia</button><button class="a-pil hueco" type="button" data-importar>Importar</button></div>
      <label class="a-fila"><span class="a-txt"><b>Avísame los domingos</b><small>${esc(domingoSub)}</small></span>${interruptor('data-recordatorio', ajuste('recordatorio') && (!avisosPosibles() || domingoActivo()))}</label>
      <button class="a-fila" type="button" data-csv><span class="a-txt"><b>Exportar a una tabla</b></span>${CHEV}</button>
    </div>
${instalacionVieja() ? `
    <h2 class="a-h2">Falta un paso</h2>
    <div class="a-fila"><span class="a-txt"><b>Vuelve a instalar Gofio</b><small>Tu iPhone guardó cómo se veía la app al instalarla. Para que llegue al borde de abajo:<br>1. Guarda una copia, aquí arriba.<br>2. Quita Gofio de la pantalla de inicio.<br>3. En Safari, abre gofio.sergiolearns.com. Si sale «Hay versión nueva», toca «Actualizar».<br>4. Compartir y «Añadir a pantalla de inicio».<br>5. Ábrela y toca «Tengo una copia».</small></span></div>` : ''}

    <h2 class="a-h2">Tu plan</h2>
    <ul class="a-lista">
      <li><button class="a-fila" type="button" data-plan>${txt(esc(plantilla.propuesta ? 'La rutina de Gofio' : 'Tu rutina'), `${esc(objetivo)}. ${plantilla.dias.length} ${plantilla.dias.length === 1 ? 'día' : 'días'} de ${ajuste('minutos')} minutos: ${esc(lista(plantilla.dias.map((d) => d.nombre)))}.`)}${nProps ? `<b class="r-insignia" aria-label="${nProps} propuestas de Gofio">${nProps}</b>` : CHEV}</button></li>
    </ul>

    <h2 class="a-h2">Ideas de Gofio</h2>
    <ul class="a-lista">
      <li><label class="a-fila">${txt('Cambiar algún ejercicio')}${interruptor('data-idea-cambio', ideasCambio())}</label></li>
      <li><label class="a-fila">${txt('Una semana a tope', topeActivo() ? 'Ahora estás en ella.' : '')}${interruptor('data-idea-tope', ideasTope())}</label></li>
    </ul>

    <h2 class="a-h2">Sonidos</h2>
    <ul class="a-lista">
      <li><label class="a-fila">${txt('Sonidos')}${interruptor('data-sonidos', sonidos)}</label></li>
      <li><label class="a-fila">${txt('Tic-tac en el descanso')}${interruptor('data-tictac', tictac, sonidos ? '' : 'disabled')}</label></li>
      <li><label class="a-fila">${txt('Avisos al salir de la app', esc(avisosSub), 'data-avisos-sub')}${interruptor('data-avisos', avisosOn, avisosPosibles() ? '' : 'disabled')}</label></li>
    </ul>

    <h2 class="a-h2">Entreno</h2>
    <ul class="a-lista">
      <li><div class="a-fila en-columna">${txt('Cuántos días vas de verdad')}
        <div class="a-dias" role="radiogroup" aria-label="Cuántos días vas de verdad">${['auto', 1, 2, 3, 4, 5, 6].map((v) => `<button type="button" role="radio" data-dps="${v}" data-son="pop" aria-checked="${String(dps ?? 'auto') === String(v)}">${v === 'auto' ? 'Auto' : v}</button>`).join('')}</div></div></li>
      <li><div class="a-fila">${txt('Minutos por sesión')}${paso('min', ajuste('minutos'), 'minutos')}</div></li>
      <li><div class="a-fila">${txt('Descanso largo', 'Ejercicios grandes.')}${paso('multi', mmss(desc.multi), 'descanso largo')}</div></li>
      <li><div class="a-fila">${txt('Descanso corto', 'Ejercicios pequeños.')}${paso('aislamiento', mmss(desc.aislamiento), 'descanso corto')}</div></li>
      <li><button class="a-fila" type="button" data-escalones>${txt('El material del gimnasio', esc(resumenEsc))}${CHEV}</button></li>
      <li><label class="a-fila">${txt('Mancuernas: apuntas las dos juntas')}${interruptor('data-juntas', mancuernasJuntas())}</label></li>
      <li><button class="a-fila" type="button" data-esfuerzo>${txt('Cómo aprietas', esc(nombreModo()), 'data-esfuerzo-sub')}${CHEV}</button></li>
      <li><button class="a-fila" type="button" data-cuidar>${txt('Algo que cuidar', textoCuidar())}${CHEV}</button></li>
      <li><button class="a-fila" type="button" data-mios>${txt('Tus ejercicios', misEjercicios().length ? `${misEjercicios().length} ${misEjercicios().length === 1 ? 'creado' : 'creados'}` : '')}${CHEV}</button></li>
      <li><button class="a-fila" type="button" data-cargas>${txt('Pesos de partida', cargasN ? `${cargasN} con peso` : '')}${CHEV}</button></li>
      <li><label class="a-fila">${txt('Tostar antes de moler')}${interruptor('data-tostar', ajuste('tostar') !== false)}</label></li>
    </ul>

    <h2 class="a-h2">Comida</h2>
    <ul class="a-lista">
      <li><button class="a-fila" type="button" data-objetivo>${txt('Objetivo', esc(objetivoTxt()))}<span class="a-enlace">Cambiar</span></button></li>
      <li><label class="a-fila">${txt('Sin números')}${interruptor('data-sin-numeros', !!ajuste('sinNumeros'))}</label></li>
      <li><button class="a-fila" type="button" data-miscosas>${txt('Mis alimentos y ollas', `${estado.ollas.length} ${estado.ollas.length === 1 ? 'olla' : 'ollas'} y ${estado.alimentos.length} ${estado.alimentos.length === 1 ? 'alimento tuyo' : 'alimentos tuyos'}.`)}${CHEV}</button></li>
      <li><button class="a-fila" type="button" data-pasos-meta>${txt('Tu meta de pasos', P.cfgPasos().meta ? `${P.cfgPasos().meta.toLocaleString('es-ES')} al día.` : 'Sin meta: tu objetivo sube hasta 10.000.')}${CHEV}</button></li>
      <li><button class="a-fila" type="button" data-atajo>${txt('El Atajo de los pasos')}${CHEV}</button></li>
      <li><button class="a-fila" type="button" data-fuentes>${txt('De dónde salen los alimentos')}${CHEV}</button></li>
    </ul>

    <h2 class="a-h2">Sobre ti</h2>
    <ul class="a-lista">
      <li><button class="a-fila" type="button" data-perfil>${txt('Peso, altura, edad y sexo', perfilTxt())}<span class="a-enlace">${p.altura && p.edad ? 'Editar' : 'Poner'}</span></button></li>
    </ul>

    <h2 class="a-h2">Pantalla</h2>
    <ul class="a-lista">
      <li><div class="a-fila">${txt('Reducir movimiento', `Lo decide tu iPhone.${matchMedia('(prefers-reduced-motion: reduce)').matches ? ' Ahora, sí.' : ''}`)}</div></li>
      ${conMedidas ? `<li><div class="a-fila">${txt('Medidas', ' ', 'data-medidas')}</div></li>` : ''}
    </ul>

    <h2 class="a-h2">Gofio</h2>
    <ul class="a-lista">
      <li><button class="a-fila" type="button" data-guia>${txt('Cómo piensa Gofio', '')}${CHEV}</button></li>
      <li><a class="a-fila" href="./?web">${txt('La página de Gofio')}${CHEV}</a></li>
      <li><button class="a-fila" type="button" data-palabras>${txt('Las palabras de Gofio')}${CHEV}</button></li>
    </ul>

    <h2 class="a-h2">Tus datos</h2>
    <ul class="a-lista">
      <li><button class="a-fila peligro" type="button" data-borrar>${txt('Borrar todo', 'Lo de este móvil. Sin copia en el zurrón, no hay vuelta atrás.')}${CHEV}</button></li>
    </ul>

    <div class="pie-ajustes">
      <p>Gofio ${VERSION}. Hecho en Canarias.</p>
      <button class="a-enlace" type="button" data-version>Buscar versión nueva</button>
    </div>
    <p class="legal">App de bienestar, no médica. Si notas dolor en el pecho, mareo fuerte o dolor en una articulación, para y consulta. Letras: Bricolage Grotesque y Hanken Grotesk (licencia OFL). <a href="https://sergiolearns.com" target="_blank" rel="noopener">Hecho por SergioLearns</a>.</p>
  </section>`);

  const $ = (q) => nodo.querySelector(q);
  $('[data-exportar]').onclick = async () => { vibrar(); await exportarCopia(); nav.refrescar(); };
  $('[data-importar]').onclick = () => importarCopia(() => nav.ir('hoy', {}, { modo: 'pestana' }));
  // Tablero 46 · «Avísame los domingos»: el recordatorio de Mi semana y, con la app instalada, el aviso del domingo.
  $('[data-recordatorio]').onchange = async (e) => {
    vibrar(); const on = e.target.checked;
    await ponerAjuste('recordatorio', on);
    if (!avisosPosibles()) return;
    if (on) { const fallo = await encenderDomingo(); if (fallo) { e.target.checked = false; avisar(fallo); } else avisar('Te aviso los domingos a las 20:00.'); }
    else await apagarDomingo();
  };
  $('[data-csv]').onclick = () => hojaCsv();
  $('[data-palabras]').onclick = () => hojaPalabras();
  $('[data-guia]').onclick = () => nav.ir('guia', {});
  $('[data-sonidos]').onchange = async (e) => {
    vibrar(); await ponerAjuste('sonidos', e.target.checked);
    S.configurar({ sonidos: e.target.checked, tictacDescanso: ajuste('tictac') !== false });
    $('[data-tictac]').disabled = !e.target.checked;
    if (e.target.checked) S.toque(1);
  };
  // G259 · Al cambiarlo, si hay mancuernas apuntadas, se pregunta cómo estaban: si eran de la otra forma, se convierten.
  $('[data-juntas]').onchange = async (e) => {
    vibrar();
    const juntas = e.target.checked, hay = seriesConMancuernas();
    if (!hay.length) { await cambiarModoMancuernas(juntas, juntas ? 'dos' : 'cada'); return; }
    const antes = await preguntarModoMancuernas(hay, juntas);
    if (!antes) { e.target.checked = !juntas; return; }
    const r = await cambiarModoMancuernas(juntas, antes);
    avisar(r.factor === 1 ? (juntas ? 'Hecho: tus pesos ya eran de las dos.' : 'Hecho: tus pesos ya eran de cada una.')
      : `Hecho: ${r.convertidas} ${r.convertidas === 1 ? 'serie pasada' : 'series pasadas'} a ${juntas ? 'las dos juntas' : 'cada una'}.`);
  };
  $('[data-tostar]').onchange = async (e) => {
    vibrar(); await ponerAjuste('tostar', e.target.checked);
    if (e.target.checked) { await ponerAjuste('tostarSaltos', 0); await ponerAjuste('tostarPreguntado', false); }
  };
  $('[data-tictac]').onchange = async (e) => { vibrar(); await ponerAjuste('tictac', e.target.checked); S.configurar({ sonidos: ajuste('sonidos') !== false, tictacDescanso: e.target.checked }); };
  $('[data-avisos]').onchange = async (e) => {
    vibrar();
    if (e.target.checked) {
      const fallo = await encenderAvisos();
      if (fallo) { e.target.checked = false; avisar(fallo); } else avisar('Te aviso al acabar cada descanso.');
    } else await apagarAvisos();
  };
  // Días por semana: una fila de fichas; la elegida, oscura.
  nodo.querySelectorAll('[data-dps]').forEach((b) => b.addEventListener('click', () => {
    ponerAjuste('diasPorSemana', b.dataset.dps === 'auto' ? null : Number(b.dataset.dps)); vibrar();
    nodo.querySelectorAll('[data-dps]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); pop(b, 1.1);
  }));
  // Minutos y descansos: − y + sin salir de la pantalla. Minutos de 5 en 5 (15 a 180); descansos de 30 en 30 s, nunca
  // menos de 1:00 (R24). La cifra entra por el lado hacia el que cambia.
  const PASOS = {
    min: { lee: () => ajuste('minutos'), paso: 5, de: 15, a: 180, ver: (v) => v, pon: (v) => ponerAjuste('minutos', v) },
    multi: { lee: () => ajuste('descanso').multi, paso: 30, de: 60, a: 240, ver: mmss, pon: (v) => ponerAjuste('descanso', { ...ajuste('descanso'), multi: v }) },
    aislamiento: { lee: () => ajuste('descanso').aislamiento, paso: 30, de: 60, a: 240, ver: mmss, pon: (v) => ponerAjuste('descanso', { ...ajuste('descanso'), aislamiento: v }) },
  };
  const topes = (k) => { const P = PASOS[k], v = P.lee(); nodo.querySelectorAll(`[data-paso="${k}"]`).forEach((b) => { b.disabled = Number(b.dataset.d) < 0 ? v <= P.de : v >= P.a; }); };
  Object.keys(PASOS).forEach(topes);
  nodo.querySelectorAll('[data-paso]').forEach((b) => b.addEventListener('click', async () => {
    const k = b.dataset.paso, P = PASOS[k], d = Number(b.dataset.d);
    const v = Math.min(P.a, Math.max(P.de, Math.round((P.lee() + d * P.paso) / P.paso) * P.paso));
    if (v === P.lee()) return;
    await P.pon(v); vibrar(); topes(k);
    const c = nodo.querySelector(`[data-v="${k}"]`); c.textContent = P.ver(v);
    if (!reduceMovimiento()) c.animate([{ transform: `translateY(${d * 10}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.22,1,.36,1)' });
  }));
  $('[data-escalones]').onclick = () => editarMaterial(() => nav.refrescar());
  $('[data-cargas]').onclick = () => editarCargas(() => nav.refrescar());
  $('[data-mios]').onclick = () => hojaMisEjercicios({ alCambiar: () => nav.refrescar() });
  $('[data-cuidar]').onclick = () => hojaCuidar({ alGuardar: () => nav.refrescar() });   // G188
  $('[data-pasos-meta]').onclick = () => cambiarMeta({ alCambiar: () => nav.refrescar() });   // G191
  $('[data-atajo]').onclick = () => hojaAtajo();
  $('[data-esfuerzo]').onclick = () => hojaEsfuerzo({ alCambiar: () => { $('[data-esfuerzo-sub]').textContent = nombreModo(); } });
  $('[data-perfil]').onclick = () => editarPerfil(() => nav.refrescar());
  $('[data-objetivo]').onclick = () => editarObjetivo(() => nav.refrescar());
  $('[data-miscosas]').onclick = () => nav.ir('miscosas', {});
  $('[data-fuentes]').onclick = () => fuentes();
  $('[data-sin-numeros]').onchange = async (e) => { await ponerAjuste('sinNumeros', e.target.checked); vibrar(); avisar(e.target.checked ? 'Sin números: quedan la proteína y si apuntaste.' : 'Con números.'); };
  $('[data-version]').onclick = async (e) => {
    const b = e.currentTarget;   // tras el «await» el evento ya no lo guarda: sin esto, el botón se quedaba en «Buscando…»
    b.textContent = 'Buscando…';
    const hay = await window.gofioBuscarVersion?.();
    b.textContent = hay ? 'Actualizando…' : 'Ya tienes la última';
  };
  // v1.1 (tablero 49) · «Tu rutina»: tus días y las dos formas de ajustarla («Que la arme Gofio» vive ahí dentro).
  $('[data-plan]').onclick = () => { vibrar(); nav.ir('rutina', { vista: 'dias', desde: 'ajustes', hub: true, vez: Date.now() }); };
  // v1.1 (tablero 52) · Ideas de Gofio: dos interruptores.
  $('[data-idea-cambio]').onchange = async (e) => { vibrar(); await ponerAjuste('ideaCambio', e.target.checked); };
  $('[data-idea-tope]').onchange = async (e) => {
    vibrar(); await ponerAjuste('ideaTope', e.target.checked);
    if (!e.target.checked && topeActivo()) { await ponerAjuste('tope', null); avisar('Semana a tope parada. La de descarga sigue, por si la quieres.'); }
  };
  // Al encender o apagar, la fila da un bote corto: se nota qué ha cambiado.
  nodo.querySelectorAll('.interruptor input').forEach((i) => i.addEventListener('change', () => pop(i.closest('.interruptor'), 1.08)));
  $('[data-borrar]').onclick = async () => {
    const ok = await confirmar({ titulo: '¿Borrar todo?', texto: 'Sesiones, series, notas y ajustes de este móvil. Sin nada en el zurrón, no hay vuelta atrás.', si: 'Borrar todo', peligro: true });
    if (!ok) return;
    await D.borrarTodo(); await arrancar(); nav.ir('bienvenida', {}, { modo: 'pestana' });
  };
  // G61 · Medidas de la pantalla, por si algo no encaja: con una captura de esta línea se ve qué hace iOS.
  const med = nodo.querySelector('[data-medidas]') ?? document.createElement('i');
  const cs = getComputedStyle(document.documentElement);
  const ar = window.gofioPantalla?.arriba;
  const barra = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.content;
  const falta = (cs.getPropertyValue('--falta').trim() || '0px').replace('px', ' px');
  med.textContent = `${screen.width} × ${screen.height}, falta ${falta}, `
    + (navigator.standalone ? `barra ${ar > 0 ? 'translúcida' : 'opaca'}` : `en Safari (al instalar, barra ${barra === 'default' ? 'opaca' : 'translúcida'})`)
    // G153 · La letra de leer que manda el sistema (17 px por defecto en iOS): con esto se ve si Gofio sigue el tamaño de letra del iPhone.
    + `, letra de ${String(Math.round(parseFloat(cs.fontSize) * 10) / 10).replace('.', ',')} px.`;
  const medir = () => { if (nodo.isConnected) colocarGrano(nodo, '.rd-cab'); };
  return {
    nodo, clara: true, pestana: 'ajustes', cinta: false,
    alEntrar({ refresco } = {}) {
      medir(); requestAnimationFrame(medir);
      if (refresco || reduceMovimiento()) return;
      const sal = 'cubic-bezier(.22,1,.36,1)';
      nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: sal });
      nodo.querySelector('.rd-cab h1')?.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 60, easing: sal, fill: 'backwards' });
      nodo.querySelector('.a-zurron')?.animate([{ opacity: 0, transform: 'translateY(26px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 140, easing: sal, fill: 'backwards' });
      nodo.querySelector('.a-z-ic svg')?.animate([{ transform: 'translateY(-10px) rotate(-12deg)' }, { transform: 'translateY(2px) rotate(4deg)', offset: 0.6 }, { transform: 'none' }], { duration: 520, delay: 360, easing: 'ease-out', fill: 'backwards' });
      escalonar([...nodo.querySelectorAll('.a-h2, .a-lista > li')].slice(0, 10), { desde: 260, retraso: 36 });
    },
  };
}

/** v1.0 (tablero 46) · Exportar a una tabla: un CSV por cosa, para Excel o Google Sheets. Salen juntos por Compartir. */
/**
 * G259 · Al cambiar «Mancuernas: apuntas las dos juntas» con mancuernas ya apuntadas: ¿cómo estaban? Devuelve 'cada',
 * 'dos' o null (cerrada: no se cambia nada). Con la última serie de ejemplo, para que se vea qué pasará con los números.
 */
function preguntarModoMancuernas(hay, juntas) {
  return new Promise((ok) => {
    const ult = [...hay].sort((a, b) => b.ts - a.ts)[0], w = ult.peso, nom = nombreCorto(G.ejercicio(ult.ejercicioId));
    const k = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
    const fila = (id, titulo, que) => `<li><button type="button" data-modo="${id}"><span class="ej-mat" aria-hidden="true">${icono('m-mancuernas')}</span><span class="ej-nom"><b>${esc(titulo)}</b><small>${esc(que)}</small></span></button></li>`;
    const pasa = juntas ? `Los paso a las dos juntas: ${k(w)} kg pasa a ${k(w * 2)} kg.` : `Los paso a cada una: ${k(w)} kg pasa a ${k(w / 2)} kg.`;
    const queda = `Se quedan como están: ${k(w)} kg ${juntas ? 'las dos' : 'cada una'}.`;
    const { nodo, cerrar } = hoja(`<div class="rd-opciones"><h2>¿Cómo apuntaste las mancuernas hasta hoy?</h2>
      <p class="sub">Tienes ${hay.length} ${hay.length === 1 ? 'serie' : 'series'} con mancuernas; la última, ${esc(nom.toLowerCase())} con ${k(w)} kg. Gofio no sabe si era el peso de cada una o el de las dos.</p>
      <ul>${fila('cada', 'El de cada una', juntas ? pasa : queda)}${fila('dos', 'El de las dos juntas', juntas ? queda : pasa)}</ul></div>`, { alCerrar: (v) => ok(v ?? null) });
    nodo.querySelectorAll('[data-modo]').forEach((b) => { b.onclick = () => { vibrar(); cerrar(b.dataset.modo); }; });
  });
}

function hojaCsv() {
  const datos = { series: estado.series, comidas: estado.comidas, pesos: estado.pesos, pasos: estado.pasos };
  const hoyF = G.hoyLocal();
  const DESDE = { siempre: null, ano: `${hoyF.slice(0, 4)}-01-01`, mes: G.sumarDias(hoyF, -30) };
  let desde = 'siempre';
  const elegidas = { series: true, comidas: true, peso: true, pasos: true };
  const INFO = [['series', 'Series', 'Fecha, ejercicio, peso, repes y las que te quedaban.'], ['comidas', 'Comidas', 'Fecha, momento, alimento, gramos, kcal, proteína, hidratos y grasa.'], ['peso', 'Peso', 'Fecha, pesaje y tendencia.'], ['pasos', 'Pasos', 'Fecha y pasos.']];
  const { nodo, cerrar } = hoja(`<h2>Exportar a una tabla</h2><p class="sub">Un archivo por cosa, para abrirlo en Excel o en Google Sheets.</p>
    <ul class="opciones csv-lista">${INFO.map(([k, t, d]) => `<li><button type="button" role="checkbox" aria-checked="true" data-csv-k="${k}" data-son="pop"><i class="csv-chk" aria-hidden="true">${icono('check')}</i><span class="que"><b>${t}</b><span>${d} <span data-filas="${k}"></span></span></span></button></li>`).join('')}</ul>
    <h3 class="mat-titulo">Desde</h3>
    <div class="par-chips csv-desde" role="radiogroup" aria-label="Desde">${[['siempre', 'Siempre'], ['ano', 'Este año'], ['mes', 'Último mes']].map(([v, t]) => `<button type="button" role="radio" data-desde="${v}" data-son="pop" aria-checked="${v === desde}">${t}</button>`).join('')}</div>
    <div class="botones"><button class="boton" type="button" data-exportar-csv>Exportar</button></div>`);
  const pintar = () => {
    const f = G.filasDe(datos, DESDE[desde]);
    for (const [k] of INFO) { const x = f[k]; nodo.querySelector(`[data-filas="${k}"]`).textContent = `${x.toLocaleString('es-ES')} ${x === 1 ? 'fila' : 'filas'}.`; }
    nodo.querySelector('[data-exportar-csv]').disabled = !INFO.some(([k]) => elegidas[k] && f[k] > 0);
  };
  pintar();
  nodo.querySelectorAll('[data-csv-k]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.csvK; elegidas[k] = !elegidas[k]; b.setAttribute('aria-checked', String(elegidas[k])); pop(b, 1.02); vibrar(); pintar(); }));
  nodo.querySelectorAll('[data-desde]').forEach((b) => b.addEventListener('click', () => { desde = b.dataset.desde; nodo.querySelectorAll('[data-desde]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); vibrar(); pintar(); }));
  nodo.querySelector('[data-exportar-csv]').onclick = async () => {
    const d = DESDE[desde];
    const info = (id) => { try { const e = G.ejercicio(id); return { nombre: nombreCorto(e), material: materialDe(e) }; } catch { return { nombre: id }; } };
    const hechos = new Set(sesionesHechas().map((x) => x.id));
    const f = G.filasDe(datos, d);
    const textos = {
      series: () => G.csvSeries(estado.series.filter((x) => hechos.has(x.sesionId)), info, { desde: d }),
      comidas: () => G.csvComidas(estado.comidas, { desde: d }), peso: () => G.csvPeso(estado.pesos, { desde: d }), pasos: () => G.csvPasos(estado.pasos, { desde: d }),
    };
    const archivos = INFO.filter(([k]) => elegidas[k] && f[k] > 0).map(([k]) => new File([textos[k]()], `gofio-${k}-${hoyF}.csv`, { type: 'text/csv' }));
    if (!archivos.length) return;
    let hecho = false;
    try { if (navigator.canShare?.({ files: archivos })) { await navigator.share({ files: archivos, title: 'Gofio en tablas' }); hecho = true; } } catch (e) { if (e?.name === 'AbortError') return; }
    if (!hecho) archivos.forEach((a, k) => setTimeout(() => { const l = document.createElement('a'); l.href = URL.createObjectURL(a); l.download = a.name; document.body.append(l); l.click(); setTimeout(() => { URL.revokeObjectURL(l.href); l.remove(); }, 1000); }, k * 300));
    cerrar(); avisar(archivos.length === 1 ? 'Tabla lista.' : `${archivos.length} tablas listas.`);
  };
}

/** G123 · El material del gimnasio (R12): el disco más pequeño, las barras y lo demás. Gofio solo propone pesos que se montan. */
function editarMaterial(alTerminar) {
  const m = ajuste('material');
  const fila = (k, t, sub) => `<label class="fila"><span class="que">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="campo-u"><input class="campo" data-mat="${k}" inputmode="${k === 'mancuernas' ? 'text' : 'decimal'}" value="${esc(verEscalon(m[k]))}" aria-label="${t}, en kilos"><small>kg</small></span></label>`;
  const { nodo, cerrar } = hoja(`<h2>El material del gimnasio</h2><p class="sub">Gofio solo propone pesos que puedes montar.</p>
    <h3 class="mat-titulo">Discos</h3>
    <div class="fila mat-disco"><span class="que">El más pequeño<small>El que usas de verdad.</small></span>
      <span class="par-chips" role="radiogroup" aria-label="El disco más pequeño">${[1.25, 2.5, 5].map((v) => `<button type="button" role="radio" data-disco="${v}" data-son="pop" aria-checked="${v === m.disco}">${kg(v)}</button>`).join('')}</span></div>
    ${fila('barra', 'Barra', 'Se apunta con su peso.')}
    ${fila('barraZ', 'Barra Z', 'Press francés.')}
    <p class="mat-nota">En la Smith y en las máquinas de discos apuntas solo los discos.</p>
    <h3 class="mat-titulo">Lo demás, de cuánto en cuánto sube</h3>
    ${fila('mancuernas', 'Mancuernas', 'Cada una. El salto o la lista: 10; 12,5; 15.')}
    ${fila('placas', 'Máquinas de placas')}
    ${fila('polea', 'Poleas')}
    ${fila('lastre', 'Lastre')}
    <div class="botones"><button class="boton" type="button" data-guardar-mat>Guardar</button></div>`);
  let disco = m.disco;
  nodo.querySelectorAll('[data-disco]').forEach((b) => b.addEventListener('click', () => {
    disco = Number(b.dataset.disco); vibrar();
    nodo.querySelectorAll('[data-disco]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
  }));
  nodo.querySelector('[data-guardar-mat]').onclick = async () => {
    const nuevo = { ...(estado.ajustes.material ?? {}), disco };
    nodo.querySelectorAll('[data-mat]').forEach((i) => {
      const v = leerEscalon(i.value); if (v == null) return;
      nuevo[i.dataset.mat] = i.dataset.mat === 'mancuernas' ? v : (Array.isArray(v) ? v[0] : v);
    });
    await ponerAjuste('material', nuevo); cerrar(); avisar('Material guardado.'); alTerminar?.();
  };
}
/** Peso, altura, edad y sexo (para la comida, v0.3: R1 y R7). Opcional. */
const perfilTxt = () => { const p = ajuste('perfil'); return p.altura && p.edad ? `${p.altura} cm, ${p.edad} años, ${p.sexo === 'mujer' ? 'mujer' : 'hombre'}.` : 'Para tu proteína y tu gasto en reposo.'; };
const objetivoTxt = () => {
  const o = ajuste('objetivo'), r = ajuste('ritmo');
  const base = G.OBJETIVOS[o]?.nombre ?? 'Recomposición';
  if (o === 'perder-grasa') return `${base}: ${String(r ?? 0.5).replace('.', ',')} % del peso por semana.`;
  if (o === 'ganar-musculo') return `${base}: ${String(r ?? 0.25).replace('.', ',')} % del peso por semana.`;
  return `${base}: casi plano y la fuerza subiendo.`;
};
function editarPerfil(alTerminar) {
  const perfil = ajuste('perfil');
  let sexo = perfil.sexo ?? 'hombre';
  const { nodo, cerrar } = hoja(`<h2>Sobre ti</h2><p class="sub">Opcional. Tu proteína sale de tu peso; tu gasto en reposo, de los cuatro (Mifflin-St Jeor). Tu peso de cada mañana manda sobre este.</p>
    <div><label class="fila"><span class="que">Peso</span><span class="campo-u"><input class="campo" data-perfil="peso" inputmode="decimal" placeholder="—" value="${perfil.peso ?? ''}" aria-label="Peso, en kilos"><small>kg</small></span></label>
    <label class="fila"><span class="que">Altura</span><span class="campo-u"><input class="campo" data-perfil="altura" inputmode="numeric" placeholder="—" value="${perfil.altura ?? ''}" aria-label="Altura, en centímetros"><small>cm</small></span></label>
    <label class="fila"><span class="que">Edad</span><span class="campo-u"><input class="campo" data-perfil="edad" inputmode="numeric" placeholder="—" value="${perfil.edad ?? ''}" aria-label="Edad, en años"><small>años</small></span></label>
    <div class="fila"><span class="que">Sexo<small>Para la fórmula y el dibujo del cuerpo.</small></span><span class="par-chips" role="radiogroup" aria-label="Sexo">${[['hombre', 'Hombre'], ['mujer', 'Mujer']].map(([v, t]) => `<button type="button" role="radio" data-sexo="${v}" data-son="pop" aria-checked="${v === sexo}">${t}</button>`).join('')}</span></div></div>
    <div class="botones"><button class="boton" type="button">Guardar</button></div>`);
  nodo.querySelectorAll('[data-sexo]').forEach((b) => b.addEventListener('click', () => { sexo = b.dataset.sexo; nodo.querySelectorAll('[data-sexo]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); vibrar(); }));
  nodo.querySelector('.boton').onclick = async () => {
    const p = { sexo }; nodo.querySelectorAll('[data-perfil]').forEach((i) => { const v = parseFloat(i.value.replace(',', '.')); if (Number.isFinite(v)) p[i.dataset.perfil] = v; });
    await ponerAjuste('perfil', p); cerrar(); avisar('Guardado.'); alTerminar?.();
  };
}
/** El objetivo (R3-R6) y, si es perder o ganar, el ritmo (R4, R5). Lo mismo que eligió en la bienvenida. */
function editarObjetivo(alTerminar) {
  let o = ajuste('objetivo'), r = ajuste('ritmo');
  const RIT = { 'perder-grasa': [0.25, 0.5, 0.75, 1], 'ganar-musculo': [0.1, 0.25, 0.5] };
  const pintarRitmo = () => {
    const xs = RIT[o];
    const por = G.RITMOS[o]?.porDefecto;
    if (r == null || !xs?.includes(r)) r = por ?? null;
    return xs ? `<div class="fila ob-ritmo"><span class="que">Ritmo<small>En % de tu peso por semana.${o === 'perder-grasa' ? ' Más de 1 % no se ofrece.' : ''}</small></span></div><div class="c-medidas" role="radiogroup" aria-label="Ritmo">${xs.map((v) => `<button type="button" role="radio" data-ritmo="${v}" aria-pressed="${v === r}">${String(v).replace('.', ',')} %</button>`).join('')}</div>` : '';
  };
  const { nodo, cerrar } = hoja(`<h2>Tu objetivo</h2><p class="sub">Cambia las calorías del día y tu proteína. La rutina no cambia.</p>
    <div class="elecciones" role="radiogroup">${Object.entries(G.OBJETIVOS).map(([id, x]) => `<button class="tarjeta-eleccion" type="button" role="radio" aria-checked="${id === o}" data-obj="${id}"><i class="ob-radio" aria-hidden="true"></i><span><b>${esc(x.nombre)}</b><span class="d">${esc(x.texto)}</span></span></button>`).join('')}</div>
    <div data-ritmos>${pintarRitmo()}</div>
    <div class="botones"><button class="boton" type="button" data-ok>Guardar</button></div>`);
  const conectarRitmo = () => nodo.querySelectorAll('[data-ritmo]').forEach((b) => b.addEventListener('click', () => { r = Number(b.dataset.ritmo); nodo.querySelectorAll('[data-ritmo]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); vibrar(); }));
  conectarRitmo();
  nodo.querySelectorAll('[data-obj]').forEach((b) => b.addEventListener('click', () => {
    o = b.dataset.obj; r = null;
    nodo.querySelectorAll('[data-obj]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    const caja = nodo.querySelector('[data-ritmos]'); caja.innerHTML = pintarRitmo(); conectarRitmo(); vibrar();
    if (!reduceMovimiento()) [...caja.children].forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: k * 40, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
  }));
  nodo.querySelector('[data-ok]').onclick = async () => { await ponerAjuste('objetivo', o); await ponerAjuste('ritmo', r); cerrar(); avisar('Guardado.'); alTerminar?.(); };
}

/** Editor de cargas de partida (también lo usa la bienvenida). */
export function formularioCargas({ soloPrimerDia = false } = {}) {
  const cargas = ajuste('cargasIniciales');
  const plantilla = ajuste('plantilla');
  const vistos = new Set();
  // G200 · En el primer arranque, solo los del primer día: una pared de 26 casillas no la rellena nadie.
  return (soloPrimerDia ? plantilla.dias.slice(0, 1) : plantilla.dias).map((d) => `<h3 class="mat-titulo">${esc(d.nombre)}</h3>` + d.ejercicios.filter((e) => !vistos.has(e.ej) && vistos.add(e.ej)).map((e) => {
    const ej = G.ejercicio(e.ej);
    return `<label class="fila"><span class="que">${esc(nombreCorto(ej))}<small>${ej.lastre ? 'El lastre que te cuelgas.' : ej.equipo === 'mancuernas' ? ({ una: 'Una mancuerna.', dos: 'Mancuernas, las dos juntas.', cada: 'Mancuernas, cada una.' })[modoMancuernas(ej)] : `${materialDe(ej)}.`}</small></span><span class="campo-u"><input class="campo" data-carga="${e.ej}" inputmode="decimal" placeholder="—" value="${cargas[e.ej] ?? ''}" aria-label="${esc(nombreCorto(ej))}, en kilos"><small>kg</small></span></label>`;
  }).join('')).join('');
}
export async function guardarCargas(nodo) {
  const c = {};
  nodo.querySelectorAll('[data-carga]').forEach((i) => { const v = parseFloat(i.value.replace(',', '.')); if (Number.isFinite(v) && v >= 0) c[i.dataset.carga] = v; });
  await ponerAjuste('cargasIniciales', c);
}
function editarCargas(alTerminar) {
  const { nodo, cerrar } = hoja(`<h2>Pesos de partida</h2><p class="sub">Solo los que sepas. Luego manda lo que hagas.</p>
    <div>${formularioCargas()}</div><div class="botones"><button class="boton" type="button">Guardar</button></div>`);
  nodo.querySelector('.boton').onclick = async () => { await guardarCargas(nodo); cerrar(); alTerminar?.(); };
}
export { mmss };
