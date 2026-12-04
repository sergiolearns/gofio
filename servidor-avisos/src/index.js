// Gofio · servidor de los avisos del descanso (G90). Un Worker gratuito de Cloudflare con un Durable Object por móvil.
// Solo guarda, mientras dura un descanso, la dirección de avisos del móvil (la da Apple: un enlace opaco) y los dos avisos
// (hora y texto). Los manda a su hora con Web Push (RFC 8030, cifrado RFC 8291, VAPID RFC 8292) y los borra.
// Las claves VAPID se generan aquí dentro la primera vez y nunca salen del servidor (la pública sí: la pide la app).
//
// Rutas: GET /clave · POST /programar {sub, avisos:[{en, titulo, cuerpo, ir?}]} · POST /cancelar {endpoint}
//        POST /semanal {sub, aviso:{en, titulo, cuerpo}} · POST /semanal-quitar {endpoint}   (v1.0, el aviso del domingo)
// «ir» dice a qué paso abre la app al tocar el aviso; solo vale uno de la lista IRES (G117).
// /cancelar (al volver a la app) borra solo los del descanso: el del domingo se queda hasta su hora.
// Los POST llegan como texto plano (sendBeacon), así no necesitan permiso previo del navegador.

import { DurableObject } from 'cloudflare:workers';
import { cifrar, firmarVapid, generarClaves } from './webpush.js';
import { avisosDelDescanso, avisoSemanal, repartir } from './agenda.js';

const ORIGENES = ['https://gofio.sergiolearns.com', 'http://localhost:8765'];
const SUJETO = 'https://gofio.sergiolearns.com';

const cors = (origen) => ({
  'Access-Control-Allow-Origin': ORIGENES.includes(origen) ? origen : ORIGENES[0],
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin',
});
const json = (datos, origen, estado = 200) => new Response(JSON.stringify(datos), { status: estado, headers: { 'Content-Type': 'application/json', ...cors(origen) } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origen = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(origen) });
    if (req.method === 'GET' && url.pathname === '/clave') {
      const claves = env.AVISOS.get(env.AVISOS.idFromName('claves'));
      return json({ clave: await claves.clavePublica() }, origen);
    }
    if (req.method !== 'POST') return json({ error: 'ruta' }, origen, 404);
    if (origen && !ORIGENES.includes(origen)) return json({ error: 'origen' }, origen, 403);
    let d;
    try { d = JSON.parse(await req.text()); } catch { return json({ error: 'json' }, origen, 400); }
    const endpoint = d?.sub?.endpoint ?? d?.endpoint;
    if (!valido(endpoint)) return json({ error: 'endpoint' }, origen, 400);
    const movil = env.AVISOS.get(env.AVISOS.idFromName('m:' + endpoint));
    if (url.pathname === '/cancelar') { await movil.cancelar(); return json({ ok: true }, origen); }
    if (url.pathname === '/semanal-quitar') { await movil.quitarSemanal(); return json({ ok: true }, origen); }
    const k = d.sub?.keys;
    if (!k?.p256dh || !k?.auth) return json({ error: 'datos' }, origen, 400);
    const sub = { endpoint, p256dh: k.p256dh, auth: k.auth };
    if (url.pathname === '/programar') {
      const avisos = avisosDelDescanso(d.avisos);
      if (!avisos.length) return json({ error: 'datos' }, origen, 400);
      await movil.programar(sub, avisos);
      return json({ ok: true }, origen);
    }
    if (url.pathname === '/semanal') {
      const aviso = avisoSemanal({ ...d.aviso, ir: 'revision' });
      if (!aviso) return json({ error: 'datos' }, origen, 400);
      await movil.semanal(sub, aviso);
      return json({ ok: true }, origen);
    }
    return json({ error: 'ruta' }, origen, 404);
  },
};

// Solo direcciones de los servicios de avisos conocidos (Apple, Google, Mozilla, Microsoft): el servidor no llama a cualquier sitio.
function valido(e) {
  try {
    const u = new URL(e);
    return u.protocol === 'https:' && /(^|\.)(push\.apple\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(u.hostname);
  } catch { return false; }
}

export class Avisos extends DurableObject {
  // El objeto «claves» guarda el par VAPID; los demás, uno por móvil, guardan su descanso en curso.
  async clavePublica() {
    let c = await this.ctx.storage.get('vapid');
    if (!c) { c = await generarClaves(); await this.ctx.storage.put('vapid', c); }
    return c.publica;
  }
  // Lo del descanso y lo del domingo se guardan por separado: volver a la app borra lo primero, no lo segundo.
  async programar(sub, avisos) {
    await this.ctx.storage.put({ sub, avisos });
    await this.ponerAlarma();
  }
  async semanal(sub, aviso) {
    await this.ctx.storage.put({ sub, semanal: aviso });
    await this.ponerAlarma();
  }
  async cancelar() { await this.ctx.storage.delete('avisos'); await this.ponerAlarma(); }
  async quitarSemanal() { await this.ctx.storage.delete('semanal'); await this.ponerAlarma(); }
  async ponerAlarma() {
    const avisos = (await this.ctx.storage.get('avisos')) ?? [], semanal = (await this.ctx.storage.get('semanal')) ?? null;
    const { alarma } = repartir({ avisos, semanal }, -Infinity);
    if (alarma == null) { await this.ctx.storage.deleteAll(); await this.ctx.storage.deleteAlarm(); return; }   // nada se queda guardado
    await this.ctx.storage.setAlarm(alarma);
  }
  async alarm() {
    const sub = await this.ctx.storage.get('sub');
    const r = repartir({ avisos: (await this.ctx.storage.get('avisos')) ?? [], semanal: (await this.ctx.storage.get('semanal')) ?? null });
    if (!sub) { await this.ctx.storage.deleteAll(); return; }
    const claves = this.env.AVISOS.get(this.env.AVISOS.idFromName('claves'));
    const vapid = await claves.claveCompleta();
    for (const a of r.toca) {
      let res;
      try { res = await enviar(sub, { titulo: a.titulo, cuerpo: a.cuerpo, ...(a.ir ? { ir: a.ir } : {}) }, vapid, a.ir === 'revision' ? 43200 : 120); } catch { continue; } // sin red: ese aviso se pierde, nada más
      if (res.status === 404 || res.status === 410) { await this.ctx.storage.deleteAll(); return; } // el móvil ya no está suscrito
    }
    if (r.alarma == null) { await this.ctx.storage.deleteAll(); return; }   // nada se queda guardado
    await this.ctx.storage.put({ avisos: r.avisos });
    if (r.semanal) await this.ctx.storage.put('semanal', r.semanal); else await this.ctx.storage.delete('semanal');
    await this.ctx.storage.setAlarm(r.alarma);
  }
  async claveCompleta() { await this.clavePublica(); return this.ctx.storage.get('vapid'); }
}

// TTL: el del descanso caduca a los 2 minutos (si llega tarde ya no sirve); el del domingo aguanta 12 horas.
async function enviar(sub, datos, vapid, ttl = 120) {
  const cuerpo = await cifrar(new TextEncoder().encode(JSON.stringify(datos)), sub.p256dh, sub.auth);
  const aud = new URL(sub.endpoint).origin;
  const jwt = await firmarVapid(aud, SUJETO, vapid);
  return fetch(sub.endpoint, {
    method: 'POST', body: cuerpo,
    headers: { 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: ttl > 120 ? 'normal' : 'high',
      Authorization: `vapid t=${jwt}, k=${vapid.publica}` },
  });
}
