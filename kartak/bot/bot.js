// بوت تيليجرام لإدارة كارتك — من غير مكتبات (Node 18+).
// الأسرار من متغيرات البيئة فقط، ممنوع كتابتها هنا أو في الشات:
//   TELEGRAM_BOT_TOKEN  توكن البوت من BotFather
//   ADMIN_CHAT_ID       رقم الشات المسموح له بالإدارة (شاتك انت بس)
//   API_BASE            عنوان السيرفر، مثال https://api.example.com
//   ADMIN_KEY           نفس مفتاح إدارة السيرفر
const TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const ADMIN_CHAT_ID = String(process.env.ADMIN_CHAT_ID || '');
const API_BASE = (process.env.API_BASE || 'http://localhost:8080').replace(/\/$/, '');
const ADMIN_KEY = process.env.ADMIN_KEY || '';

if (!TOKEN || !ADMIN_CHAT_ID || !ADMIN_KEY) {
  console.error('ناقص متغيرات بيئة: TELEGRAM_BOT_TOKEN, ADMIN_CHAT_ID, ADMIN_KEY');
  process.exit(1);
}

const api = (method, payload) => fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
}).then(r => r.json());

const send = (chatId, text) => api('sendMessage', { chat_id: chatId, text });

async function adminCall(path, options = {}) {
  const r = await fetch(API_BASE + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'X-Admin-Key': ADMIN_KEY, ...(options.headers || {}) }
  });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}

// باقات الاشتراك (نفس الـ ids في السيرفر وتطبيق iOS).
const PLANS = {
  starter: 'العادية 999 (500 عميل)',
  growth: 'الفضية 1999 (3000 عميل)',
  pro: 'الذهبية 3999 (20000 عميل)'
};
const planLabel = plan => PLANS[plan] || PLANS.starter;

const HELP = [
  'أوامر إدارة Loly Card (المالك بس):',
  '/newuser يوزر باسورد اسم-المحل — إنشاء حساب محل',
  '/setpass يوزر باسورد-جديد — تغيير كلمة المرور',
  '/setreward يوزر عدد-الأختام نص-المكافأة — تعديل المكافأة',
  '/setplan يوزر starter|growth|pro — تغيير باقة المحل (العادية 999 / الفضية 1999 / الذهبية 3999)',
  '/disable يوزر — إيقاف حساب',
  '/enable يوزر — تشغيل حساب',
  '/delete يوزر — حذف حساب نهائيًا',
  '/users — قائمة المحلات',
  '/stats — إحصائيات سريعة'
].join('\n');

async function handle(msg) {
  const chatId = String(msg.chat.id);
  const text = (msg.text || '').trim();
  if (chatId !== ADMIN_CHAT_ID) {
    // أي حد تاني: رد عام بس، من غير أي داتا.
    return send(chatId, 'أهلًا بيك في كارتك. البوت ده للإدارة بس.');
  }
  const [cmd, ...args] = text.split(/\s+/);
  try {
    if (cmd === '/start' || cmd === '/help') return send(chatId, HELP);
    if (cmd === '/newuser') {
      const [username, password, ...shop] = args;
      if (!username || !password) return send(chatId, 'الصيغة: /newuser يوزر باسورد اسم-المحل');
      const { status, data } = await adminCall('/api/admin/users', {
        method: 'POST', body: JSON.stringify({ username, password, shop: shop.join(' ') || username })
      });
      return send(chatId, status < 300 ? `اتعمل حساب ${username} لمحل ${data.user.shop} ✓` : 'غلط: ' + (data.error || status));
    }
    if (cmd === '/setpass') {
      const [username, password] = args;
      if (!username || !password) return send(chatId, 'الصيغة: /setpass يوزر باسورد-جديد');
      const { status, data } = await adminCall('/api/admin/users', {
        method: 'POST', body: JSON.stringify({ username, password })
      });
      return send(chatId, status < 300 ? `اتغيّر باسورد ${username} ✓` : 'غلط: ' + (data.error || status));
    }
    if (cmd === '/setreward') {
      const [username, stamps, ...reward] = args;
      if (!username || !stamps) return send(chatId, 'الصيغة: /setreward يوزر عدد-الأختام نص-المكافأة');
      const { status, data } = await adminCall('/api/admin/users/update', {
        method: 'POST', body: JSON.stringify({ username, stampsNeeded: Number(stamps), reward: reward.join(' ') || undefined })
      });
      return send(chatId, status < 300 ? `اتعدّلت مكافأة ${username}: ${data.user.stampsNeeded} أختام = ${data.user.reward} ✓` : 'غلط: ' + (data.error || status));
    }
    if (cmd === '/setplan') {
      const [username, plan] = args;
      if (!username || !PLANS[plan]) return send(chatId, 'الصيغة: /setplan يوزر starter|growth|pro\nالباقات: starter العادية 999، growth الفضية 1999، pro الذهبية 3999');
      const { status, data } = await adminCall('/api/admin/users/update', {
        method: 'POST', body: JSON.stringify({ username, plan })
      });
      return send(chatId, status < 300 ? `باقة ${username} بقت ${planLabel(data.user.plan)} ✓` : 'غلط: ' + (data.error || status));
    }
    if (cmd === '/disable' || cmd === '/enable') {
      const [username] = args;
      if (!username) return send(chatId, 'الصيغة: ' + cmd + ' يوزر');
      const { status, data } = await adminCall('/api/admin/users/status', {
        method: 'POST', body: JSON.stringify({ username, active: cmd === '/enable' })
      });
      return send(chatId, status < 300 ? (cmd === '/enable' ? `اتشغّل حساب ${username} ✓` : `اتوقف حساب ${username} ⛔`) : 'غلط: ' + (data.error || status));
    }
    if (cmd === '/delete') {
      const [username, confirm] = args;
      if (!username) return send(chatId, 'الصيغة: /delete يوزر تأكيد — الحذف نهائي.');
      if (confirm !== 'تأكيد') return send(chatId, `متأكد تحذف ${username} وعملاؤه نهائيًا؟ اكتب: /delete ${username} تأكيد`);
      const { status, data } = await adminCall('/api/admin/users/delete', {
        method: 'POST', body: JSON.stringify({ username })
      });
      return send(chatId, status < 300 ? `اتحذف حساب ${username} نهائيًا ✓` : 'غلط: ' + (data.error || status));
    }
    if (cmd === '/users' || cmd === '/stats') {
      const { status, data } = await adminCall('/api/admin/stats');
      if (status >= 300) return send(chatId, 'غلط: ' + (data.error || status));
      const lines = data.users.map(u => `• ${u.username} — ${u.shop} | باقة ${planLabel(u.plan)} (${u.stampsNeeded} أختام = ${u.reward}) ${u.active === false ? '⛔ موقوف' : '✓ شغال'}`);
      return send(chatId, `المحلات: ${data.users.length}، العملاء: ${data.customers}\n` + (lines.join('\n') || 'لسه مفيش محلات.'));
    }
    return send(chatId, HELP);
  } catch (e) {
    return send(chatId, 'حصل غلط في الاتصال بالسيرفر. اتأكد إنه شغال وAPI_BASE صح.');
  }
}

let offset = 0;
async function poll() {
  try {
    const res = await api('getUpdates', { offset, timeout: 30 });
    for (const update of res.result || []) {
      offset = update.update_id + 1;
      if (update.message) await handle(update.message);
    }
  } catch { /* إعادة محاولة بعد ثواني */ }
  setTimeout(poll, 1000);
}
console.log('Kartak Telegram bot running…');
poll();
