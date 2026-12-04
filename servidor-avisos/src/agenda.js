// Gofio · lo que decide el servidor de los avisos, sin red ni almacenamiento (para poder probarlo con node --test).
// Dos clases de aviso por móvil: los del descanso (dos como mucho, de hasta 20 minutos; se borran al volver a la app,
// G79, G90) y, desde la v1.0, el del domingo (uno solo, hasta 8 días antes; G199-G201). Nada más.

export const MAX_AVISOS = 2;              // G79: dos como mucho por descanso
export const MAX_ADELANTO = 20 * 60e3;    // un descanso no pasa de 20 minutos
export const MAX_SEMANAL = 8 * 24 * 3600e3; // el del domingo, como mucho a 8 días
export const MAX_TEXTO = 140;
export const IRES = ['como', 'serie', 'revision']; // los únicos pasos a los que un aviso puede abrir la app

const limpio = (a, ahora) => ({ en: Math.max(a.en, ahora), titulo: String(a.titulo ?? '').slice(0, MAX_TEXTO), cuerpo: String(a.cuerpo ?? '').slice(0, MAX_TEXTO), ...(IRES.includes(a.ir) ? { ir: a.ir } : {}) });

/** Los avisos de un descanso que valen: hora dentro de los próximos 20 minutos (o de hace menos de uno), con su texto. */
export function avisosDelDescanso(lista, ahora = Date.now()) {
  return (Array.isArray(lista) ? lista : []).slice(0, MAX_AVISOS)
    .filter((a) => Number.isFinite(a?.en) && a.en <= ahora + MAX_ADELANTO && a.en >= ahora - 60e3)
    .map((a) => limpio(a, ahora));
}
/** El aviso del domingo, si vale: en el futuro y a 8 días como mucho. */
export function avisoSemanal(a, ahora = Date.now()) {
  if (!Number.isFinite(a?.en) || a.en <= ahora || a.en > ahora + MAX_SEMANAL) return null;
  return limpio(a, ahora);
}
/** Qué toca mandar ahora y qué queda guardado (con la hora de la siguiente alarma, o null si no queda nada). */
export function repartir({ avisos = [], semanal = null }, ahora = Date.now()) {
  const toca = avisos.filter((a) => a.en <= ahora + 500);
  const quedan = avisos.filter((a) => a.en > ahora + 500);
  let sigue = semanal;
  if (semanal && semanal.en <= ahora + 500) { toca.push(semanal); sigue = null; }
  const horas = [...quedan.map((a) => a.en), ...(sigue ? [sigue.en] : [])];
  return { toca, avisos: quedan, semanal: sigue, alarma: horas.length ? Math.min(...horas) : null };
}
