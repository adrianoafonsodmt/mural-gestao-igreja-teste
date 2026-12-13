const CACHE_NAME = 'mural-igreja-teste-shell-v1';
const SHELL = ['./', './index.html', './estilo.css', './modern-ui.css', './app.js', './dados.js', './funcoes.js', './departamentos.js', './lideres.js', './mural.js', './escalas.js', './louvor.js', './midia.js', './usuarios.js', './ebd.js', './membros.js', './login.js', './supabase.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL.map(path => new Request(path, {cache:'reload'})))).catch(err => console.warn('Falha parcial ao armazenar arquivos offline:', err)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('mural-igreja-teste-') && k !== CACHE_NAME).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then(cache => cache.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then(cached => cached || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
