// كارتك — واجهة GitHub Pages التجريبية (بيانات المحل والعملاء على الجهاز ده).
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
  return { c1: PRESETS[0].c1, c2: PRESETS[0].c2, preset: 'purple', icon: '★', pattern: 'circles', type: 'محل عادي' };
}
function seed() {
  return {
    users: [{ username: 'admin', password: 'admin1234', shop: 'محل تجريبي', reward: 'الخامس هدية', stampsNeeded: 4, design: defaultDesign() }],
    customers: []
  };
}
function load() {
  let db;
  try { db = JSON.parse(localStorage.getItem(DB_KEY)) || seed(); } catch { db = seed(); }
  db.users.forEach(u => { u.design = { ...defaultDesign(), ...(u.design || {}) }; });
  return db;
}
function save(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
function session() { return localStorage.getItem(SESSION_KEY) || ''; }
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
    return `<span class="lc-stamp ${i < stamps ? 'on' : ''}">${i < stamps ? esc(d.icon) : ''}</span>`;
  }).join('');
  const pct = Math.min(100, Math.round(stamps / stampsNeeded * 100));
  return `<div class="loyal-card pattern-${esc(d.pattern)}" style="--c1:${esc(d.c1)};--c2:${esc(d.c2)}">
    <div class="lc-top"><div class="lc-brand">كارتك<small>KARTAK</small></div><span class="lc-type">${esc(d.type)}</span></div>
    <div class="lc-shop">${esc(shop || 'اسم محلك')}</div>
    <p class="lc-reward">🎁 ${esc(reward || 'مكافأتك هنا')} — بعد ${stampsNeeded} أختام</p>
    <div class="lc-stamps">${cells}</div>
    <div class="lc-progress"><i style="width:${pct}%"></i></div>
    <div class="lc-bottom">
      <div>${customerName ? `<div class="lc-name">${esc(customerName)}</div>` : ''}${code ? `<span class="lc-code">${esc(code)}</span>` : `<span class="lc-name">${stamps}/${stampsNeeded} أختام</span>`}</div>
      ${qrId ? `<div class="lc-qr" id="${qrId}"></div>` : ''}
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
function passPayload(user, customer) {
  const d = user.design;
  return {
    logoText: ('كارتك — ' + user.shop).slice(0, 64),
    organizationName: user.shop.slice(0, 64),
    description: ('كارت ولاء ' + user.shop).slice(0, 128),
    colorPreset: d.preset || 'purple',
    barcodeValue: customer.code,
    barcodeFormat: 'QR',
    barcodeAltText: customer.code,
    primaryFields: [{ label: 'الأختام', value: `${Math.min(customer.stamps, user.stampsNeeded)} / ${user.stampsNeeded}  ${starsText(customer.stamps, user.stampsNeeded, d.icon)}`, changeMessage: 'أختامك بقت %@' }],
    secondaryFields: [
      { label: 'المكافأة', value: user.reward },
      { label: 'العميل', value: customer.name }
    ],
    headerFields: [{ label: 'كارتك', value: customer.stamps >= user.stampsNeeded ? '🎁 جاهزة' : `${customer.stamps}/${user.stampsNeeded}` }],
    backFields: [
      { label: 'كود الكارت', value: customer.code },
      { label: 'ازاي تكسب؟', value: `اختم مع كل زيارة، وبعد ${user.stampsNeeded} أختام تاخد: ${user.reward}` }
    ],
    sharingProhibited: true
  };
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
    <a class="brand" href="#/"><span class="logo">ك</span><span>كارتك<small>KARTAK</small></span></a>
    <nav class="main">
      <a href="#/">الرئيسية</a><a href="#/features">المميزات</a><a href="#/designer">صمّم كارتك</a>
      ${user
        ? `<a href="#/dashboard">لوحة التحكم</a><a class="btn small" href="#/dashboard">${esc(user.shop)}</a>`
        : `<a href="#/login">تسجيل الدخول</a><a class="btn small" href="#/register">ابدأ مجانًا</a>`}
    </nav>`;
  $('#site-footer').innerHTML = `
    <span><strong>كارتك © ${new Date().getFullYear()}</strong> — كروت ولاء رقمية لأي محل عادي.</span>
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
    <div class="sec-head"><span class="eyebrow">ليه كارتك؟</span><h2>كل اللي محتاجه عشان عميلك يرجع</h2>
    <p>من أول QR لحد المكافأة، في مكان واحد وبشكل يليق بمحلك.</p></div>
    <div class="bento">
      <article class="wide"><div class="icon" style="background:rgba(255,255,255,.14)">▦</div><h3>QR في ثانية، من غير تطبيق</h3>
        <p>العميل يمسح الكود، الكارت يتضاف على Apple Wallet أو Google Wallet على طول. لا تنزيل، لا تسجيل، لا كارت ورق يضيع.</p></article>
      <article><div class="icon" style="background:#ede9fe">★</div><h3>أختام ومكافأة</h3><p>ختم بضغطة واحدة من لوحتك، والكارت على موبايل العميل يتحدّث لوحده. لما يكمّل، المكافأة تجهز والدورة تتصفّر.</p></article>
      <article><div class="icon" style="background:#fef3c7">🎨</div><h3>تصميم كارتك على ذوقك</h3><p>لون، نقشة، شكل الختم، اسم المحل والمكافأة — بمعاينة حية وانت بتظبط، زي ما العميل هيشوفه بالظبط.</p></article>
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
    <details class="faq"><summary>ينفع لأي محل؟</summary><p>أيوه، كارتك معمول لأي محل عادي: كافيه، مطعم، سوبر ماركت، ملابس، حلويات أو خدمات. انت بتحدد المكافأة وعدد الأختام وشكل الكارت.</p></details>
  </section>

  <section class="cta"><h2>جاهز عميلك يرجعلك؟</h2>
    <p>اعمل حساب محلك، صمّم كارتك، واصدر أول كارت لعميلك النهاردة.</p>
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
      <h2>أهلًا بيك تاني 👋</h2><p class="sub">سجّل دخول بحساب محلك على كارتك وكمل من مكان ما وقفت.</p>
      <form id="login-form">
        <label>اسم المستخدم<input name="username" required autocomplete="username" placeholder="مثال: elnour-shop"></label>
        <label>كلمة المرور<span class="pass-wrap"><input name="password" type="password" required autocomplete="current-password" placeholder="••••••••"><button type="button" data-show-pass>إظهار</button></span></label>
        <p class="error" id="login-error" hidden></p>
        <button class="btn full" type="submit" style="margin-top:22px">دخول لوحة التحكم</button>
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
      <h2>اعمل حساب محلك 🎉</h2><p class="sub">دقيقة واحدة، وكارتك بيتصمم قدامك وانت بتكتب.</p>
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
  const tabs = [['overview', '🏠 نظرة عامة'], ['customers', '👥 العملاء'], ['design', '🎨 تصميم الكارت'], ['messages', '💬 الرسائل'], ['wallet', '👛 ربط المحفظة']];
  return `<section>
    <div class="dash-head">
      <div><h2>${esc(user.shop)}</h2>
      <p class="muted" style="margin:6px 0 0">مسجّل كـ <strong>${esc(user.username)}</strong> · المكافأة: ${esc(user.reward)} بعد ${user.stampsNeeded} أختام</p></div>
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
  const monthAgo = Date.now() - 30 * 24 * 3600 * 1000;

  if (dashTab === 'overview' || dashTab === 'customers') {
    const list = mine();
    const stats = dashTab === 'overview' ? `<div class="stats">
      <div class="stat" style="--bar:#6d28d9"><strong>${list.length}</strong><span>عميل</span><small>معاهم كارت من محلك</small></div>
      <div class="stat" style="--bar:#f5b301"><strong>${list.reduce((a, c) => a + c.totalStamps, 0)}</strong><span>ختم</span><small>إجمالي الأختام</small></div>
      <div class="stat" style="--bar:#16a34a"><strong>${list.filter(c => c.stamps >= user.stampsNeeded).length}</strong><span>مكافأة جاهزة</span><small>مستنية الاستلام</small></div>
      <div class="stat" style="--bar:#dc2626"><strong>${list.filter(c => c.lastVisit < monthAgo).length}</strong><span>غايب شهر+</span><small>رجّعهم برسالة</small></div>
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
        c.stamps++; c.totalStamps++; c.lastVisit = Date.now(); save(db);
        toast(c.stamps >= user.stampsNeeded ? `🎁 ${c.name} كمّل الأختام، المكافأة جاهزة!` : `اتختم لـ ${c.name} (${c.stamps}/${user.stampsNeeded})`);
        paintCustomers($('#search').value.trim());
        await syncWalletPass(db, user, c);
      });
      $$('[data-redeem]').forEach(b => b.onclick = async () => {
        const c = db.customers.find(x => x.code === b.dataset.redeem);
        if (c.stamps < user.stampsNeeded) { toast(`المكافأة لسه ماكملتش، فاضل ${user.stampsNeeded - c.stamps} ختم.`); return; }
        c.stamps = 0; c.lastVisit = Date.now(); save(db);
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
      db.customers.unshift({ owner: user.username, name: String(f.get('name')).trim(), phone: String(f.get('phone') || '').trim(), code: newCode(), stamps: 0, totalStamps: 0, lastVisit: Date.now() });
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
    const absent = list.filter(c => c.lastVisit < monthAgo).length;
    const ready = list.filter(c => c.stamps >= user.stampsNeeded).length;
    const msgs = [
      ['المحل فاضي دلوقتي', `المحل فاضي دلوقتي عند ${user.shop}، تعالى اختم كارتك من غير زحمة وقرّب من مكافأتك: ${user.reward}.`, list.length],
      ['وحشتنا، غبت عنا', `وحشتنا في ${user.shop}، بقالك فترة غايب. كارتك مستنيك وختمك الجاي يقربك من: ${user.reward}.`, absent],
      ['مكافأتك جاهزة', `مبروك! مكافأتك جاهزة في ${user.shop}: ${user.reward}. تعالى استلمها.`, ready],
    ];
    body.innerHTML = `<div class="panel"><h3>💬 رسائل جاهزة ترجّع عملاءك</h3>
      <p class="sub">انسخ الرسالة وابعتها واتساب. الرقم اللي جنب كل رسالة هو عدد العملاء المناسبين ليها دلوقتي. الإرسال التلقائي محتاج ربط خدمة رسائل بعدين.</p>
      <div class="msg-grid">${msgs.map(([title, text, count], i) => `
        <div class="msg-card"><h4>${title} <span class="badge">${count} عميل</span></h4><p>${esc(text)}</p>
        <button class="btn small ghost" data-copy-msg="${i}">نسخ الرسالة</button></div>`).join('')}</div></div>`;
    $$('[data-copy-msg]').forEach(b => b.onclick = async () => {
      const text = msgs[Number(b.dataset.copyMsg)][1];
      try { await navigator.clipboard.writeText(text); toast('اتنسخت الرسالة ✅ الصقها في واتساب.'); }
      catch { toast(text); }
    });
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
        </div>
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
    $('#login-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const u = db.users.find(x => x.username === String(f.get('username')).trim() && x.password === String(f.get('password')));
      if (!u) { const er = $('#login-error'); er.textContent = 'بيانات الدخول غلط، راجع اسم المستخدم وكلمة المرور.'; er.hidden = false; return; }
      localStorage.setItem(SESSION_KEY, u.username); dashTab = 'overview'; location.hash = '#/dashboard';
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
      save(db); localStorage.setItem(SESSION_KEY, username); dashTab = 'design'; location.hash = '#/dashboard';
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
    $('#logout').onclick = () => { localStorage.removeItem(SESSION_KEY); location.hash = '#/'; toast('اتسجل خروجك، نشوفك قريب 👋'); };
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
