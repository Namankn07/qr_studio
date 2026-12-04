self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Android Share Menu se POST request (Photo / PDF / Link) handle karein
  if (url.pathname === '/share-target' && event.request.method === 'POST') {
    event.respondWith(
      (async () => {
        const formData = await event.request.formData();
        const mediaFile = formData.get('media');

        // Case 1: Photo ya PDF share hui hai
        if (mediaFile && mediaFile.size > 0) {
          const cache = await caches.open('qr-share-target-v1');
          const headers = new Headers({
            'Content-Type': mediaFile.type || 'application/octet-stream',
            'X-File-Name': encodeURIComponent(mediaFile.name || 'shared_file'),
          });
          await cache.put('/shared-media-file', new Response(mediaFile, { headers }));
          return Response.redirect('/?shared_file=1', 303);
        }

        // Case 2: YouTube / Instagram Link share hua hai
        const rawText = `${formData.get('url') || ''} ${formData.get('text') || ''} ${formData.get('title') || ''}`;
        const match = rawText.match(/https?:\/\/[^\s]+/i);
        if (match) {
          return Response.redirect(`/?shared_url=${encodeURIComponent(match[0])}`, 303);
        }

        return Response.redirect('/', 303);
      })()
    );
    return;
  }

  // Baaki normal GET requests ke liye aapka purana offline fallback
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});