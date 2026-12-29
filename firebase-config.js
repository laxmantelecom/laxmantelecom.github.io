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

// "Switch dashboard" box, shown on dashboards to people with more than one role
auth.onAuthStateChanged((user) => {
  const old = document.getElementById('roleSwitcher');
  if (old) old.remove();
  const page = location.pathname.split('/').pop();
  const onDashboard = Object.values(ROLE_HOMES).some(([file]) => file === page);
  if (!user || !onDashboard) return;
  getRoles(user).then((roles) => {
    const keys = Object.keys(ROLE_HOMES).filter((k) => roles[k]);
    if (keys.length < 2) return;
    const select = document.createElement('select');
    select.id = 'roleSwitcher';
    select.setAttribute('aria-label', 'Switch dashboard');
    select.style.cssText = 'position:fixed;left:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:9000;padding:10px 12px;border-radius:999px;border:2px solid #ff8a00;background:#14151a;color:#fff;font-size:14px;';
    keys.forEach((k) => {
      const [file, label] = ROLE_HOMES[k];
      select.add(new Option('⇄ ' + label + ' Dashboard', file, false, file === page));
    });
    select.addEventListener('change', () => {
      if (select.value === 'supplier.html') {
        try { sessionStorage.setItem('supplierFreshLogin', user.uid); } catch (err) { /* storage blocked */ }
      }
      location.href = select.value;
    });
    document.body.appendChild(select);
  });
});
