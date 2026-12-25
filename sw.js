// Erzeugt von werkzeug/bauen.mjs. Hält das ganze Spiel offline bereit; neue Fassungen warten, bis die Seite neu geladen wird.
const NAME = 'glibberalarm-7ba899ad';
const DATEIEN = [
  "./",
  "css/fonts.css",
  "css/style.css",
  "fonts/grandstander.woff2",
  "fonts/londrina-400.woff2",
  "fonts/londrina-900.woff2",
  "img/karte-grotte.webp",
  "img/karte-herbst.webp",
  "img/karte-kuerbis.webp",
  "img/karte-schnee.webp",
  "img/karte-strand.webp",
  "img/karte-teich.webp",
  "img/karte-vulkan.webp",
  "img/karte-wiese.webp",
  "img/symbol-180.png",
  "img/symbol-192.png",
  "img/symbol-512.png",
  "img/symbol-rand-512.png",
  "js/app/audio.js",
  "js/app/bot.js",
  "js/app/demo.js",
  "js/app/session.js",
  "js/app/store.js",
  "js/art/fusion-art.js",
  "js/art/fx-art.js",
  "js/art/glibber.js",
  "js/art/heroes.js",
  "js/art/ink.js",
  "js/art/pose.js",
  "js/data/enemies.js",
  "js/data/fusion.js",
  "js/data/maps.js",
  "js/data/perks.js",
  "js/data/rounds.js",
  "js/data/towers.js",
  "js/gfx/atlas.js",
  "js/gfx/props.js",
  "js/gfx/stage.js",
  "js/gfx/view.js",
  "js/gfx/world.js",
  "js/main.js",
  "js/net/config.js",
  "js/net/lobby.js",
  "js/net/room.js",
  "js/net/transport.js",
  "js/sim/math.js",
  "js/sim/path.js",
  "js/sim/sim.js",
  "js/ui/dom.js",
  "js/ui/icons.js",
  "js/ui/screens.js",
  "js/version.js",
  "manifest.webmanifest",
  "vendor/firebase.js",
  "vendor/three.js"
];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(DATEIEN.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('glibberalarm-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'weiter') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const seite = e.request.mode === 'navigate'; if (seite && !new URL('./', location).pathname.startsWith(u.pathname.replace(/index\.html$/, ''))) return;
  e.respondWith(caches.open(NAME).then(c => c.match(seite ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
