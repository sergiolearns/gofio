// v1.2 (tablero 55, G225) · «Cómo piensa Gofio»: el índice y cada capítulo. Se llega desde Ajustes y desde el pie de cada
// «Por qué». El mismo texto está en la web (guia/index.html).
import { CAPITULOS, CERTEZA, capitulo } from '../guia.js';
import { el, esc, icono, escalonar, colocarGrano, reduceMovimiento, vibrar, PIE_VOLVER } from '../ui.js';
import { hojaPalabras } from './palabras.js';

const GRANO = '<div class="rd-grano-caja" aria-hidden="true"><div class="rd-grano"><svg viewBox="-80 -92 160 184" preserveAspectRatio="none"><path transform="rotate(-14)" d="M0 -82C55 -82 72 -22 64 22C56 64 29 82 0 82C-29 82 -56 64 -64 22C-72 -22 -55 -82 0 -82Z"/></svg></div></div>';

/** Las fuentes de un capítulo: un punto de color por certeza y, si hay, el enlace. */
export const htmlFuentes = (c) => `<ul class="guia-fuentes">${c.fuentes.map((f) => `<li><i class="cert ${f.cert}" role="img" aria-label="${CERTEZA[f.cert]}"></i><span>${f.texto}${f.cita ? ` ${f.url ? `<a href="${f.url}" target="_blank" rel="noopener">${esc(f.cita)}</a>` : esc(f.cita)}.` : ''}</span></li>`).join('')}</ul>`;

export function guiaPantalla(params, nav) {
  const c = params.cap ? capitulo(params.cap) : null;
  const atras = params.desde ?? (c ? 'Cómo piensa Gofio' : 'Ajustes');
  const cuerpo = c
    ? `<div class="guia-cap">${c.parrafos.map((p) => `<p>${p}</p>`).join('')}
        ${c.id === 'molienda' ? '<button class="enlace guia-palabras" type="button" data-palabras>Todas las palabras de Gofio</button>' : ''}
        <div class="guia-de"><span class="pq-etq">De dónde sale</span>${htmlFuentes(c)}</div>
        ${(() => { const k = CAPITULOS.indexOf(c), sig = CAPITULOS[k + 1]; return sig ? `<button class="guia-sig" type="button" data-cap="${sig.id}"><span><small>Siguiente</small><b>${esc(sig.titulo)}</b></span>${icono('sigue')}</button>` : ''; })()}
      </div>`
    : `<ol class="guia-indice">${CAPITULOS.map((x, k) => `<li><button type="button" data-cap="${x.id}"><b class="cifra num">${k + 1}</b><span><b>${esc(x.titulo)}</b><small>${esc(x.sub)}</small></span>${icono('sigue', 'class="flecha-der"')}</button></li>`).join('')}</ol>
      <p class="guia-web">También en <b>gofio.sergiolearns.com/guia</b></p>`;
  const nodo = el(`<section class="ejercicio rd-casa rd-guia" aria-labelledby="titulo-guia">
    ${GRANO}
    <div class="rd-cab">
      <div class="serie-cabeza"><button class="volver" type="button" data-volver>${icono('atras')}${esc(atras)}</button></div>
      <h1 class="titular serie-titulo" id="titulo-guia">${c ? `${esc(c.titulo)}.` : 'Cómo piensa Gofio.'}</h1>
    </div>
    ${cuerpo}
    ${PIE_VOLVER}
  </section>`);
  nodo.querySelector('[data-volver]').onclick = () => nav.volver();
  nodo.querySelectorAll('[data-cap]').forEach((b) => { b.onclick = () => { vibrar(); nav.ir('guia', { cap: b.dataset.cap, desde: c ? 'Cómo piensa Gofio' : undefined }); }; });
  nodo.querySelector('[data-palabras]')?.addEventListener('click', () => hojaPalabras());
  return {
    nodo, clara: true, pestana: null, cinta: false,
    alEntrar({ refresco } = {}) {
      const medir = () => colocarGrano(nodo, '.rd-cab', { lista: true }); medir(); requestAnimationFrame(medir);
      if (refresco || reduceMovimiento()) return;
      nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' });
      escalonar(nodo.querySelectorAll('.rd-cab > *, .guia-indice li, .guia-cap > *'), { desde: 60, retraso: 30 });
    },
  };
}
