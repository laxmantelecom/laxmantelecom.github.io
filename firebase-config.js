// Firebase configuration for LAXMAN TELECOM.
// Loaded by every page after the Firebase SDK scripts.
const firebaseConfig = {
  apiKey: "AIzaSyC2bhnG8gKF1bVfgtSWOimc3h-SR7bvIHw",
  authDomain: "laxman-telecom.firebaseapp.com",
  databaseURL: "https://laxman-telecom-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "laxman-telecom",
  storageBucket: "laxman-telecom.firebasestorage.app",
  messagingSenderId: "1000712882598",
  appId: "1:1000712882598:web:0b1356907831cf3181e767",
  measurementId: "G-S2686ZFNYE"
};

// Start Firebase only once, even if this file is loaded twice
if (firebase.apps.length === 0) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.database();

// The one account that is allowed to open the admin pages
const ADMIN_EMAIL = "laxmantelecom.help@gmail.com";

/* ---------- Roles ---------- */
// ADMIN_EMAIL = owner. Other admins are stored under admins/{uid}.
const ROLE_HOMES = {
  admin: ['admin.html', 'Admin'],
  staff: ['shop-ledger.html', 'Staff'],
  supplier: ['supplier.html', 'Supplier'],
  customer: ['dashboard.html', 'Customer']
};

function isOwner(user) {
  return !!user && (user.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

function getRoles(user) {
  if (isOwner(user)) return Promise.resolve({ admin: true, staff: false, supplier: false, customer: false });
  const has = (path) => db.ref(path + user.uid).once('value').then((s) => s.exists()).catch(() => false);
  return Promise.all([has('admins/'), has('shopLedger/staff/'), has('vendorAccounts/'), has('users/')])
    .then(([admin, staff, supplier, customer]) => ({ admin, staff, supplier, customer }));
}

// "Switch dashboard" links for people with more than one official role.
// Desktop: in the sidebar above Logout. Mobile: a small row under the top bar.
// The customer dashboard has no switcher, and "Customer" is never listed.
auth.onAuthStateChanged((user) => {
  document.querySelectorAll('.role-switch').forEach((el) => el.remove());
  const page = location.pathname.split('/').pop().replace(/\.html$/, '') + '.html';
  const official = Object.keys(ROLE_HOMES).filter((k) => k !== 'customer');
  if (!user || !official.some((k) => ROLE_HOMES[k][0] === page)) return;
  getRoles(user).then((roles) => {
    const others = official.filter((k) => roles[k] && ROLE_HOMES[k][0] !== page);
    document.querySelectorAll('.role-switch').forEach((el) => el.remove());
    if (!others.length) return;

    if (!document.getElementById('roleSwitchStyle')) {
      const style = document.createElement('style');
      style.id = 'roleSwitchStyle';
      style.textContent = '.role-switch-bar{display:none}' +
        '@media(max-width:900px){.role-switch-bar{display:flex;flex-wrap:wrap;gap:8px;padding:10px 14px 0}' +
        '.role-switch-bar a{padding:7px 14px;border:2px solid #ff8a00;border-radius:999px;background:#14151a;color:#fff;font-size:.85rem;font-weight:700;text-decoration:none}}';
      document.head.appendChild(style);
    }

    const link = (k, parts) => {
      const [file, label] = ROLE_HOMES[k];
      const a = document.createElement('a');
      a.href = file;
      a.title = label + ' Dashboard';
      parts.forEach(([cls, text]) => {
        const span = document.createElement('span');
        span.className = cls;
        span.textContent = text;
        a.appendChild(span);
      });
      a.addEventListener('click', () => {
        if (file === 'supplier.html') {
          try { sessionStorage.setItem('supplierFreshLogin', user.uid); } catch (err) { /* storage blocked */ }
        }
      });
      return a;
    };

    const foot = document.querySelector('.side-foot');
    if (foot) {
      others.forEach((k) => {
        const a = link(k, [['ni', '⇄'], ['side-text', ROLE_HOMES[k][1] + ' Dashboard']]);
        a.className = 'side-link role-switch';
        foot.insertBefore(a, foot.querySelector('[data-logout]'));
      });
    }

    const topbar = document.querySelector('.topbar');
    if (topbar) {
      const bar = document.createElement('div');
      bar.className = 'role-switch role-switch-bar';
      others.forEach((k) => bar.appendChild(link(k, [['', '⇄ ' + ROLE_HOMES[k][1] + ' Dashboard']])));
      topbar.after(bar);
    }
  });
});
