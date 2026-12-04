// Avisos del descanso si sales de la app (G72, G73, G79, G90). En el iPhone una app web solo puede avisar con
// Web Push, y alguien tiene que mandar el aviso a su hora: un Worker gratuito de Cloudflare (servidor-avisos/).
//
// Qué viaja al servidor, y solo si los avisos están encendidos y sales de la app en mitad de un descanso:
//  · la dirección de avisos que da Apple (un enlace opaco, sin tu nombre) con sus dos claves de cifrado;
//  · la hora de cada aviso (dos como mucho: al salir y al acabar) y su texto («Embúllate.», «Te toca…»);
//  · con una serie en marcha (Moliendo, G117), un solo aviso «¿Hecha?» a los 3 minutos, y a qué paso abre («como»).
// Nada más: ni historial, ni pesos guardados, ni comidas. El servidor lo borra al enviarlo o al volver tú a la app.
// v1.0 (G199-G201) · Y, si activas «Avísame los domingos», un aviso a la semana: la hora del próximo domingo a las 20:00
// y su texto («Tu semana, en un vistazo. Y guarda la copia…»). Se renueva cada vez que abres la app.
// Sin servidor (o sin conexión) no pasa nada: el descanso sigue contando igual dentro de la app.
import * as G from './cerebro/index.js';
import { ajuste, ponerAjuste } from './logica.js';

/** Dirección del Worker en la cuenta de Cloudflare de Sergio (desplegado el 17 nov 2026; guía en servidor-avisos/LEEME.md). */
export const SERVIDOR = 'https://gofio-avisos.sergio-medina-ospina.workers.dev';

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

/** ¿Puede este móvil recibir avisos? En el iPhone, solo con la app instalada en la pantalla de inicio (iOS 16.4+). */
export function avisosPosibles() {
  return !!SERVIDOR && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}
export const avisosActivos = () => avisosPosibles() && ajuste('avisos') === true && Notification.permission === 'granted';

/** Pide permiso y se suscribe (tiene que llamarse dentro de un toque: iOS solo pregunta así). Devuelve un texto si no se pudo. */
async function pedirPermiso() {
  if (!SERVIDOR) return 'Falta montar el servidor de los avisos.';
  if (!avisosPosibles()) return navigator.standalone === false ? 'Abre Gofio desde el icono de la pantalla de inicio.' : 'Este móvil no admite avisos de apps web.';
  // G104 · Al cerrarse la pregunta de iOS, el iPhone vuelve a pintar la barra de arriba con el color de fondo de la página
  // (en Ajustes, harina) y se queda así hasta cerrar la app. Mientras pregunta, el fondo es millo, como al abrir (G65).
  const raiz = document.documentElement;
  raiz.style.backgroundColor = '#D4922B';
  const devolver = () => setTimeout(() => { raiz.style.backgroundColor = window.gofioFondo || ''; }, 1500);
  let permiso;
  try { permiso = await Notification.requestPermission(); } finally { devolver(); }
  if (permiso !== 'granted') return 'Sin permiso para avisar. Se cambia en Ajustes del iPhone → Notificaciones → Gofio.';
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const r = await fetch(`${SERVIDOR}/clave`);
      if (!r.ok) throw new Error('clave');
      const { clave } = await r.json();
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deB64url(clave) });
    }
    return null;
  } catch {
    return 'No se pudo hablar con el servidor de los avisos. Prueba con conexión.';
  }
}
/** Enciende los avisos del descanso. */
export async function encenderAvisos() {
  const fallo = await pedirPermiso();
  if (!fallo) await ponerAjuste('avisos', true);
  return fallo;
}
// La suscripción se quita solo si ya no queda ningún aviso encendido (ni el del descanso ni el del domingo).
async function soltarSiNada() {
  if (ajuste('avisos') === true || ajuste('avisoDomingo') === true) return;
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); await sub?.unsubscribe(); } catch { /* da igual */ }
}
export async function apagarAvisos() {
  await ponerAjuste('avisos', false);
  await soltarSiNada();
}

// ── v1.0 · El aviso del domingo (G199-G201) ──
export const domingoActivo = () => avisosPosibles() && ajuste('avisoDomingo') === true && Notification.permission === 'granted';
/** Enciende el aviso del domingo (dentro de un toque). Devuelve un texto si no se pudo. */
export async function encenderDomingo() {
  const fallo = await pedirPermiso();
  if (fallo) return fallo;
  await ponerAjuste('avisoDomingo', true);
  await programarDomingo();
  return null;
}
export async function apagarDomingo() {
  await ponerAjuste('avisoDomingo', false);
  const s = await suscripcion();
  if (s) mandar('/semanal-quitar', { endpoint: s.endpoint });
  await soltarSiNada();
}
/** Pide al servidor el aviso del próximo domingo a las 20:00, con los días que tendrá entonces tu copia. */
export async function programarDomingo() {
  if (!SERVIDOR || !domingoActivo()) return;
  const s = await suscripcion(); if (!s) return;
  const en = G.proximoDomingo(new Date());
  const ultima = ajuste('ultimaCopia');
  const fechaEn = `${en.getFullYear()}-${String(en.getMonth() + 1).padStart(2, '0')}-${String(en.getDate()).padStart(2, '0')}`;
  const dias = ultima ? G.diasEntre(G.hoyLocal(new Date(ultima)), fechaEn) : null;
  const { titulo, cuerpo } = G.textoDomingo(dias);
  mandar('/semanal', { sub: s, aviso: { en: en.getTime(), titulo, cuerpo } });
}

async function suscripcion() {
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); return sub ? sub.toJSON() : null; } catch { return null; }
}
// sendBeacon con texto plano: llega aunque iOS congele la app justo después (y no necesita permiso previo del servidor).
function mandar(ruta, datos) {
  const cuerpo = new Blob([JSON.stringify(datos)], { type: 'text/plain' });
  try { if (navigator.sendBeacon?.(`${SERVIDOR}${ruta}`, cuerpo)) return; } catch { /* sigue */ }
  fetch(`${SERVIDOR}${ruta}`, { method: 'POST', body: cuerpo, keepalive: true, mode: 'cors' }).catch(() => {});
}

// El descanso en curso, tal como lo ve la pantalla del descanso (lo pone y lo quita ella).
let descanso = null; // { hasta: ms, frase: '…', siguiente: 'Te toca la serie 2 de prensa: 180 × 12.' }
let programado = false;
let sub = null;
export function descansoEnCurso(d) {
  descanso = d;
  if (!d) { cancelar(); return; }
  if (avisosActivos() && !sub) suscripcion().then((x) => { sub = x; });   // ya a mano antes de salir de la app
}

async function alSalir() {
  if (!descanso || programado || !avisosActivos()) return;
  const quedan = descanso.hasta - Date.now();
  if (quedan < 5000) return;                                   // ya casi está: no hace falta avisar
  sub = sub ?? await suscripcion(); if (!sub) return;
  const m = Math.floor(quedan / 60000), s = Math.round((quedan % 60000) / 1000);
  // G79: dos avisos como mucho. Al salir, cuánto queda; al acabar, la frase de la reanimación y la siguiente serie.
  mandar('/programar', { sub, avisos: [
    { en: Date.now(), titulo: 'Respira.', cuerpo: `Quedan ${m}:${String(s).padStart(2, '0')}. Te aviso al acabar.` },
    { en: descanso.hasta, titulo: descanso.frase || 'Embúllate.', cuerpo: descanso.siguiente || '¡A la brega!', ir: 'serie' },
  ] });
  programado = true;
}
function cancelar() {
  if (!programado || !sub) return;
  programado = false;
  mandar('/cancelar', { endpoint: sub.endpoint });
}

// G117 · Moliendo: si sales de la app con una serie en marcha, un aviso «¿Hecha?» a los 3 min. Tocarlo abre «¿Cómo fue?».
let molida = null; // { hasta, titulo, cuerpo }
export function molienda(m) {
  molida = m;
  if (!m) { if (!descanso) cancelar(); return; }
  if (avisosActivos() && !sub) suscripcion().then((x) => { sub = x; });
}
async function alSalirMoliendo() {
  if (!molida || descanso || programado || !avisosActivos()) return;
  sub = sub ?? await suscripcion(); if (!sub) return;
  mandar('/programar', { sub, avisos: [{ en: Math.max(Date.now() + 60000, molida.hasta), titulo: molida.titulo, cuerpo: molida.cuerpo, ir: 'como' }] });
  programado = true;
}

export function iniciarAvisos() {
  if (!SERVIDOR) return;
  setTimeout(programarDomingo, 1500);   // v1.0 · cada vez que abres la app, el del próximo domingo, con el texto al día
  document.addEventListener('visibilitychange', () => { if (document.hidden) { alSalir(); alSalirMoliendo(); } else cancelar(); });
  addEventListener('pagehide', () => { alSalir(); alSalirMoliendo(); });
}
export { b64url };
