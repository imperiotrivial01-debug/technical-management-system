self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  // Não faz cache das chamadas à API do Notion nem do servidor de horário
  if (event.request.url.includes('/api/') || event.request.url.includes('worldtimeapi.org')) {
    return;
  }
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
