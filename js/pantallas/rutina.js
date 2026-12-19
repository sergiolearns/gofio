// v1.0 · Meter tu rutina a mano (tablero 45, G199-G201): copiar los días y sus ejercicios, con series, repes y descanso.
// v1.1 · Tu rutina con el cuerpo (tablero 49, G214, G216) y superseries (tablero 50): en Ajustes viven tus días y las dos
// formas de ajustarla. «Así queda» pinta la semana en el cuerpo y dice lo que Gofio propone (un toque y lo cambia; si no,
// nada cambia). «Enfocar» sube lo que eliges hacia lo alto de su franja y deja lo demás en lo justo. «Juntar dos», en un
// día, pone dos ejercicios seguidos en superserie. La semana flexible (R15), la progresión (R12) y las sustituciones (R22)
// trabajan igual sobre ella.
// Vistas: los días · un día · así queda · enfocar. El borrador vive aquí hasta «Guardar rutina».
import * as G from '../cerebro/index.js';
import { ritmo, estado, ajuste, ponerAjuste, propuestas, enfocarRutina } from '../logica.js';
import { el, esc, icono, hoja, vibrar, avisar, confirmar, escalonar, pop, aparecer, reduceMovimiento, colocarGrano, ajustarTitulo, GRANO_GRANDE, VOLVER_ABAJO, iconoMaterial, nombreCorto, materialDe } from '../ui.js';
import { hojaTolva } from './serie.js';
import { reordenable } from '../reordenar.js';
import * as S from '../sonidos.js';

let borrador = null, token = null, foco = null, juntando = null, barrasAntes = null;
const nuevoDia = (k) => ({ id: `m${Date.now().toString(36)}${k}`, nombre: '', ejercicios: [] });
const nombreDia = (d, k) => (d.nombre ? `Día ${k + 1} · ${d.nombre}` : `Día ${k + 1}`);
const minutosDia = (d) => Math.round(G.minutosDe(d.ejercicios, undefined, ritmo()) / 5) * 5;   // G268
const seriesDia = (d) => d.ejercicios.reduce((s, e) => s + e.series, 0);
const rango = (e) => (e.repMin === e.repMax ? `${e.repMin}` : `${e.repMin}-${e.repMax}`);
const descansoPorDefecto = (ej) => (G.ejercicio(ej).tipo === 'multi' ? 'largo' : 'corto');
const sexo = () => (ajuste('perfil')?.sexo === 'mujer' ? 'mujer' : 'hombre');
const num = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs.join(''));
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// El nombre de cada músculo dicho de tú a tú, con su artículo, para «El hombro de lado va corto».
const ART = { gemelos: 'Los gemelos', isquios: 'Los isquios', lumbares: 'Los lumbares', aductores: 'Los aductores', abdomen: 'El abdomen', dorsal: 'La espalda', pecho: 'El pecho' };
const elMusculo = (m) => ART[m] ?? `El ${G.NOMBRE_MUSCULO[m].toLowerCase().replace('ant.', 'de delante').replace('lat.', 'de lado').replace('post.', 'de atrás')}`;
const verbo = (m, s) => (/^Los/.test(elMusculo(m)) ? (s === 'corto' ? 'van cortos' : 'se pasan') : (s === 'corto' ? (/^La/.test(elMusculo(m)) ? 'va corta' : 'va corto') : 'se pasa'));

/** Quita las superseries que ya no van seguidas (tras mover o cambiar algo): el primero guarda quién va detrás. */
function revisarPares(ejs) {
  ejs.forEach((e, k) => { if (e.conSiguiente && !(ejs[k + 1] && (e.conSiguiente === true || e.conSiguiente === ejs[k + 1].ej))) delete e.conSiguiente; else if (e.conSiguiente) e.conSiguiente = ejs[k + 1].ej; });
}
const huella = (r) => JSON.stringify((r?.dias ?? []).map((d) => [d.nombre, d.ejercicios.map((e) => [e.ej, e.series, e.repMin, e.repMax, e.descanso ?? '', e.conSiguiente ?? '', e.bajada ?? ''])]));

/** Empieza el borrador. Desde Ajustes (`hub`), tu rutina tal cual, sea tuya o de Gofio. Desde «Meto la mía», la tuya o días vacíos. */
function empezar(hub) {
  const r = estado.ajustes.plantilla;
  const base = hub ? (r ?? (ajuste('inicioHecho') ? G.PLANTILLA_SERGIO : null)) : r && !r.propuesta ? r : (!r && ajuste('inicioHecho') ? G.PLANTILLA_SERGIO : null);
  if (base) borrador = JSON.parse(JSON.stringify({ ...base, id: 'mia', nombre: 'Tu rutina', mia: true, propuesta: false }));
  else borrador = { id: 'mia', nombre: 'Tu rutina', mia: true, propuesta: false, minutos: ajuste('minutos'), objetivo: ajuste('objetivo'), dias: Array.from({ length: ajuste('diasDisponibles') ?? 3 }, (_, k) => nuevoDia(k)) };
  borrador.dias.forEach((d) => revisarPares(d.ejercicios));
  foco = null; juntando = null;
}

/** El cuerpo pintado con la semana: más millo, más series (en lo alto de la franja, millo pleno; si pasa de 20, almagre). */
function pintarSemana(svg, v) {
  const mezcla = (t) => { const a = [0x4a, 0x43, 0x3d], b = [0xd4, 0x92, 0x2b]; return `rgb(${a.map((x, k) => Math.round(x + (b[k] - x) * t)).join(',')})`; };
  for (const [m, partes] of Object.entries(G.PARTES_DE)) {
    const x = v[m] ?? 0; if (!x) continue;
    const color = x > G.FRANJA.max ? '#B8422E' : mezcla(Math.min(1, 0.25 + 0.75 * x / 18));
    for (const p of partes) svg = svg.replaceAll(`data-m="${p}"`, `data-m="${p}" style="fill:${color}"`);
  }
  return svg;
}

export function rutinaPantalla({ vista = 'dias', d = 0, desde = 'ajustes', vez = 0, hub = false } = {}, nav) {
  // Cada vez que se entra desde fuera (con su «vez»), borrador nuevo; al volver de un día o refrescar, el mismo.
  if (!borrador || (vista === 'dias' && vez !== token)) { empezar(hub); token = vez; }
  const r = borrador;
  const guardada = estado.ajustes.plantilla ?? null;
  const sucia = huella(r) !== huella(guardada);
  let cuerpo = '';
  const cab = (titulo, lema = '', atras = 'Atrás') => `${GRANO_GRANDE}<div class="rd-cab"><div class="cabeza-paso"><button class="volver" type="button" data-atras>${icono('atras')}${atras}</button></div>
    <h1 class="titular b-tit" id="titulo-rutina">${titulo}</h1>${lema ? `<p class="b-lema">${lema}</p>` : ''}</div>`;
  const pie = (t, extra = '') => `<div class="relleno"></div><div class="pie-fijo con-atras">${VOLVER_ABAJO}<button class="boton" type="button" data-sig ${extra}>${t}</button></div>`;
  const objetivo = G.OBJETIVOS[ajuste('objetivo')]?.nombre ?? 'Recomposición';
  const props = r.dias.some((x) => x.ejercicios.length) ? propuestas(r) : [];

  if (vista === 'dias') {
    const filas = r.dias.map((x, k) => {
      const n = x.ejercicios.length;
      const sub = n ? `${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}, ${seriesDia(x)} series. Unos ${minutosDia(x)} minutos.` : 'Aún vacío. Toca para meter sus ejercicios.';
      return `<li><button class="r-fila" type="button" data-dia="${k}"><span class="r-txt"><b>${esc(nombreDia(x, k))}</b><small>${sub}</small></span>${icono('sigue', 'class="a-chev"')}</button></li>`;
    }).join('');
    const min = Math.max(0, ...r.dias.map(minutosDia));
    const lema = hub ? `${esc(objetivo)}. ${r.dias.length} ${r.dias.length === 1 ? 'día' : 'días'} de unos ${min || ajuste('minutos')} minutos.` : 'Cópiala de tu papel o de otra app.';
    const ajustarla = hub ? `<h2 class="p-h2">Ajustarla</h2>
      <ul class="r-lista r-ajustarla">
        <li><button class="r-fila" type="button" data-asi><span class="r-txt"><b>Así queda</b><small>Tu semana en el cuerpo, y lo que Gofio propone</small></span>${props.length ? `<b class="r-insignia" aria-label="${props.length} propuestas">${props.length}</b>` : icono('sigue', 'class="a-chev"')}</button></li>
        <li><button class="r-fila" type="button" data-enfocar><span class="r-txt"><b>Enfocar</b><small>Más de un músculo o parte, lo justo de lo demás</small></span>${icono('sigue', 'class="a-chev"')}</button></li>
        <li><button class="r-fila" type="button" data-arme><span class="r-txt"><b>Que la arme Gofio</b><small>Empezar de nuevo con tus días y tu tiempo</small></span>${icono('sigue', 'class="a-chev"')}</button></li>
      </ul>` : '';
    cuerpo = `${cab('Tu rutina.', lema, desde === 'bienvenida' ? 'Atrás' : 'Ajustes')}
      <h2 class="p-h2 primero">Los días</h2>
      <ul class="r-lista">${filas}</ul>
      ${ajustarla}
      <h2 class="p-h2">¿Cuántos días tiene?</h2>
      <div class="b-fichas" role="radiogroup" aria-label="Días de tu rutina">${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" role="radio" aria-checked="${n === r.dias.length}" data-n="${n}" data-son="pop">${n}</button>`).join('')}</div>
      ${hub ? (sucia ? pie('Guardar rutina') : '<div class="relleno"></div><div class="rd-pie-atras">' + VOLVER_ABAJO + '</div>') : pie('Ver cómo queda')}`;
  } else if (vista === 'dia') {
    const x = r.dias[d];
    const filas = x.ejercicios.map((e, i) => {
      const ej = G.ejercicio(e.ej), par = G.parDe(x.ejercicios, i);
      const clase = par < 0 ? '' : par === i + 1 ? ' r-par r-par-1' : ' r-par r-par-2';
      const elegido = juntando?.dia === d && juntando.i === i ? ' r-elegido' : '';
      const bajada = e.bajada === 'siempre' ? ', con bajada' : '';
      return `<li data-i="${i}" class="${clase.trim()}${elegido}">${par === i + 1 ? '<span class="r-par-et">Superserie · sin descanso entre los dos</span>' : ''}<button class="r-fila" type="button" data-ej="${i}">${iconoMaterial(ej)}<span class="r-txt"><b>${esc(nombreCorto(ej))}</b><small>${esc(materialDe(ej))} · ${e.series} × ${rango(e)}${(e.descanso ?? descansoPorDefecto(e.ej)) === 'largo' ? '' : ', descanso corto'}${bajada}</small></span><b class="r-sr cifra num">${e.series} × ${e.repMax}</b></button></li>`;
    }).join('');
    const enJuntar = juntando?.dia === d;
    cuerpo = `${cab(`Día ${d + 1}`, '', 'Tu rutina')}
      <label class="r-nombre"><span class="r-nombre-et">Nombre</span><input class="campo" data-nombre maxlength="28" placeholder="Pecho y tríceps, Pierna…" value="${esc(x.nombre)}"></label>
      <ul class="r-lista r-ejercicios primero${enJuntar ? ' juntando' : ''}">${filas}</ul>
      <div class="r-botones-dia"><button class="hoy-anadir r-anadir" type="button" data-anadir data-son="0">${icono('mas')}Añadir ejercicio</button>${x.ejercicios.length > 1 ? `<button class="r-juntar" type="button" data-juntar aria-pressed="${enJuntar}" data-son="pop">${enJuntar ? 'Listo' : 'Juntar dos'}</button>` : ''}</div>
      <p class="b-nota" data-nota-dia>${enJuntar ? 'Toca dos seguidos y van en superserie. Para separarlos, toca uno de los dos.' : x.ejercicios.length > 1 ? '«Juntar dos»: tocas dos seguidos y van en superserie. Mantén pulsado uno para moverlo.' : ''}</p>
      ${pie('Hecho')}`;
  } else if (vista === 'enfocar') {
    const res = foco ? enfocarRutina(r, foco) : null;
    const chips = G.FOCOS.map(([id, nombre]) => `<button class="chip" type="button" data-foco="${id}" aria-pressed="${id === foco}" data-son="pop">${nombre}</button>`).join('');
    let detalle = '<p class="b-nota r-enf-pista">Elige qué quieres que crezca más. Gofio te enseña los cambios antes de hacerlos.</p>';
    if (res) {
      const cifras = res.musculos.map((m) => `<div class="r-enf-cifra"><b class="cifra num">${num(res.antes[m])} → ${num(res.despues[m])}</b><small>series de ${esc(G.NOMBRE_MUSCULO[m].toLowerCase().replace('ant.', 'de delante').replace('lat.', 'de lado').replace('post.', 'de atrás'))} a la semana</small></div>`).join('');
      const nombreDiaN = (ks) => { const u = [...new Set(ks)].map((k) => k + 1); return u.length > 1 ? `días ${lista(u.map(String))}` : `día ${u[0]}`; };
      const cambios = res.cambios.map((c) => { const ej = G.ejercicio(c.ej); return `<li><b class="${c.delta > 0 ? 'mas' : 'menos'}">${c.delta > 0 ? '+' : '−'}${Math.abs(c.delta)}</b><span>${esc(nombreCorto(ej))}${c.nuevo ? ` <small>nuevo, ${esc(materialDe(ej).toLowerCase())}</small>` : ''}<em>${nombreDiaN(c.dias)}</em></span></li>`; }).join('');
      detalle = `<div class="rd-cuerpo r-enf-cuerpo"><div class="figs" data-fig-enf></div><div class="r-enf-cifras">${cifras}<p>Lo demás da lo justo: nunca baja de 10.</p></div></div>
        ${res.cambios.length ? `<h2 class="p-h2">Lo que cambia</h2><ul class="r-cambios">${cambios}</ul><p class="b-nota">La sesión no pasa de tu tiempo: unos ${Math.round(res.minutos / 5) * 5} minutos.</p>`
          : '<p class="b-nota">Con tu tiempo y lo que hay en el catálogo, tu rutina ya da lo que cabe. No hace falta cambiar nada.</p>'}`;
    }
    cuerpo = `${cab('Enfocar tu rutina', 'Más de lo que eliges, lo justo de lo demás.', 'Tu rutina')}
      <div class="fila-chips r-focos primero">${chips}</div>
      ${detalle}
      <div class="relleno"></div><div class="pie-fijo con-atras r-pie-doble"><button class="boton plano" type="button" data-ahora-no>Ahora no</button><button class="boton" type="button" data-sig ${res?.cambios.length ? '' : 'disabled'}>Enfocar</button></div>`;
  } else {
    const v = G.porQueRutina(r).volumen;
    const dn = r.dias.length;
    const fila = (m) => {
      const f = G.franjaDe(m), x = Math.round(v[m] * 10) / 10, tope = 22;
      const tipo = x < G.objetivoMusculo(m, dn) ? 'corto' : x > f.max ? 'pasa' : 'bien';
      return `<li class="r-m ${tipo}"><span>${esc(G.NOMBRE_MUSCULO[m])}</span><span class="r-barra" aria-hidden="true"><i class="r-franja" style="left:${(f.min / tope) * 100}%;width:${((f.max - f.min) / tope) * 100}%"></i><i class="r-lleno" style="width:${Math.min(100, (x / tope) * 100)}%"></i></span><b class="cifra num">${num(x)}</b></li>`;
    };
    const principales = G.IDS_MUSCULOS.filter((m) => !G.MENORES.includes(m));
    const total = r.dias.reduce((s, x) => s + seriesDia(x), 0), min = Math.max(...r.dias.map(minutosDia));
    const nombreDe = (c) => nombreCorto(G.ejercicio(c.ej));
    const textoProp = (p) => {
      if (p.tipo === 'largo') return `A tu ritmo, unos ${Math.round(p.antes / 5) * 5} min. Una serie menos de ${lista(p.cambios.map((c) => `${nombreDe(c).toLowerCase()}${c.delta < -1 ? ` (${-c.delta} menos)` : ''}`))}. Queda en unos ${Math.round(p.despues / 5) * 5}.`;
      if (p.tipo === 'pasa') return `Una serie menos de ${lista(p.cambios.map((c) => nombreDe(c).toLowerCase()))}. Baja de ${num(p.antes)} a ${num(p.despues)}.`;
      const partes = p.cambios.map((c) => (c.nuevo ? `${nombreDe(c)}, ${c.delta} series, el día ${c.d + 1}` : `${nombreDe(c)}: ${c.delta === 1 ? 'una serie más' : `${c.delta} series más`}, el día ${c.d + 1}`));
      return `${partes.join('. ')}. Pasa de ${num(p.antes)} a ${num(p.despues)}.`;
    };
    const lp = props.map((p, k) => `<li class="r-prop"><i aria-hidden="true"></i><span><b>${p.tipo === 'largo' ? `${esc(p.nombre)} no cabe` : `${esc(elMusculo(p.musculo))} ${verbo(p.musculo, p.tipo)}`}</b><small>${esc(textoProp(p))}</small></span><button class="r-prop-b" type="button" data-prop="${k}" data-son="pop">${p.accion}</button></li>`).join('');
    cuerpo = `${cab('Así queda.', `${r.dias.length} ${r.dias.length === 1 ? 'día' : 'días'}, ${total} series. Unos ${min} minutos el día más largo.`, 'Tu rutina')}
      <div class="rd-cuerpo r-semana-cuerpo primero"><div class="figs" data-fig-semana></div><p class="r-ley"><i></i>Más millo, más series. <i class="pasa"></i>Pasa de 20.</p></div>
      <div class="rd-tarjeta r-suma"><span class="rd-sobre">Series a la semana por músculo. Lo bueno, de 10 a 20.</span><ul>${principales.map(fila).join('')}</ul>
        <details class="r-menores"><summary>Y los cinco pequeños (lo bueno, 4 o más)</summary><ul>${G.MENORES.map(fila).join('')}</ul></details></div>
      <h2 class="p-h2">Gofio propone</h2>
      ${props.length ? `<ul class="r-props">${lp}</ul><p class="b-nota">Un toque y lo cambia. Si no, nada cambia: es tu rutina.</p>` : '<p class="b-nota r-dice"><b>Nada que proponer.</b> Cada músculo llega a lo suyo y nada pasa de 20.</p>'}
      ${hub && !sucia ? `<div class="relleno"></div><div class="rd-pie-atras">${VOLVER_ABAJO}</div>` : pie('Guardar rutina')}`;
  }

  const nodo = el(`<section class="bienvenida con-pie rd-casa rd-paso rd-rutina" aria-labelledby="titulo-rutina">${cuerpo}</section>`);
  const medir = () => { if (!nodo.isConnected) return; ajustarTitulo(nodo.querySelector('.b-tit'), { max: innerHeight < 700 ? 40 : 64, min: 32, lineas: 2, alto: 0.92 }); colocarGrano(nodo, '.rd-cab', { lista: true }); };
  const $ = (q) => nodo.querySelector(q);
  $('[data-atras]').onclick = () => { vibrar(); nav.volver(); };
  const refrescar = () => nav.refrescar();
  const guardar = async () => {
    vibrar();
    await ponerAjuste('plantilla', { ...r, minutos: ajuste('minutos'), objetivo: ajuste('objetivo') });
    borrador = null;
    avisar('Rutina guardada.');
    if (desde === 'bienvenida') nav.ir('bienvenida', { paso: 'sobre' }, { modo: 'empuja' });
    else nav.ir('ajustes', {}, { modo: 'pestana' });
  };

  if (vista === 'dias') {
    nodo.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', async () => {
      const n = Number(b.dataset.n);
      if (n < r.dias.length && r.dias.slice(n).some((x) => x.ejercicios.length)) {
        const ok = await confirmar({ titulo: `¿Quitar ${r.dias.length - n === 1 ? 'el último día' : `los últimos ${r.dias.length - n} días`}?`, texto: 'Tienen ejercicios metidos.', si: 'Quitar', peligro: true });
        if (!ok) return;
      }
      vibrar();
      r.dias = Array.from({ length: n }, (_, k) => r.dias[k] ?? nuevoDia(k));
      refrescar();
    }));
    nodo.querySelectorAll('[data-dia]').forEach((b) => b.addEventListener('click', () => { vibrar(); nav.ir('rutina', { vista: 'dia', d: Number(b.dataset.dia), desde, vez, hub }); }));
    const aAsi = () => {
      const vacio = r.dias.findIndex((x) => !x.ejercicios.length);
      if (vacio >= 0) { avisar(`Falta meter ejercicios en el día ${vacio + 1}.`); pop(nodo.querySelectorAll('.r-lista li')[vacio], 1.03); return; }
      vibrar(); nav.ir('rutina', { vista: 'resumen', desde, vez, hub });
    };
    $('[data-asi]')?.addEventListener('click', aAsi);
    $('[data-enfocar]')?.addEventListener('click', () => { if (r.dias.some((x) => !x.ejercicios.length)) { aAsi(); return; } vibrar(); nav.ir('rutina', { vista: 'enfocar', desde, vez, hub }); });
    $('[data-arme]')?.addEventListener('click', async () => {
      if (sucia && !(await confirmar({ titulo: '¿Dejar estos cambios?', texto: 'No has guardado tu rutina.', si: 'Dejarlos', peligro: true }))) return;
      vibrar(); borrador = null; nav.ir('bienvenida', { paso: 'objetivo', desdeAjustes: true });
    });
    const sig = $('[data-sig]');
    if (sig) sig.onclick = hub ? guardar : aAsi;
  } else if (vista === 'dia') {
    const x = r.dias[d];
    $('[data-nombre]').addEventListener('input', (e) => { x.nombre = e.target.value.trim(); });
    $('[data-anadir]').onclick = () => hojaTolva({ plan: x.ejercicios, sub: `Va al final del día ${d + 1}.`, alElegir: (nuevo) => {
      x.ejercicios.push({ ej: nuevo.ej, series: nuevo.series, repMin: nuevo.repMin, repMax: nuevo.repMax, descanso: descansoPorDefecto(nuevo.ej) });
      refrescar();
    } });
    // «Juntar dos» (tablero 50): tocas dos seguidos y van en superserie; tocar uno de un par los separa.
    $('[data-juntar]')?.addEventListener('click', () => { juntando = juntando?.dia === d ? null : { dia: d, i: null }; vibrar(); refrescar(); });
    const tocarJuntando = (i) => {
      const par = G.parDe(x.ejercicios, i);
      if (par >= 0) { delete x.ejercicios[Math.min(i, par)].conSiguiente; juntando = null; S.toque('barrido'); vibrar(); avisar('Separados.'); refrescar(); return; }
      if (juntando.i == null) { juntando.i = i; S.toque('pop'); vibrar(); refrescar(); return; }
      const a = Math.min(juntando.i, i), b = Math.max(juntando.i, i);
      if (a === b) { juntando.i = null; refrescar(); return; }
      if (b - a !== 1) { avisar('Tienen que ir seguidos. Muévelos antes, manteniendo pulsado.'); juntando.i = i; refrescar(); return; }
      x.ejercicios[a].conSiguiente = x.ejercicios[b].ej;
      juntando = null; S.toque('barrido'); vibrar();
      avisar(G.sonOpuestos(x.ejercicios[a].ej, x.ejercicios[b].ej) ? 'En superserie: el descanso, tras el par.' : 'En superserie. Lo que respalda el estudio es con músculos opuestos; con estos, el segundo puede salir algo más flojo.');
      refrescar();
    };
    nodo.querySelectorAll('[data-ej]').forEach((b) => b.addEventListener('click', () => {
      if (b.closest('li')?.dataset.arrastre) return;
      const i = Number(b.dataset.ej);
      if (juntando?.dia === d) { tocarJuntando(i); return; }
      hojaEjercicio(x, i, refrescar);
    }));
    const ul = $('.r-ejercicios');
    if (ul && x.ejercicios.length > 1 && juntando?.dia !== d) reordenable(ul, { alSoltar: (lis) => { x.ejercicios = lis.map((li) => x.ejercicios[Number(li.dataset.i)]); revisarPares(x.ejercicios); refrescar(); } });
    $('[data-sig]').onclick = () => { juntando = null; vibrar(); nav.volver(); };
  } else if (vista === 'enfocar') {
    nodo.querySelectorAll('[data-foco]').forEach((b) => b.addEventListener('click', () => { foco = foco === b.dataset.foco ? null : b.dataset.foco; vibrar(); refrescar(); }));
    $('[data-ahora-no]').onclick = () => { foco = null; vibrar(); nav.volver(); };
    $('[data-sig]').onclick = () => {
      const res = enfocarRutina(r, foco); if (!res.cambios.length) return;
      r.dias = res.plantilla.dias; foco = null; S.toque('barrido'); vibrar();
      nav.reemplazar('rutina', { vista: 'resumen', desde, vez, hub });
      setTimeout(() => avisar('Enfocada. Guárdala para que cuente.'), 400);
    };
  } else {
    nodo.querySelectorAll('[data-prop]').forEach((b) => b.addEventListener('click', () => {
      const p = props[Number(b.dataset.prop)], antes = JSON.parse(JSON.stringify(r.dias));
      barrasAntes = [...nodo.querySelectorAll('.r-lleno')].map((x) => x.getBoundingClientRect().width);
      r.dias = G.aplicarCambios(r, p.cambios).dias;
      S.toque('barrido'); vibrar(); refrescar();
      avisar(p.tipo === 'largo' ? `${p.nombre}: unos ${Math.round(p.despues / 5) * 5} min.` : `${elMusculo(p.musculo)}: ${num(p.antes)} → ${num(p.despues)}.`, { texto: 'Deshacer', hacer: () => { r.dias = antes; nav.refrescar(); } });
    }));
    const sig = $('[data-sig]'); if (sig) sig.onclick = guardar;
  }
  // Los dibujos del cuerpo llegan aparte (son grandes): se pintan al montar.
  const pintarCuerpos = async () => {
    const fs = nodo.querySelector('[data-fig-semana]'), fe = nodo.querySelector('[data-fig-enf]');
    if (!fs && !fe) return;
    const { cuerpo: dibujo } = await import('../cuerpo.js');
    const caja = (fs ?? fe).parentElement, w = Math.max(96, Math.min(150, Math.floor((caja.clientWidth - 46) / 2)));
    if (fs) { const v = G.porQueRutina(r).volumen; fs.innerHTML = pintarSemana(dibujo(sexo(), 'frente', { ancho: w }), v) + pintarSemana(dibujo(sexo(), 'espalda', { ancho: w }), v); }
    if (fe && foco) { const ps = G.musculosDeFoco(foco).flatMap((m) => G.PARTES_DE[m]); const w2 = Math.min(w, innerHeight < 700 ? 70 : 86); fe.innerHTML = dibujo(sexo(), 'frente', { principal: ps, ancho: w2 }) + dibujo(sexo(), 'espalda', { principal: ps, ancho: w2 }); }
  };
  return {
    nodo, pestana: null, clara: true, cinta: false,
    alEntrar({ refresco } = {}) {
      medir(); requestAnimationFrame(medir); requestAnimationFrame(pintarCuerpos);
      if (reduceMovimiento()) { barrasAntes = null; return; }
      if (refresco) {
        // v1.1.1 · Al refrescar no salta nada: las barras crecen desde donde estaban, lo de «Enfocar» entra y la superserie se marca.
        if (barrasAntes) nodo.querySelectorAll('.r-lleno').forEach((b, k) => { const w = b.getBoundingClientRect().width, a = barrasAntes[k]; if (a != null && w > 0 && Math.abs(a - w) > 0.5) { b.style.transformOrigin = 'left'; b.animate([{ transform: `scaleX(${a / w})` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' }); } });
        barrasAntes = null;
        if (vista === 'enfocar') escalonar(nodo.querySelectorAll('.r-enf-cuerpo, .r-cambios li, .r-enf-pista, .p-h2:not(.primero), .b-nota'), { desde: 0, retraso: 30 });
        if (vista === 'dia') { nodo.querySelectorAll('.r-par-et').forEach((x) => aparecer(x, { y: 6 })); pop(nodo.querySelector('.r-elegido .ej-mat'), 1.12); }
        if (vista === 'resumen') escalonar(nodo.querySelectorAll('.r-props li'), { desde: 0, retraso: 30 });
        return;
      }
      const sal = 'cubic-bezier(.22,1,.36,1)';
      nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: sal });
      nodo.querySelectorAll('.b-tit, .b-lema').forEach((y, k) => y.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 80 + k * 70, easing: sal, fill: 'backwards' }));
      escalonar(nodo.querySelectorAll('.p-h2, .b-fichas, .r-lista li, .r-nombre, .r-botones-dia, .r-suma, .r-suma li, .b-nota, .r-props li, .rd-cuerpo, .r-focos, .r-cambios li'), { desde: 140, retraso: 30 });
      // Las barras de cada músculo crecen desde la izquierda.
      nodo.querySelectorAll('.r-lleno').forEach((b, k) => b.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 560, delay: 260 + k * 30, easing: sal, fill: 'backwards' }));
    },
  };
}

/** Un ejercicio del día: series, repes (de y a), su descanso y la bajada (descendente). También cambiarlo o quitarlo. */
function hojaEjercicio(dia, i, alCambiar) {
  const e = dia.ejercicios[i], ej = G.ejercicio(e.ej);
  let { series, repMin, repMax } = e, descanso = e.descanso ?? descansoPorDefecto(e.ej), bajada = e.bajada === 'siempre' ? 'siempre' : 'pedir';
  const paso = (k, v, et) => `<div class="fila r-paso"><span class="que">${et}</span><span class="a-paso"><button type="button" data-p="${k}" data-d="-1" data-son="-1" aria-label="Menos ${et.toLowerCase()}">${icono('menos')}</button><b class="cifra num" data-v="${k}">${v}</b><button type="button" data-p="${k}" data-d="1" data-son="1" aria-label="Más ${et.toLowerCase()}">${icono('mas')}</button></span></div>`;
  const { nodo, cerrar } = hoja(`<h2>${esc(nombreCorto(ej))}</h2><p class="sub">${esc(materialDe(ej))}</p>
    <div class="r-hoja">${paso('series', series, 'Series')}${paso('repMin', repMin, 'Repes, de')}${paso('repMax', repMax, 'Repes, a')}
    <div class="fila r-paso"><span class="que">Descanso</span><span class="par-chips" role="radiogroup" aria-label="Descanso">${[['largo', 'Largo'], ['corto', 'Corto']].map(([v, t]) => `<button type="button" role="radio" data-desc="${v}" data-son="pop" aria-checked="${v === descanso}">${t}</button>`).join('')}</span></div>
    <div class="fila r-paso"><span class="que">La bajada</span><span class="par-chips" role="radiogroup" aria-label="La bajada">${[['pedir', 'Si la pido'], ['siempre', 'Siempre']].map(([v, t]) => `<button type="button" role="radio" data-baj="${v}" data-son="pop" aria-checked="${v === bajada}">${t}</button>`).join('')}</span></div></div>
    <p class="sub nota-hoja" data-nota></p>
    <div class="botones r-botones"><button class="boton piedra" type="button" data-cambiar>Cambiar</button><button class="boton" type="button" data-guardar>Guardar</button></div>
    <button class="enlace peligro r-quitar" type="button" data-quitar>Quitar de este día</button>`);
  const LIM = { series: [1, 8], repMin: [1, 30], repMax: [1, 30] };
  const pinta = () => {
    nodo.querySelector('[data-v="series"]').textContent = series;
    nodo.querySelector('[data-v="repMin"]').textContent = repMin;
    nodo.querySelector('[data-v="repMax"]').textContent = repMax;
    nodo.querySelector('[data-nota]').textContent = `Cuando llegues a ${repMax} en todas, Gofio sube el peso. Descanso ${descanso}: ${descanso === 'largo' ? 'el de los ejercicios grandes' : 'el de los pequeños'}, como en Ajustes. ${bajada === 'siempre' ? 'La bajada sale abierta en cada serie' : 'La bajada se pide en la última serie'}: una cuarta parte menos, sin descansar.`;
    nodo.querySelectorAll('[data-p]').forEach((b) => { const k = b.dataset.p, v = { series, repMin, repMax }[k], dd = Number(b.dataset.d); b.disabled = dd < 0 ? v <= LIM[k][0] || (k === 'repMax' && v <= repMin) : v >= LIM[k][1] || (k === 'repMin' && v >= repMax); });
  };
  pinta();
  nodo.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.p, dd = Number(b.dataset.d);
    if (k === 'series') series += dd; else if (k === 'repMin') repMin += dd; else repMax += dd;
    vibrar(); pinta();
    const c = nodo.querySelector(`[data-v="${k}"]`);
    if (!reduceMovimiento()) c.animate([{ transform: `translateY(${dd * 10}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.22,1,.36,1)' });
  }));
  nodo.querySelectorAll('[data-desc]').forEach((b) => b.addEventListener('click', () => { descanso = b.dataset.desc; nodo.querySelectorAll('[data-desc]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); vibrar(); pinta(); }));
  nodo.querySelectorAll('[data-baj]').forEach((b) => b.addEventListener('click', () => { bajada = b.dataset.baj; nodo.querySelectorAll('[data-baj]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); vibrar(); pinta(); }));
  const conBajada = () => { if (bajada === 'siempre') e.bajada = 'siempre'; else delete e.bajada; };
  nodo.querySelector('[data-guardar]').onclick = () => { Object.assign(e, { series, repMin, repMax, descanso }); conBajada(); vibrar(); cerrar(); alCambiar(); };
  nodo.querySelector('[data-quitar]').onclick = () => {
    if (i > 0 && dia.ejercicios[i - 1].conSiguiente) delete dia.ejercicios[i - 1].conSiguiente;
    dia.ejercicios.splice(i, 1); vibrar(); cerrar(); alCambiar(); avisar(`${nombreCorto(ej)}, fuera.`);
  };
  nodo.querySelector('[data-cambiar]').onclick = () => {
    cerrar();
    setTimeout(() => hojaTolva({ plan: dia.ejercicios.filter((_, k) => k !== i), sub: `En lugar de ${nombreCorto(ej).toLowerCase()}.`, alElegir: (nuevo) => {
      Object.assign(e, { ej: nuevo.ej, series, repMin, repMax, descanso }); conBajada();
      if (i > 0 && dia.ejercicios[i - 1].conSiguiente) dia.ejercicios[i - 1].conSiguiente = nuevo.ej;
      alCambiar();
    } }), 220);
  };
}
