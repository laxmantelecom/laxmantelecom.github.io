/* Laxman Telecom - Service Worker (v6)

   v4 se: website ki apni files hamesha pehle network se (taaza), net na ho tabhi cache se.
   v5 me naya: Firebase Cloud Messaging (push notification) isi service worker me joda gaya hai,
   kyunki ek scope par sirf ek hi service worker chal sakta hai.
   v6 me naya: app.html (app launcher) aur manifest bhi saved rehte hain. Taaza file hamesha pehle network se,
   cache sirf backup hai (net na ho tab). Naya version aate hi sab users me apne-aap lag jata hai. */

importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

// Ye values public hoti hain (firebase-config.js wali hi), inhe chhupane ki zaroorat nahi.
firebase.initializeApp({
  apiKey: 'AIzaSyC2bhnG8gKF1bVfgtSWOimc3h-SR7bvIHw',
  authDomain: 'laxman-telecom.firebaseapp.com',
  projectId: 'laxman-telecom',
  messagingSenderId: '1000712882598',
  appId: '1:1000712882598:web:0b1356907831cf3181e767'
});

const messaging = firebase.messaging();

/* Website band ho ya background me ho, tab ye chalta hai.
   Hum "data-only" message bhejte hain, isliye notification yahin se dikhate hain
   (isse notification do baar nahi dikhta). */
messaging.onBackgroundMessage((payload) => {
  if (payload.notification) return; // Firebase ise khud dikhata hai
  const d = payload.data || {};
  return self.registration.showNotification(d.title || 'LAXMAN TELECOM', {
    body: d.body || '',
    icon: '/pwa-icon-192.png',
    badge: '/badge-96.png', // status bar icon: safed + transparent
    data: { url: d.url || '/dashboard.html#/notifications' }
  });
});

/* Notification par click karne par dashboard khule */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(
    (event.notification.data && event.notification.data.url) || '/dashboard.html#/notifications',
    self.location.origin
  ).href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.startsWith(self.location.origin) && 'focus' in c) {
          return c.focus().then(() => (c.navigate ? c.navigate(target) : null)).catch(() => {});
        }
      }
      return clients.openWindow(target);
    })
  );
});

/* ---------- Purana cache wala hissa (pehle jaisa hi) ---------- */

const CACHE_NAME = 'laxman-telecom-cache-v6';

const PRECACHE = [
  '/index.html',
  '/app.html',
  '/manifest.json',
  '/pwa-icon-192.png',
  '/style.css',
  '/script.js',
  '/laxman-telecom-icon-round.png',
  '/laxman-telecom-logo-full.png',
  '/favicon.ico'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        PRECACHE.map((url) => cache.add(url).catch(() => {}))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME && k !== 'shared-files').map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Files shared from WhatsApp or other apps: keep them on the device, then open PDF Tools
  if (req.method === 'POST' && new URL(req.url).pathname === '/share-pdf') {
    event.respondWith((async () => {
      try {
        const files = (await req.formData()).getAll('files');
        await caches.delete('shared-files');
        const cache = await caches.open('shared-files');
        await Promise.all(files.map((file, i) => cache.put('/shared/' + i, new Response(file, {
          headers: { 'Content-Type': file.type, 'X-Name': encodeURIComponent(file.name) }
        }))));
      } catch (e) { /* PDF Tools opens empty and files can be added by hand */ }
      return Response.redirect('/pdf-tools.html', 303);
    })());
    return;
  }

  // Sirf apni site ki GET requests. Firebase / Google ki requests ko haath nahi lagate.
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('/index.html');
          return Response.error();
        })
      )
  );
});
