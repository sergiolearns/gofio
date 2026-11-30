// Mis alimentos y ollas (Ajustes → Comida): lo tuyo, para cambiarlo o borrarlo. Lo ya apuntado no cambia.
import { el, esc, icono, confirmar, escalonar, reduceMovimiento, colocarGrano, GRANO_GRANDE, PIE_VOLVER } from '../ui.js';
import * as C from '../comida/cocina.js';
import { estado } from '../logica.js';
import { dibujo } from '../comida/dibujos.js';
import { nuevoAlimento } from './comida.js';

export function misCosasPantalla(_, nav) {
  const nodo = el('<section class="comida rd-casa rd-tuyo col" aria-labelledby="titulo-tuyo"></section>');
  const medir = () => { if (nodo.isConnected) colocarGrano(nodo, '.rd-cab', { lista: true }); };
  function pintar() {
    const ollas = C.misCosas().filter((a) => a.olla), mios = C.misCosas().filter((a) => !a.olla);
    const fila = (a, sub) => `<li><span class="c-dib" aria-hidden="true">${dibujo(a.dib, { tam: 32 })}</span><button class="t-abrir" type="button" data-abrir="${esc(a.id)}"><b>${esc(a.nombre)}</b><small>${esc(sub)}</small></button><button class="c-borrar" type="button" data-borrar="${esc(a.id)}" aria-label="Borrar ${esc(a.nombre)}">Borrar</button></li>`;
    nodo.innerHTML = `${GRANO_GRANDE}<div class="rd-cab"><div class="serie-cabeza"><button class="volver" type="button" data-volver>${icono('atras')}Ajustes</button></div>
      <h1 class="titular c-tit" id="titulo-tuyo">Lo tuyo.</h1></div>
      <h2 class="p-h2 primero">Tus ollas</h2>${ollas.length ? `<ul class="t-lista">${ollas.map((a) => fila(a, `${a.olla.ingredientes.length} ${a.olla.ingredientes.length === 1 ? 'ingrediente' : 'ingredientes'}.${a.olla.pesoCocinado ? ` ${Math.round(a.por100.kcal)} kcal por 100 g.` : a.olla.raciones ? ` ${a.olla.raciones} raciones.` : ''}`)).join('')}</ul>` : '<p class="c-vacio">Aún ninguna. Se hacen desde «Apuntar comida».</p>'}
      <h2 class="p-h2">Tus alimentos</h2>${mios.length ? `<ul class="t-lista">${mios.map((a) => fila(a, `${[a.marca, C.FUENTE[a.fuente] ?? 'Tuyo'].filter(Boolean).join(', ')}. ${Math.round(a.por100.kcal)} kcal por 100 g.`)).join('')}</ul>` : '<p class="c-vacio">Aún ninguno.</p>'}${PIE_VOLVER}`;
    nodo.querySelector('[data-volver]').addEventListener('click', () => nav.volver());
    nodo.querySelectorAll('[data-abrir]').forEach((b) => b.addEventListener('click', () => {
      const a = C.misCosas().find((x) => x.id === b.dataset.abrir); if (!a) return;
      if (a.olla) nav.ir('olla', { id: a.id });
      else nuevoAlimento({ alimento: estado.alimentos.find((x) => x.id === a.id), alGuardar: pintar });
    }));
    nodo.querySelectorAll('[data-borrar]').forEach((b) => b.addEventListener('click', async () => {
      const a = C.misCosas().find((x) => x.id === b.dataset.borrar); if (!a) return;
      if (!(await confirmar({ titulo: `¿Borrar «${a.nombre}»?`, texto: 'Lo que ya apuntaste se queda como estaba.', si: 'Borrar', peligro: true }))) return;
      if (a.olla) await C.borrarOlla(a.id); else await C.borrarAlimento(a.id);
      // La fila se va hacia un lado antes de repintar.
      const li = b.closest('li');
      if (li && !reduceMovimiento()) await li.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-36px)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      pintar();
    }));
    medir();
  }
  pintar();
  return {
    nodo, clara: true, cinta: false, alMostrar: pintar,
    alEntrar({ refresco } = {}) {
      medir(); requestAnimationFrame(medir);
      if (refresco || reduceMovimiento()) return;
      const sal = 'cubic-bezier(.22,1,.36,1)';
      nodo.querySelector('.rd-grano')?.animate([{ transform: 'translateY(-46px) rotate(-5deg)' }, { transform: 'none' }], { duration: 620, easing: sal });
      nodo.querySelectorAll('.rd-cab > *').forEach((x, k) => x.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 60 + k * 60, easing: sal, fill: 'backwards' }));
      escalonar(nodo.querySelectorAll('.p-h2, .t-lista li, .c-vacio'), { desde: 180, retraso: 40 });
    },
  };
}
