// كارتك — باك إند خفيف من غير مكتبات (Node 18+).
// الأسرار من متغيرات البيئة فقط: ADMIN_KEY, WALLET_API_KEY. ممنوع كتابتها في الكود.
import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';

const PORT = process.env.PORT || 8080;
const ADMIN_KEY = process.env.ADMIN_KEY || '';
const WALLET_API_KEY = process.env.WALLET_API_KEY || '';
const DB_FILE = process.env.DB_FILE || new URL('./db.json', import.meta.url).pathname;

function load() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch { return { users: [], customers: [], sessions: {} }; }
}
function save(db) { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function hash(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return salt + ':' + crypto.scryptSync(pw, salt, 64).toString('hex');
}
function verify(pw, stored) {
  const [salt, h] = String(stored).split(':');
  if (!salt || !h) return false;
  return crypto.timingSafeEqual(Buffer.from(hash(pw, salt).split(':')[1], 'hex'), Buffer.from(h, 'hex'));
}
function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Key',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' });
  res.end(JSON.stringify(body));
}
function body(req) {
  return new Promise(resolve => {
    let data = ''; req.on('data', c => data += c);
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); } });
  });
}
// باقات الاشتراك (نفس الـ ids والحدود في تطبيق iOS والبوت).
const PLANS = {
  starter: { name: 'العادية', price: 999, customers: 500, programs: 1, branches: 1, notificationsPerMonth: 200, export: false, fullReports: false, campaigns: false },
  growth: { name: 'الفضية', price: 1999, customers: 3000, programs: 3, branches: 1, notificationsPerMonth: 2000, export: true, fullReports: true, campaigns: true },
  pro: { name: 'الذهبية', price: 3999, customers: 20000, programs: 10, branches: 10, notificationsPerMonth: 20000, export: true, fullReports: true, campaigns: true }
};
// حسابات قديمة من غير plan (أو بقيمة مش معروفة) بتتحسب على العادية.
const planOf = u => (PLANS[u && u.plan] ? u.plan : 'starter');
const publicUser = u => {
  const plan = planOf(u);
  return { username: u.username, shop: u.shop, reward: u.reward, stampsNeeded: u.stampsNeeded, active: u.active !== false, plan, limits: { ...PLANS[plan] } };
};

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  const url = new URL(req.url, 'http://localhost');
  const db = load();
  const authUser = () => {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    const username = db.sessions[token];
    const u = db.users.find(u => u.username === username); return (u && u.active !== false) ? u : null;
  };
  const isAdmin = () => ADMIN_KEY && req.headers['x-admin-key'] === ADMIN_KEY;

  if (url.pathname === '/api/health') return json(res, 200, { ok: true, walletLinked: Boolean(WALLET_API_KEY) });

  if (url.pathname === '/api/register') {
    return json(res, 410, { error: 'مفيش تسجيل عام. الحساب بيطلع من إدارة Loly Card بس.' });
  }

  if (url.pathname === '/api/login' && req.method === 'POST') {
    const { username, password } = await body(req);
    const user = db.users.find(u => u.username === username);
    if (!user || !verify(password || '', user.passwordHash)) return json(res, 401, { error: 'بيانات الدخول غلط.' });
    if (user.active === false) return json(res, 403, { error: 'الحساب موقوف من إدارة Loly Card.' });
    const token = crypto.randomBytes(32).toString('hex');
    db.sessions[token] = username; save(db);
    return json(res, 200, { token, user: publicUser(user) });
  }

  // إدارة من بوت تيليجرام: إنشاء/تعديل أي داتا بمفتاح إداري سري.
  if (url.pathname === '/api/admin/users' && req.method === 'POST') {
    if (!isAdmin()) return json(res, 403, { error: 'مفتاح الإدارة غلط أو مش مضبوط.' });
    const { username, password, shop, reward, stampsNeeded, plan } = await body(req);
    if (!username || !password) return json(res, 400, { error: 'اليوزر والباسورد مطلوبين.' });
    if (plan !== undefined && !PLANS[plan]) return json(res, 400, { error: 'الباقة مش معروفة. الباقات: starter (العادية)، growth (الفضية)، pro (الذهبية).' });
    const existing = db.users.find(u => u.username === username);
    if (existing) {
      existing.passwordHash = hash(password);
      if (shop) existing.shop = shop;
      if (reward) existing.reward = reward;
      if (stampsNeeded) existing.stampsNeeded = Number(stampsNeeded);
      if (plan) existing.plan = plan;
      save(db); return json(res, 200, { user: publicUser(existing), updated: true });
    }
    const user = { username, passwordHash: hash(password), shop: shop || username, reward: reward || 'هدية', stampsNeeded: Number(stampsNeeded) || 4, plan: plan || 'starter', active: true, createdBy: 'owner' };
    db.users.push(user); save(db);
    return json(res, 201, { user: publicUser(user), created: true });
  }
  if (url.pathname === '/api/admin/users/update' && req.method === 'POST') {
    if (!isAdmin()) return json(res, 403, { error: 'مفتاح الإدارة غلط أو مش مضبوط.' });
    const { username, shop, reward, stampsNeeded, plan } = await body(req);
    const existing = db.users.find(u => u.username === username);
    if (!existing) return json(res, 404, { error: 'اليوزر مش موجود.' });
    if (plan !== undefined && !PLANS[plan]) return json(res, 400, { error: 'الباقة مش معروفة. الباقات: starter (العادية)، growth (الفضية)، pro (الذهبية).' });
    if (shop) existing.shop = shop;
    if (reward) existing.reward = reward;
    if (stampsNeeded) existing.stampsNeeded = Number(stampsNeeded);
    if (plan) existing.plan = plan;
    save(db); return json(res, 200, { user: publicUser(existing), updated: true });
  }
  if (url.pathname === '/api/admin/users/status' && req.method === 'POST') {
    if (!isAdmin()) return json(res, 403, { error: 'مفتاح الإدارة غلط أو مش مضبوط.' });
    const { username, active } = await body(req);
    const existing = db.users.find(u => u.username === username);
    if (!existing) return json(res, 404, { error: 'اليوزر مش موجود.' });
    existing.active = active !== false;
    if (!existing.active) for (const t of Object.keys(db.sessions)) if (db.sessions[t] === username) delete db.sessions[t];
    save(db); return json(res, 200, { user: publicUser(existing), updated: true });
  }
  if (url.pathname === '/api/admin/users/delete' && req.method === 'POST') {
    if (!isAdmin()) return json(res, 403, { error: 'مفتاح الإدارة غلط أو مش مضبوط.' });
    const { username } = await body(req);
    if (!db.users.some(u => u.username === username)) return json(res, 404, { error: 'اليوزر مش موجود.' });
    db.users = db.users.filter(u => u.username !== username);
    db.customers = db.customers.filter(c => c.owner !== username);
    for (const t of Object.keys(db.sessions)) if (db.sessions[t] === username) delete db.sessions[t];
    save(db); return json(res, 200, { deleted: username });
  }
  if (url.pathname === '/api/admin/stats' && req.method === 'GET') {
    if (!isAdmin()) return json(res, 403, { error: 'مفتاح الإدارة غلط أو مش مضبوط.' });
    return json(res, 200, { users: db.users.map(publicUser), customers: db.customers.length });
  }

  const user = authUser();
  if (url.pathname === '/api/customers' && req.method === 'GET') {
    if (!user) return json(res, 401, { error: 'سجّل دخول الأول.' });
    return json(res, 200, { customers: db.customers.filter(c => c.owner === user.username) });
  }
  if (url.pathname === '/api/customers' && req.method === 'POST') {
    if (!user) return json(res, 401, { error: 'سجّل دخول الأول.' });
    const { name, phone } = await body(req);
    if (!name) return json(res, 400, { error: 'اسم العميل مطلوب.' });
    const plan = planOf(user);
    const limit = PLANS[plan].customers;
    const used = db.customers.filter(c => c.owner === user.username).length;
    if (used >= limit) return json(res, 403, {
      error: `وصلت لحد باقتك ${PLANS[plan].name} (${limit} عميل)، مش هتقدر تضيف عملاء جداد. رقّي الباقة من إدارة Loly Card عشان تكمل.`,
      code: 'plan_customer_limit', plan, limit, used
    });
    const customer = { owner: user.username, name, phone: phone || '',
      code: 'K-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
      stamps: 0, totalStamps: 0, lastVisit: Date.now() };
    db.customers.push(customer); save(db);
    return json(res, 201, { customer });
  }
  const stampMatch = url.pathname.match(/^\/api\/customers\/([^/]+)\/(stamp|redeem)$/);
  if (stampMatch && req.method === 'POST') {
    if (!user) return json(res, 401, { error: 'سجّل دخول الأول.' });
    const c = db.customers.find(x => x.code === stampMatch[1] && x.owner === user.username);
    if (!c) return json(res, 404, { error: 'الكارت مش موجود.' });
    if (stampMatch[2] === 'stamp') { c.stamps++; c.totalStamps++; }
    else {
      if (c.stamps < user.stampsNeeded) return json(res, 400, { error: 'المكافأة لسه ماكملتش.' });
      c.stamps = 0;
    }
    c.lastVisit = Date.now(); save(db);
    return json(res, 200, { customer: c });
  }

  return json(res, 404, { error: 'مش موجود.' });
});

server.listen(PORT, () => console.log('Kartak API on :' + PORT));
