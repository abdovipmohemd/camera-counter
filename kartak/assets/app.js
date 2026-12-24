// Loly Card — واجهة GitHub Pages التجريبية (بيانات المحل والعملاء على الجهاز ده).
// إصدار كارت المحفظة بيتم فعليًا من المتصفح لخدمة WalletWallet بمفتاح صاحب المحل،
// والمفتاح بيتحفظ على جهازه هو بس (localStorage) ومش بيتبعت لأي مكان تاني غير الخدمة.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DB_KEY = 'kartak-db-v1', SESSION_KEY = 'kartak-session-v1', WALLET_KEY = 'kartak-wallet-key-v1';
const WALLET_API = 'https://api.walletwallet.dev';

const PRESETS = [
  { name: 'بنفسجي', c1: '#6d28d9', c2: '#db2777', preset: 'purple' },
  { name: 'أزرق', c1: '#1d4ed8', c2: '#06b6d4', preset: 'blue' },
  { name: 'أخضر', c1: '#047857', c2: '#84cc16', preset: 'green' },
  { name: 'أحمر', c1: '#b91c1c', c2: '#f97316', preset: 'red' },
  { name: 'برتقالي', c1: '#ea580c', c2: '#f5b301', preset: 'orange' },
  { name: 'أسود ذهبي', c1: '#111827', c2: '#92600a', preset: 'dark' },
  { name: 'وردي', c1: '#db2777', c2: '#f472b6', preset: 'red' },
  { name: 'سماوي', c1: '#0369a1', c2: '#2dd4bf', preset: 'blue' },
];
const SHOP_TYPES = ['محل عادي', 'كافيه', 'مطعم', 'سوبر ماركت', 'ملابس', 'حلويات', 'عصائر', 'خدمات'];
const STAMP_ICONS = ['★', '♥', '●', '✿', '☕', '◆'];
const PATTERNS = [['circles', 'دوائر'], ['lines', 'خطوط'], ['dots', 'نقاط'], ['none', 'بدون']];

function defaultDesign() {
  return { c1: PRESETS[0].c1, c2: PRESETS[0].c2, preset: 'purple', icon: '★', pattern: 'circles', type: 'محل عادي', logo: '', logoEmoji: '★', finish: 'glossy', tagline: 'اختم واكسب' };
}
function seed() {
  return {
    users: [{ username: 'admin', password: 'admin1234', shop: 'محل تجريبي', reward: 'الخامس هدية', stampsNeeded: 4, design: defaultDesign() }],
    customers: [], events: []
  };
}
function load() {
  let db;
  try { db = JSON.parse(localStorage.getItem(DB_KEY)) || seed(); } catch { db = seed(); }
  db.users.forEach(u => { u.design = { ...defaultDesign(), ...(u.design || {}) };
    u.settings = { absentDays: 30, alerts: true, phone: '', address: '', lat: '', lng: '', radius: 300, nearMsg: 'انت قريب مننا، تعالى اختم كارتك!', ...(u.settings || {}) }; });
  db.events = db.events || [];
  return db;
}
function save(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
function session() { return localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || ''; }
function setSession(u, remember=true){ localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); (remember?localStorage:sessionStorage).setItem(SESSION_KEY,u); }
function clearSession(){ localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); }
function logEvent(db, owner, type, text){ db.events=db.events||[]; db.events.unshift({owner,type,text,at:Date.now()}); db.events=db.events.slice(0,300); }
function currentUser(db) { return db.users.find(u => u.username === session()) || null; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function newCode() { return 'K-' + Math.random().toString(36).slice(2, 8).toUpperCase(); }
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3400);
}
function starsText(stamps, needed, icon) {
  return Array.from({ length: needed }, (_, i) => i < stamps ? icon : '☆').join(' ');
}

/* ---------- loyalty card visual ---------- */
function cardHTML({ shop, reward, stampsNeeded, stamps = 0, design, customerName = '', code = '', qrId = '' }) {
  const d = { ...defaultDesign(), ...design };
  const done = stamps >= stampsNeeded;
  const cells = Array.from({ length: stampsNeeded }, (_, i) => {
    if (i === stampsNeeded - 1 && done) return '<span class="lc-stamp gift">🎁</span>';
    return `<span class="lc-stamp ${i < stamps ? 'on' : ''}">${i < stamps ? esc(d.icon) : '<i></i>'}</span>`;
  }).join('');
  const pct = Math.min(100, Math.round(stamps / stampsNeeded * 100));
  const logo = d.logo ? `<img class="lc-logo-img" src="${esc(d.logo)}" alt="لوجو المحل">` : `<span class="lc-logo-emoji">${esc(d.logoEmoji || '★')}</span>`;
  const left = Math.max(0, stampsNeeded - stamps);
  return `<div class="loyal-card pattern-${esc(d.pattern)} finish-${esc(d.finish || 'glossy')}" style="--c1:${esc(d.c1)};--c2:${esc(d.c2)}">
    <div class="lc-shine"></div><div class="lc-orb"></div>
    <div class="lc-top">
      <div class="lc-id"><div class="lc-logo">${logo}</div>
        <div><div class="lc-brand" dir="ltr">Loly Card</div><small class="lc-tag">${esc(d.tagline || 'اختم واكسب')}</small></div></div>
      <span class="lc-type">${esc(d.type)}</span>
    </div>
    <div class="lc-shop">${esc(shop || 'اسم محلك')}</div>
    <p class="lc-reward">🎁 ${esc(reward || 'مكافأتك هنا')} <span>· بعد ${stampsNeeded} أختام</span></p>
    <div class="lc-stamps">${cells}</div>
    <div class="lc-progress"><i style="width:${pct}%"></i></div>
    <div class="lc-status">${done ? '🎉 المكافأة جاهزة للاستلام' : `فاضل ${left} ${left===1?'ختم':'أختام'} على المكافأة`}</div>
    <div class="lc-bottom">
      <div>${customerName ? `<div class="lc-name">${esc(customerName)}</div>` : ''}${code ? `<span class="lc-code">${esc(code)}</span>` : `<span class="lc-name">${stamps}/${stampsNeeded} أختام</span>`}</div>
      ${qrId ? `<div class="lc-qr" id="${qrId}"></div>` : '<div class="lc-chip" aria-hidden="true"></div>'}
    </div>
  </div>`;
}
function paintQR(elId, text) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (window.QRCode) { el.innerHTML = ''; new QRCode(el, { text, width: 64, height: 64, correctLevel: QRCode.CorrectLevel.M }); }
  else el.innerHTML = '<span style="font-size:34px;color:#111">▦</span>';
}

/* ---------- WalletWallet API ---------- */
function walletKey() { return (localStorage.getItem(WALLET_KEY) || '').trim(); }
function keyFormatOk(k) { return /^ww_live_[0-9a-fA-F]{32}$/.test(k); }
function walletError(status, body) {
  const serverMsg = (body && (body.error || body.message)) || '';
  if (status === 401) return 'المفتاح مرفوض من الخدمة (401). اتأكد إنك نسخته كامل من لوحة WalletWallet، ولو كنت غيّرته أو عملت Rotate استخدم الجديد.';
  if (status === 403) return 'الخدمة رفضت الطلب (403)' + (serverMsg ? ': ' + serverMsg : '') + '. ممكن الخطة المجانية وصلت لحدها أو الميزة محتاجة خطة أعلى.';
  if (status === 429) return 'وصلت لحد الاستخدام (429)' + (body && body.resetDate ? '، وبيتجدد يوم ' + body.resetDate : '') + '. استنى وحاول تاني.';
  if (status >= 500) return 'خدمة المحفظة فيها عطل مؤقت (' + status + '). حاول بعد دقايق.';
  return 'الخدمة ردت بخطأ (' + status + ')' + (serverMsg ? ': ' + serverMsg : '') + '.';
}
async function walletFetch(path, options = {}) {
  let res;
  try {
    res = await fetch(WALLET_API + path, {
      ...options,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + walletKey(), ...(options.headers || {}) }
    });
  } catch {
    throw new Error('مفيش اتصال بخدمة المحفظة. اتأكد من الإنترنت وحاول تاني.');
  }
  let body = null;
  try { body = await res.json(); } catch { /* رد غير JSON */ }
  if (!res.ok) throw new Error(walletError(res.status, body));
  return body;
}
async function testWalletKey(key) {
  if (!key) throw new Error('الصق مفتاح API الأول.');
  if (!keyFormatOk(key)) throw new Error('شكل المفتاح غلط. لازم يبدأ بـ ww_live_ وبعده 32 حرف/رقم، من غير مسافات. انسخه من لوحة WalletWallet زي ما هو.');
  localStorage.setItem(WALLET_KEY, key);
  try {
    const usage = await walletFetch('/api/auth/usage');
    return usage;
  } catch (e) {
    localStorage.removeItem(WALLET_KEY);
    throw e;
  }
}
function shopLocation(user) {
  const s = user.settings || {};
  const lat = parseFloat(s.lat), lng = parseFloat(s.lng);
  if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { latitude: lat, longitude: lng };
}
function passPayload(user, customer, opts = {}) {
  const d = user.design;
  const left = Math.max(0, user.stampsNeeded - customer.stamps);
  const ready = customer.stamps >= user.stampsNeeded;
  const body = {
    logoText: user.shop.slice(0, 64),
    organizationName: user.shop.slice(0, 64),
    description: ('كارت ولاء ' + user.shop + ' — Loly Card').slice(0, 128),
    colorPreset: d.preset || 'purple',
    barcodeValue: customer.code,
    barcodeFormat: 'QR',
    barcodeAltText: customer.code,
    primaryFields: [{ label: 'المكافأة', value: user.reward }],
    secondaryFields: [
      { label: 'أختامك', value: `${Math.min(customer.stamps, user.stampsNeeded)} / ${user.stampsNeeded}  ${starsText(customer.stamps, user.stampsNeeded, d.icon)}`,
        changeMessage: ready ? '🎁 مبروك! كمّلت أختامك ومكافأتك جاهزة في ' + user.shop : '⭐ اتختم كارتك في ' + user.shop + '، أختامك بقت %@' },
      { label: 'العميل', value: customer.name },
      { label: 'الحالة', value: ready ? '🎁 المكافأة جاهزة' : `فاضل ${left} ${left === 1 ? 'ختم' : 'أختام'}` }
    ],
    headerFields: [{ label: 'Loly Card', value: ready ? '🎁 جاهزة' : `${customer.stamps}/${user.stampsNeeded}` }],
    backFields: [
      { label: 'كود الكارت', value: customer.code },
      { label: 'ازاي تكسب؟', value: `اختم مع كل زيارة، وبعد ${user.stampsNeeded} أختام تاخد: ${user.reward}` },
      ...((user.settings && user.settings.address) ? [{ label: 'عنوان المحل', value: user.settings.address }] : []),
      ...((user.settings && user.settings.phone) ? [{ label: 'تليفون المحل', value: user.settings.phone }] : []),
      { label: 'Loly Card', value: 'كارت ولاء رقمي على موبايلك، أختامك بتتحدّث لوحدها.' }
    ],
    sharingProhibited: true
  };
  const loc = shopLocation(user);
  if (loc) {
    const near = ((user.settings && user.settings.nearMsg) || '').trim()
      || `انت قريب من ${user.shop}! تعالى اختم كارتك${ready ? ' واستلم مكافأتك 🎁' : `، فاضلك ${left} ${left === 1 ? 'ختم' : 'أختام'} على ${user.reward}`}`;
    body.locations = [{ ...loc, relevantText: near.slice(0, 128) }];
  }
  if (opts.notification) body.notification = String(opts.notification).slice(0, 256);
  return body;
}
async function sendWalletMessage(db, user, customer, text) {
  if (!customer.walletSerial) throw new Error('العميل ده لسه معندوش كارت محفظة صادر.');
  if (!walletKey()) throw new Error('اربط مفتاح WalletWallet الأول من تبويب «ربط المحفظة».');
  let msg = String(text || '').trim();
  if (!msg) throw new Error('اكتب نص الرسالة الأول.');
  if (customer.lastNotification === msg) msg = msg + ' · ' + new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  await walletFetch('/api/passes/' + encodeURIComponent(customer.walletSerial),
    { method: 'PUT', body: JSON.stringify(passPayload(user, customer, { notification: msg })) });
  customer.lastNotification = String(text).trim();
  logEvent(db, user.username, 'notify', 'إشعار محفظة لـ ' + customer.name + ': ' + String(text).trim().slice(0, 80));
  save(db);
  return msg;
}
async function syncAllWalletPasses(db, user) {
  const list = db.customers.filter(c => c.owner === user.username && c.walletSerial);
  let ok = 0; const fails = [];
  for (const c of list) {
    try { await issueWalletPass(db, user, c); ok++; }
    catch (e) { fails.push(c.name + ': ' + e.message); }
  }
  return { total: list.length, ok, fails };
}
async function issueWalletPass(db, user, customer) {
  if (!walletKey()) throw new Error('لسه مفيش مفتاح مربوط. روح تبويب «ربط المحفظة» والصق مفتاح WalletWallet الأول.');
  if (!keyFormatOk(walletKey())) throw new Error('المفتاح المحفوظ شكله غلط. امسحه من تبويب «ربط المحفظة» والصق الصح.');
  const body = passPayload(user, customer);
  let result;
  if (customer.walletSerial) {
    result = await walletFetch('/api/passes/' + encodeURIComponent(customer.walletSerial), { method: 'PUT', body: JSON.stringify(body) });
    result = { serialNumber: customer.walletSerial, shareUrl: customer.walletShareUrl, googleSaveUrl: customer.walletGoogleUrl, ...(result || {}) };
  } else {
    result = await walletFetch('/api/passes', { method: 'POST', body: JSON.stringify(body) });
  }
  if (!result || !result.shareUrl) throw new Error('الخدمة ردت من غير لينك كارت. حاول تاني، ولو اتكررت جرّب مفتاح جديد من اللوحة.');
  customer.walletSerial = result.serialNumber || customer.walletSerial || '';
  customer.walletShareUrl = result.shareUrl;
  customer.walletGoogleUrl = result.googleSaveUrl || customer.walletGoogleUrl || '';
  save(db);
  return result;
}
async function syncWalletPass(db, user, customer) {
  if (!customer.walletSerial || !walletKey()) return;
  try { await issueWalletPass(db, user, customer); }
  catch (e) { toast('اتسجل عندك، بس تحديث كارت المحفظة فشل: ' + e.message); }
}

/* ---------- chrome ---------- */
function renderChrome(user) {
  $('#topbar').innerHTML = `
    <a class="brand" href="#/"><span class="logo">L</span><span dir="ltr">Loly Card<small>LOYALTY BUSINESS</small></span></a>
    <nav class="main">
      <a href="#/">الرئيسية</a><a href="#/features">المميزات</a><a href="#/designer">صمّم الكارت</a>
      ${user
        ? `<a href="#/dashboard">لوحة التحكم</a><a class="btn small" href="#/dashboard">${esc(user.shop)}</a>`
        : `<a href="#/login">تسجيل الدخول</a><a class="btn small" href="#/register">ابدأ مجانًا</a>`}
    </nav>`;
  $('#site-footer').innerHTML = `
    <span><strong dir="ltr">Loly Card</strong> © ${new Date().getFullYear()} — كروت ولاء رقمية لأي محل عادي.</span>
    <span>QR على موبايل العميل · أختام ومكافآت · Apple وGoogle Wallet · من غير تطبيق</span>`;
}

/* ---------- home ---------- */
function homeView(user) {
  const demo = { shop: 'محلّك هنا', reward: 'الخامس هدية', stampsNeeded: 5, stamps: 3, design: defaultDesign(), customerName: 'عميلك', code: 'K-DEMO1', qrId: 'hero-qr' };
  return `<section class="hero">
    <div>
      <span class="eyebrow">كروت ولاء رقمية للمحلات</span>
      <h1>عميلك يرجعلك تاني…<br>بكارت <span class="hl">على موبايله</span> مش في جيبه.</h1>
      <p class="lead">كارت بـ QR يتضاف على Apple Wallet أو Google Wallet في ثانية، ختم مع كل زيارة، ومكافأة لما يكمّل. وتنبيه لما العميل يغيب شهر، ورسالة جاهزة لما المحل يبقى فاضي.</p>
      <div class="hero-cta">
        <a class="btn" href="${user ? '#/dashboard' : '#/register'}">${user ? 'افتح لوحة التحكم' : 'اعمل حساب محلك مجانًا'}</a>
        <a class="btn ghost" href="#/designer">جرّب تصميم الكارت</a>
      </div>
      <ul class="ticks"><li>من غير تطبيق للعميل</li><li>Apple وGoogle Wallet</li><li>أختام ومكافآت</li><li>تصميم على ذوقك</li></ul>
    </div>
    <div>
      <div class="phone-zone">
        <div class="float-chip chip-a">★<span>ختم جديد<small>عميلك قرب من المكافأة</small></span></div>
        <div class="float-chip chip-b">🎁<span>المكافأة جاهزة<small>يرجع يستلمها عندك</small></span></div>
        <div class="phone"><div class="phone-screen">
          <div class="phone-notch"></div>
          <div class="wallet-head"><span>المحفظة</span><span>Wallet</span></div>
          <div id="hero-card">${cardHTML(demo)}</div>
          <p style="color:#a5b4fc;line-height:1.9;margin:18px 4px 0;font-size:14px">الكارت ده عايش على موبايل عميلك، والأختام بتتحدّث عليه لوحدها مع كل زيارة.</p>
        </div></div>
      </div>
      <p class="swatches-label">جرّب لون الكارت بنفسك 👇</p>
      <div class="swatches">${PRESETS.map((p, i) => `<button class="swatch ${i === 0 ? 'on' : ''}" data-hero-preset="${i}" title="${p.name}" aria-label="${p.name}" style="background:linear-gradient(135deg,${p.c1},${p.c2})"></button>`).join('')}</div>
    </div>
  </section>

  <div class="marquee">${['كافيهات', 'مطاعم', 'سوبر ماركت', 'ملابس', 'حلويات', 'عصائر', 'محلات عادية', 'خدمات'].map(t => `<span>${t}</span>`).join('')}</div>

  <section id="features">
    <div class="sec-head"><span class="eyebrow">ليه Loly Card؟</span><h2>كل اللي محتاجه عشان عميلك يرجع</h2>
    <p>من أول QR لحد المكافأة، في مكان واحد وبشكل يليق بمحلك.</p></div>
    <div class="bento">
      <article class="wide"><div class="icon" style="background:rgba(255,255,255,.14)">▦</div><h3>QR في ثانية، من غير تطبيق</h3>
        <p>العميل يمسح الكود، الكارت يتضاف على Apple Wallet أو Google Wallet على طول. لا تنزيل، لا تسجيل، لا كارت ورق يضيع.</p></article>
      <article><div class="icon" style="background:#ede9fe">★</div><h3>أختام ومكافأة</h3><p>ختم بضغطة واحدة من لوحتك، والكارت على موبايل العميل يتحدّث لوحده. لما يكمّل، المكافأة تجهز والدورة تتصفّر.</p></article>
      <article><div class="icon" style="background:#fef3c7">🎨</div><h3>تصميم الكارت على ذوقك</h3><p>لون، نقشة، شكل الختم، اسم المحل والمكافأة — بمعاينة حية وانت بتظبط، زي ما العميل هيشوفه بالظبط.</p></article>
      <article><div class="icon" style="background:#dcfce7">⏰</div><h3>الغايب يرجع</h3><p>تنبيه بالعميل اللي غاب شهر أو أكتر، ورسالة جاهزة ترجّعه قبل ما ينساك.</p></article>
      <article><div class="icon" style="background:#ffe4e6">💬</div><h3>المحل فاضي؟ املاه</h3><p>رسائل جاهزة للأوقات الفاضية والمكافآت الجاهزة، تنسخها وتبعتها واتساب في ثواني.</p></article>
      <article><div class="icon" style="background:#e0f2fe">📊</div><h3>لوحة تحكم واضحة</h3><p>عملاؤك، أختامهم، مكافآتهم الجاهزة والغايبين — كل ده قدامك من أول نظرة.</p></article>
    </div>
  </section>

  <section>
    <div class="sec-head"><span class="eyebrow">ازاي بيشتغل؟</span><h2>تلات خطوات وخلاص</h2></div>
    <div class="steps">
      <article><h3>صمّم كارت محلك</h3><p>اختار اللون والمكافأة وعدد الأختام، وشوف الكارت بيتشكل قدامك لحظة بلحظة.</p></article>
      <article><h3>اصدر كارت للعميل</h3><p>اسم العميل وبس، ويطلع له كارت بـ QR يضيفه على محفظة موبايله.</p></article>
      <article><h3>اختم وكافئ</h3><p>كل زيارة ختم، ولما يكمّل يستلم مكافأته وتبدأ دورة جديدة.</p></article>
    </div>
  </section>

  <section>
    <div class="sec-head"><span class="eyebrow">أسئلة شائعة</span><h2>قبل ما تبدأ</h2></div>
    <details class="faq"><summary>العميل محتاج ينزّل تطبيق؟</summary><p>لا. الكارت بيتضاف على Apple Wallet في الآيفون أو Google Wallet في الأندرويد من لينك أو QR، والمحفظة موجودة أصلًا على الموبايل.</p></details>
    <details class="faq"><summary>الكارت بيطلع ازاي فعليًا؟</summary><p>من لوحة التحكم بعد ربط مفتاح خدمة الكروت WalletWallet (حساب مجاني). زرار «كارت المحفظة» عند كل عميل بيولّد لينك وQR العميل يمسحه فيتضاف الكارت على موبايله، والأختام بتتحدّث عليه بعد كده.</p></details>
    <details class="faq"><summary>ينفع لأي محل؟</summary><p>أيوه، Loly Card معمول لأي محل عادي: كافيه، مطعم، سوبر ماركت، ملابس، حلويات أو خدمات. انت بتحدد المكافأة وعدد الأختام وشكل الكارت.</p></details>
  </section>

  <section class="cta"><h2>جاهز عميلك يرجعلك؟</h2>
    <p>اعمل حساب محلك، صمّم الكارت، واصدر أول كارت لعميلك النهاردة.</p>
    <a class="btn lime" href="${user ? '#/dashboard' : '#/register'}">${user ? 'افتح لوحة التحكم' : 'ابدأ مجانًا دلوقتي'}</a>
  </section>`;
}
function bindHome() {
  paintQR('hero-qr', 'K-DEMO1');
  $$('[data-hero-preset]').forEach(b => b.onclick = () => {
    $$('[data-hero-preset]').forEach(x => x.classList.remove('on')); b.classList.add('on');
    const p = PRESETS[Number(b.dataset.heroPreset)];
    $('#hero-card').innerHTML = cardHTML({ shop: 'محلّك هنا', reward: 'الخامس هدية', stampsNeeded: 5, stamps: 3, design: { ...defaultDesign(), c1: p.c1, c2: p.c2, preset: p.preset }, customerName: 'عميلك', code: 'K-DEMO1', qrId: 'hero-qr' });
    paintQR('hero-qr', 'K-DEMO1');
  });
}

/* ---------- auth ---------- */
function authSide(design, shop, reward, stampsNeeded) {
  return `<div class="auth-side">
    <div><h2>كارت ولاء شكله يليق بمحلك، وعايش على موبايل عميلك.</h2>
    <p style="margin-top:10px">صمّمه بلونك ومكافأتك، واصدره بـ QR من غير ما العميل ينزّل أي تطبيق.</p></div>
    <div id="auth-preview">${cardHTML({ shop, reward, stampsNeeded, stamps: Math.max(1, stampsNeeded - 2), design, customerName: 'عميلك', code: 'K-DEMO1', qrId: 'auth-qr' })}</div>
    <ul class="ticks"><li>Apple وGoogle Wallet</li><li>أختام بتتحدّث لوحدها</li></ul>
  </div>`;
}
function loginView() {
  return `<section class="auth-wrap">
    ${authSide(defaultDesign(), 'محلّك هنا', 'الخامس هدية', 5)}
    <div class="auth-form">
      <span class="eyebrow" dir="ltr">Loly Card Business</span><h2 style="margin-top:14px">تسجيل دخول البزنس</h2><p class="sub">ادخل بحساب محلك الخاص على Loly Card وكمل من مكان ما وقفت. كل محل له حسابه وبياناته لوحده.</p>
      <form id="login-form">
        <label>اسم المستخدم<input name="username" required autocomplete="username" placeholder="مثال: elnour-shop"></label>
        <label>كلمة المرور<span class="pass-wrap"><input name="password" type="password" required autocomplete="current-password" placeholder="••••••••"><button type="button" data-show-pass>إظهار</button></span></label>
        <div class="row between" style="margin-top:16px">
          <label class="check-row"><input type="checkbox" name="remember" checked> افتكرني على الجهاز ده</label>
          <button type="button" class="link-btn" id="forgot-pass">نسيت كلمة المرور؟</button>
        </div>
        <p class="error" id="login-error" hidden></p>
        <button class="btn full" type="submit" id="login-submit" style="margin-top:22px">دخول لوحة التحكم ←</button>
        <p class="field-hint center">🔒 حسابك خاص بمحلك، وعملاؤك وكروتك مش بيظهروا لأي محل تاني.</p>
      </form>
      <div class="demo-box">🧪 <strong>للتجربة السريعة:</strong> ادخل بـ <code dir="ltr">admin / admin1234</code> وشوف كل حاجة شغالة.
        <br><button class="btn small ghost" id="demo-fill" type="button">املأ بيانات التجربة</button></div>
      <p class="auth-switch">لسه معندكش حساب؟ <a href="#/register">اعمل حساب محلك</a></p>
    </div>
  </section>`;
}
function registerView() {
  return `<section class="auth-wrap">
    <div class="auth-form">
      <h2>اعمل حساب محلك 🎉</h2><p class="sub">دقيقة واحدة، والكارت بيتصمم قدامك وانت بتكتب.</p>
      <form id="register-form">
        <div class="grid2">
          <label>اسم المحل<input name="shop" required placeholder="مثال: محل النور"></label>
          <label>نوع المحل<select name="type">${SHOP_TYPES.map(t => `<option>${t}</option>`).join('')}</select></label>
        </div>
        <div class="grid2">
          <label>اسم المستخدم<input name="username" required autocomplete="username" placeholder="elnour-shop"></label>
          <label>كلمة المرور<span class="pass-wrap"><input name="password" type="password" required minlength="8" autocomplete="new-password" placeholder="٨ حروف على الأقل"><button type="button" data-show-pass>إظهار</button></span></label>
        </div>
        <div class="grid2">
          <label>المكافأة<input name="reward" required placeholder="مثال: الخامس هدية"></label>
          <label>عدد الأختام للمكافأة<input name="stamps" type="number" min="2" max="12" value="5" required></label>
        </div>
        <label>لون الكارت</label>
        <div class="preset-grid" id="reg-presets">${PRESETS.map((p, i) => `<button type="button" class="preset ${i === 0 ? 'on' : ''}" data-reg-preset="${i}" title="${p.name}" aria-label="${p.name}" style="background:linear-gradient(135deg,${p.c1},${p.c2})"></button>`).join('')}</div>
        <p class="error" id="register-error" hidden></p>
        <button class="btn full" type="submit" style="margin-top:24px">إنشاء الحساب وابدأ</button>
      </form>
      <p class="auth-switch">عندك حساب؟ <a href="#/login">سجّل دخول</a></p>
    </div>
    ${authSide(defaultDesign(), 'محلّك هنا', 'الخامس هدية', 5)}
  </section>`;
}
function bindShowPass() {
  $$('[data-show-pass]').forEach(b => b.onclick = () => {
    const input = b.parentElement.querySelector('input');
    input.type = input.type === 'password' ? 'text' : 'password';
    b.textContent = input.type === 'password' ? 'إظهار' : 'إخفاء';
  });
}

/* ---------- designer (standalone teaser + dashboard tab) ---------- */
function designerHTML(state, prefix) {
  const d = state.design;
  return `<div class="designer">
    <div class="panel" style="margin:0">
      <h3>🎨 صمّم شكل الكارت</h3>
      <p class="sub">كل تعديل بيظهر على المعاينة فورًا، زي ما عميلك هيشوف الكارت على موبايله بالظبط.</p>
      <div class="grid2">
        <label>اسم المحل<input id="${prefix}-shop" value="${esc(state.shop)}" placeholder="اسم محلك"></label>
        <label>نوع المحل<select id="${prefix}-type">${SHOP_TYPES.map(t => `<option ${t === d.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      </div>
      <div class="grid2">
        <label>المكافأة<input id="${prefix}-reward" value="${esc(state.reward)}" placeholder="مثال: الخامس هدية"></label>
        <label>عدد الأختام
          <span class="range-row"><input id="${prefix}-stamps" type="range" min="2" max="12" value="${state.stampsNeeded}"><output id="${prefix}-stamps-out">${state.stampsNeeded}</output></span>
        </label>
      </div>
      <label>ألوان جاهزة</label>
      <div class="preset-grid" id="${prefix}-presets">${PRESETS.map((p, i) => `<button type="button" class="preset ${d.c1 === p.c1 && d.c2 === p.c2 ? 'on' : ''}" data-preset="${i}" title="${p.name}" aria-label="${p.name}" style="background:linear-gradient(135deg,${p.c1},${p.c2})"></button>`).join('')}</div>
      <div class="grid2">
        <label>لون أساسي<input id="${prefix}-c1" type="color" value="${esc(d.c1)}"></label>
        <label>لون تاني للتدرج<input id="${prefix}-c2" type="color" value="${esc(d.c2)}"></label>
      </div>
      <label>شكل الختم</label>
      <div class="choice-row" id="${prefix}-icons">${STAMP_ICONS.map(ic => `<button type="button" class="choice ${d.icon === ic ? 'on' : ''}" data-icon="${ic}">${ic}</button>`).join('')}</div>
      <label>نقشة الخلفية</label>
      <div class="choice-row" id="${prefix}-patterns">${PATTERNS.map(([v, label]) => `<button type="button" class="choice ${d.pattern === v ? 'on' : ''}" data-pattern="${v}">${label}</button>`).join('')}</div>
      <label>لوجو المحل داخل الكارت</label>
      <div class="logo-tools">
        <div class="logo-preview" id="${prefix}-logo-preview">${d.logo ? `<img src="${esc(d.logo)}" alt="لوجو">` : esc(d.logoEmoji || '★')}</div>
        <div>
          <label class="btn small ghost logo-upload">📷 ارفع لوجو<input id="${prefix}-logo-file" type="file" accept="image/*" hidden></label>
          ${d.logo ? `<button type="button" class="btn small ghost" id="${prefix}-logo-remove">شيل اللوجو</button>` : ''}
          <div class="choice-row" id="${prefix}-logo-emojis">${['★','♥','☕','🍔','🛍️','✂️','💎','🌿'].map(e=>`<button type="button" class="choice ${!d.logo && d.logoEmoji===e?'on':''}" data-logo-emoji="${e}">${e}</button>`).join('')}</div>
          <p class="field-hint">ارفع صورة لوجو محلك وهتظهر جوه الكارت، أو اختار رمز جاهز.</p>
        </div>
      </div>
      <div class="grid2">
        <label>جملة الكارت<input id="${prefix}-tagline" value="${esc(d.tagline || '')}" maxlength="32" placeholder="اختم واكسب"></label>
        <label>لمسة الكارت<select id="${prefix}-finish">
          <option value="glossy" ${d.finish==='glossy'?'selected':''}>لامعة فخمة</option>
          <option value="metallic" ${d.finish==='metallic'?'selected':''}>معدنية</option>
          <option value="matte" ${d.finish==='matte'?'selected':''}>مطفية هادية</option>
        </select></label>
      </div>
      <div id="${prefix}-actions" style="margin-top:24px"></div>
    </div>
    <div class="designer-preview">
      <div class="preview-frame">
        <div class="wallet-head"><span>معاينة حية</span><span>Apple / Google Wallet</span></div>
        <div id="${prefix}-preview"></div>
        <p style="color:#a5b4fc;line-height:1.9;margin:16px 4px 0;font-size:14px">ده شكل الكارت على موبايل العميل. الأختام والـ QR بيتحدّثوا مع كل زيارة.</p>
      </div>
    </div>
  </div>`;
}
function bindDesigner(state, prefix, onChange) {
  const paint = () => {
    const needed = state.stampsNeeded;
    $('#' + prefix + '-preview').innerHTML = cardHTML({
      shop: state.shop, reward: state.reward, stampsNeeded: needed,
      stamps: Math.max(1, needed - 2), design: state.design,
      customerName: 'عميلك', code: 'K-DEMO1', qrId: prefix + '-qr'
    });
    paintQR(prefix + '-qr', 'K-DEMO1');
    if (onChange) onChange(state);
  };
  $('#' + prefix + '-shop').addEventListener('input', e => { state.shop = e.target.value; paint(); });
  $('#' + prefix + '-reward').addEventListener('input', e => { state.reward = e.target.value; paint(); });
  $('#' + prefix + '-type').addEventListener('change', e => { state.design.type = e.target.value; paint(); });
  $('#' + prefix + '-stamps').addEventListener('input', e => {
    state.stampsNeeded = Number(e.target.value);
    $('#' + prefix + '-stamps-out').textContent = e.target.value; paint();
  });
  $$('#' + prefix + '-presets .preset').forEach(b => b.onclick = () => {
    $$('#' + prefix + '-presets .preset').forEach(x => x.classList.remove('on')); b.classList.add('on');
    const p = PRESETS[Number(b.dataset.preset)];
    state.design.c1 = p.c1; state.design.c2 = p.c2; state.design.preset = p.preset;
    $('#' + prefix + '-c1').value = p.c1; $('#' + prefix + '-c2').value = p.c2; paint();
  });
  $('#' + prefix + '-c1').addEventListener('input', e => { state.design.c1 = e.target.value; paint(); });
  $('#' + prefix + '-c2').addEventListener('input', e => { state.design.c2 = e.target.value; paint(); });
  $$('#' + prefix + '-icons .choice').forEach(b => b.onclick = () => {
    $$('#' + prefix + '-icons .choice').forEach(x => x.classList.remove('on')); b.classList.add('on');
    state.design.icon = b.dataset.icon; paint();
  });
  $$('#' + prefix + '-patterns .choice').forEach(b => b.onclick = () => {
    $$('#' + prefix + '-patterns .choice').forEach(x => x.classList.remove('on')); b.classList.add('on');
    state.design.pattern = b.dataset.pattern; paint();
  });
  const tag=$('#'+prefix+'-tagline'); if(tag) tag.addEventListener('input',e=>{state.design.tagline=e.target.value;paint();});
  const fin=$('#'+prefix+'-finish'); if(fin) fin.addEventListener('change',e=>{state.design.finish=e.target.value;paint();});
  $$('#'+prefix+'-logo-emojis .choice').forEach(b=>b.onclick=()=>{state.design.logo='';state.design.logoEmoji=b.dataset.logoEmoji;
    const pv=$('#'+prefix+'-logo-preview'); if(pv) pv.textContent=b.dataset.logoEmoji; paint();});
  const lf=$('#'+prefix+'-logo-file');
  if(lf) lf.addEventListener('change',()=>{ const file=lf.files&&lf.files[0]; if(!file)return;
    if(file.size>1500000){toast('الصورة كبيرة، اختار لوجو أصغر من 1.5MB.');return;}
    const img=new Image(); const url=URL.createObjectURL(file);
    img.onload=()=>{ const cv=document.createElement('canvas'); const s=Math.min(320,Math.max(img.width,img.height));
      cv.width=cv.height=s; const ctx=cv.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,s,s);
      const scale=Math.min(s/img.width,s/img.height); const w=img.width*scale,h=img.height*scale;
      ctx.drawImage(img,(s-w)/2,(s-h)/2,w,h); state.design.logo=cv.toDataURL('image/png');
      const pv=$('#'+prefix+'-logo-preview'); if(pv) pv.innerHTML=`<img src="${state.design.logo}" alt="لوجو">`;
      URL.revokeObjectURL(url); paint(); toast('اتحط اللوجو جوه الكارت ✅ احفظ التصميم عشان يثبت.'); };
    img.onerror=()=>toast('مش عارف أقرأ الصورة دي، جرّب PNG أو JPG.');
    img.src=url; });
  const lr=$('#'+prefix+'-logo-remove'); if(lr) lr.onclick=()=>{state.design.logo='';paint();toast('اتشال اللوجو، احفظ التصميم.');};
  paint();
  return paint;
}
function designerPage(user) {
  return `<section>
    <div class="sec-head"><span class="eyebrow">استوديو تصميم الكارت</span><h2>صمّم كارت محلك بنفسك</h2>
    <p>جرّب الألوان والنقشات وشكل الختم بمعاينة حية، وبعدين اعمل حسابك عشان تصدره لعملائك.</p></div>
    <div id="designer-slot"></div>
  </section>`;
}

/* ---------- dashboard ---------- */
let dashTab = 'overview';
function dashboardView(user) {
  const tabs = [['overview', '🏠 نظرة عامة'], ['scan', '📷 مسح QR'], ['customers', '👥 العملاء'], ['design', '🎨 تصميم الكارت'], ['messages', '💬 الرسائل'], ['reports', '📊 تقارير'], ['settings', '⚙️ إعدادات البزنس'], ['wallet', '👛 ربط المحفظة']];
  return `<section>
    <div class="dash-head">
      <div><h2>${esc(user.shop)}</h2>
      <p class="muted" style="margin:6px 0 0">بزنس خاص · مسجّل كـ <strong>${esc(user.username)}</strong> · المكافأة: ${esc(user.reward)} بعد ${user.stampsNeeded} أختام</p></div>
      <button class="btn ghost" id="logout">تسجيل الخروج</button>
    </div>
    <div class="tabs">${tabs.map(([id, label]) => `<button data-tab="${id}" class="${dashTab === id ? 'on' : ''}">${label}</button>`).join('')}</div>
    <div id="dash-body"></div>
  </section>`;
}
function customerCardHTML(user, c) {
  const ready = c.stamps >= user.stampsNeeded;
  return `<div class="customer-card">
    ${cardHTML({ shop: user.shop, reward: user.reward, stampsNeeded: user.stampsNeeded, stamps: c.stamps, design: user.design, customerName: c.name, code: c.code })}
    <div class="row between"><span>${ready ? '<span class="badge green">🎁 المكافأة جاهزة</span>' : `<span class="badge">${c.stamps}/${user.stampsNeeded} أختام</span>`}
      ${c.walletSerial ? '<span class="badge green">👛 على المحفظة</span>' : ''}</span>
      <span class="muted small">آخر زيارة: ${new Date(c.lastVisit).toLocaleDateString('ar-EG')}</span></div>
    <div class="customer-actions">
      <button class="btn small" data-stamp="${c.code}">+ ختم</button>
      <button class="btn small ghost" data-redeem="${c.code}">استلام المكافأة</button>
      <button class="btn small dark" data-wallet="${c.code}">👛 كارت المحفظة</button>
    </div>
  </div>`;
}
function openModal(html) {
  $('#modal-root').innerHTML = `<div class="modal-back" id="modal-back"><div class="modal">${html}</div></div>`;
  $('#modal-back').addEventListener('click', e => { if (e.target.id === 'modal-back') closeModal(); });
}
function closeModal() { $('#modal-root').innerHTML = ''; }

function renderDashBody(db, user) {
  const body = $('#dash-body');
  const mine = () => db.customers.filter(c => c.owner === user.username);
  const monthAgo = Date.now() - (user.settings?.absentDays || 30) * 24 * 3600 * 1000;

  if (dashTab === 'overview' || dashTab === 'customers') {
    const list = mine();
    const stats = dashTab === 'overview' ? `<div class="stats">
      <div class="stat" style="--bar:#6d28d9"><strong>${list.length}</strong><span>عميل</span><small>معاهم كارت من محلك</small></div>
      <div class="stat" style="--bar:#f5b301"><strong>${list.reduce((a, c) => a + c.totalStamps, 0)}</strong><span>ختم</span><small>إجمالي الأختام</small></div>
      <div class="stat" style="--bar:#16a34a"><strong>${list.filter(c => c.stamps >= user.stampsNeeded).length}</strong><span>مكافأة جاهزة</span><small>مستنية الاستلام</small></div>
      <div class="stat" style="--bar:#dc2626"><strong>${list.filter(c => c.lastVisit < monthAgo).length}</strong><span>غايب</span><small>غابوا ${user.settings?.absentDays || 30} يوم+</small></div>
    </div>` : '';
    body.innerHTML = `${stats}
      <div class="panel"><h3>➕ عميل جديد</h3><p class="sub">اصدر كارت لعميلك، وبعدين ابعتهوله على المحفظة من زرار «كارت المحفظة».</p>
        <form id="customer-form" class="inline-form">
          <input name="name" required placeholder="اسم العميل">
          <input name="phone" placeholder="رقم الموبايل (اختياري)" inputmode="tel">
          <button class="btn" type="submit">إصدار كارت</button>
        </form></div>
      <div class="panel"><div class="row between wrap"><h3>👥 العملاء</h3>
        <div class="search-box"><input id="search" placeholder="ابحث بالاسم أو الكود"></div></div>
        <div id="customers"></div></div>`;

    const paintCustomers = (filter = '') => {
      const shown = mine().filter(c => !filter || c.name.includes(filter) || c.code.includes(filter.toUpperCase()));
      $('#customers').innerHTML = shown.length
        ? `<div class="customers">${shown.map(c => customerCardHTML(user, c)).join('')}</div>`
        : `<div class="empty"><span class="big">🎴</span>${mine().length ? 'مفيش عميل مطابق للبحث ده.' : 'لسه مفيش عملاء. اصدر أول كارت من فوق 👆'}</div>`;
      $$('[data-stamp]').forEach(b => b.onclick = async () => {
        const c = db.customers.find(x => x.code === b.dataset.stamp);
        c.stamps++; c.totalStamps++; c.lastVisit = Date.now(); logEvent(db,user.username,'stamp','ختم لـ '+c.name+' ('+c.stamps+'/'+user.stampsNeeded+')'); save(db);
        toast(c.stamps >= user.stampsNeeded ? `🎁 ${c.name} كمّل الأختام، المكافأة جاهزة!` : `اتختم لـ ${c.name} (${c.stamps}/${user.stampsNeeded})`);
        paintCustomers($('#search').value.trim());
        await syncWalletPass(db, user, c);
      });
      $$('[data-redeem]').forEach(b => b.onclick = async () => {
        const c = db.customers.find(x => x.code === b.dataset.redeem);
        if (c.stamps < user.stampsNeeded) { toast(`المكافأة لسه ماكملتش، فاضل ${user.stampsNeeded - c.stamps} ختم.`); return; }
        c.stamps = 0; c.rewards=(c.rewards||0)+1; c.lastVisit = Date.now(); logEvent(db,user.username,'redeem','استلام مكافأة '+c.name); save(db);
        toast(`🎉 ${c.name} استلم المكافأة وبدأ دورة جديدة.`);
        paintCustomers($('#search').value.trim());
        await syncWalletPass(db, user, c);
      });
      $$('[data-wallet]').forEach(b => b.onclick = () => walletFlow(db, user, db.customers.find(x => x.code === b.dataset.wallet)));
    };
    paintCustomers();
    $('#search').addEventListener('input', e => paintCustomers(e.target.value.trim()));
    $('#customer-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const nc={ owner: user.username, name: String(f.get('name')).trim(), phone: String(f.get('phone') || '').trim(), code: newCode(), stamps: 0, totalStamps: 0, rewards: 0, createdAt: Date.now(), lastVisit: Date.now() }; db.customers.unshift(nc); logEvent(db,user.username,'issue','إصدار كارت لـ '+nc.name+' '+nc.code);
      save(db); e.target.reset(); toast('اتصدر الكارت ✅ ابعته للعميل من زرار «كارت المحفظة».');
      renderDashBody(db, user);
    });
    return;
  }

  if (dashTab === 'design') {
    const state = { shop: user.shop, reward: user.reward, stampsNeeded: user.stampsNeeded, design: { ...user.design } };
    body.innerHTML = `<div id="designer-slot"></div>`;
    $('#designer-slot').innerHTML = designerHTML(state, 'dash');
    bindDesigner(state, 'dash');
    $('#dash-actions').innerHTML = `<button class="btn full" id="save-design">💾 حفظ التصميم على كل الكروت</button>
      <p class="field-hint center">الحفظ بيطبّق الشكل الجديد على كروت عملائك هنا، وكروت المحفظة بتتحدّث مع الختم الجاي.</p>`;
    $('#save-design').onclick = () => {
      user.shop = state.shop.trim() || user.shop;
      user.reward = state.reward.trim() || user.reward;
      user.stampsNeeded = state.stampsNeeded;
      user.design = { ...state.design };
      save(db); toast('اتحفظ التصميم 🎨'); render();
    };
    return;
  }

  if (dashTab === 'messages') {
    const list = mine();
    const absentList = list.filter(c => c.lastVisit < monthAgo);
    const readyList = list.filter(c => c.stamps >= user.stampsNeeded);
    const segs = [
      ['المحل فاضي دلوقتي', `المحل فاضي دلوقتي عند ${user.shop}، تعالى اختم كارتك من غير زحمة وقرّب من مكافأتك: ${user.reward}.`, list],
      ['وحشتنا، غبت عنا', `وحشتنا في ${user.shop}، بقالك فترة غايب. كارتك مستنيك وختمك الجاي يقربك من: ${user.reward}.`, absentList],
      ['مكافأتك جاهزة', `مبروك! مكافأتك جاهزة في ${user.shop}: ${user.reward}. تعالى استلمها.`, readyList],
    ];
    const walletCount = arr => arr.filter(c => c.walletSerial).length;
    body.innerHTML = `<div class="panel"><h3>💬 رسائل وإشعارات حقيقية لعملائك</h3>
      <p class="sub">زرار <strong>«إرسال إشعار فعلي»</strong> بيبعت نوتيفيكيشن على شاشة قفل موبايل العميل اللي كارت المحفظة متثبت عنده (Apple وGoogle Wallet) عن طريق خدمة الكروت. اللي معندوش كارت محفظة لسه، انسخ له الرسالة وابعتها واتساب.</p>
      <div class="msg-grid">${segs.map(([title, text, arr], i) => `
        <div class="msg-card"><h4>${title} <span class="badge">${arr.length} عميل</span> <span class="badge green">👛 ${walletCount(arr)} محفظة</span></h4><p>${esc(text)}</p>
        <div class="row wrap">
          <button class="btn small" data-send-msg="${i}" ${walletCount(arr) ? '' : 'disabled'}>🔔 إرسال إشعار فعلي</button>
          <button class="btn small ghost" data-copy-msg="${i}">نسخ لواتساب</button>
        </div></div>`).join('')}</div>
      <p class="field-hint" id="send-status"></p></div>
      <div class="panel"><h3>✍️ رسالة من عندك</h3>
        <p class="sub">اكتب أي رسالة وابعتها إشعار فعلي لعملاء المحفظة.</p>
        <form id="custom-msg-form">
          <label>نص الرسالة<textarea name="text" rows="3" maxlength="240" required placeholder="مثال: النهاردة خصم خاص لحاملي الكارت، تعالى اختم وخد هديتك"></textarea></label>
          <label>تبعت لمين؟<select name="seg">
            <option value="all">كل عملاء المحفظة (${walletCount(list)})</option>
            <option value="absent">الغايبين بس (${walletCount(absentList)})</option>
            <option value="ready">اللي مكافأتهم جاهزة (${walletCount(readyList)})</option>
          </select></label>
          <button class="btn" type="submit" style="margin-top:16px">🔔 إرسال الإشعار دلوقتي</button>
          <p class="field-hint" id="custom-status"></p>
        </form></div>`;
    const sendTo = async (arr, text, statusEl) => {
      const targets = arr.filter(c => c.walletSerial);
      if (!walletKey()) { statusEl.textContent = '❌ اربط مفتاح WalletWallet الأول من تبويب «ربط المحفظة»، وبعدها الإرسال هيشتغل.'; return; }
      if (!targets.length) { statusEl.textContent = 'مفيش عملاء كارت المحفظة متثبت عندهم في المجموعة دي لسه.'; return; }
      let ok = 0; const fails = [];
      for (let i = 0; i < targets.length; i++) {
        statusEl.textContent = `بنبعت… ${i + 1}/${targets.length} (${targets[i].name})`;
        try { await sendWalletMessage(db, user, targets[i], text); ok++; }
        catch (e) { fails.push(targets[i].name + ': ' + e.message); }
      }
      statusEl.textContent = `✅ اتبعت الإشعار لـ ${ok} عميل على محفظته.` + (fails.length ? ` ❌ فشل ${fails.length}: ${fails.join(' · ')}` : '');
      toast(ok ? `🔔 اتبعت الإشعار لـ ${ok} عميل` : 'الإرسال فشل، شوف السبب تحت الرسالة.');
    };
    $$('[data-copy-msg]').forEach(b => b.onclick = async () => {
      const text = segs[Number(b.dataset.copyMsg)][1];
      try { await navigator.clipboard.writeText(text); toast('اتنسخت الرسالة ✅ الصقها في واتساب.'); }
      catch { toast(text); }
    });
    $$('[data-send-msg]').forEach(b => b.onclick = () => {
      const [title, text, arr] = segs[Number(b.dataset.sendMsg)];
      if (!confirm(`تبعت إشعار «${title}» فعليًا لـ ${walletCount(arr)} عميل محفظة؟`)) return;
      sendTo(arr, text, $('#send-status'));
    });
    $('#custom-msg-form').addEventListener('submit', e => {
      e.preventDefault(); const f = new FormData(e.target);
      const arr = f.get('seg') === 'absent' ? absentList : f.get('seg') === 'ready' ? readyList : list;
      if (!confirm(`تبعت الرسالة دي إشعار فعلي لـ ${walletCount(arr)} عميل محفظة؟`)) return;
      sendTo(arr, String(f.get('text')), $('#custom-status'));
    });
    return;
  }

  if (dashTab === 'reports') {
    const list=mine(); const events=(db.events||[]).filter(e=>e.owner===user.username);
    const absent=list.filter(c=>c.lastVisit<monthAgo);
    const top=[...list].sort((a,b)=>b.totalStamps-a.totalStamps).slice(0,5);
    body.innerHTML=`<div class="stats">
      <div class="stat" style="--bar:#6d28d9"><strong>${list.length}</strong><span>عميل</span><small>كروت صادرة</small></div>
      <div class="stat" style="--bar:#f5b301"><strong>${list.reduce((a,c)=>a+c.totalStamps,0)}</strong><span>ختم</span><small>إجمالي الزيارات المختمة</small></div>
      <div class="stat" style="--bar:#16a34a"><strong>${list.reduce((a,c)=>a+(c.rewards||0),0)}</strong><span>مكافأة</span><small>اتسلّمت فعلًا</small></div>
      <div class="stat" style="--bar:#dc2626"><strong>${absent.length}</strong><span>غايب</span><small>${user.settings?.absentDays||30} يوم أو أكتر</small></div>
    </div>
    <div class="panel"><div class="row between wrap"><h3>📊 تقرير محلك</h3>
      <button class="btn small" id="export-csv">⬇️ تصدير العملاء CSV</button></div>
      <h4>أكتر عملاء بييجوا</h4>
      ${top.length?`<ol class="report-list">${top.map(c=>`<li><strong>${esc(c.name)}</strong> — ${c.totalStamps} ختم · ${c.rewards||0} مكافأة · آخر زيارة ${new Date(c.lastVisit).toLocaleDateString('ar-EG')}</li>`).join('')}</ol>`:'<p class="muted">لسه مفيش عملاء.</p>'}
      <h4>الغايبين اللي محتاجين رسالة</h4>
      ${absent.length?`<ul class="report-list">${absent.map(c=>`<li><strong>${esc(c.name)}</strong> — آخر زيارة ${new Date(c.lastVisit).toLocaleDateString('ar-EG')} ${c.phone?'· '+esc(c.phone):''}</li>`).join('')}</ul>`:'<p class="muted">مفيش غايبين دلوقتي 🎉</p>'}
    </div>
    <div class="panel"><h3>🧾 آخر نشاط في محلك</h3>
      ${events.length?`<ul class="report-list">${events.slice(0,20).map(e=>`<li>${esc(e.text)} <small class="muted">· ${new Date(e.at).toLocaleString('ar-EG')}</small></li>`).join('')}</ul>`:'<p class="muted">النشاط هيظهر هنا مع أول ختم أو كارت.</p>'}
    </div>`;
    $('#export-csv').onclick=()=>{
      const rows=[['name','phone','code','stamps','totalStamps','rewards','lastVisit'],
        ...list.map(c=>[c.name,c.phone||'',c.code,c.stamps,c.totalStamps,c.rewards||0,new Date(c.lastVisit).toISOString()])];
      const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
      a.download='loly-card-customers.csv';a.click();URL.revokeObjectURL(a.href);toast('اتصدّر التقرير CSV ✅');};
    return;
  }

  if (dashTab === 'settings') {
    const s=user.settings||{};
    const absent=mine().filter(c=>c.lastVisit<monthAgo);
    body.innerHTML=`<div class="panel"><h3>⚙️ إعدادات البزنس الخاص</h3>
      <p class="sub">حسابك منفصل: عملاؤك وكروتك وتصميمك وتقاريرك خاصة بمحلك بس على الجهاز ده في نسخة الويب.</p>
      <form id="biz-form">
        <div class="grid2">
          <label>اسم المحل<input name="shop" value="${esc(user.shop)}" required></label>
          <label>نوع المحل<select name="type">${SHOP_TYPES.map(t=>`<option ${t===user.design.type?'selected':''}>${t}</option>`).join('')}</select></label>
        </div>
        <div class="grid2">
          <label>رقم موبايل المحل<input name="phone" value="${esc(s.phone||'')}" inputmode="tel" placeholder="01xxxxxxxxx"></label>
          <label>العنوان<input name="address" value="${esc(s.address||'')}" placeholder="الشارع / المنطقة / المدينة"></label>
        </div>
        <div class="grid2">
          <label>المكافأة<input name="reward" value="${esc(user.reward)}" required></label>
          <label>تنبيه الغياب بعد كام يوم؟<input name="absentDays" type="number" min="3" max="180" value="${s.absentDays||30}"></label>
        </div>
        <label class="check-row" style="margin-top:18px"><input type="checkbox" name="alerts" ${s.alerts?'checked':''}> فعّل تنبيهات الغايبين على الجهاز ده</label>
        <button class="btn" type="submit" style="margin-top:18px">💾 حفظ إعدادات البزنس</button>
      </form></div>

      <div class="panel"><h3>🔔 تنبيهات الغايبين</h3>
        <p class="sub">عندك <strong>${absent.length}</strong> عميل غايب ${s.absentDays||30} يوم+. التنبيه هنا على جهازك، والرسالة الجاهزة تنسخها واتساب. الإرسال التلقائي للعملاء محتاج خدمة رسائل مربوطة بعدين، ومش هنوهمك إنه شغال.</p>
        <div class="row wrap"><button class="btn" id="notify-absent">🔔 نبّهني دلوقتي</button>
        <button class="btn ghost" id="go-messages">💬 افتح الرسائل الجاهزة</button></div>
        <p class="field-hint" id="notify-status"></p></div>

      <div class="panel"><h3>📍 قرب المحل</h3>
        <p class="sub">حط موقع محلك ورسالة القرب، والموقع بيتحط جوه كارت المحفظة نفسه: لما العميل يقرب من المحل (Apple بتظهر الكارت على شاشة القفل في حدود ~100 متر تقريبًا، والمسافة دي من Apple ومش بتتكبر لكيلومترات) بيظهر له الكارت بالرسالة دي. لازم العميل يكون مفعّل إظهار الكارت على شاشة القفل والموقع على موبايله.</p>
        <form id="loc-form">
          <div class="grid2">
            <label>خط العرض Lat<input name="lat" value="${esc(s.lat||'')}" dir="ltr" placeholder="31.0409"></label>
            <label>خط الطول Lng<input name="lng" value="${esc(s.lng||'')}" dir="ltr" placeholder="31.3785"></label>
          </div>
          <div class="grid2">
            <label>نصف قطر الاختبار بالمتر (لاختبارك انت بس)<input name="radius" type="number" min="50" max="5000" value="${s.radius||300}"></label>
            <label>رسالة القرب<input name="nearMsg" value="${esc(s.nearMsg||'')}"></label>
          </div>
          <div class="row wrap" style="margin-top:18px">
            <button class="btn ghost" type="button" id="use-location">📍 استخدم موقعي الحالي كمحل</button>
            <button class="btn" type="submit">💾 حفظ الموقع</button>
            <button class="btn dark" type="button" id="test-near">اختبر القرب</button>
            <button class="btn" type="button" id="sync-loc">📍 حدّث كروت المحفظة بالموقع</button>
          </div><p class="field-hint" id="loc-status"></p>
        </form></div>

      <div class="panel"><h3>🔐 حسابي</h3>
        <p class="sub">اسم المستخدم: <strong dir="ltr">${esc(user.username)}</strong></p>
        <form id="pass-form" class="inline-form">
          <input name="current" type="password" placeholder="كلمة المرور الحالية" required>
          <input name="next" type="password" placeholder="الجديدة (٨+)" minlength="8" required>
          <button class="btn" type="submit">غيّر كلمة المرور</button>
        </form></div>`;
    $('#biz-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);
      user.shop=String(f.get('shop')).trim()||user.shop; user.design.type=String(f.get('type'));
      user.reward=String(f.get('reward')).trim()||user.reward;
      user.settings={...user.settings,phone:String(f.get('phone')||'').trim(),address:String(f.get('address')||'').trim(),
        absentDays:Math.min(180,Math.max(3,Number(f.get('absentDays'))||30)),alerts:f.get('alerts')==='on'};
      logEvent(db,user.username,'settings','تحديث إعدادات البزنس');save(db);toast('اتحفظت إعدادات البزنس ✅');render();});
    $('#notify-absent').onclick=async()=>{
      const st=$('#notify-status');
      const msg=absent.length?`عندك ${absent.length} عميل غايب في ${user.shop}. افتح الرسائل الجاهزة ورجّعهم.`:'مفيش غايبين دلوقتي 🎉';
      if(!('Notification' in window)){st.textContent=msg+' (المتصفح مش بيدعم إشعارات الجهاز)';toast(msg);return;}
      let perm=Notification.permission;
      if(perm==='default') perm=await Notification.requestPermission();
      if(perm==='granted'){new Notification('Loly Card — '+user.shop,{body:msg});st.textContent='اتبعت تنبيه على الجهاز ده ✅';}
      else{st.textContent=msg+' — إشعارات المتصفح مقفولة، فعّلها من إعدادات الموقع.';toast(msg);} };
    $('#go-messages').onclick=()=>{dashTab='messages';render();};
    const locStatus=t=>{$('#loc-status').textContent=t;};
    $('#use-location').onclick=()=>{ if(!navigator.geolocation){locStatus('المتصفح مش بيدعم الموقع.');return;}
      locStatus('بنحدد موقعك…');
      navigator.geolocation.getCurrentPosition(p=>{const f=$('#loc-form');f.lat.value=p.coords.latitude.toFixed(6);f.lng.value=p.coords.longitude.toFixed(6);
        locStatus('اتحط موقعك الحالي، اضغط حفظ الموقع.');},()=>locStatus('الموقع اترفض. اسمح بالموقع أو اكتب الإحداثيات يدويًا.')); };
    $('#loc-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);
      user.settings={...user.settings,lat:String(f.get('lat')||'').trim(),lng:String(f.get('lng')||'').trim(),
        radius:Math.min(5000,Math.max(50,Number(f.get('radius'))||300)),nearMsg:String(f.get('nearMsg')||'').trim()};
      save(db);toast('اتحفظ موقع المحل 📍');locStatus('اتحفظ. جرّب «اختبر القرب».');});
    $('#test-near').onclick=()=>{ const lat=parseFloat(user.settings.lat),lng=parseFloat(user.settings.lng);
      if(isNaN(lat)||isNaN(lng)){locStatus('احفظ موقع المحل الأول.');return;}
      if(!navigator.geolocation){locStatus('المتصفح مش بيدعم الموقع.');return;}
      locStatus('بنقيس المسافة…');
      navigator.geolocation.getCurrentPosition(p=>{const R=6371000,toRad=x=>x*Math.PI/180;
        const dLat=toRad(p.coords.latitude-lat),dLng=toRad(p.coords.longitude-lng);
        const a=Math.sin(dLat/2)**2+Math.cos(toRad(lat))*Math.cos(toRad(p.coords.latitude))*Math.sin(dLng/2)**2;
        const dist=Math.round(2*R*Math.asin(Math.sqrt(a)));
        locStatus(dist<=(user.settings.radius||300)?`✅ انت جوه نطاق المحل (${dist} متر): ${user.settings.nearMsg||''}`:`انت على بعد ${dist} متر من المحل، بره نطاق ${user.settings.radius||300} متر.`);
      },()=>locStatus('الموقع اترفض من المتصفح.')); };
    $('#sync-loc').onclick=async()=>{ const st=$('#loc-status');
      if(!shopLocation(user)){st.textContent='احفظ موقع المحل الأول (Lat وLng) وبعدين حدّث الكروت.';return;}
      if(!walletKey()){st.textContent='اربط مفتاح WalletWallet الأول من تبويب «ربط المحفظة».';return;}
      st.textContent='بنحدّث كروت المحفظة بالموقع…';
      const r=await syncAllWalletPasses(db,user);
      st.textContent=r.total?`✅ اتحدّث ${r.ok} من ${r.total} كارت بالموقع ورسالة القرب.`+(r.fails.length?' ❌ '+r.fails.join(' · '):''):'مفيش كروت محفظة صادرة لسه. الكروت الجديدة هتطلع بالموقع على طول.';
      logEvent(db,user.username,'location','تحديث كروت المحفظة بموقع المحل ('+r.ok+'/'+r.total+')');save(db); };
    $('#pass-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);
      if(String(f.get('current'))!==user.password){toast('كلمة المرور الحالية غلط.');return;}
      user.password=String(f.get('next'));logEvent(db,user.username,'password','تغيير كلمة المرور');save(db);e.target.reset();toast('اتغيرت كلمة المرور ✅');});
    return;
  }

  if (dashTab === 'wallet') {
    const linked = !!walletKey();
    body.innerHTML = `<div class="panel"><h3>👛 ربط Apple وGoogle Wallet</h3>
      <p class="sub">الكروت بتطلع عن طريق خدمة <strong>WalletWallet</strong> اللي بتوقّع الكارت بشهادتها، فمش محتاج حساب Apple Developer المدفوع. خطتها المجانية بتكفي للبداية.</p>
      <ol style="line-height:2.1;color:var(--ink2);padding-inline-start:22px;margin:0 0 18px">
        <li>اعمل حساب مجاني على <a href="https://www.walletwallet.dev/signup/" target="_blank" rel="noopener" style="color:var(--violet);font-weight:800">walletwallet.dev</a></li>
        <li>من لوحتهم انسخ مفتاح API اللي بيبدأ بـ <code dir="ltr">ww_live_</code></li>
        <li>الصقه هنا واضغط «اربط واختبر» — هنختبره مع الخدمة فورًا</li>
        <li>بعدها زرار «كارت المحفظة» عند أي عميل هيطلّع لينك وQR يضيف الكارت على موبايله</li>
      </ol>
      <p>${linked ? '<span class="badge green">✅ مربوط على الجهاز ده</span>' : '<span class="badge">لسه مش مربوط</span>'}</p>
      <form id="wallet-form">
        <label>مفتاح API<span class="pass-wrap"><input name="key" type="password" autocomplete="off" dir="ltr" style="text-align:left" placeholder="ww_live_…"><button type="button" data-show-pass>إظهار</button></span></label>
        <p class="field-hint">المفتاح بيتحفظ على جهازك ده بس وبيتبعت لخدمة WalletWallet مباشرة. ممنوع تبعته في شات، ولو اتبعت قبل كده اعمل Rotate من حساب الخدمة واستخدم الجديد.</p>
        <p class="error" id="wallet-error" hidden></p>
        <p id="wallet-ok" hidden style="background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;border-radius:12px;padding:11px 14px;font-weight:700;margin-top:14px"></p>
        <div class="row wrap" style="margin-top:18px">
          <button class="btn" type="submit" id="wallet-submit">اربط واختبر المفتاح</button>
          ${linked ? '<button class="btn ghost" type="button" id="wallet-unlink">فك الربط من الجهاز ده</button>' : ''}
          ${linked ? '<button class="btn dark" type="button" id="wallet-sync-all">🔄 حدّث كل كروت المحفظة</button>' : ''}
        </div>
        <p class="field-hint" id="wallet-sync-status"></p>
        <p class="field-hint">الإشعارات الفعلية: الختم والمكافأة بيوصلوا نوتيفيكيشن على شاشة قفل العميل تلقائيًا، ومن تبويب «الرسائل» تبعت أي رسالة إشعار فعلي. وموقع المحل من «إعدادات البزنس» بيخلي الكارت يظهر لما العميل يقرب (~100 متر عند Apple).</p>
      </form></div>`;
    bindShowPass();
    $('#wallet-form').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('#wallet-submit'), err = $('#wallet-error'), ok = $('#wallet-ok');
      const key = String(new FormData(e.target).get('key') || '').trim();
      err.hidden = true; ok.hidden = true;
      btn.disabled = true; btn.textContent = 'بنتأكد من المفتاح مع الخدمة…';
      try {
        const usage = await testWalletKey(key);
        const used = usage && (usage.used ?? usage.count ?? usage.operations);
        const limit = usage && (usage.limit ?? usage.monthlyLimit);
        ok.textContent = '✅ اتربط بنجاح! المفتاح شغال.' + (used != null ? ` استخدمت ${used}${limit != null ? ' من ' + limit : ''} عملية الشهر ده.` : '') + ' روح تبويب العملاء واضغط «كارت المحفظة».';
        ok.hidden = false; e.target.reset(); toast('اتربطت المحفظة ✅');
        setTimeout(() => renderDashBody(db, user), 1600);
      } catch (ex) {
        err.textContent = '❌ ' + ex.message; err.hidden = false;
      } finally { btn.disabled = false; btn.textContent = 'اربط واختبر المفتاح'; }
    });
    const syncAllBtn = $('#wallet-sync-all');
    if (syncAllBtn) syncAllBtn.onclick = async () => {
      const st = $('#wallet-sync-status'); st.textContent = 'بنحدّث كل كروت المحفظة بالتصميم والموقع الحالي…';
      const r = await syncAllWalletPasses(db, user);
      st.textContent = r.total ? `✅ اتحدّث ${r.ok} من ${r.total} كارت.` + (r.fails.length ? ' ❌ ' + r.fails.join(' · ') : '') : 'مفيش كروت محفظة صادرة لسه.';
    };
    const unlink = $('#wallet-unlink');
    if (unlink) unlink.onclick = () => { localStorage.removeItem(WALLET_KEY); toast('اتفك الربط من الجهاز ده.'); renderDashBody(db, user); };
    return;
  }
}

async function walletFlow(db, user, customer) {
  if (!walletKey()) {
    openModal(`<h3>👛 لسه مفيش ربط محفظة</h3>
      <p class="muted" style="line-height:1.9">عشان كارت <strong>${esc(customer.name)}</strong> يطلع على Apple أو Google Wallet، اربط مفتاح WalletWallet الأول من تبويب «ربط المحفظة». دقيقة واحدة وخلاص.</p>
      <button class="btn full" id="go-wallet-tab">روح لربط المحفظة</button>
      <button class="btn ghost full" onclick="document.getElementById('modal-root').innerHTML=''" style="margin-top:10px">بعدين</button>`);
    $('#go-wallet-tab').onclick = () => { closeModal(); dashTab = 'wallet'; render(); };
    return;
  }
  openModal(`<h3>👛 كارت محفظة ${esc(customer.name)}</h3>
    <p class="muted" style="line-height:1.9" id="wallet-flow-status">${customer.walletSerial ? 'بنحدّث الكارت على موبايل العميل…' : 'بنولّد الكارت من خدمة المحفظة…'}</p>
    <div id="wallet-flow-body"></div>`);
  try {
    const result = await issueWalletPass(db, user, customer);
    $('#wallet-flow-status').textContent = 'الكارت جاهز ✅ العميل يمسح الـ QR بموبايله أو يفتح اللينك، فيتضاف على Apple Wallet أو Google Wallet.';
    $('#wallet-flow-body').innerHTML = `
      <div style="display:grid;place-items:center;margin:16px 0"><div id="wallet-share-qr" style="background:#fff;border:1.5px solid var(--line);border-radius:18px;padding:14px;line-height:0"></div></div>
      <div class="row wrap">
        <a class="btn" href="${esc(result.shareUrl)}" target="_blank" rel="noopener">فتح لينك الكارت</a>
        <button class="btn ghost" id="copy-share">نسخ اللينك</button>
        ${result.googleSaveUrl ? `<a class="btn ghost" href="${esc(result.googleSaveUrl)}" target="_blank" rel="noopener">Google Wallet مباشرة</a>` : ''}
      </div>
      <p class="field-hint" dir="ltr" style="text-align:left;word-break:break-all;margin-top:14px">${esc(result.shareUrl)}</p>
      <button class="btn ghost full" onclick="document.getElementById('modal-root').innerHTML=''" style="margin-top:8px">تمام، اقفل</button>`;
    if (window.QRCode) new QRCode($('#wallet-share-qr'), { text: result.shareUrl, width: 190, height: 190, correctLevel: QRCode.CorrectLevel.M });
    $('#copy-share').onclick = async () => {
      try { await navigator.clipboard.writeText(result.shareUrl); toast('اتنسخ لينك الكارت ✅ ابعته للعميل واتساب.'); }
      catch { toast(result.shareUrl); }
    };
    if (dashTab === 'overview' || dashTab === 'customers') { /* badge refresh on next paint */ }
  } catch (e) {
    $('#wallet-flow-status').innerHTML = '';
    $('#wallet-flow-body').innerHTML = `<p class="error" style="margin-top:0">❌ ${esc(e.message)}</p>
      <div class="row wrap" style="margin-top:16px">
        <button class="btn" id="wallet-retry">حاول تاني</button>
        <button class="btn ghost" id="go-wallet-tab2">راجع ربط المحفظة</button>
      </div>`;
    $('#wallet-retry').onclick = () => walletFlow(db, user, customer);
    $('#go-wallet-tab2').onclick = () => { closeModal(); dashTab = 'wallet'; render(); };
  }
}

/* ---------- router ---------- */
function render() {
  const route = (location.hash || '#/').replace('#', '') || '/';
  const db = load(); const user = currentUser(db);
  renderChrome(user);
  const app = $('#app');
  closeModal();

  if (route === '/login') {
    if (user) { location.hash = '#/dashboard'; return; }
    app.innerHTML = loginView(); paintQR('auth-qr', 'K-DEMO1'); bindShowPass();
    $('#demo-fill').onclick = () => {
      const f = $('#login-form'); f.username.value = 'admin'; f.password.value = 'admin1234';
      toast('اتملت بيانات التجربة، اضغط دخول.');
    };
    $('#forgot-pass').onclick = () => {
      openModal(`<h3>🔑 استرجاع كلمة المرور</h3>
        <p class="muted" style="line-height:1.9">اكتب اسم المستخدم واسم المحل زي ما سجلتهم، وحط كلمة مرور جديدة.</p>
        <form id="reset-form">
          <label>اسم المستخدم<input name="username" required></label>
          <label>اسم المحل<input name="shop" required></label>
          <label>كلمة المرور الجديدة<input name="password" type="password" required minlength="8"></label>
          <p class="error" id="reset-error" hidden></p>
          <button class="btn full" type="submit" style="margin-top:18px">غيّر كلمة المرور</button>
        </form>`);
      $('#reset-form').addEventListener('submit', ev => {
        ev.preventDefault(); const rf = new FormData(ev.target);
        const target = db.users.find(x => x.username === String(rf.get('username')).trim() && x.shop.trim() === String(rf.get('shop')).trim());
        if (!target) { const er=$('#reset-error'); er.textContent='البيانات مش مطابقة لأي حساب.'; er.hidden=false; return; }
        target.password = String(rf.get('password')); logEvent(db,target.username,'password','تغيير كلمة المرور'); save(db);
        closeModal(); toast('اتغيرت كلمة المرور ✅ سجّل دخول بيها دلوقتي.');
      });
    };
    $('#login-form').addEventListener('submit', e => {
      e.preventDefault();
      const lockUntil = Number(localStorage.getItem('loly-login-lock') || 0);
      const er0 = $('#login-error');
      if (Date.now() < lockUntil) { er0.textContent = 'محاولات كتير غلط. استنى ' + Math.ceil((lockUntil-Date.now())/1000) + ' ثانية وحاول تاني.'; er0.hidden=false; return; }
      const btn=$('#login-submit'); btn.disabled=true; btn.textContent='بنفتح حساب محلك…';
      const f = new FormData(e.target);
      const u = db.users.find(x => x.username === String(f.get('username')).trim() && x.password === String(f.get('password')));
      if (!u) { const tries=Number(localStorage.getItem('loly-login-tries')||0)+1; localStorage.setItem('loly-login-tries',tries);
        if(tries>=5){localStorage.setItem('loly-login-lock',Date.now()+60000);localStorage.setItem('loly-login-tries',0);}
        const er = $('#login-error'); er.textContent = 'بيانات الدخول غلط، راجع اسم المستخدم وكلمة المرور.'; er.hidden = false;
        btn.disabled=false; btn.textContent='دخول لوحة التحكم ←'; return; }
      localStorage.removeItem('loly-login-tries'); localStorage.removeItem('loly-login-lock');
      setSession(u.username, new FormData(e.target).get('remember')==='on'); logEvent(db,u.username,'login','تسجيل دخول'); save(db); dashTab = 'overview'; location.hash = '#/dashboard';
      toast('أهلًا بيك في ' + u.shop + ' 👋');
    });
    return;
  }

  if (route === '/register') {
    if (user) { location.hash = '#/dashboard'; return; }
    app.innerHTML = registerView(); paintQR('auth-qr', 'K-DEMO1'); bindShowPass();
    let chosen = PRESETS[0];
    const form = $('#register-form');
    const repaint = () => {
      const f = new FormData(form);
      $('#auth-preview').innerHTML = cardHTML({
        shop: String(f.get('shop') || '').trim() || 'محلّك هنا',
        reward: String(f.get('reward') || '').trim() || 'الخامس هدية',
        stampsNeeded: Math.min(12, Math.max(2, Number(f.get('stamps')) || 5)),
        stamps: 3,
        design: { ...defaultDesign(), c1: chosen.c1, c2: chosen.c2, preset: chosen.preset, type: String(f.get('type') || 'محل عادي') },
        customerName: 'عميلك', code: 'K-DEMO1', qrId: 'auth-qr'
      });
      paintQR('auth-qr', 'K-DEMO1');
    };
    form.addEventListener('input', repaint);
    $$('[data-reg-preset]').forEach(b => b.onclick = () => {
      $$('[data-reg-preset]').forEach(x => x.classList.remove('on')); b.classList.add('on');
      chosen = PRESETS[Number(b.dataset.regPreset)]; repaint();
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const username = String(f.get('username')).trim();
      if (db.users.some(u => u.username === username)) {
        const er = $('#register-error'); er.textContent = 'اسم المستخدم ده مستخدم قبل كده، اختار اسم تاني.'; er.hidden = false; return;
      }
      db.users.push({
        username, password: String(f.get('password')),
        shop: String(f.get('shop')).trim(), reward: String(f.get('reward')).trim(),
        stampsNeeded: Math.min(12, Math.max(2, Number(f.get('stamps')) || 5)),
        design: { ...defaultDesign(), c1: chosen.c1, c2: chosen.c2, preset: chosen.preset, type: String(f.get('type') || 'محل عادي') }
      });
      logEvent(db,username,'register','إنشاء حساب محل'); save(db); setSession(username,true); dashTab = 'design'; location.hash = '#/dashboard';
      toast('اتعمل حسابك 🎉 ظبط تصميم كارتك وبعدين اصدر أول كارت.');
    });
    return;
  }

  if (route === '/designer') {
    app.innerHTML = designerPage(user);
    const state = user
      ? { shop: user.shop, reward: user.reward, stampsNeeded: user.stampsNeeded, design: { ...user.design } }
      : { shop: 'محلّك هنا', reward: 'الخامس هدية', stampsNeeded: 5, design: defaultDesign() };
    $('#designer-slot').innerHTML = designerHTML(state, 'pub');
    bindDesigner(state, 'pub');
    $('#pub-actions').innerHTML = user
      ? `<button class="btn full" id="pub-save">💾 حفظ التصميم على حسابي</button>`
      : `<a class="btn full" href="#/register">اعجبك؟ اعمل حسابك واصدره لعملائك</a>`;
    const saveBtn = $('#pub-save');
    if (saveBtn) saveBtn.onclick = () => {
      user.shop = state.shop.trim() || user.shop; user.reward = state.reward.trim() || user.reward;
      user.stampsNeeded = state.stampsNeeded; user.design = { ...state.design };
      save(db); toast('اتحفظ التصميم على حسابك 🎨');
    };
    return;
  }

  if (route === '/dashboard') {
    if (!user) { location.hash = '#/login'; return; }
    app.innerHTML = dashboardView(user);
    $('#logout').onclick = () => { clearSession(); location.hash = '#/'; toast('اتسجل خروجك، نشوفك قريب 👋'); };
    $$('[data-tab]').forEach(b => b.onclick = () => { dashTab = b.dataset.tab; render(); });
    renderDashBody(db, user);
    return;
  }

  app.innerHTML = homeView(user);
  bindHome();
  if (route === '/features') setTimeout(() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }), 60);
  else window.scrollTo({ top: 0 });
}

window.addEventListener('hashchange', render);
render();
