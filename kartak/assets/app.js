// كارتك — واجهة تجريبية على GitHub Pages (البيانات على الجهاز ده بس).
// النسخة الحقيقية متعددة المحلات بتشتغل على server/ وبوت تيليجرام في bot/.
const $ = (s, r=document) => r.querySelector(s);
const DB_KEY = 'kartak-db-v1', SESSION_KEY = 'kartak-session-v1';
const API_BASE = window.KARTAK_API_BASE || ''; // مثال: https://api.example.com

function seed() {
  return {
    users: [{ username:'admin', password:'admin1234', shop:'محل تجريبي', reward:'الخامس هدية', stampsNeeded:4 }],
    customers: [], walletLinked: false
  };
}
function load() {
  try { return JSON.parse(localStorage.getItem(DB_KEY)) || seed(); }
  catch { return seed(); }
}
function save(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
function session() { return localStorage.getItem(SESSION_KEY) || ''; }
function currentUser(db) { return db.users.find(u => u.username === session()) || null; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function code() { return 'K-' + Math.random().toString(36).slice(2,8).toUpperCase(); }

function render() {
  const route = (location.hash || '#/').replace('#','') || '/';
  const db = load(); const user = currentUser(db);
  const app = $('#app');
  const tpl = id => app.replaceChildren(document.getElementById(id).content.cloneNode(true));

  if (route === '/login') {
    if (user) { location.hash = '#/dashboard'; return; }
    tpl('tpl-login');
    $('#login-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const u = db.users.find(x => x.username === String(f.get('username')).trim() && x.password === String(f.get('password')));
      if (!u) { const er = $('#login-error'); er.textContent = 'بيانات الدخول غلط، راجع اليوزر والباسورد.'; er.hidden = false; return; }
      localStorage.setItem(SESSION_KEY, u.username); location.hash = '#/dashboard';
    });
    return;
  }

  if (route === '/register') {
    tpl('tpl-register');
    $('#register-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const username = String(f.get('username')).trim();
      if (db.users.some(u => u.username === username)) {
        const er = $('#register-error'); er.textContent = 'اسم المستخدم ده مستخدم قبل كده.'; er.hidden = false; return;
      }
      db.users.push({ username, password:String(f.get('password')), shop:String(f.get('shop')).trim(),
        reward:String(f.get('reward')).trim(), stampsNeeded:Number(f.get('stamps')) || 4 });
      save(db); localStorage.setItem(SESSION_KEY, username); location.hash = '#/dashboard';
    });
    return;
  }

  if (route === '/dashboard') {
    if (!user) { location.hash = '#/login'; return; }
    tpl('tpl-dashboard');
    $('#dash-shop').textContent = user.shop;
    $('#dash-user').textContent = 'مسجّل كـ ' + user.username + ' — المكافأة: ' + user.reward + ' بعد ' + user.stampsNeeded + ' أختام';
    $('#logout').onclick = () => { localStorage.removeItem(SESSION_KEY); location.hash = '#/'; };

    const mine = () => db.customers.filter(c => c.owner === user.username);
    function paint(filter='') {
      const list = mine();
      const monthAgo = Date.now() - 30*24*3600*1000;
      $('#stat-customers').textContent = list.length;
      $('#stat-stamps').textContent = list.reduce((a,c)=>a+c.totalStamps,0);
      $('#stat-rewards').textContent = list.filter(c=>c.stamps>=user.stampsNeeded).length;
      $('#stat-absent').textContent = list.filter(c=>c.lastVisit < monthAgo).length;
      const shown = list.filter(c => !filter || c.name.includes(filter) || c.code.includes(filter.toUpperCase()));
      $('#customers').innerHTML = shown.length ? shown.map(c => `
        <div class="customer">
          <div><strong>${esc(c.name)}</strong> <span class="badge">${esc(c.code)}</span>
            <div class="muted">${c.stamps}/${user.stampsNeeded} أختام ${c.stamps>=user.stampsNeeded?'— 🎁 المكافأة جاهزة':''}</div></div>
          <div class="row">
            <button class="btn small" data-stamp="${c.code}">+ ختم</button>
            <button class="btn small ghost" data-redeem="${c.code}">استلام المكافأة</button>
            <button class="btn small ghost" data-wallet="${c.code}">أضف للمحفظة</button>
          </div>
        </div>`).join('')
        : '<p class="muted">لسه مفيش عملاء. اصدر أول كارت من فوق.</p>';
      document.querySelectorAll('[data-stamp]').forEach(b => b.onclick = () => {
        const c = db.customers.find(x=>x.code===b.dataset.stamp);
        c.stamps++; c.totalStamps++; c.lastVisit = Date.now(); save(db); paint($('#search').value);
      });
      document.querySelectorAll('[data-redeem]').forEach(b => b.onclick = () => {
        const c = db.customers.find(x=>x.code===b.dataset.redeem);
        if (c.stamps < user.stampsNeeded) { alert('المكافأة لسه ماكملتش.'); return; }
        c.stamps = 0; c.lastVisit = Date.now(); save(db); paint($('#search').value);
      });
      document.querySelectorAll('[data-wallet]').forEach(b => b.onclick = () => {
        alert(db.walletLinked
          ? 'الكارت هيتولّد من خدمة المحفظة المرتبطة عند تشغيل السيرفر.'
          : 'اربط خدمة المحفظة الأول من قسم «ربط المحفظة Wallet» تحت.');
      });
    }
    paint();
    $('#search').addEventListener('input', e => paint(e.target.value.trim()));
    $('#customer-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target);
      db.customers.push({ owner:user.username, name:String(f.get('name')).trim(), phone:String(f.get('phone')||'').trim(),
        code:code(), stamps:0, totalStamps:0, lastVisit:Date.now() });
      save(db); e.target.reset(); paint();
    });
    const msgs = {
      empty: `المحل فاضي دلوقتي عند ${user.shop}، تعالى اختم كارتك من غير زحمة.`,
      absent: `وحشتنا في ${user.shop}، بقالك فترة غايب. كارتك مستنيك وختمك الجاي يقربك من: ${user.reward}.`,
      reward: `مبروك! مكافأتك جاهزة في ${user.shop}: ${user.reward}. تعالى استلمها.`
    };
    document.querySelectorAll('[data-msg]').forEach(b => b.onclick = async () => {
      const text = msgs[b.dataset.msg];
      try { await navigator.clipboard.writeText(text); $('#msg-out').textContent = 'اتنسخت: ' + text; }
      catch { $('#msg-out').textContent = text; }
    });
    $('#wallet-state').textContent = db.walletLinked ? 'الحالة: مربوط (المفتاح مش بيظهر هنا).' : 'الحالة: مش مربوط لسه.';
    $('#wallet-form').addEventListener('submit', e => {
      e.preventDefault();
      const key = String(new FormData(e.target).get('key') || '').trim();
      if (!key) { alert('حط المفتاح الأول.'); return; }
      // المفتاح لا يُخزَّن في المتصفح ولا في الكود؛ الربط الحقيقي على السيرفر من متغيرات البيئة.
      db.walletLinked = true; save(db); e.target.reset();
      $('#wallet-state').textContent = 'اتسجل الربط محليًا للتجربة. للإنتاج: حط المفتاح في متغيرات بيئة السيرفر WALLET_API_KEY.';
    });
    return;
  }

  tpl('tpl-home');
  if (route === '/features') document.getElementById('features')?.scrollIntoView();
}

document.getElementById('year').textContent = new Date().getFullYear();
window.addEventListener('hashchange', render);
render();
