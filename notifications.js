/* Laxman Telecom - Notifications (bell + push) for the customer dashboard.
   dashboard.html isse firebase-config.js ke baad load karta hai. */

(function () {
  'use strict';

  /* TODO: Firebase Console > Project settings > Cloud Messaging > Web Push certificates
     > "Generate key pair" se jo key mile wo yahan paste karo (ye key public hoti hai). */
  var VAPID_KEY = 'BCVij9xS6uatNRKqv2KWz4IiLaMKkxQy1xxJQekFZ6r0CM8dhK6V-3jylB4Jx4umFQhvIsUfGyi_ZddA341YrhM';

  var db = firebase.database();
  var uid = null;
  var items = [];

  function $(id) { return document.getElementById(id); }

  function status(text) {
    var el = $('notifStatus');
    if (el) el.textContent = text || '';
  }

  function pushSupported() {
    return 'Notification' in window && 'serviceWorker' in navigator &&
      !!firebase.messaging && firebase.messaging.isSupported();
  }

  function updateButton() {
    var btn = $('enableNotifBtn');
    if (!btn) return;
    if (pushSupported() && Notification.permission === 'granted') {
      btn.textContent = '✅ Notifications are ON for this device';
    } else {
      btn.textContent = '🔔 Enable notifications on this device';
    }
  }

  /* ---------- Bell: list + unread count (real-time) ---------- */

  function render() {
    var list = $('notifList');
    if (!list) return;
    list.innerHTML = '';

    if (!items.length) {
      var p = document.createElement('p');
      p.className = 'empty';
      p.textContent = 'No notifications yet.';
      list.appendChild(p);
      return;
    }

    items.forEach(function (n) {
      var row = document.createElement('div');
      row.className = 'notif-item' + (n.read ? '' : ' unread');

      var t = document.createElement('strong');
      t.textContent = n.title || 'LAXMAN TELECOM';

      var b = document.createElement('div');
      b.textContent = n.body || '';

      var m = document.createElement('small');
      m.textContent = n.createdAt ? new Date(n.createdAt).toLocaleString('en-IN') : '';

      row.appendChild(t);
      row.appendChild(b);
      row.appendChild(m);
      list.appendChild(row);
    });
  }

  function startListening() {
    db.ref('notifications/' + uid).orderByChild('createdAt').limitToLast(30)
      .on('value', function (snap) {
        items = [];
        snap.forEach(function (child) {
          var v = child.val() || {};
          v.id = child.key;
          items.push(v);
        });
        items.reverse(); // newest first
        var unread = items.filter(function (n) { return !n.read; }).length;
        if (typeof setCount === 'function') setCount('notif', unread);
        render();
      });
  }

  function markAllRead() {
    if (!uid) return;
    var updates = {};
    items.forEach(function (n) { if (!n.read) updates[n.id + '/read'] = true; });
    if (Object.keys(updates).length) db.ref('notifications/' + uid).update(updates);
  }

  /* ---------- Push: permission + token ---------- */

  async function registerToken() {
    if (!VAPID_KEY || VAPID_KEY.indexOf('PASTE') === 0) {
      throw new Error('VAPID key is not set in notifications.js');
    }
    // Wahi service-worker.js jo site pehle se use karti hai (FCM isi me joda gaya hai)
    var reg = await navigator.serviceWorker.register('service-worker.js');
    await navigator.serviceWorker.ready;

    var token = await firebase.messaging().getToken({
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: reg
    });
    if (!token) throw new Error('No token received');

    await db.ref('fcmTokens/' + uid + '/' + token).set(Date.now());
    try { localStorage.setItem('fcmToken', token); } catch (e) { /* ignore */ }
    return token;
  }

  async function enableNotifications() {
    try {
      if (!uid) { status('Please login first.'); return; }
      if (!pushSupported()) {
        status('This browser does not support push notifications. On iPhone, add the site to the Home Screen and open it from there. You will still see notifications here in the bell.');
        return;
      }

      var permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        status('Notifications are blocked. Allow them from the browser or site settings.');
        updateButton();
        return;
      }

      await registerToken();
      status('Notifications are ON for this device.');
      updateButton();
    } catch (err) {
      console.error('enableNotifications failed', err);
      status('Could not enable notifications. Please try again.');
    }
  }

  /* Pehle se permission mili hui hai to chup-chaap token taaza kar do (token badalte rehte hain) */
  function silentSync() {
    if (!pushSupported()) return;
    if (Notification.permission === 'granted') {
      registerToken().then(function () {
        status('Notifications are ON for this device.');
        updateButton();
      }).catch(function (err) { console.warn('Token sync failed', err); });
    } else if (Notification.permission === 'denied') {
      status('Notifications are blocked for this site in your browser settings.');
    }
    updateButton();
  }

  /* Logout se pehle call hota hai: is device ka token hata do,
     taaki isi phone par agle user ko pichle user ke notification na aayein. */
  async function forgetThisDevice() {
    try {
      var token = null;
      try { token = localStorage.getItem('fcmToken'); } catch (e) { /* ignore */ }
      if (token && uid) await db.ref('fcmTokens/' + uid + '/' + token).remove();
      if (token) {
        try { await firebase.messaging().deleteToken(); } catch (e) { /* ignore */ }
        try { localStorage.removeItem('fcmToken'); } catch (e) { /* ignore */ }
      }
    } catch (err) {
      console.warn('forgetThisDevice failed', err);
    }
  }

  /* ---------- Wiring ---------- */

  firebase.auth().onAuthStateChanged(function (user) {
    if (!user) return;
    uid = user.uid;
    startListening();
    silentSync();
  });

  document.addEventListener('click', function (e) {
    if (e.target.closest('#enableNotifBtn')) enableNotifications();
    if (e.target.closest('#markAllReadBtn')) markAllRead();
  });

  window.laxmanNotif = { enable: enableNotifications, forgetThisDevice: forgetThisDevice };
})();
