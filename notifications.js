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
  var filter = 'all';     // 'all' ya 'unread'
  var known = null;       // pehle se dikhe hue message (naya message pehchanne ke liye)
  var busy = false;

  function $(id) { return document.getElementById(id); }

  function status(text) {
    var el = $('notifStatus');
    if (el) el.textContent = text || '';
  }

  function pushSupported() {
    return 'Notification' in window && 'serviceWorker' in navigator &&
      !!firebase.messaging && firebase.messaging.isSupported();
  }

  /* Customer ne is device par khud band kiya hai? */
  function isOff() {
    try { return localStorage.getItem('notifOff') === '1'; } catch (e) { return false; }
  }

  function setOff(off) {
    try {
      if (off) localStorage.setItem('notifOff', '1');
      else localStorage.removeItem('notifOff');
    } catch (e) { /* ignore */ }
  }

  function isOn() {
    return pushSupported() && Notification.permission === 'granted' && !isOff();
  }

  function updateButton() {
    var btn = $('enableNotifBtn');
    if (!btn) return;
    btn.disabled = busy;
    btn.textContent = busy ? 'Please wait...'
      : isOn() ? '🔕 Turn off on this device'
      : '🔔 Turn on notifications';
    if (isOn()) status('✅ Notifications are ON for this device.');
  }

  /* ---------- Bell: list + unread count (real-time) ---------- */

  function timeAgo(ms) {
    if (!ms) return '';
    var min = Math.floor((Date.now() - ms) / 60000);
    if (min < 1) return 'Just now';
    if (min < 60) return min + ' min ago';
    if (min < 1440) return Math.floor(min / 60) + ' hr ago';
    return new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  }

  function make(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function unreadCount() {
    return items.filter(function (n) { return !n.read; }).length;
  }

  function render() {
    var list = $('notifList');
    if (!list) return;
    list.innerHTML = '';
    var unread = unreadCount();

    var all = $('notifFilterAll');
    var un = $('notifFilterUnread');
    if (all && un) {
      all.textContent = 'All (' + items.length + ')';
      un.textContent = 'Unread (' + unread + ')';
      all.setAttribute('aria-pressed', filter === 'all');
      un.setAttribute('aria-pressed', filter === 'unread');
    }
    if ($('markAllReadBtn')) $('markAllReadBtn').disabled = !unread;
    if ($('clearNotifBtn')) $('clearNotifBtn').disabled = !items.length;

    var visible = items.filter(function (n) { return filter === 'all' || !n.read; });
    if (!visible.length) {
      list.appendChild(make('p', 'empty', filter === 'unread' ? '🎉 You have read everything.' : 'No notifications yet.'));
      return;
    }

    visible.forEach(function (n) {
      var row = make('div', 'notif-item' + (n.read ? '' : ' unread'));
      row.dataset.id = n.id;
      var del = make('button', 'notif-del', '✕');
      del.type = 'button';
      del.setAttribute('aria-label', 'Delete notification');
      row.appendChild(del);
      row.appendChild(make('strong', '', (n.read ? '' : '🟠 ') + (n.title || 'LAXMAN TELECOM')));
      row.appendChild(make('div', '', n.body || ''));
      row.appendChild(make('small', '', timeAgo(n.createdAt) + (n.read ? '' : ' • Tap to mark as read')));
      list.appendChild(row);
    });
  }

  /* Website khuli ho tab naya message aane par upar chhota popup */
  function toast(n) {
    var old = document.querySelector('.notif-toast');
    if (old) old.remove();
    var box = make('div', 'notif-toast');
    box.setAttribute('role', 'status');
    box.appendChild(make('strong', '', '🔔 ' + (n.title || 'LAXMAN TELECOM')));
    box.appendChild(make('div', '', n.body || ''));
    box.onclick = function () { location.hash = '#/notifications'; box.remove(); };
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 6000);
  }

  var seenSent = {};
  function markDelivered(list) {
    list.forEach(function (n) {
      if (n.deliveredAt || seenSent[n.id]) return;
      seenSent[n.id] = true;
      setTimeout(function () {
        db.ref('notifications/' + uid + '/' + n.id + '/deliveredAt')
          .set(firebase.database.ServerValue.TIMESTAMP).catch(function () {});
      }, 0);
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
        markDelivered(items);

        var fresh = known && items.filter(function (n) { return !known[n.id] && !n.read; })[0];
        known = known || {};
        items.forEach(function (n) { known[n.id] = true; });
        if (fresh) toast(fresh);

        if (typeof setCount === 'function') setCount('notif', unreadCount());
        else document.querySelectorAll('[data-count="notif"]').forEach(function (el) {
          el.textContent = unreadCount();
          el.hidden = !unreadCount();
        });
        render();
      }, function () { status('Could not load notifications. Please check your internet.'); });
  }

  function failed() { status('Could not update. Please try again.'); }

  function markRead(id) {
    var n = items.filter(function (x) { return x.id === id; })[0];
    if (uid && n && !n.read) db.ref('notifications/' + uid + '/' + id).update(n.readAt ? { read: true } : { read: true, readAt: firebase.database.ServerValue.TIMESTAMP }).catch(failed);
  }

  function markAllRead() {
    if (!uid) return;
    var updates = {};
    items.forEach(function (n) { if (n.read) return;
      updates[n.id + '/read'] = true;
      if (!n.readAt) updates[n.id + '/readAt'] = firebase.database.ServerValue.TIMESTAMP;
    });
    if (Object.keys(updates).length) db.ref('notifications/' + uid).update(updates).catch(failed);
  }

  function remove(id) {
    if (uid) db.ref('notifications/' + uid + '/' + id).remove().catch(failed);
  }

  function clearAll() {
    if (!uid || !items.length || !confirm('Delete all notifications?')) return;
    var updates = {};
    items.forEach(function (n) { updates[n.id] = null; });
    db.ref('notifications/' + uid).update(updates).catch(failed);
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

      busy = true;
      updateButton();
      var permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        status('Notifications are blocked. Allow them from the browser or site settings.');
        return;
      }

      await registerToken();
      setOff(false);
    } catch (err) {
      console.error('enableNotifications failed', err);
      status('Could not enable notifications. Please try again.');
    } finally {
      busy = false;
      updateButton();
    }
  }

  async function disableNotifications() {
    busy = true;
    updateButton();
    try {
      // Token taaza lekar database se hatao, tab hi popup sach me band hota hai
      var token = await registerToken();
      await db.ref('fcmTokens/' + uid + '/' + token).remove();
      setOff(true);
      try { await firebase.messaging().deleteToken(); } catch (e) { /* ignore */ }
      try { localStorage.removeItem('fcmToken'); } catch (e) { /* ignore */ }
      status('🔕 Popups are OFF for this device. Messages will still appear here.');
    } catch (err) {
      console.warn('disableNotifications failed', err);
      status('Could not turn off. Please check your internet and try again.');
    } finally {
      busy = false;
      updateButton();
    }
  }

  /* Pehle se permission mili hui hai to chup-chaap token taaza kar do (token badalte rehte hain) */
  function silentSync() {
    if (!pushSupported()) return;
    if (isOn()) {
      registerToken().catch(function (err) {
        console.warn('Token sync failed', err);
        status('Could not refresh notifications. Please reload the page.');
      });
    } else if (Notification.permission === 'denied') {
      status('Notifications are blocked for this site in your browser settings.');
    } else if (isOff()) {
      status('🔕 Popups are OFF for this device.');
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

  /* Naye buttons aur design yahin se jud jaate hain (dashboard.html badalne ki zaroorat nahi) */
  function buildControls() {
    var style = make('style', '', [
      '.notif-item{position:relative;padding-right:48px;cursor:pointer}',
      '.notif-del{position:absolute;top:8px;right:8px;width:32px;height:32px;border:0;border-radius:50%;background:none;color:inherit;opacity:.55;cursor:pointer}',
      '.notif-del:hover{opacity:1;background:rgba(190,18,60,.15)}',
      '#notifList+*,.notif-filters{margin-bottom:12px}',
      '.notif-filters{display:flex;gap:8px}',
      '.notif-filters button[aria-pressed=true]{border-color:#ff8a00;background:#ff8a00;color:#111318}',
      '#markAllReadBtn:disabled,#clearNotifBtn:disabled{opacity:.45;cursor:default;transform:none}',
      '.notif-toast{position:fixed;z-index:9000;top:16px;left:50%;transform:translateX(-50%);width:min(92vw,380px);padding:14px 16px;border-radius:16px;background:#111318;color:#fff;border:1px solid #ff8a00;box-shadow:0 16px 40px rgba(0,0,0,.35);cursor:pointer}'
    ].join(''));
    document.head.appendChild(style);

    /* Admin aur Supplier pages ke liye design (.lt-notif) */
    style.textContent += '.lt-badge{margin-left:6px;padding:1px 7px;border-radius:999px;background:#e11d48;color:#fff;font-size:.72rem;font-weight:700}.lt-badge[hidden]{display:none}' +
      '.lt-notif button:not(.notif-del){margin:0 8px 10px 0;padding:8px 14px;border:2px solid #ff8a00;border-radius:999px;background:transparent;color:inherit;cursor:pointer}' +
      '.lt-notif .notif-item{padding:12px 48px 12px 14px;margin-bottom:10px;border:1px solid rgba(128,128,128,.3);border-radius:14px}' +
      '.lt-notif .notif-item.unread{border-color:#ff8a00}.lt-notif small{display:block;margin-top:4px;opacity:.65}';

    var markBtn = $('markAllReadBtn');
    var list = $('notifList');
    if (!markBtn || !list) return;

    var clear = make('button', 'btn-light', '🗑️ Clear all');
    clear.type = 'button';
    clear.id = 'clearNotifBtn';
    markBtn.parentNode.appendChild(clear);

    var bar = make('div', 'notif-filters');
    [['all', 'notifFilterAll'], ['unread', 'notifFilterUnread']].forEach(function (f) {
      var b = make('button', 'btn-light');
      b.type = 'button';
      b.id = f[1];
      b.onclick = function () { filter = f[0]; render(); };
      bar.appendChild(b);
    });
    list.parentNode.insertBefore(bar, list);
  }

  buildControls();

  firebase.auth().onAuthStateChanged(function (user) {
    if (!user || uid) return;
    uid = user.uid;
    startListening();
    silentSync();
  });

  document.addEventListener('click', function (e) {
    if (e.target.closest('#enableNotifBtn') && !busy) {
      if (isOn() && uid) disableNotifications();
      else enableNotifications();
    }
    if (e.target.closest('#markAllReadBtn')) markAllRead();
    if (e.target.closest('#clearNotifBtn')) clearAll();

    var row = e.target.closest('.notif-item');
    if (!row) return;
    if (e.target.closest('.notif-del')) remove(row.dataset.id);
    else markRead(row.dataset.id);
  });

  window.laxmanNotif = { enable: enableNotifications, forgetThisDevice: forgetThisDevice };
})();
