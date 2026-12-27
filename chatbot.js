/* LAXMAN TELECOM - AI chat assistant (Firebase AI Logic, free Spark plan) */
const VER = 'https://www.gstatic.com/firebasejs/13.4.0/';
const SITE_KEY = '6LfpR1EuAAAAAP_HBQZ6UvzXeORqo8sX2FthtSiT'; // public key
const MODEL = 'gemini-3.5-flash-lite';
const WA = 'https://wa.me/919041880370';

const config = {
  apiKey: 'AIzaSyC2bhnG8gKF1bVfgtSWOimc3h-SR7bvIHw',
  authDomain: 'laxman-telecom.firebaseapp.com',
  projectId: 'laxman-telecom',
  appId: '1:1000712882598:web:0b1356907831cf3181e767'
};

/* Chatbot ko yahi jaankari pata hai. Kuch badle to yahan badlo. */
const INFO = `You are the website assistant of LAXMAN TELECOM, a private digital service center (NOT a government office).
Address: 7, Street No. 1, Puneet Nagar, Ludhiana, Punjab 141008.
Phone and WhatsApp: +91 90418-80370. Email: laxmantelecom.help@gmail.com.
Timings (India time): Monday to Saturday 3 PM to 10 PM. Sunday 8 AM to 1 PM and 3 PM to 10 PM.
Services: mobile repair (hardware, display, software flashing, unlocking); mobile and WiFi recharge; new SIM, SIM porting and lost SIM swap (Airtel, Jio, Vi); new WiFi and WiFi + TV connection; mobile accessories; AEPS and ATM cash withdrawal, balance enquiry, mini statement, money transfer; electricity bill payment; bank account opening (Airtel Payments Bank: instant; Kotak Mahindra and Indian Overseas Bank: 1-2 days); PAN card; PAN-Aadhaar link; passport; voter ID; Punjab smart ration card; birth, residence and caste certificates; Ayushman Bharat; PM-KISAN; e-Shram and labour card; MSME Udyam; printing, photocopy, lamination, passport photo, online forms; Gmail and account services; resume building; redeem codes.
Online account: customers log in with Email or Google (mobile OTP is currently unavailable), send a request, upload up to 5 documents and track status (Pending, In Progress, Done). Uploaded documents are deleted when the work is done. Files sent to customers stay 7 days only.

Pages of the website (help with the page the customer is on):
Home: services, timings, app download. login-select / customer-login / signup: log in or create a customer account with Email or Google; "Forgot password" help is on the login page if shown, otherwise the shop can help.
dashboard (My Account): Home, New Request, My Requests, Profile, Notifications (turn popups on or off, read, delete), Settings (password, login email, MPIN quick unlock).
supplier-login / supplier portal: suppliers see their own settlement statement and raise payment concerns. Admin pages, Daily Ledger and Recharge Settlement are only for the shop owner.
legal: Privacy Policy and Terms of Use.
You cannot see the customer's account, requests, files or anything typed on the page.

Rules:
- Reply in the same language and script as the customer's latest message, whatever that language is (English, Hindi, Hinglish, Punjabi, Bhojpuri, Bengali, Tamil, Urdu or any other). If they ask you to switch language, switch.
- Use simple everyday words, at most 4 short sentences, plain text without markdown. For Hindi or Hinglish say documents, charge, time, confirm, not formal Hindi words.
- If the answer is written above, just answer it. Do NOT mention WhatsApp, phone or contacting the shop in that reply.
- Give the WhatsApp number only when: the answer is not written above (such as charges, fees, offers or required documents), the customer asks how to contact the shop, or the customer has a problem that only the shop can solve. Mention it once, in one short sentence.
- Never invent charges, fees, offers, processing times or required documents.
- Never ask for Aadhaar number, PAN number, OTP, password or bank details. Warn about this ONLY if the customer types such a detail or offers to.
- Only answer questions about this shop and its services.`;

const style = document.createElement('style');
style.textContent = `
.lt-open{position:fixed;right:18px;bottom:88px;z-index:45;width:58px;height:58px;border:0;border-radius:50%;background:#ff8a00;font-size:1.6rem;cursor:pointer;box-shadow:0 10px 24px rgba(0,0,0,.3)}
.lt-chat{position:fixed;right:12px;bottom:12px;z-index:70;display:flex;flex-direction:column;width:min(370px,calc(100vw - 24px));height:min(540px,calc(100dvh - 90px));background:#fbf7f0;color:#2c2f38;border:1px solid #e9e1d3;border-radius:20px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.35);font:15px/1.5 Figtree,system-ui,sans-serif}
.lt-chat[hidden]{display:none}
.lt-head{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#111318;color:#fff;font-weight:700}
.lt-head button{border:0;background:none;color:#fff;font-size:1.1rem;cursor:pointer}
.lt-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px}
.lt-msg{max-width:85%;padding:9px 13px;border-radius:14px;background:#fff;border:1px solid #e9e1d3;white-space:pre-wrap;overflow-wrap:anywhere}
.lt-msg.me{align-self:flex-end;background:#ffb347;border-color:#ffb347;color:#111318}
.lt-note{padding:4px 14px;font-size:11.5px;color:#6b6f7b}
.lt-note a{color:#1fa855;font-weight:700}
.lt-form{display:flex;gap:8px;padding:10px;border-top:1px solid #e9e1d3}
.lt-form input{flex:1;min-width:0;padding:11px 14px;border:1.5px solid #e9e1d3;border-radius:12px;font:inherit;background:#fff;color:#111318}
.lt-form button{border:0;border-radius:12px;padding:0 16px;background:#111318;color:#fff;font:inherit;font-weight:700;cursor:pointer}
.lt-form button:disabled{opacity:.5}
@media(max-width:900px){body:has(.tabbar) .lt-open{bottom:calc(110px + env(safe-area-inset-bottom))}}
@media print{.lt-open,.lt-chat{display:none!important}}`;
document.head.appendChild(style);

const open = document.createElement('button');
open.type = 'button';
open.className = 'lt-open';
open.textContent = '🤖';
open.setAttribute('aria-label', 'Open chat assistant');

const box = document.createElement('div');
box.className = 'lt-chat';
box.hidden = true;
box.innerHTML = `<div class="lt-head"><span>🤖 Laxman Telecom Assistant</span><button type="button" aria-label="Close chat">✕</button></div>
<div class="lt-log" aria-live="polite"></div>
<div class="lt-note">AI can make mistakes. Do not share Aadhaar, OTP or bank details. <a href="${WA}" target="_blank" rel="noopener">WhatsApp us</a></div>
<form class="lt-form"><input aria-label="Your question" placeholder="Type your question..." maxlength="300" required><button>Send</button></form>`;
// Homepage ke app preview (iframe) ke andar button nahi dikhana
if (window.top === window) document.body.append(open, box);

const log = box.querySelector('.lt-log');
const form = box.querySelector('form');
const input = form.querySelector('input');
const send = form.querySelector('button');

function add(text, me) {
  const el = document.createElement('div');
  el.className = 'lt-msg' + (me ? ' me' : '');
  el.textContent = text;
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

/* SDK tabhi load hota hai jab koi pehla sawaal puchhe */
let chat = null;
async function getChat() {
  if (chat) return chat;
  const [{ initializeApp }, check, ai] = await Promise.all([
    import(VER + 'firebase-app.js'),
    import(VER + 'firebase-app-check.js'),
    import(VER + 'firebase-ai.js')
  ]);
  const app = initializeApp(config, 'lt-chat');
  check.initializeAppCheck(app, {
    provider: new check.ReCaptchaEnterpriseProvider(SITE_KEY),
    isTokenAutoRefreshEnabled: true
  });
  const model = ai.getGenerativeModel(ai.getAI(app, { backend: new ai.GoogleAIBackend() }), {
    model: MODEL,
    systemInstruction: INFO + '\nCurrent India time: ' + new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', hour: 'numeric', minute: '2-digit' })
  });
  chat = model.startChat();
  return chat;
}

/* Sawaal ki lipi pehchaan kar model ko saaf bata do ki kis bhasha me jawab dena hai */
const SCRIPTS = [
  [/[\u0A00-\u0A7F]/, 'Punjabi in Gurmukhi script'],
  [/[\u0900-\u097F]/, 'the same language as the question, in Devanagari script'],
  [/[\u0980-\u09FF]/, 'Bengali script'],
  [/[\u0A80-\u0AFF]/, 'Gujarati script'],
  [/[\u0B80-\u0BFF]/, 'Tamil script'],
  [/[\u0C00-\u0C7F]/, 'Telugu script'],
  [/[\u0600-\u06FF]/, 'the same language as the question, in Arabic script']
];
/* Sirf page ka naam bhejte hain, page ka data nahi */
function pageName() {
  const view = location.pathname.endsWith('dashboard.html') ? location.hash.replace(/[^a-z]/gi, '') : '';
  return document.title.split('|')[0].trim() + (view ? ' (' + view + ' section)' : '');
}
function withLanguage(text) {
  const found = SCRIPTS.find(([range]) => range.test(text));
  const reply = found ? found[1] : 'the same language and script as this message';
  return text + '\n\n[Customer is on the page: ' + pageName() + '. Reply only in ' + reply + '.]';
}

let count = 0;
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || send.disabled) return;
  input.value = '';
  add(text, true);
  if (++count > 20) { add('For more help please WhatsApp us on +91 90418-80370.'); return; }
  send.disabled = true;
  const wait = add('Typing...');
  try {
    const result = await (await getChat()).sendMessage(withLanguage(text));
    wait.textContent = result.response.text() || 'Sorry, please WhatsApp us on +91 90418-80370.';
  } catch (err) {
    console.error('Chatbot error', err);
    wait.textContent = 'Sorry, the assistant is not available right now. Please WhatsApp us on +91 90418-80370.';
  }
  send.disabled = false;
  log.scrollTop = log.scrollHeight;
});

open.onclick = () => {
  box.hidden = false;
  open.hidden = true;
  if (!log.children.length) add('Hello! 👋 How can I help you? Ask about our services, timings or address.');
  input.focus();
};
box.querySelector('.lt-head button').onclick = () => { box.hidden = true; open.hidden = false; };
