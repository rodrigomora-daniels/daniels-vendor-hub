/* My Workspace — minimal service worker.
   - Makes the app installable (PWA).
   - NETWORK-FIRST for our own pages: users always get the latest deploy when online (bypassing the browser's 10-minute HTTP cache);
     the cached copy is only a fallback when the connection drops.
   - Never touches Supabase or any other cross-origin request, and never caches POSTs. */
const CACHE = 'dhc-v328';
const MEDIA = 'dhc-media';   /* uploaded images/PDFs: kept across app versions (file paths contain a unique id, so they never change) */
const PRECACHE = ['offline.html', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});

/* Signed Storage downloads (promo pages, chat photos, PDFs): the signed URL changes on every load (new token), so the browser
   re-downloads the same file each time. Cache by path instead: first view downloads, later views are free (saves Supabase egress). */
async function mediaFetch(req, url) {
  const key = new Request(url.origin + url.pathname);
  const c = await caches.open(MEDIA);
  const hit = await c.match(key);
  if (hit) return hit;
  let res;
  try { res = await fetch(url.href, { mode: 'cors' }); } catch (err) { return fetch(req); }
  if (res && res.status === 200 && Number(res.headers.get('content-length') || 0) < 8 * 1024 * 1024) {
    try {
      await c.put(key, res.clone());
      const ks = await c.keys();
      if (ks.length > 150) await Promise.all(ks.slice(0, ks.length - 150).map(k => c.delete(k)));
    } catch (err) {}
  }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.indexOf('/storage/v1/object/sign/') === 0 && !req.headers.get('range')) { e.respondWith(mediaFetch(req, url)); return; }
  if (url.origin !== self.location.origin) return;          // Supabase, fonts, etc.: go straight to network
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(res => {
      if (res && res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() =>
      caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('offline.html') : Response.error()))
    )
  );
});

/* ---- Web Push ---- */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (x) { d = { title: 'My Workspace', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'My Workspace', {
    body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png',
    tag: d.tag || undefined, data: { url: d.url || 'index.html' }
  }).then(setIconBadge));
});
/* App-icon dot/number = notifications waiting in the tray (Android + iOS installed app). Cleared when the app is opened (dh-phone.js). */
function setIconBadge() {
  return self.registration.getNotifications().then(list => {
    const n = list.length, nav = self.navigator;
    if (nav && nav.setAppBadge) return n > 0 ? nav.setAppBadge(n) : nav.clearAppBadge();
  }).catch(() => {});
}
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(setIconBadge());
  const u = new URL((e.notification.data && e.notification.data.url) || 'index.html', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if (c.url.startsWith(self.registration.scope)) {
        if (c.navigate) return c.navigate(u).then(w => (w || c).focus()).catch(() => c.focus());
        return c.focus();
      }
    }
    return clients.openWindow(u);
  }));
});
