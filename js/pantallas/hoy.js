// «Hoy»: la casa, antes de moler (lienzo: Hoy.dc.html; G76, G87-G89). Qué toca y por qué (R15), «Otro día»,
// vuelta tras días sin ir (R14) y modo «día malo» (R21). Arriba, la muela gigante: un círculo de verdad que gira.
import * as G from '../cerebro/index.js';
import { ritmo, rangoEnTuRutina, estado, ajuste, hoy, planDeHoy, unidadPeso, cadaUna, porQue, prescripcion, vueltaHoy, sesionEnCurso, sesionesHechas, empezarSesion, resumen, cerrarOlvidada,
  siguienteHueco, seriesDelHueco, ordenDe, huecoVivo, musculoCorto, seriesDe, descartarSesion, descargaActiva, ponerAjuste, guardarSesion, comoHago, modoEsfuerzo,
  empezarLibre, ideaCambioHoy, aceptarCambio, apartarCambio, ideaTopeHoy, aceptarTope, apartarTope, topeActivo, seriesHechas } from '../logica.js';
import { pesoPorSerie, el, esc, kg, icono, triangulo, grano, granos, ajustarTitulo, hoja, vibrar, escalonar, reduceMovimiento, cuandoRevelada, avisar, contar, ejConMaterial, ejEnLinea, iconoMaterial, nombreCorto, materialDe, colocarGrano } from '../ui.js';
import { aMoler } from '../amoler.js';
import { tocaTostar } from './tostar.js';
import { hojaTolva, ultimasVeces, avisarReparto } from './serie.js';
import { pintaCuerpo, htmlComo, htmlVariante, activaComo, hojaEsfuerzo, nombreModo, listaMovimientos, buscadorEjercicios } from './ejercicio.js';
import { reordenable } from '../reordenar.js';
import { botonPorQue, hojaPorQue, faltaPorGrupo, htmlFalta } from '../porque.js';
import { hojaCompartir } from '../compartir.js';
import * as C from '../comida/cocina.js';
import * as P from '../pasos.js';
import { pegarPasos } from './pasos.js';
import { toque } from '../sonidos.js';
import * as S from '../sonidos.js';
import { descansoEnCurso, molienda } from '../avisos.js';
import { hojaApuntar } from './libre.js';

let diaMaloActivo = false;
let eleccion = null; // {fecha, diaId|'combinada'} si el usuario eligió «Otro día»
// G136 · Lo que eliges en «Otro día» (y el día malo) se guarda: si iOS recarga la app antes de empezar, sigue ahí.
// Se lee al abrir la app y al cambiar de día. Con una molienda ya hecha hoy no se guarda («Otra molienda» es de un rato:
// si recargas, vuelve «Hecho gofio»).
let fechaLeida = null;
let recienAnadido = null; // el ejercicio que acabas de añadir desde Hoy: al repintar, cae a su sitio
let fichaPendiente = null; // G187: tras cambiar el material en la ficha, la ficha se vuelve a abrir con el nuevo
function leerEleccion(fecha) {
  if (fechaLeida === fecha) return;
  fechaLeida = fecha;
  const e = ajuste('eleccionHoy');
  const vale = e?.fecha === fecha && (!e.diaId || e.diaId === 'combinada' || ajuste('plantilla').dias.some((d) => d.id === e.diaId));
  eleccion = vale && e.diaId ? { fecha, diaId: e.diaId } : null;
  diaMaloActivo = vale && !!e.malo;
}
const unir = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] ?? '');
const guardarEleccion = () => ponerAjuste('eleccionHoy', (eleccion || diaMaloActivo) && !sesionesHechas().some((x) => x.fecha === hoy())
  ? { fecha: hoy(), diaId: eleccion?.diaId ?? null, malo: diaMaloActivo } : null);
const nEj = (n) => `${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}`;
const nSer = (n) => `${n} ${n === 1 ? 'serie' : 'series'}`;

// La muela del lienzo, medida en una pantalla de 430 × 932 con la barra de iOS incluida (G88):
// círculo de 1600 px con el centro en (−80, −250), hoyuelo de 18 px a 765 px del centro y a 37 px del borde derecho.
const MUELA = { r: 800, cx: -80, cy: -250, hoyuelo: 765, margenDerecho: 37, lista: 474, granos: 572 };
const barra = () => window.gofioPantalla?.barra ?? (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--barra')) || 0);

export function hoyPantalla(params = {}, nav) {
  const fecha = hoy();
  leerEleccion(fecha);
  // G136 · Una molienda de otro día que se quedó abierta: se cierra sola con lo hecho, y se dice.
  const olvidada = cerrarOlvidada();
  if (olvidada) { molienda(null); descansoEnCurso(null); }
  let olvidadaDicha = false;
  let enCurso = sesionEnCurso();
  // Una molienda empezada sin ninguna serie guardada no cuenta: se deshace al volver a casa (no se pierde nada).
  const mantener = params.mantener; delete params.mantener;   // la que acaba de abrir el primer arranque
  // G117: tampoco se deshace si ya tostaste, arrimaste alguna piedra o estabas moliendo la primera (iOS pudo recargar la app).
  // G259 · Ni si saltaste las piedras, cambiaste el orden o preparaste la siguiente: al salir y volver, todo sigue como lo dejaste.
  const empezada = (x) => seriesDe(x.id).length || x.descanso || x.moliendo || x.tostado || x.tostados?.length || x.calentamientos?.length || (x.libre && x.plan.length)
    || x.arrimarSaltado?.length || x.orden?.length || x.prep;
  if (enCurso && enCurso.id !== mantener && !empezada(enCurso)) { descartarSesion(enCurso); enCurso = null; }
  const hechaHoy = sesionesHechas().filter((s) => s.fecha === fecha).at(-1);
  const mostrarHecho = !!hechaHoy && !enCurso && !eleccion && !diaMaloActivo;
  const planBruto = planDeHoy(fecha);
  // v1.1 (tablero 51) · «Hoy, descanso»: su pantalla, con «Entrenar igual» (que enseña la propuesta de siempre).
  const igual = ajuste('entrenarIgual') === fecha;
  if (planBruto.tipo === 'descanso' && !enCurso && !mostrarHecho && !eleccion && !diaMaloActivo && !igual) return hoyDescanso(planBruto, fecha, nav);
  const plan = planBruto.tipo === 'descanso' ? { ...planBruto.propuesta, razon: planBruto.razon, motivo: planBruto.motivo, descanso: true } : planBruto;
  const plantilla = ajuste('plantilla');

  // Qué sesión se enseña: la elegida a mano, o la del planificador.
  let sesion = { diaId: plan.diaId, nombre: plan.nombre, ejercicios: plan.ejercicios, tipo: plan.tipo };
  if (eleccion) {
    if (eleccion.diaId === 'combinada' && plan.tipo === 'combinada') sesion = { diaId: null, nombre: plan.nombre ?? 'A tu medida', ejercicios: plan.ejercicios, tipo: 'combinada' };
    else if (eleccion.diaId !== 'combinada') { const d = G.diaDe(plantilla, eleccion.diaId); sesion = { diaId: d.id, nombre: d.nombre, ejercicios: d.ejercicios, tipo: 'dia' }; }
  }
  // G113 · Con una molienda empezada, Hoy enseña esa molienda tal como va: con lo que hayas cambiado («Otra maña»),
  // añadido o alargado dentro de ella, y con sus granos llenos. Antes enseñaba lo que diría el plan (y, si la app se
  // recargaba, el día del plan aunque hubieras elegido otro).
  if (enCurso) sesion = { diaId: enCurso.diaId, nombre: enCurso.nombre, ejercicios: enCurso.plan, tipo: 'curso' };
  // G100 · Lo que quitas o cambias deslizando un ejercicio vale solo para hoy (y para esta sesión).
  const clave = sesion.diaId ?? 'combinada';
  const rt = retoques(fecha, clave);
  const base = enCurso ? enCurso.plan : aplicarRetoques(sesion.ejercicios, rt);
  const ejercicios = diaMaloActivo && !enCurso ? G.diaMalo(base) : base;
  const hechasHueco = ejercicios.map((_, i) => (enCurso ? seriesDelHueco(enCurso, i).length : 0));
  const editable = !enCurso && !mostrarHecho;
  const vuelta = vueltaHoy();
  const presc = ejercicios.map((e) => prescripcion(e, vuelta));
  if (enCurso) presc.forEach((p, i) => { p.series = ejercicios[i].series; }); // el plan de la molienda ya trae sus series
  const totalSeries = presc.reduce((s, p) => s + p.series, 0);
  const hechasTotal = hechasHueco.reduce((a, b) => a + b, 0);
  // R15.7: ≈ 3 minutos por serie con su descanso; G187: a una mano, 4 (los dos lados).
  const quedanHoy = ejercicios.map((e, i) => ({ ej: e.ej, series: Math.max(0, presc[i].series - hechasHueco[i]) }));
  const minutos = Math.round(G.minutosDe(quedanHoy, undefined, ritmo()) / 5) * 5;   // G268: a tu ritmo

  // La semana en granos (G145): lleno = entrenado; el de hoy, subrayado; los que faltan, más apagados.
  const lunes = G.lunesDe(fecha);
  const fechasHechas = new Set(sesionesHechas().map((s) => s.fecha));
  const tri = G.LETRA_DIA.map((l, i) => {
    const f = G.sumarDias(lunes, i);
    return `<span class="${f === fecha ? 'es-hoy' : f > fecha ? 'luego' : ''}">${grano(fechasHechas.has(f))}<i>${l}</i></span>`;
  }).join('');
  const entrenados = G.LETRA_DIA.filter((_, i) => fechasHechas.has(G.sumarDias(lunes, i))).length;
  const dNum = Number(fecha.slice(8));

  // El porqué, con voz de casa (concepto, sección 2). Una interjección como mucho.
  let porque = '';
  let etiqueta = 'La molienda de hoy';
  if (enCurso) { porque = `<b>Molienda a medias.</b>Llevas ${hechasTotal} de ${totalSeries} granos. Sigue donde lo dejaste.`; etiqueta = 'La molienda de ahora'; }
  else if (diaMaloActivo) { porque = 'Día malo: un fisco de lo importante. Cuenta igual.'; etiqueta += ', día malo'; }
  else if (topeActivo() && vuelta.tipo !== 'larga') { porque = '<b>Semana a tope.</b>La última serie de cada ejercicio, al fallo. Si algo molesta, para.'; etiqueta += ', a tope'; }
  else if (descargaActiva() && vuelta.tipo !== 'larga') { porque = '<b>Semana de descarga.</b>La mitad de series, un 10 % menos y más margen.'; etiqueta += ', descarga'; }
  else if (vuelta.tipo === 'larga' && vuelta.inicio) { porque = `<b>${sesionesHechas().length ? 'Tu primera semana.' : 'Tu primera molienda.'}</b>Empiezas suave: dos tercios de las series y guardándote repes.`; etiqueta += ', primera semana'; }
  else if (vuelta.tipo === 'larga') { porque = `<b>${vuelta.desde ? 'Semana de vuelta.' : '¡Ños, cuánto tiempo!'}</b>Hoy, suave: un 10 % menos y con margen.`; etiqueta += ', vuelta'; }
  else if (vuelta.tipo === 'media') { porque = '<b>¡Ños, cuánto tiempo!</b>Hoy, tu peso de siempre y algo más de margen.'; etiqueta += ', vuelta'; }
  else if (vuelta.tipo === 'primera') porque = '<b>Primera molienda.</b>Lo que no sepas, lo apuntas en la primera serie.';
  else if (eleccion) porque = esc(sesion.diaId === plan.diaId ? 'Lo eliges tú. Y Gofio también.' : `Lo eliges tú. Gofio decía ${plan.nombre.toLowerCase()}.`);
  else porque = esc(porQue(plan));
  // G219 · Si Gofio cambió algo para variar (lo hiciste hace nada), se dice.
  const variados = !enCurso && !mostrarHecho ? ejercicios.filter((e) => e.variando) : [];
  // G258 · Lo que cambia para variar va en su propio bloque de la hoja «Por qué», una fila por ejercicio (antes era un párrafo).
  const may = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const varia = variados.length && !diaMaloActivo ? `<ul class="pq-lista pq-varia">${variados.map((e) => { const p = G.enVezDePartes(G.ejercicio(e.ej), G.ejercicio(e.variando.de)); return `<li><b>${esc(may(p.hoy))}</b><small>en vez de ${esc(p.antes)}</small></li>`; }).join('')}</ul>` : '';
  // G269 · Lo que te quedó estos días y entra hoy: su propio bloque en «Por qué», una fila por ejercicio.
  const deQuedo = !enCurso && !mostrarHecho && !diaMaloActivo ? [...ejercicios.filter((e) => e.quedo), ...(sesion.diaId === plan.diaId ? (plan.quedo ?? []).filter((q) => !ejercicios.some((e) => e.ej === q.ej)).map((q) => ({ ...q, quedo: { fecha: q.fecha } })) : [])] : [];
  const cuandoF = (f) => (G.diasEntre(f, fecha) === 1 ? 'ayer' : `el ${G.NOMBRE_DIA[G.diaSemana(f)]}`);
  const quedoHtml = deQuedo.length ? `<ul class="pq-lista pq-varia">${deQuedo.map((e) => `<li><b>${esc(nombreCorto(G.ejercicio(e.ej)))}</b><small>${esc(cuandoF(e.quedo.fecha))} · ${e.series} series</small></li>`).join('')}</ul>` : '';
  // v1.2 (G225) · En la pantalla, solo lo que es: el estado (si hay uno especial) en una línea corta. El porqué entero,
  // con la variedad y lo que te falta, va a la hoja de «Por qué».
  const porqueLargo = porque.replace(/<b>(.*?)<\/b>/g, '$1 ').replace(/\s+/g, ' ').trim();
  const corto = (porque.match(/^<b>(.*?)<\/b>/) ?? [])[1] ?? (diaMaloActivo ? 'Día malo.' : eleccion ? 'Lo eliges tú.' : '');
  const titulo = mostrarHecho ? hechaHoy.nombre : sesion.nombre;
  const bajo = mostrarHecho && window.innerHeight < 720;

  // G124 · Con una molienda empezada, en su orden (lo que arrastraste en «La molienda de hoy») y sin lo quitado por hoy.
  const orden = enCurso ? ordenDe(enCurso).filter((k) => huecoVivo(enCurso, k)) : ejercicios.map((_, i) => i);
  // G145 · Lo primero que ves es por dónde empiezas (o por dónde sigues): va en la tarjeta. Lo demás, en la lista.
  const i0 = (() => {
    if (!orden.length || mostrarHecho) return -1;
    if (enCurso) { const k = siguienteHueco(enCurso, enCurso.actual ?? 0); if (orden.includes(k)) return k; }
    return orden[0];
  })();
  const resto = orden.filter((i) => i !== i0);
  const filas = resto.map((i) => {
    const e = ejercicios[i];
    const p = presc[i]; const ej = G.ejercicio(e.ej);
    const rep = e.repMin === e.repMax ? e.repMin : `${e.repMin}-${e.repMax}`;
    return `<li data-i="${i}" role="button" tabindex="0" aria-label="${esc(ej.nombre)}: ${p.series} series de ${rep}. Ver ficha">${editable ? FONDOS : ''}<div class="fila-mueve"><span class="nombre con-mat">${ejConMaterial(ej)}</span>
      <span class="der">${granos(Math.min(hechasHueco[i], p.series), p.series, -1, { clase: 'millo' })}<span class="rango">${rep}</span><b class="carga cifra num${p.peso == null ? ' vacia' : ''}">${p.accion === 'subir' && !p.descarga && p.vuelta !== 'larga' ? `<i class="sube-peso" title="Hoy sube">${icono('sube')}</i>` : ''}${p.peso == null ? '—' : kg(p.peso)}</b></span></div></li>`;
  }).join('');

  let cabezaTexto, cuerpo, idea = null;
  if (mostrarHecho) {
    // G145 · La molienda hecha: una tarjeta con los granos, el tiempo y la marca, el sello estampado encima y, debajo,
    // lo que moliste. (Antes, G110: un papel con dientes de sierra.)
    const r = resumen(hechaHoy);
    let manana = '';
    try { const m = G.sumarDias(fecha, 1); const pm = planDeHoy(m, Date.parse(m + 'T18:00:00')); manana = pm.tipo === 'descanso' ? 'descanso' : pm.nombre; } catch { /* sin plan */ }
    cabezaTexto = `<p class="hoy-hecho-1">Hecho gofio. Ahora, a descansar.</p>${manana === 'descanso' ? '<p class="hoy-meta">Mañana toca descansar.</p>' : manana ? `<p class="hoy-meta">Mañana, si vienes: ${esc(manana)}.</p>` : ''}`;
    const { tarjeta, lineas } = moliendaHecha(hechaHoy, r, dNum, fecha);
    cuerpo = `${tarjeta}
      <div class="hecho-compartir"><button class="boton-compartir" type="button" data-compartir-m data-son="0">${icono('compartir')}Compartir</button></div>
      <div class="fila-titulo"><h2>Lo que moliste</h2></div>
      <ul class="lista-hoy lista-hecha">${lineas}</ul>
      <div class="relleno"></div>
      <div class="hoy-pie-hecho"><button class="enlace" type="button" data-resumen>Ver la molienda</button><button class="enlace tenue" type="button" data-otro>Otra molienda</button></div>`;
  } else {
    const quedan = totalSeries - hechasTotal;
    cabezaTexto = `${corto ? `<p class="hoy-por-que">${esc(corto)}</p>` : ''}<div class="hoy-meta-fila"><p class="hoy-meta">${nEj(ejercicios.length)} · ${enCurso ? (quedan === 1 ? 'queda 1 serie' : `quedan ${quedan} series`) : nSer(totalSeries)} · ${minutos} min</p>${botonPorQue()}</div>`;
    let primero = '';
    if (i0 >= 0) {
      const e = ejercicios[i0], p = presc[i0], ej = G.ejercicio(e.ej);
      const hechas = Math.min(hechasHueco[i0], p.series);
      const rep = e.repMin === e.repMax ? `de ${e.repMin}` : `de ${e.repMin} a ${e.repMax}`;
      const rr = p.rir;
      // G178 · «Cómo aprietas»: si la primera o la última va al fallo, se dice aquí (nunca en descarga, vuelta ni día malo).
      const suave = descargaActiva() || vuelta.tipo === 'media' || vuelta.tipo === 'larga' || diaMaloActivo || !!e.diaMalo;
      const modo = suave ? 'margen' : modoEsfuerzo(e.ej);
      const dejaRir = !rr ? '' : rr.min === rr.max ? ` Deja ${rr.min}.` : rr.max - rr.min === 1 ? ` Deja ${rr.min} o ${rr.max}.` : ` Deja de ${rr.min} a ${rr.max}.`;
      const deja = modo === 'tope' ? (G.alFalloPorModo('tope', hechas, p.series) ? ' La primera, al fallo.' : dejaRir) : modo === 'ultima' ? (p.series - hechas <= 1 ? ' Al fallo.' : ' La última, al fallo.') : dejaRir;
      const sube = p.accion === 'subir' && !p.descarga && p.vuelta !== 'larga' ? ' Hoy sube.' : '';
      const frase = `${enCurso && hechas ? `Serie ${Math.min(hechas + 1, p.series)} de ${p.series}, ${rep}.` : `${nSer(p.series)} ${rep}.`}${deja}${p.peso == null ? ' El peso, en la primera.' : sube}`;
      // G200 · La reserva se explica en la tarjeta hasta que acabas tu primera molienda (ayudas de primera vez, G116).
      const nr = !rr ? '' : rr.min === rr.max ? `${rr.min}` : rr.max - rr.min === 1 ? `${rr.min} o ${rr.max}` : `de ${rr.min} a ${rr.max}`;
      const ayudaReserva = !enCurso && dejaRir && deja === dejaRir && !sesionesHechas().length
        ? `<p class="rd-primero-ayuda"><b>Deja ${nr}:</b> para cuando te queden ${nr} repes que aún podrías hacer. No hace falta llegar al fallo.</p>` : '';
      const unidad = unidadPeso(ej);
      primero = `<div class="rd-tarjeta rd-primero" data-primero role="button" tabindex="0" aria-label="${enCurso ? 'Sigues por' : 'Empiezas por'} ${esc(ej.nombre)}: ${esc(frase)} Ver ficha">
        <span class="rd-sobre">${enCurso ? 'Sigues por' : 'Empiezas por'}</span>
        <div class="rd-primero-fila">
          <div class="rd-primero-nom"><b class="titular">${esc(nombreCorto(ej))}</b><span class="rd-mat">${iconoMaterial(ej)}${esc(materialDe(ej))}</span></div>
          ${p.peso == null ? '' : `<div class="rd-primero-kg"><b class="cifra num">${kg(p.peso)}</b><span>${unidad}</span></div>`}
        </div>
        <div class="rd-primero-pie">${granos(hechas, p.series, -1, { clase: 'millo' })}<span>${esc(frase)}</span></div>
        ${ayudaReserva}
      </div>`;
    }
    // v1.1 (tablero 52) · Una idea de Gofio, como tarjeta sobre la molienda: la semana a tope o cambiar un ejercicio.
    idea = enCurso || diaMaloActivo || mostrarHecho ? null : (() => { const t = ideaTopeHoy(); if (t) return { tipo: 'tope', ...t }; const c = ideaCambioHoy(ejercicios.map((e) => e.ej)); return c ? { tipo: 'cambio', ...c } : null; })();
    const tarjetaIdea = !idea ? '' : idea.tipo === 'tope'
      ? `<div class="rd-tarjeta idea-gofio" data-idea><span class="rd-sobre">Una idea de Gofio</span><b class="titular idea-tit">¿Una semana a tope?</b><p>${idea.desde === fecha ? 'Desde hoy' : 'Desde el lunes'}, la última serie de cada ejercicio, <b>al fallo</b>. La siguiente semana, suave, para recuperar.</p><p class="idea-nota">No da más músculo que dejar 1 o 2: es para variar y medirte. Si algo molesta, para.</p><div class="idea-botones"><button class="boton plano" type="button" data-idea-no>Ahora no</button><button class="boton millo" type="button" data-idea-si>${idea.desde === fecha ? 'Desde hoy' : 'Desde el lunes'}</button></div></div>`
      : (() => { const v = G.ejercicio(idea.viejo), nu = G.ejercicio(idea.nuevo);
        return `<div class="rd-tarjeta idea-gofio" data-idea><span class="rd-sobre">Una idea de Gofio</span><p>Llevas ${idea.semanas} semanas haciendo ${esc(nombreCorto(v).toLowerCase())}. ¿Pruebas con <b>${esc(nombreCorto(nu).toLowerCase())}</b>? ${idea.distinto ? 'Trabaja el mismo músculo.' : 'Es el mismo movimiento, con otro material.'}</p><div class="idea-botones"><button class="boton plano" type="button" data-idea-no>Ahora no</button><button class="boton millo" type="button" data-idea-si>Cambiar</button></div></div>`; })();
    // G269 · Lo que te quedó estos días: Gofio te lo propone, con lo que alarga tu día; tu día no cambia solo.
    const quedoHoy = !enCurso && !diaMaloActivo && !mostrarHecho && !rt.quedoNo && sesion.diaId && sesion.diaId === plan.diaId
      ? (plan.quedo ?? []).filter((q) => !ejercicios.some((e) => e.ej === q.ej) && !rt.quitados.includes(q.ej)) : [];
    const conQuedo = Math.round(G.minutosDe([...quedanHoy, ...quedoHoy], undefined, ritmo()) / 5) * 5;
    const uno = quedoHoy.length === 1;
    const tarjetaQuedo = !quedoHoy.length ? '' : `<div class="rd-tarjeta idea-gofio quedo-gofio" data-quedo><span class="rd-sobre">Te quedó estos días</span><b class="titular idea-tit">¿${uno ? 'Lo sumas' : 'Los sumas'} a hoy?</b>
      <ul class="quedo-lista">${quedoHoy.map((q) => { const d = G.diasEntre(q.fecha, fecha);
        return `<li>${ejConMaterial(G.ejercicio(q.ej), `${q.series} series · ${d === 1 ? 'ayer' : `el ${G.NOMBRE_DIA[G.diaSemana(q.fecha)]}`}`)}</li>`; }).join('')}</ul>
      <p class="idea-nota">${uno ? 'Está fresco y aún le falta' : 'Están frescos y aún les falta'}. Hoy dura unos ${minutos} min; con ${uno ? 'él' : 'ellos'}, unos ${conQuedo}.</p>
      <div class="idea-botones"><button class="boton plano" type="button" data-quedo-no>Hoy no</button><button class="boton millo" type="button" data-quedo-si>${uno ? 'Sumarlo' : 'Sumarlos'}</button></div></div>`;
    cuerpo = `${tarjetaIdea}${tarjetaQuedo}${primero}
      <div class="fila-titulo"><h2>${resto.length ? (enCurso ? 'Lo demás' : 'Después') : ''}</h2>${enCurso ? '' : '<button class="enlace" data-otro type="button">Otro día</button>'}</div>
      ${resto.length ? `<ul class="lista-hoy">${filas}</ul>` : ''}
      <button class="hoy-anadir" type="button" data-anadir data-son="0">${icono('mas')}Añadir ejercicio</button>
      <div class="relleno"></div>
      <div class="hoy-pie"><button class="boton" type="button" data-empezar data-son="none">${enCurso ? 'Seguir la molienda' : 'A moler'}</button></div>`;
  }

  const { html: chips, conectar: conectarChips } = chipsDeHoy(fecha, nav);
  const nombreDia = G.NOMBRE_DIA[G.diaSemana(fecha)];
  const nodo = el(`<section class="hoy rd-hoy" aria-labelledby="titulo-hoy">
    <div class="rd-grano-caja" aria-hidden="true"><div class="rd-grano"><svg viewBox="-80 -92 160 184" preserveAspectRatio="none"><path transform="rotate(-14)" d="M0 -82C55 -82 72 -22 64 22C56 64 29 82 0 82C-29 82 -56 64 -64 22C-72 -22 -55 -82 0 -82Z"/></svg></div></div>
    <header class="hoy-cabeza">
      <div class="hoy-arriba">
        <b class="rd-fecha">${nombreDia[0].toUpperCase() + nombreDia.slice(1)} ${dNum}</b>
        <div class="rd-semana" role="img" aria-label="Esta semana: ${entrenados} ${entrenados === 1 ? 'día entrenado' : 'días entrenados'}">${tri}</div>
      </div>
      <h1 class="titulo-gigante hoy-titulo" id="titulo-hoy">${bajo ? esc(titulo) : esc(titulo).replace(' + ', '<br>+ ')}</h1>
      ${cabezaTexto}
      ${chips}
    </header>
    <div class="hoy-cuerpo">${cuerpo}</div>
  </section>`);

  conectarChips(nodo);
  // v1.2 (G225) · «Por qué»: el porqué entero y lo que te falta en estos 7 días, en granos.
  nodo.querySelector('[data-porque]')?.addEventListener('click', () => {
    const cuandoTs = (ts) => { const f = G.hoyLocal(new Date(ts)); const d = G.diasEntre(fecha, f); return d <= 1 ? 'mañana' : d === 2 ? 'pasado' : G.NOMBRE_DIA[G.diaSemana(f)].slice(0, 3); };
    const falta = htmlFalta(faltaPorGrupo(plan), cuandoTs);
    hojaPorQue({ sobre: 'Por qué hoy', titulo: `${titulo}.`, texto: porqueLargo, bloques: [quedoHtml && { titulo: 'Lo que te quedó', html: quedoHtml }, varia && { titulo: 'Para variar', html: varia }, falta && { titulo: 'Lo que te falta en estos 7 días', html: falta }].filter(Boolean), capitulo: 'hoy', nav });
  });

  // Quitar (a la izquierda) y cambiar (a la derecha), solo para hoy.
  const idBase = (e) => e.original ?? e.ej;
  const quitar = async (i) => {
    if (base.length <= 1) { avisar('Deja al menos uno.'); return false; }
    const id = idBase(ejercicios[i]);
    // Lo que añadiste tú hoy se quita de lo añadido (no se apunta como «quitado de la rutina»).
    const eraExtra = rt.extras.includes(id);
    await ponerRetoques(fecha, clave, eraExtra ? { ...rt, extras: rt.extras.filter((x) => x !== id) } : { ...rt, quitados: [...rt.quitados, id] });
    toque('aire'); vibrar(); nav.refrescar();
    avisar(`${G.ejercicio(ejercicios[i].ej).nombre}: fuera por hoy`, { texto: 'Deshacer', hacer: async () => {
      const ahora = retoques(fecha, clave);
      await ponerRetoques(fecha, clave, eraExtra ? { ...ahora, extras: [...ahora.extras.filter((x) => x !== id), id] } : { ...ahora, quitados: ahora.quitados.filter((x) => x !== id) }); nav.refrescar();
    } });
    return true;
  };
  const cambiarA = async (i, nuevo) => {
    const id = idBase(ejercicios[i]); const cambios = { ...rt.cambios };
    // G188 · Si Gofio lo había cambiado para cuidar una zona y eliges el de tu rutina, se queda (cambios[id] = id): se respeta.
    if (nuevo === id && !ejercicios[i].cuidando && !ejercicios[i].variando) delete cambios[id]; else cambios[id] = nuevo;
    // G266 · Lo mismo que en la molienda: si el nuevo repite el movimiento de otro de hoy, ese pasa a uno del que se fue.
    const r = nuevo !== ejercicios[i].ej ? G.reequilibrar(ejercicios.map((e, k) => ({ ej: k === i ? nuevo : e.ej, original: e.original })), i, ejercicios[i].ej, { conHistoria: ultimasVeces() }) : null;
    if (r) cambios[idBase(ejercicios[r.j])] = r.a;
    await ponerRetoques(fecha, clave, { ...rt, cambios }); vibrar(); nav.refrescar();
    if (r) avisarReparto(r, nuevo, async () => { const c = { ...cambios }; delete c[idBase(ejercicios[r.j])]; await ponerRetoques(fecha, clave, { ...rt, cambios: c }); nav.refrescar(); });
  };
  const acciones = (i) => (editable ? { quitar: () => quitar(i), cambiar: () => cambiar(i), cambiarA: (id) => cambiarA(i, id), reabrir: () => { fichaPendiente = i; } } : null);
  const abrirFicha = (i, opciones = {}) => fichaEjercicio(ejercicios[i], presc[i], acciones(i), nav, opciones);
  if (fichaPendiente != null) { const k = fichaPendiente; fichaPendiente = null; if (ejercicios[k]) setTimeout(() => abrirFicha(k, { cambio: true }), 60); }
  const cambiar = (i) => cambiarHoy(ejercicios[i], ejercicios.map((e) => e.ej), (nuevo) => cambiarA(i, nuevo));
  nodo.querySelectorAll('.lista-hoy li').forEach((li) => {
    const i = Number(li.dataset.i);
    const abrir = () => { if (li.dataset.arrastre) return; abrirFicha(i); };
    if (editable) deslizable(li, { quitar: () => quitar(i), cambiar: () => cambiar(i) });
    li.addEventListener('click', abrir);
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } });
  });
  const tarjeta1 = nodo.querySelector('[data-primero]');
  if (tarjeta1) {
    const abrir1 = () => abrirFicha(i0);
    tarjeta1.addEventListener('click', abrir1);
    tarjeta1.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir1(); } });
  }
  // G125 · Mantener pulsado un ejercicio y arrastrarlo: cambia el orden de hoy (antes de empezar o con la molienda a medias).
  // G145 · El primero vive en la tarjeta: al guardar el orden va delante. Para empezar por otro, se arrastra hasta la tarjeta.
  const ulHoy = nodo.querySelector('.lista-hoy');
  if (ulHoy && (editable || enCurso)) reordenable(ulHoy, {
    encima: tarjeta1 && !enCurso ? { nodo: tarjeta1, alSoltar: async (li) => {
      const k = Number(li.dataset.i);
      const idx = [k, i0, ...resto.filter((i) => i !== k)];
      await ponerRetoques(fecha, clave, { ...retoques(fecha, clave), orden: idx.map((i) => idBase(ejercicios[i])) });
      nav.refrescar();
    } } : null,
    alSoltar: async (nueva) => {
      const idx = [...(i0 >= 0 ? [i0] : []), ...nueva.map((li) => Number(li.dataset.i))];
      if (enCurso) { enCurso.orden = [...idx, ...ordenDe(enCurso).filter((k) => !idx.includes(k))]; await guardarSesion(enCurso); return; }
      await ponerRetoques(fecha, clave, { ...retoques(fecha, clave), orden: idx.map((i) => idBase(ejercicios[i])) });
    },
  });
  // G166 · Añadir un ejercicio desde Hoy: antes de empezar se guarda con lo de hoy; con la molienda a medias, va a ella.
  nodo.querySelector('[data-anadir]')?.addEventListener('click', () => hojaTolva({ plan: ejercicios, alElegir: async (nuevo) => {
    if (enCurso) { enCurso.plan.push(nuevo); await guardarSesion(enCurso); }
    else {
      // G187 · Las series y las repes que elegiste en la tolva se guardan con el añadido.
      const ahora = retoques(fecha, clave);
      await ponerRetoques(fecha, clave, { ...ahora, extras: [...ahora.extras.filter((x) => x !== nuevo.ej), nuevo.ej], extrasCfg: { ...(ahora.extrasCfg ?? {}), [nuevo.ej]: { series: nuevo.series, repMin: nuevo.repMin, repMax: nuevo.repMax } }, quitados: ahora.quitados.filter((x) => x !== nuevo.ej) });
    }
    recienAnadido = nuevo.ej;
    nav.refrescar();
    avisar(`${G.ejercicio(nuevo.ej).nombre}, a la tolva.`);
  } }));
  nodo.querySelector('[data-resumen]')?.addEventListener('click', () => nav.ir('hecho', { sesionId: hechaHoy.id, soloVer: true }));
  nodo.querySelector('[data-compartir-m]')?.addEventListener('click', () => hojaCompartir(hechaHoy));
  nodo.querySelectorAll('[data-otro]').forEach((b) => b.addEventListener('click', () => otroDia(plan, nav)));
  // v1.1 (tablero 52) · La idea: «Cambiar» (o «Desde el lunes») la acepta; «Ahora no» la aparta hasta dentro de unas semanas.
  nodo.querySelector('[data-idea-si]')?.addEventListener('click', async () => {
    vibrar(); S.suena('guardar');
    if (idea.tipo === 'tope') { await aceptarTope(idea); avisar(idea.desde === fecha ? 'Semana a tope, desde hoy. La siguiente, suave.' : 'Semana a tope desde el lunes. La siguiente, suave.'); }
    else { await aceptarCambio(idea); avisar(`${nombreCorto(G.ejercicio(idea.nuevo))}, en tu rutina.`); }
    nav.refrescar();
  });
  // G269 · «Añadir a hoy»: lo que te quedó entra al final, con sus series y su rango, como lo que añades desde la tolva.
  nodo.querySelector('[data-quedo-si]')?.addEventListener('click', async () => {
    vibrar(); S.suena('guardar');
    const ahora = retoques(fecha, clave), qs = (plan.quedo ?? []).filter((q) => !ejercicios.some((e) => e.ej === q.ej));
    await ponerRetoques(fecha, clave, { ...ahora, extras: [...ahora.extras.filter((x) => !qs.some((q) => q.ej === x)), ...qs.map((q) => q.ej)],
      extrasCfg: { ...(ahora.extrasCfg ?? {}), ...Object.fromEntries(qs.map((q) => [q.ej, { series: q.series, repMin: q.repMin, repMax: q.repMax, quedo: { fecha: q.fecha } }])) } });
    avisar(qs.length === 1 ? 'Añadido a hoy.' : 'Añadidos a hoy.', { texto: 'Deshacer', hacer: async () => { await ponerRetoques(fecha, clave, ahora); nav.refrescar(); } });
    nav.refrescar();
  });
  nodo.querySelector('[data-quedo-no]')?.addEventListener('click', async () => {
    vibrar(); await ponerRetoques(fecha, clave, { ...retoques(fecha, clave), quedoNo: true });
    const t = nodo.querySelector('[data-quedo]');
    if (t && !reduceMovimiento()) await t.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px) scale(.98)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished;
    nav.refrescar();
  });
  nodo.querySelector('[data-idea-no]')?.addEventListener('click', async () => {
    vibrar(); if (idea.tipo === 'tope') await apartarTope(); else await apartarCambio();
    const t = nodo.querySelector('[data-idea]');
    if (t && !reduceMovimiento()) await t.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px) scale(.98)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished;
    nav.refrescar();
  });
  nodo.querySelector('[data-empezar]')?.addEventListener('click', async (e) => {
    const boton = e.currentTarget; if (boton.dataset.va) return; boton.dataset.va = '1';
    vibrar();
    let s = enCurso;
    if (enCurso?.libre) { nav.ir('libre', { sesionId: enCurso.id }); return; }   // tablero 51
    const enOrden = [...(i0 >= 0 ? [ejercicios[i0]] : []), ...(ulHoy ? [...ulHoy.querySelectorAll('li[data-i]')].map((li) => ejercicios[Number(li.dataset.i)]) : resto.map((i) => ejercicios[i]))];
    if (!s && !enOrden.length) { delete boton.dataset.va; return; }   // sin ejercicios no hay molienda (G136)
    if (!s) s = await empezarSesion({ diaId: sesion.diaId, nombre: sesion.nombre + (diaMaloActivo ? ' (día malo)' : ''), ejercicios: enOrden, modo: diaMaloActivo ? 'dia-malo' : sesion.tipo === 'combinada' ? 'combinada' : 'normal' });
    diaMaloActivo = false; eleccion = null; guardarEleccion();
    const i = Math.max(0, siguienteHueco(s, s.actual ?? 0));
    const total = s.plan.reduce((a, x) => a + x.series, 0);
    const hechas = seriesDe(s.id).length;
    // R30 · Tostar (G117): antes de la primera serie, si está encendido y no lo has hecho ni saltado en esta molienda.
    const destino = tocaTostar(s) ? ['tostar', { sesionId: s.id }] : ['serie', { sesionId: s.id, i }];
    if (enCurso) { nav.ir(...destino); return; }
    // «A moler» (G84, G89): la muela de Hoy rueda y crece, cae la pequeña, se abre el ojo y entra Tostar o la primera serie.
    await aMoler({
      muela: nodo.querySelector('.rd-grano'), crece: 'rotate(8deg) scale(3.4)', apartar: [...nodo.querySelectorAll('.hoy-cabeza, .hoy-cuerpo'), document.getElementById('pestanas')],
      total, hechas, alCambiar: () => nav.ir(destino[0], destino[1], { sinAnimacion: true }),
    });
  });

  return {
    nodo, pestana: 'hoy', cinta: false, clara: true,
    alEntrar({ refresco } = {}) {
      // G166 · Lo recién añadido se enseña (la lista baja hasta él) y cae a su sitio.
      if (recienAnadido) {
        const k = ejercicios.findIndex((e) => e.ej === recienAnadido); recienAnadido = null;
        const li = nodo.querySelector(`.lista-hoy li[data-i="${k}"]`) ?? (k === i0 ? nodo.querySelector('[data-primero]') : null);
        if (li) requestAnimationFrame(() => {
          li.scrollIntoView({ block: 'center', behavior: reduceMovimiento() ? 'auto' : 'smooth' });
          if (!reduceMovimiento()) li.animate([{ opacity: 0, transform: 'translateY(-16px) scale(.97)' }, { opacity: 1, transform: 'translateY(2px)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 120, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        });
      }
      // G136 · La molienda que se quedó abierta otro día: se dice una vez, cuando ya se ve Hoy.
      if (olvidada && !olvidadaDicha) {
        olvidadaDicha = true;
        const dias = G.diasEntre(olvidada.fecha, fecha);
        const cuando = dias === 1 ? 'de ayer' : `del ${G.NOMBRE_DIA[G.diaSemana(olvidada.fecha)]}`;
        cuandoRevelada(() => setTimeout(() => avisar(`La molienda ${cuando} quedó abierta: cerrada con lo hecho.`, { texto: 'Ver', hacer: () => nav.ir('hecho', { sesionId: olvidada.id, soloVer: true }) }), 1400));
      }
      requestAnimationFrame(() => {
        // En un iPhone bajo, con la molienda hecha, el título va en una línea para que la cuenta y su sello se vean enteros.
        // G153 · En pantallas bajas (menos de 700 px de alto), el titular baja un escalón: de 92 a 64.
        const chica = window.innerHeight < 700;
        ajustarTitulo(nodo.querySelector('.hoy-titulo'), bajo || chica ? { max: 64, min: 36, lineas: bajo ? 1 : 2, alto: 0.9 } : { max: 92, min: 56, lineas: 2, alto: 0.9 });
        colocarGrano(nodo);
      });
      if (refresco) { escalonar(nodo.querySelectorAll('.lista-hoy li'), { desde: 0, retraso: 35 }); return; }
      if (mostrarHecho) { entraLaCuenta(nodo, hechaHoy); return; }
      const lo = nodo.querySelectorAll('.rd-primero, .fila-titulo, .lista-hoy li, .hoy-pie > *');
      if (reduceMovimiento()) return;
      // G99 · Primero se mueve lo de arriba y, cuando se asienta, entra lo de abajo.
      // Lo de abajo se esconde ya para que no asome mientras gira; todo espera a que se vaya la cortinilla.
      const ocultos = [...lo].map((n) => n.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1e6 }));
      cuandoRevelada(() => requestAnimationFrame(() => {
        // G145 · El grano grande baja y se posa; cuando se asienta, entran la tarjeta y la lista.
        const POSA = 620;
        nodo.querySelector('.rd-grano').animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: POSA, easing: 'cubic-bezier(.22,1,.36,1)' });
        ocultos.forEach((a) => a.cancel());
        // La semana: los siete granos caen uno a uno. El titular sube. La cifra de la tarjeta da un bote al posarse.
        nodo.querySelectorAll('.rd-semana span').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(-12px) scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 140 + k * 40, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
        nodo.querySelectorAll('.hoy-titulo, .hoy-por-que, .hoy-meta-fila, .c-hoy-chip').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 80 + k * 55, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
        escalonar(lo, { desde: POSA - 300, retraso: 45 });
        nodo.querySelector('.rd-primero-kg .cifra')?.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.08)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 520, delay: POSA - 120, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        nodo.querySelectorAll('.rd-primero-pie .grano').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(-10px) rotate(-30deg)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: POSA + k * 60, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
      }));
    },
  };
}

// ── G110 · La cuenta de la molienda y su sello ─────────────────────────────────────
/** Los miles, con punto también en los de cuatro cifras («2.866»): `toLocaleString('es-ES')` no lo pone hasta 10.000. */
const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
/** El sello de tinta: almagre, borde irregular y algún hueco, la fecha dentro y «HECHO GOFIO · FUERZA DE MOLINO» alrededor. */
function selloTinta(dia, mes) {
  return `<svg class="sello-tinta" viewBox="-100 -100 200 200" role="img" aria-label="Sello: hecho gofio, ${dia} ${mes.toLowerCase()}">
    <defs>
      <filter id="sello-tinta" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="r"/><feDisplacementMap in="SourceGraphic" in2="r" scale="3.2"/></filter>
      <mask id="sello-huecos"><rect x="-100" y="-100" width="200" height="200" fill="#fff"/><g fill="#000" opacity=".55"><circle cx="-52" cy="38" r="2.2"/><circle cx="46" cy="-58" r="1.6"/><circle cx="62" cy="40" r="2.6"/><circle cx="-20" cy="-70" r="1.4"/><circle cx="12" cy="66" r="1.8"/><circle cx="-70" cy="-14" r="1.2"/></g></mask>
      <path id="sello-aro" d="M0 -70a70 70 0 1 1 0 140a70 70 0 1 1 0 -140"/>
    </defs>
    <g filter="url(#sello-tinta)" mask="url(#sello-huecos)">
      <circle r="94" fill="#B8422E"/><circle r="86" fill="none" stroke="#F1E6D2" stroke-width="3"/><circle r="52" fill="none" stroke="#F1E6D2" stroke-width="3"/>
      <text class="sello-aro-txt" fill="#F1E6D2"><textPath href="#sello-aro">HECHO GOFIO · FUERZA DE MOLINO ·</textPath></text>
      <text class="sello-dia" y="12" text-anchor="middle" fill="#F1E6D2">${dia}</text>
      <text class="sello-mes" y="34" text-anchor="middle" fill="#F1E6D2">${mes}</text>
    </g>
  </svg>`;
}
/** Kilos «molidos»: la suma de peso × reps de la sesión. Un dato, no una regla (con lastre cuenta solo el lastre). */
const kilosMolidos = (ss) => Math.round(ss.reduce((a, x) => a + (x.peso ?? 0) * x.reps, 0));
/** G145 · La molienda hecha: la tarjeta (granos, tiempo, kilos y la marca, con el sello encima) y las líneas de lo molido. */
function moliendaHecha(sesion, r, dia, fecha) {
  const ss = seriesDe(sesion.id);
  const porEj = [];
  for (const x of [...ss].sort((a, b) => a.ts - b.ts)) {
    let e = porEj.find((y) => y.ej === x.ejercicioId);
    if (!e) { e = { ej: x.ejercicioId, series: [] }; porEj.push(e); }
    e.series.push(x);
  }
  const mejorDe = (e) => e.series.reduce((a, b) => (G.e1rm(b.peso, b.reps, b.rir) > G.e1rm(a.peso, a.reps, a.rir) ? b : a));
  const txt = (t) => `${t.peso ? `${kg(t.peso)} × ` : ''}${t.reps}`;
  const lineas = porEj.map((e) => {
    const ej = G.ejercicio(e.ej), top = mejorDe(e);
    const marca = r.mejor?.ej === e.ej && r.mejor.marca;
    return `<li><div class="fila-mueve"><span class="nombre con-mat">${ejConMaterial(ej)}</span>
      <span class="der"><span class="rango">${nSer(e.series.length)}</span><b class="carga cifra num">${marca ? `<i class="sube-peso" title="Marca nueva">${icono('marca')}</i>` : ''}${txt(top)}</b></span></div></li>`;
  }).join('');
  const kgs = kilosMolidos(ss);
  let mejor = kgs ? `<span data-contar-kg="${kgs}">${mil(kgs)}</span> kg molidos.` : '';
  if (r.mejor && (r.mejor.marca || r.mejor.delta > 0)) {
    const e = porEj.find((x) => x.ej === r.mejor.ej);
    const nombre = nombreCorto(G.ejercicio(r.mejor.ej)).toLowerCase();
    mejor += ` <b>${r.mejor.marca ? 'Marca nueva:' : 'Lo que más subió:'}</b> ${esc(nombre)}${e ? `, ${txt(mejorDe(e)).replace(/ /g, '\u00A0')}` : ''}.`;
  }
  if (mejor) mejor = `<p class="rd-hecha-marca">${mejor}</p>`;
  const mes = MESES[Number(fecha.slice(5, 7)) - 1];
  const tarjeta = `<div class="rd-tarjeta rd-hecha">
      <div class="rd-hecha-cifra"><b class="cifra num" data-contar="${r.series}">${r.series}</b><span><b class="titular">${r.series === 1 ? 'grano' : 'granos'}</b><small>en ${r.minutos} ${r.minutos === 1 ? 'minuto' : 'minutos'}</small></span></div>
      <div class="rd-hecha-granos" role="img" aria-label="${r.series} ${r.series === 1 ? 'serie' : 'series'}">${Array.from({ length: r.series }, () => grano(true)).join('')}</div>
      ${mejor}
      <div class="sello-sitio">${selloTinta(dia, mes)}<i class="aro-tinta" aria-hidden="true"></i></div>
    </div>`;
  return { tarjeta, lineas };
}
/** G110 · Cómo entra: la primera vez tras la molienda, el sello se estampa con su golpe; luego las líneas y los números. */
function entraLaCuenta(nodo, sesion) {
  const sitio = nodo.querySelector('.sello-sitio'), sello = sitio?.querySelector('.sello-tinta');
  const lineas = nodo.querySelectorAll('.rd-hecha > *:not(.sello-sitio), .fila-titulo, .lista-hecha li, .hoy-pie-hecho > *');
  let visto = null;
  // Una sola vez por molienda (también entre aperturas de la app).
  try { visto = localStorage.getItem('gofio-sello'); } catch { /* sin almacenamiento */ }
  if (reduceMovimiento() || visto === sesion.id || !sello) return;
  try { localStorage.setItem('gofio-sello', sesion.id); } catch { /* */ }
  // G111 · El sello no se ve hasta que se estampa (antes asomaba quieto un momento y luego caía).
  const tapaSello = sello.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1e6 });
  const ocultos = [...lineas].map((n) => n.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1e6 }));
  cuandoRevelada(() => setTimeout(() => {
    ocultos.forEach((a) => a.cancel());
    escalonar(lineas, { desde: 0, retraso: 45 });
    nodo.querySelectorAll('.rd-hecha-granos .grano').forEach((g, k) => g.animate([{ transform: 'translateY(-10px) rotate(-30deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: 120 + k * 22, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
    const n = nodo.querySelector('[data-contar]'); if (n) contar(n, Number(n.dataset.contar), 700);
    const k = nodo.querySelector('[data-contar-kg]');
    if (k) { const hasta = Number(k.dataset.contarKg), t0 = performance.now(); const paso = (t) => { const p = Math.min(1, (t - t0) / 900); k.textContent = mil(Math.round(hasta * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(paso); }; requestAnimationFrame(paso); }
    // El golpe del sello: llega grande y ladeado, baja de golpe (tambor y vibración), rebota y deja un aro de tinta.
    // Si el sello queda fuera de la pantalla (iPhone pequeño, molienda larga), se estampa cuando aparece al bajar.
    const estampar = () => {
      tapaSello.cancel();
      // G112 · Cae tal como está girado (sin girar más): baja acelerando, golpea, se aplasta un pelín y se asienta.
      sello.animate([
        { transform: 'rotate(-14deg) scale(1.7)', opacity: 0, easing: 'cubic-bezier(.55,0,1,.45)' },
        { transform: 'rotate(-14deg) scale(.94)', opacity: 1, offset: 0.5, easing: 'cubic-bezier(.22,1,.36,1)' },
        { transform: 'rotate(-14deg) scale(1.02)', offset: 0.75, easing: 'ease-out' },
        { transform: 'rotate(-14deg) scale(1)', opacity: 1 },
      ], { duration: 520, fill: 'backwards' });
      setTimeout(() => {
        S.suena('tambor'); vibrar();
        sitio.querySelector('.aro-tinta')?.animate([{ transform: 'scale(.8)', opacity: 0.45 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 520, easing: 'ease-out' });
      }, 250);
    };
    const r0 = sitio.getBoundingClientRect(), alto = nodo.getBoundingClientRect().bottom - 70;
    if (r0.top + r0.height * 0.6 < alto || !('IntersectionObserver' in window)) setTimeout(estampar, 420);
    else {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); setTimeout(estampar, 120); } }, { root: nodo, threshold: 0.8, rootMargin: '0px 0px -90px 0px' });  // sin contar lo que tapan las pestañas
      io.observe(sitio);
    }
  }, 120));
}


// ── G100 · Deslizar un ejercicio: a la izquierda se quita (almagre), a la derecha se cambia (millo). Solo para hoy. ──
const FONDOS = `<span class="fondo-accion cambiar" aria-hidden="true">${icono('cambiar')}Cambiar</span><span class="fondo-accion quitar" aria-hidden="true">Quitar${icono('menos')}</span>`;

function retoques(fecha, clave) {
  const r = ajuste('retoquesHoy');
  const x = r?.fecha === fecha ? r.por?.[clave] : null;
  return { quitados: x?.quitados ?? [], cambios: x?.cambios ?? {}, orden: x?.orden ?? [], extras: x?.extras ?? [], extrasCfg: x?.extrasCfg ?? {}, quedoNo: x?.quedoNo ?? false };
}
async function ponerRetoques(fecha, clave, valor) {
  const r = ajuste('retoquesHoy');
  const por = r?.fecha === fecha ? { ...r.por } : {};   // lo de otros días se olvida solo
  por[clave] = valor;
  await ponerAjuste('retoquesHoy', { fecha, por });
}
function aplicarRetoques(lista, rt) {
  // G166 · Lo que añades desde Hoy («A la tolva») va al final, con sus 3 series en su rango, y se puede cambiar, mover o quitar como lo demás.
  const extras = (rt.extras ?? []).filter((id) => !lista.some((e) => e.ej === id)).map((id) => ({ ...G.slotNuevo(id), ...(rt.extrasCfg?.[id] ?? {}) }));
  // G188 · Lo que cuidas: lo que carga esa zona se propone de otra forma (si eliges la de antes, se respeta: cambios[id] = id).
  const cuidar = ajuste('cuidar').partes;
  const enLista = [...lista, ...extras].map((e) => e.ej);
  const cuida = (e) => {
    if (!cuidar.length) return e;
    const zonas = G.zonasQueCarga(e.ej, cuidar); if (!zonas.length) return e;
    const alt = G.alternativaCuidando(e.ej, cuidar, { excluir: enLista });
    return alt ? { ...G.cambiarHueco(e, alt, undefined, { rangoDe: rangoEnTuRutina }), original: e.ej, cuidando: { de: e.ej, partes: zonas } } : e;
  };
  // G219 · Lo que hiciste hace 3 días o menos, con otro del mismo movimiento (si no carga lo que cuidas). Lo de tu rutina, si lo eliges.
  const variado = new Map(G.variar(lista.filter((e) => !e.variedadDe), seriesHechas(), hoy()).filter((e) => e.variando && !G.zonasQueCarga(e.ej, cuidar).length).map((e) => [e.original, e]));
  const varia = (e) => { const c = cuida(e); return c !== e ? c : variado.get(e.ej) ?? e; };
  const out = [...lista, ...extras].filter((e) => !rt.quitados.includes(e.ej))
    .map((e) => (rt.cambios[e.ej] === e.ej ? { ...e, elegido: true } : rt.cambios[e.ej] ? { ...G.cambiarHueco(e, rt.cambios[e.ej], undefined, { rangoDe: rangoEnTuRutina }), original: e.ej } : varia(e)));
  // G125 · El orden que dejaste arrastrando en Hoy (por el ejercicio de la rutina, aunque lo cambies de maña).
  if (!rt.orden?.length) return out;
  const pos = (e) => { const k = rt.orden.indexOf(e.original ?? e.ej); return k < 0 ? 1e3 + lista.findIndex((x) => x.ej === (e.original ?? e.ej)) : k; };
  return out.map((e, i) => [e, pos(e), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([e]) => e);
}

/** El gesto: sigue al dedo 1:1; pasado un tercio del ancho, «engancha» (toque y vibración) y al soltar se hace. */
export function deslizable(li, { quitar, cambiar }) {
  const mueve = li.querySelector('.fila-mueve');
  const fq = li.querySelector('.fondo-accion.quitar'), fc = li.querySelector('.fondo-accion.cambiar');
  let g = null;
  const poner = (dx) => {
    mueve.style.transform = dx ? `translateX(${dx}px)` : '';
    fq.style.opacity = dx < 0 ? '1' : '0'; fc.style.opacity = dx > 0 ? '1' : '0';
  };
  const volverA0 = (desde) => {
    if (reduceMovimiento()) { poner(0); return; }
    mueve.animate([{ transform: `translateX(${desde}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.34,1.4,.64,1)' })
      .finished.then(() => poner(0), () => poner(0));
    mueve.style.transform = '';
  };
  // En el iPhone se usan los eventos táctiles (con preventDefault en cuanto el gesto es horizontal, para que la página no
  // se lleve el dedo); con ratón, los de puntero. Mismo gesto en los dos.
  const empezar = (x, y) => { g = { x0: x, y0: y, dx: 0, modo: null, enganche: false }; };
  const mover = (x, y, e) => {
    if (!g) return;
    if (li.dataset.reordenando) { g = null; return; }   // G125: mantener pulsado y arrastrar es cambiar el orden
    const dx = x - g.x0, dy = y - g.y0;
    if (!g.modo) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      g.modo = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'h' : 'v';
      if (g.modo === 'h') { li.classList.add('arrastrando'); li.dataset.arrastre = '1'; }
    }
    if (g.modo !== 'h') return;
    if (e.cancelable) e.preventDefault();
    const umbral = li.clientWidth / 3;
    g.dx = Math.abs(dx) > umbral * 1.6 ? Math.sign(dx) * (umbral * 1.6 + (Math.abs(dx) - umbral * 1.6) * 0.35) : dx;  // tira con resistencia
    poner(g.dx);
    const enganche = Math.abs(g.dx) >= umbral;
    if (enganche !== g.enganche) {
      g.enganche = enganche; li.classList.toggle('enganchado', enganche);
      if (enganche) { vibrar(); toque('piedra'); }
    }
  };
  if ('ontouchstart' in window) {
    li.addEventListener('touchstart', (e) => { if (e.touches.length === 1) empezar(e.touches[0].clientX, e.touches[0].clientY); else g = null; }, { passive: true });
    li.addEventListener('touchmove', (e) => { if (e.touches.length === 1) mover(e.touches[0].clientX, e.touches[0].clientY, e); }, { passive: false });
    li.addEventListener('touchend', () => fin());
    li.addEventListener('touchcancel', () => { if (g?.modo === 'h') fin(); else g = null; });
  } else {
    li.addEventListener('pointerdown', (e) => { if (e.button === 0) { empezar(e.clientX, e.clientY); g.id = e.pointerId; } });
    li.addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      const antes = g.modo; mover(e.clientX, e.clientY, e);
      if (!antes && g?.modo === 'h') { try { li.setPointerCapture(e.pointerId); } catch { /* */ } }
    });
    li.addEventListener('pointerup', () => fin());
    li.addEventListener('pointercancel', () => { if (g?.modo === 'h') fin(); else g = null; });
  }
  const fin = async () => {
    if (!g) return;
    const { dx, modo, enganche } = g; g = null;
    li.classList.remove('arrastrando', 'enganchado');
    setTimeout(() => { delete li.dataset.arrastre; }, 60);   // el clic que llega al soltar no abre la ficha
    if (modo !== 'h') return;
    if (enganche && dx < 0) {
      const ancho = li.clientWidth;
      if (!reduceMovimiento()) await mueve.animate([{ transform: `translateX(${dx}px)` }, { transform: `translateX(${-ancho}px)` }], { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished;
      if (!(await quitar())) { mueve.getAnimations().forEach((a) => a.cancel()); volverA0(dx); }
    } else {
      volverA0(dx);
      if (enganche && dx > 0) cambiar();
    }
  };
}

/** «Cambiar» desde Hoy (R22, G187): una fila por movimiento; el mismo movimiento de otra forma, primero. Solo para hoy. */
function cambiarHoy(slot, yaHoy, elegir) {
  const actual = G.ejercicio(slot.ej);
  const sust = G.sustitutos(slot.original ?? slot.ej).filter((x) => x.id !== slot.ej && !yaHoy.includes(x.id));
  const mismoMov = G.hermanos(slot.ej).filter((x) => x.id !== slot.ej);
  const enMismo = new Set(mismoMov.map((x) => x.id));
  const patron = G.movimientos(sust.filter((x) => x.mismoPatron && !enMismo.has(x.id)).map((x) => G.ejercicio(x.id)));
  const musculo = G.movimientos(sust.filter((x) => !x.mismoPatron).map((x) => G.ejercicio(x.id)));
  const grupo = (titulo, attr) => `<h3 class="hoja-grupo">${titulo}</h3><ul data-${attr}></ul>`;
  const { nodo: h, cerrar } = hoja(`<h2>Cambiar</h2><p class="sub">${esc(nombreCorto(actual))}, solo por hoy. Mismas series y repes.</p>
    ${slot.original ? `<ul class="opciones"><li><button type="button" data-vuelta>${iconoMaterial(G.ejercicio(slot.original))}<span class="que"><b>El de tu rutina</b><span>${esc(nombreCorto(G.ejercicio(slot.original)))}, ${esc(G.varianteDe(G.ejercicio(slot.original)).toLowerCase())}</span></span></button></li></ul>` : ''}
    ${mismoMov.length ? grupo(`${esc(nombreCorto(actual))}, de otra forma`, 'mismo') : ''}${patron.length ? grupo('El mismo movimiento', 'patron') : ''}${musculo.length ? grupo('El mismo músculo', 'musculo') : ''}`);
  const va = (id) => { cerrar(); elegir(id); };
  buscadorEjercicios(h, h.querySelector('.sub'), { excluir: [slot.ej, ...yaHoy], alElegir: va, textoBoton: () => 'Cambiar a este' });   // G261
  if (mismoMov.length) listaMovimientos(h.querySelector('[data-mismo]'), [{ id: actual.id, nombre: nombreCorto(actual), variantes: G.hermanos(slot.ej) }], { alElegir: va, textoBoton: (v) => (v.id === slot.ej ? 'Seguir con este' : 'Cambiar a este'), preferida: slot.ej });
  if (patron.length) listaMovimientos(h.querySelector('[data-patron]'), patron, { alElegir: va, textoBoton: () => 'Cambiar a este' });
  if (musculo.length) listaMovimientos(h.querySelector('[data-musculo]'), musculo, { alElegir: va, textoBoton: () => 'Cambiar a este' });
  h.querySelector('[data-vuelta]')?.addEventListener('click', () => va(slot.original));
  escalonar(h.querySelectorAll('.mov-fila, [data-vuelta]'), { desde: 120, retraso: 30 });
}

/**
 * Ficha de un ejercicio de la lista (se abre al tocarlo). G178: el cuerpo con lo que trabaja, cómo lo haces (material, agarre,
 * manos, pies) y cómo aprietas. Con «Cambiar» y «Quitar de hoy» si aún no has empezado.
 */
function fichaEjercicio(slot, p, acciones = null, nav = null, { cambio = false } = {}) {
  const ej = G.ejercicio(slot.ej);
  const rep = slot.repMin === slot.repMax ? slot.repMin : `${slot.repMin} a ${slot.repMax}`;
  const nota = estado.notas[slot.ej]?.texto;
  const linea = () => { const c = comoHago(slot.ej, slot); return `${p.series} series de ${rep}. ${G.varianteDe(ej)}${c ? `, ${c}` : ''}.`; };
  // G187 · El aviso de la variante: la primera vez así (con el peso calculado si hay estudio), otro historial, o lo que cuidas.
  const aviso = avisoVariante(slot, p, cambio);
  const { nodo, cerrar } = hoja(`<h2>${esc(nombreCorto(ej))}</h2><p class="sub ej-linea" data-linea>${ejEnLinea(ej, linea())}</p>
    ${htmlVariante(ej)}
    ${aviso ? `<p class="aviso-variante">${aviso}</p>` : ''}
    <div class="rd-cuerpo" data-cuerpo></div>
    <ul class="opciones">
      <li><button type="button" tabindex="-1"><span class="que"><b class="num" data-hoy-peso></b><span>Hoy</span></span></button></li>
      <li data-ultima-fila hidden><button type="button" tabindex="-1"><span class="que"><b class="num" data-ultima></b><span data-ultima-txt></span></span></button></li>
      <li><button type="button" data-esfuerzo><span class="que"><b data-modo-txt>${esc(nombreModo(slot.ej))}</b><span>Cómo aprietas</span></span>${icono('sigue', 'class="flecha-der"')}</button></li>
      ${nota ? `<li><button type="button" tabindex="-1"><span class="que"><b>${esc(nota)}</b><span>Tu nota</span></span></button></li>` : ''}
    </ul>
    ${htmlComo(ej, { hueco: slot, variante: false })}
    ${acciones ? `<div class="ficha-acciones"><button class="boton piedra" type="button" data-cambiar>${icono('cambiar')}Cambiar</button><button class="boton piedra quitar" type="button" data-quitar>Quitar de hoy</button></div>` : ''}`);
  pintaCuerpo(nodo.querySelector('[data-cuerpo]'), ej);
  if (cambio) nodo.querySelector('.aviso-variante')?.animate?.([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 200, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  // G183 · El peso de hoy y «la última vez» son los de cómo lo haces: si cambias el agarre aquí, cambian.
  const pintaPesos = (q) => {
    nodo.querySelector('[data-hoy-peso]').textContent = q.peso == null ? 'Lo pones tú' : `${kg(q.peso)} kg${cadaUna(ej)}`;
    const uv = q.otraVez; nodo.querySelector('[data-ultima-fila]').hidden = !uv;
    if (uv) { nodo.querySelector('[data-ultima]').textContent = pesoPorSerie(uv.series, { conKg: false }); nodo.querySelector('[data-ultima-txt]').textContent = `La última vez${uv.otroComo ? `, con ${uv.otroComo}` : ''}`; }
  };
  pintaPesos(p);
  escalonar(nodo.querySelectorAll('.opciones li:not([hidden])'), { desde: 120, retraso: 40 });
  activaComo(nodo, ej, {
    alCambiar: () => { nodo.querySelector('[data-linea]').innerHTML = ejEnLinea(ej, linea()); pintaPesos(prescripcion(slot)); nav?.refrescar?.(); },
    // G187 · Otro material o lado: es otro ejercicio (otro historial). Solo por hoy; la ficha se vuelve a abrir con el nuevo.
    alMaterial: acciones ? (id) => { acciones.reabrir?.(); cerrar(); acciones.cambiarA(id); } : null,
  });
  nodo.querySelector('[data-esfuerzo]').onclick = () => hojaEsfuerzo({ ejId: slot.ej, alCambiar: () => { nodo.querySelector('[data-modo-txt]').textContent = nombreModo(slot.ej); nav?.refrescar?.(); } });
  if (acciones) {
    nodo.querySelector('[data-cambiar]').onclick = () => { cerrar(); setTimeout(acciones.cambiar, 200); };
    nodo.querySelector('[data-quitar]').onclick = () => { cerrar(); acciones.quitar(); };
  }
}

/** G187-G188 · Una frase para lo que cambia con la variante: lo que cuidas, la primera vez así, u otro historial. */
function avisoVariante(slot, p, cambio) {
  const ej = G.ejercicio(slot.ej), uv = p.otraVez;
  const cada = cadaUna(ej);
  if (slot.variando) {
    const de = G.ejercicio(slot.variando.de), d = G.diasEntre(slot.variando.fecha, hoy());
    return `<b>Para variar.</b> ${esc(nombreCorto(de))}, ${d === 1 ? 'ayer' : `el ${G.NOMBRE_DIA[G.diaSemana(slot.variando.fecha)]}`}: hoy, este, que trabaja lo mismo. Si prefieres el de tu rutina, se respeta.`;
  }
  // G269 · Lo que te quedó otro día y entra hoy.
  if (slot.quedo) {
    const d = G.diasEntre(slot.quedo.fecha, hoy());
    return `<b>Te quedó ${d === 1 ? 'ayer' : `el ${G.NOMBRE_DIA[G.diaSemana(slot.quedo.fecha)]}`}.</b> Sus músculos están frescos y aún les falta: hoy entra con tu día. Si no te cuadra, quítalo.`;
  }
  if (slot.cuidando) {
    const de = G.ejercicio(slot.cuidando.de);
    return `<b>Cuidas ${esc(G.frasePartes(slot.cuidando.partes))}.</b> ${esc(G.varianteDe(de))} ${slot.cuidando.partes.length > 1 ? 'las carga' : 'la carga'}: hoy te lo propongo así. Si eliges la otra, se respeta.`;
  }
  if (p.accion === 'desde' && p.desde) {
    const d = G.ejercicio(p.desde.ej);
    return `<b>Primera vez así.</b> Con ${esc(G.varianteDe(d).toLowerCase())} haces ${kg(p.desde.peso)} × ${p.desde.reps}: empieza con ${kg(p.peso)} kg${cada}. Después de la primera serie, Gofio afina.`;
  }
  if (!uv && G.hermanos(slot.ej).length > 1) return `<b>Primera vez así.</b> Elige un peso que te deje ${slot.repMin}; después de la primera serie, Gofio afina.`;
  if (cambio && uv) return `<b>Otro historial.</b> La última vez así, ${pesoPorSerie(uv.series)}.`;   // G259: todas las series, no solo la última
  return '';
}
/** «Otro día»: elegir otra sesión de la plantilla, o el día malo (R21). */
function otroDia(plan, nav) {
  const plantilla = ajuste('plantilla');
  const lunes = G.lunesDe(hoy());
  const hechos = new Map(sesionesHechas().filter((s) => s.fecha >= lunes).map((s) => [s.diaId, s.fecha]));
  const opciones = plantilla.dias.map((d) => {
    const series = d.ejercicios.reduce((s, e) => s + e.series, 0);
    // G133 · Si más de la mitad de sus series son de músculos que aún se recuperan, se dice (y lo eliges tú).
    const cansadas = plan.recuperacion ? d.ejercicios.filter((e) => G.principalesCansados(e.ej, plan.recuperacion).length).reduce((s, e) => s + e.series, 0) : 0;
    const marca = d.id === plan.diaId ? 'Toca hoy' : cansadas > series / 2 ? 'Aún se recupera' : hechos.has(d.id) ? `Hecho el ${G.NOMBRE_DIA[G.diaSemana(hechos.get(d.id))]}` : '';
    return `<li><button type="button" data-dia="${d.id}"><span class="que"><b>${esc(d.nombre)}</b><span>${nEj(d.ejercicios.length)}, ${nSer(series)}</span></span><span class="marca">${esc(marca)}</span></button></li>`;
  });
  if (plan.tipo === 'combinada') opciones.unshift(`<li><button type="button" data-dia="combinada"><span class="que"><b>${esc(plan.nombre ?? 'A tu medida')}</b><span>${plan.razon === 'recuperacion' ? 'Lo que falta, con lo que está fresco' : 'Lo que más te falta, de toda tu rutina'}</span></span><span class="marca">Toca hoy</span></button></li>`);
  const malo = `<li><button type="button" data-malo><span class="icono-fila">${icono('malo')}</span><span class="que"><b>${diaMaloActivo ? 'Volver a lo normal' : 'Día malo'}</b><span>${diaMaloActivo ? 'La molienda entera' : 'Un fisco de lo importante. Cuenta igual.'}</span></span></button></li>`;
  // v1.1 (tablero 51) · Arriba, lo nuevo: la molienda libre y apuntar un entreno de otro día. Debajo, tu rutina como siempre.
  const nuevo = `<li><button type="button" data-libre><span class="icono-fila">${icono('mas')}</span><span class="que"><b>Molienda libre</b><span>Empiezas en blanco y apuntas lo que hagas</span></span></button></li>
    <li><button type="button" data-apuntar><span class="icono-fila">${icono('nota')}</span><span class="que"><b>Apuntar un entreno de otro día</b><span>Lo que hiciste y no apuntaste</span></span></button></li>`;
  const { nodo, cerrar } = hoja(`<h2>Otro día</h2><p class="sub">Elige tú.</p><ul class="opciones">${nuevo}</ul><h3 class="hoja-grupo">De tu rutina</h3><ul class="opciones">${opciones.join('')}${malo}</ul>`);
  escalonar(nodo.querySelectorAll('.opciones li'), { desde: 120, retraso: 35 });
  nodo.querySelector('[data-libre]').addEventListener('click', async () => {
    cerrar(); vibrar();
    const s = await empezarLibre();
    setTimeout(() => nav.ir('libre', { sesionId: s.id }), 200);
  });
  nodo.querySelector('[data-apuntar]').addEventListener('click', () => { cerrar(); setTimeout(() => hojaApuntar({ alGuardar: () => nav.refrescar() }), 220); });
  nodo.querySelector('[data-malo]').addEventListener('click', () => { diaMaloActivo = !diaMaloActivo; guardarEleccion(); cerrar(); vibrar(); nav.refrescar(); });
  nodo.querySelectorAll('[data-dia]').forEach((b) => b.addEventListener('click', () => {
    eleccion = { fecha: hoy(), diaId: b.dataset.dia }; diaMaloActivo = false; guardarEleccion();
    cerrar(); vibrar(); nav.refrescar();
  }));
}

/** v1.1 (tablero 51) · «Hoy, descanso»: hasta cuándo se recupera cada cosa, qué toca mañana y «Entrenar igual». */
/**
 * v0.3-v0.4 · Los avisos de Hoy: ¿Te pesaste?, Pega tus pasos y, del domingo a las 20:00 al lunes por la noche,
 * «Tu semana, en un vistazo» (G191, G193). v1.2.6 · También en «Hoy, descanso»: antes ese día no salían, y la revisión
 * del domingo se quedaba sin entrada cuando el domingo y el lunes eran de descanso.
 */
function chipsDeHoy(fecha, nav) {
  // v1.2.7 · Si sale más de uno, el texto corto: así caben enteros a la vista, sin deslizar de lado (Sergio, 7 dic).
  const lunesRev = P.semanaPendiente();
  const hay = { peso: !C.sinNumeros() && !C.pesoDe(fecha), pasos: P.pideP(fecha), semana: !!lunesRev };
  const corto = Object.values(hay).filter(Boolean).length > 1;
  const chipPeso = hay.peso ? `<button class="c-hoy-chip" type="button" data-pesarme data-son="0">${icono('comida')}${corto ? '¿Te pesaste?' : '¿Te pesaste? Apúntalo'} ›</button>` : '';
  const chipPasos = hay.pasos ? `<button class="c-hoy-chip" type="button" data-pegar-pasos data-son="0">${icono('pasos')}${corto ? 'Tus pasos' : 'Pega tus pasos'} ›</button>` : '';
  const chipSemana = hay.semana ? `<button class="c-hoy-chip" type="button" data-revision data-son="0">${icono('semana')}${corto ? 'Tu semana' : 'Tu semana, en un vistazo'} ›</button>` : '';
  const html = chipPeso || chipPasos || chipSemana ? `<div class="hoy-chips">${chipSemana}${chipPeso}${chipPasos}</div>` : '';
  const conectar = (nodo) => {
    nodo.querySelector('[data-pesarme]')?.addEventListener('click', () => { vibrar(); nav.ir('comida', { pesar: true }, { modo: 'pestana' }); });
    nodo.querySelector('[data-pegar-pasos]')?.addEventListener('click', (e) => { vibrar(); pegarPasos({ alCambiar: () => { e.target.closest('button')?.remove(); } }); });
    nodo.querySelector('[data-revision]')?.addEventListener('click', () => { vibrar(); nav.ir('revision', { lunes: lunesRev }); });
  };
  return { html, conectar };
}

function hoyDescanso(plan, fecha, nav) {
  const rec = plan.recuperacion ?? G.recuperacion(seriesHechas(), Date.now());
  const PIERNA = ['cuadriceps', 'isquios', 'gluteo'];
  const cuando = (ts) => { const f = G.hoyLocal(new Date(ts)); const d = G.diasEntre(fecha, f); return d <= 1 ? 'mañana' : d === 2 ? 'pasado mañana' : `el ${G.NOMBRE_DIA[G.diaSemana(f)]}`; };
  // Lo que se recupera, agrupado como se dice en casa: la pierna junta; el resto, por su nombre corto.
  const grupos = new Map();
  for (const [m, r] of Object.entries(rec)) {
    if (!r.recuperando) continue;
    const k = PIERNA.includes(m) ? 'la pierna' : ({ dorsal: 'la espalda', gemelos: 'los gemelos', lumbares: 'los lumbares', aductores: 'los aductores' })[m] ?? `el ${musculoCorto(m)}`;
    grupos.set(k, Math.max(grupos.get(k) ?? 0, r.hasta));
  }
  // Lo que se recupera a la vez va junto: «la pierna, hasta el sábado; el pecho y la espalda, hasta mañana».
  const porDia = new Map();
  for (const [k, h] of grupos) { const c = cuando(h); porDia.set(c, { h: Math.max(porDia.get(c)?.h ?? 0, h), ks: [...(porDia.get(c)?.ks ?? []), k] }); }
  const y = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0]);
  const lista = [...porDia.entries()].sort((a, b) => b[1].h - a[1].h).slice(0, 3).map(([c, x]) => `${y(x.ks.slice(0, 3))}, hasta ${c}`);
  // v1.15 (G220) · Con pocos días, repartidos; con tus días hechos, descanso.
  // v1.2 (G225) · En la pantalla, solo la razón corta; el resto, en «Por qué».
  const corto = plan.razon === 'reparto' ? `Con ${plan.tusDias} días, repartidos.` : plan.razon === 'semana-hecha' ? (plan.tusDias ? `Ya hiciste tus ${plan.tusDias} días.` : 'Ya hiciste casi todo.') : 'Todo se recupera aún.';
  const porque = plan.razon === 'reparto' ? `Con ${plan.tusDias} días a la semana, mejor repartidos: ${plan.tusDias === 3 ? 'uno sí y uno no' : 'con aire entre medias'}.`
    : plan.razon === 'semana-hecha' ? (plan.tusDias ? `En estos 7 días ya hiciste tus ${plan.tusDias} días.` : 'En estos 7 días ya hiciste casi todo lo de tu rutina.')
    : lista.length ? `Todo se recupera aún: ${lista.join('; ')}.` : 'Todo se recupera aún.';
  // El próximo día que toca (hasta 4 días vista): «Mañana, si vienes» o «El lunes, si vienes».
  let manana = '', cuandoVuelves = 'Mañana';
  try {
    for (let k = 1; k <= 4 && !manana; k++) {
      const m = G.sumarDias(fecha, k); const pm = planDeHoy(m, Date.parse(m + 'T18:00:00'));
      if (pm.tipo !== 'descanso') { manana = pm.nombre; cuandoVuelves = k === 1 ? 'Mañana' : `El ${G.NOMBRE_DIA[G.diaSemana(m)]}`; }
    }
    if (!manana && plan.propuesta?.diaId) { manana = G.diaDe(ajuste('plantilla'), plan.propuesta.diaId)?.nombre ?? ''; cuandoVuelves = 'Cuando vuelvas'; }
  } catch { /* sin plan */ }
  const desde = G.sumarDias(fecha, -6);
  const semana = sesionesHechas().filter((s) => s.fecha >= desde && s.fecha <= fecha);
  const dias = new Set(semana.map((s) => s.fecha)).size, series = semana.reduce((n, s) => n + seriesDe(s.id).length, 0);
  const nombreDia = G.NOMBRE_DIA[G.diaSemana(fecha)];
  const { html: chips, conectar: conectarChips } = chipsDeHoy(fecha, nav);
  const nodo = el(`<section class="hoy rd-hoy hoy-descanso" aria-labelledby="titulo-hoy">
    <div class="rd-grano-caja" aria-hidden="true"><div class="rd-grano"><svg viewBox="-80 -92 160 184" preserveAspectRatio="none"><path transform="rotate(-14)" d="M0 -82C55 -82 72 -22 64 22C56 64 29 82 0 82C-29 82 -56 64 -64 22C-72 -22 -55 -82 0 -82Z"/></svg></div></div>
    <header class="hoy-cabeza">
      <div class="hoy-arriba"><b class="rd-fecha">${nombreDia[0].toUpperCase() + nombreDia.slice(1)} ${Number(fecha.slice(8))}</b></div>
      <h1 class="titulo-gigante hoy-titulo" id="titulo-hoy">Hoy, descanso.</h1>
      <div class="hoy-meta-fila"><p class="hoy-meta">${esc(corto)}</p>${botonPorQue()}</div>
      ${chips}
    </header>
    <div class="hoy-cuerpo">
      <div class="rd-tarjeta descanso-tarjeta"><span class="rd-sobre">Descansar también es moler</span>
        ${manana ? `<p>${cuandoVuelves}, si vienes: <b class="millo">${esc(manana)}</b>.</p>` : ''}
        <div class="descanso-cifras"><span><b class="cifra num">${dias}</b><small>${dias === 1 ? 'día en 7 días' : 'días en 7 días'}</small></span><span><b class="cifra num">${series}</b><small>series hechas</small></span></div></div>
      <p class="descanso-vienes"><button class="enlace" type="button" data-otro-d>Elegir otro día</button></p>
      <div class="relleno"></div>
      <div class="hoy-pie hoy-pie-descanso"><button class="boton oscuro" type="button" data-igual>Entrenar igual</button></div>
    </div>
  </section>`);
  conectarChips(nodo);
  nodo.querySelector('[data-igual]').onclick = async () => { vibrar(); await ponerAjuste('entrenarIgual', fecha); nav.refrescar(); };
  // v1.2 (G225) · El porqué del descanso y lo que se recupera, a un toque.
  nodo.querySelector('[data-porque]').onclick = () => {
    const cuandoC = (ts) => cuando(ts).replace('pasado mañana', 'pasado').replace(/^el /, '');
    const falta = htmlFalta(faltaPorGrupo({ ...plan, recuperacion: rec }), cuandoC);
    const vienes = plan.razon === 'reparto' ? 'Si hoy te viene mejor, entrena igual: Gofio reparte el resto.' : plan.razon === 'semana-hecha' ? 'Si vienes igual, lo de hoy es de regalo.' : 'Si vienes igual, sale una corta con lo que está fresco.';
    hojaPorQue({ sobre: 'Por qué descansar', titulo: 'Hoy, descanso.', texto: `${esc(porque)} El músculo crece mientras descansas.<br><br>${vienes}`, bloques: falta ? [{ titulo: 'En estos 7 días', html: falta }] : [], capitulo: plan.razon === 'reparto' || plan.razon === 'semana-hecha' ? 'hoy' : 'descansar', nav });
  };
  nodo.querySelector('[data-otro-d]').onclick = async () => { await ponerAjuste('entrenarIgual', fecha); otroDia({ ...plan.propuesta, recuperacion: rec }, nav); };
  return {
    nodo, pestana: 'hoy', cinta: false, clara: true,
    alEntrar({ refresco } = {}) {
      requestAnimationFrame(() => { ajustarTitulo(nodo.querySelector('.hoy-titulo'), window.innerHeight < 700 ? { max: 64, min: 36, lineas: 2, alto: 0.9 } : { max: 92, min: 56, lineas: 2, alto: 0.9 }); colocarGrano(nodo); });
      if (refresco || reduceMovimiento()) return;
      cuandoRevelada(() => {
        nodo.querySelector('.rd-grano').animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' });
        nodo.querySelectorAll('.hoy-titulo, .hoy-por-que, .hoy-meta-fila, .c-hoy-chip').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 80 + k * 55, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
        escalonar(nodo.querySelectorAll('.descanso-tarjeta, .descanso-vienes, .hoy-pie > *'), { desde: 320, retraso: 50 });
      });
    },
  };
}

export { estado };
