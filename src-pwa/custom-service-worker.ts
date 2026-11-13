declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | PrecacheEntry)[] };

import { clientsClaim, setCacheNameDetails, cacheNames } from 'workbox-core';
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching';
import type { PrecacheEntry } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { NetworkOnly } from 'workbox-strategies';

setCacheNameDetails({ prefix: '26f-account', suffix: 'cutover-1' });
clientsClaim();
const cutoverCacheName = `26f-cutover-state:${self.registration.scope}`;
const cutoverMarker = new URL('__26f_account_cutover_v1__', self.registration.scope).href;
let legacyCutover = false;

// Legacy pages have no working update handler. Activate once for this exact
// registration scope; future updates retain the explicit prompted-update flow.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cutoverCacheName);
    legacyCutover = Boolean(self.registration.active) && !await cache.match(cutoverMarker);
    if (legacyCutover) await self.skipWaiting();
  })());
});

const sensitivePath = /(?:^|\/)(?:api\/auth|v1|cadence|account|authorize)(?:\/|$)/;
// Register before precaching or app-shell routing. Auth/profile/product/cloud
// responses, including same-origin proxies, may never use a cache fallback.
for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const) {
  registerRoute(({ url }) => sensitivePath.test(url.pathname), new NetworkOnly({ fetchOptions: { cache: 'no-store' } }), method);
}

precacheAndRoute(self.__WB_MANIFEST.filter(entry => !sensitivePath.test(new URL(typeof entry === 'string' ? entry : entry.url, self.location.origin).pathname)));
cleanupOutdatedCaches();

registerRoute(new NavigationRoute(createHandlerBoundToURL(process.env.PWA_FALLBACK_HTML), {
  denylist: [sensitivePath, /^\/play(?:\/|$)/, new RegExp(process.env.PWA_SERVICE_WORKER_REGEX), /workbox-.*\.js$/],
}));

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if ((name.startsWith('workbox-') || name.startsWith('26f-account-')) && name !== cacheNames.precache) {
        await caches.delete(name);
        continue;
      }
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        if (sensitivePath.test(new URL(request.url).pathname)) await cache.delete(request);
      }
    }
    const cutoverCache = await caches.open(cutoverCacheName);
    await cutoverCache.put(cutoverMarker, new Response('account-cutover-v1'));
    if (legacyCutover) {
      await self.clients.claim();
      for (const client of await self.clients.matchAll({ type: 'window' })) {
        if (client.url.startsWith(self.registration.scope)) await client.navigate(client.url);
      }
    }
  })());
});
