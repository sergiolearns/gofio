// Service worker de Gofio: guarda la app para que funcione sin conexión (en el sótano del gimnasio).
// Al publicar una versión nueva se cambia VERSION; la app avisa y el usuario decide cuándo actualizar.
const VERSION = 'gofio-1.2.12';
const ARCHIVOS = [
  './', 'index.html', 'legal.html', 'guia.html', 'manifest.webmanifest',
  'css/variables.css', 'css/app.css',
  'letras/bricolage-grotesque-latin.woff2', 'letras/bricolage-condensada-latin.woff2', 'letras/hanken-grotesk-latin.woff2',
  'iconos/apple-touch-icon.png', 'iconos/favicon-32.png', 'iconos/icono.svg', 'iconos/icono-192.png', 'iconos/icono-512.png',
  'iconos/icono-maskable-192.png', 'iconos/icono-maskable-512.png',
  'iconos/disco-millo.svg', 'iconos/disco-negro.svg', 'iconos/disco-negro-solo-gofio.svg', 'iconos/disco-sello-almagre.svg', 'iconos/gofio-logo-oscuro.svg', 'iconos/gofio-logo-claro.svg',
  'css/alma.css', 'css/comida.css', 'css/rediseno.css', 'js/app.js', 'js/datos.js', 'js/logica.js', 'js/ui.js', 'js/sonidos.js', 'js/avisos.js', 'js/amoler.js',
  'js/pantallas/index.js', 'js/pantallas/hoy.js', 'js/pantallas/serie.js', 'js/pantallas/hecho.js', 'js/pantallas/semana.js',
  'js/pantallas/ajustes.js', 'js/pantallas/bienvenida.js', 'js/pantallas/progreso.js', 'js/pantallas/tostar.js', 'js/pantallas/libreta.js', 'js/pantallas/ejercicio.js', 'js/cuerpo.js', 'js/pantallas/molienda.js', 'js/reordenar.js',
  'js/cerebro/index.js', 'js/cerebro/musculos.js', 'js/cerebro/fechas.js', 'js/cerebro/ejercicios.js', 'js/cerebro/plantilla.js',
  'js/cerebro/volumen.js', 'js/cerebro/esfuerzo.js', 'js/cerebro/progresion.js', 'js/cerebro/vuelta.js', 'js/cerebro/planificador.js',
  'js/cerebro/dia-malo.js', 'js/cerebro/sustituciones.js', 'js/cerebro/constancia.js', 'js/cerebro/generador.js', 'js/cerebro/fuerza.js', 'js/cerebro/marcha.js',
  'js/cerebro/molinero.js', 'js/cerebro/animos.js', 'js/cerebro/tostar.js', 'js/cerebro/comida.js', 'js/cerebro/recuperacion.js',
  // v0.3 · Comida y peso
  'js/pantallas/comida.js', 'js/pantallas/peso.js', 'js/pantallas/olla.js', 'js/pantallas/escanear.js', 'js/pantallas/miscosas.js', 'js/pantallas/moliendas.js',
  'js/comida/cocina.js', 'js/comida/dibujos.js', 'js/comida/piezas.js', 'js/comida/fuego.js', 'js/comida/etiqueta.js', 'js/comida/leer-etiqueta.js',
  'datos/alimentos.json',
  // v0.4 · Pasos y predicciones
  'css/pasos.css', 'js/pasos.js', 'js/cerebro/pasos.js', 'js/cerebro/predicciones.js', 'js/cerebro/revision.js',
  'js/pantallas/pasos.js', 'js/pantallas/futuro.js', 'js/pantallas/revision.js',
  // v1.0 · Pulir
  'css/pulir.css', 'css/v11.css', 'css/v12.css', 'js/porque.js', 'js/guia.js', 'js/pantallas/guia.js', 'js/compartir.js', 'js/cerebro/ajustar.js', 'js/cerebro/ideas.js', 'js/pantallas/libre.js', 'css/presentacion.css', 'js/presentacion.js', 'presentacion/qr.svg', 'js/cerebro/nivel.js', 'js/cerebro/csv.js', 'js/pantallas/rutina.js', 'js/pantallas/palabras.js',
];
// Lo pesado (el lector de códigos, el de etiquetas y los productos del súper) no va en la instalación: se guarda la
// primera vez que se usa, en una caché que no se borra al cambiar de versión (el nombre del archivo lleva la fecha).
const AL_USARLO = /\/vendor\/|\/datos\/super-/;
self.addEventListener('install', (e) => {
  // Cada archivo, pedido de nuevo a la red y no a la caché del navegador: GitHub Pages deja los archivos 10 minutos en
  // caché y, sin esto, una versión nueva podía guardarse con piezas de la anterior (G97).
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('gofio-') && k !== VERSION && !k.startsWith('gofio-vendor-')).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'saltar') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // La página (index.html), G99: al volver a la app tras un rato, iOS a veces la recarga y todo lo que tarde la página en
  // llegar se ve en negro (con la barra millo arriba). Así que sale al momento la guardada, que ya trae la cortinilla, y
  // la de la red se guarda para la próxima vez. Si no hay guardada (la primera vez), de la red. Las versiones nuevas
  // siguen poniéndose solas al abrir (G93): la página nueva llega con su service worker nuevo.
  // v1.0.1: «Lo legal» es otra página; se pide a la red (siempre la última) y, sin conexión, la guardada.
  if (e.request.mode === 'navigate' && url.pathname.endsWith('/legal.html')) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => caches.match('legal.html')));
    return;
  }
  // v1.2 · La guía, igual: la última de la red; sin conexión, la guardada.
  if (e.request.mode === 'navigate' && /\/guia(\.html)?\/?$/.test(url.pathname)) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => caches.match('guia.html')));
    return;
  }
  if (e.request.mode === 'navigate') {
    const red = fetch(e.request, { cache: 'no-cache' }).then((r) => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSION).then((c) => c.put('index.html', copia)); }
      return r;
    });
    e.waitUntil(red.catch(() => {}));
    e.respondWith(caches.match('index.html').then((r) => r || red).catch(() => red));
    return;
  }
  // El resto, primero lo guardado (rápido y sin conexión en el sótano del gimnasio).
  if (AL_USARLO.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((x) => {
      if (x.ok) { const copia = x.clone(); caches.open('gofio-vendor-1').then((c) => c.put(e.request, copia)); }
      return x;
    })));
    return;
  }
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});

// ── Avisos del descanso (G90): el servidor solo manda el texto; el aviso lo enseña la app. Suena el de iOS. ──
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { titulo: e.data?.text?.() }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Gofio', {
    body: d.cuerpo || '', tag: d.ir === 'revision' ? 'gofio-semana' : 'gofio-descanso', renotify: true,
    icon: 'iconos/icono-192.png', badge: 'iconos/icono-192.png', data: { url: './', ir: d.ir ?? null },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  // G117 · El aviso abre el paso exacto: «¿Hecha?» → «¿Cómo fue?»; v1.0: el del domingo, la revisión de la semana. Con la app abierta se le dice por mensaje; si no, por la URL.
  const ir = ['como', 'serie', 'revision'].includes(e.notification.data?.ir) ? e.notification.data.ir : null;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    const w = ws.find((c) => 'focus' in c);
    if (w) { if (ir) w.postMessage({ gofioIr: ir }); return w.focus(); }
    return self.clients.openWindow(ir ? `./?ir=${ir}` : './');
  }));
});
