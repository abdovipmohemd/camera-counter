// Loly Card — واجهة GitHub Pages التجريبية (بيانات المحل والعملاء على الجهاز ده).
// إصدار كارت المحفظة بيتم فعليًا من المتصفح لخدمة WalletWallet بمفتاح صاحب المحل،
// والمفتاح بيتحفظ على جهازه هو بس (localStorage) ومش بيتبعت لأي مكان تاني غير الخدمة.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ============================================================
   Loly Card v44 — motion layer (vanilla, no libraries).
   Patterns only; business logic, data shape and rules untouched.
   Bézier Easing solver + NumberFlow counters + Motion stagger /
   spring press + Animate UI ripple + React Bits hero words +
   dnd-kit program reorder + Affect UI success pop/sparkle.
   ============================================================ */
const v44Reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Bézier Easing: cubic-bezier solver (Newton + bisection fallback) */
function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sampleX = t => ((ax * t + bx) * t + cx) * t;
  const sampleY = t => ((ay * t + by) * t + cy) * t;
  const slopeX = t => (3 * ax * t + 2 * bx) * t + cx;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-6) return sampleY(t);
      const d = slopeX(t); if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0, hi = 1; t = x;
    while (hi - lo > 1e-6) {
      if (sampleX(t) < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return sampleY(t);
  };
}
const V44_EASE_OUT = cubicBezier(.22, 1, .36, 1);
const V44_EASE_SPRING = cubicBezier(.34, 1.56, .64, 1);
/* NumberFlow: count-up ~620ms, ends on the exact original text */
const v44CountCache = new Map();
function v44CountUp(el) {
  const original = el.textContent.trim();
  const arabic = /[٠-٩]/.test(original);
  const digits = original.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^0-9]/g, '');
  const target = Number(digits);
  if (!digits || !isFinite(target)) return;
  const host = el.closest('.stat,.plan,.owner-stats .panel');
  const key = host ? host.textContent.replace(/[0-9٠-٩]/g, '').trim().slice(0, 60) : original;
  const from = v44CountCache.has(key) ? v44CountCache.get(key) : 0;
  v44CountCache.set(key, target);
  if (v44Reduced() || from === target) { el.textContent = original; return; }
  const fmt = n => arabic ? String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n);
  const start = performance.now(), dur = 620;
  const tick = now => {
    const p = Math.min(1, (now - start) / dur);
    el.textContent = fmt(Math.round(from + (target - from) * V44_EASE_OUT(p)));
    if (p < 1) requestAnimationFrame(tick); else el.textContent = original;
  };
  requestAnimationFrame(tick);
}
/* Affect UI: light pop + sparkle on success (card issued / stamp) */
function affectCelebrate(el) {
  if (!el || v44Reduced()) return;
  el.classList.remove('v44-pop'); void el.offsetWidth; el.classList.add('v44-pop');
  setTimeout(() => el.classList.remove('v44-pop'), 500);
  const host = el.closest('.customer-card,.join-form-card,.panel') || el;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  for (let i = 0; i < 7; i++) {
    const s = document.createElement('span');
    s.className = 'v44-spark'; s.textContent = i % 2 ? '★' : '✦'; s.setAttribute('aria-hidden', 'true');
    s.style.insetInlineStart = (18 + Math.random() * 64) + '%';
    s.style.top = (8 + Math.random() * 30) + '%';
    s.style.setProperty('--sx', (Math.random() * 56 - 28).toFixed(0) + 'px');
    s.style.setProperty('--sy', (-26 - Math.random() * 30).toFixed(0) + 'px');
    host.appendChild(s); setTimeout(() => s.remove(), 760);
  }
}
/* React Bits: hero headline word-by-word blur reveal (home only) */
function v44SplitHero(h1) {
  let i = 0;
  const splitNode = node => {
    [...node.childNodes].forEach(child => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.className = 'v44-word'; w.textContent = part;
          w.style.setProperty('--v44-d', (i++ * 55) + 'ms');
          frag.appendChild(w);
        });
        node.replaceChild(frag, child);
      } else if (child.nodeType === 1 && child.tagName !== 'BR' && !child.classList.contains('hl')) splitNode(child);
      else if (child.nodeType === 1 && child.classList.contains('hl')) { child.classList.add('v44-word'); child.style.setProperty('--v44-d', (i++ * 55) + 'ms'); }
    });
  };
  splitNode(h1);
}
/* Motion stagger + NumberFlow triggers via IntersectionObserver */
const v44IO = ('IntersectionObserver' in window) ? new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    v44IO.unobserve(en.target);
    if (en.target.dataset.v44Count) v44CountUp(en.target);
    else en.target.classList.add('v44-in');
  });
}, { threshold: .08 }) : null;
function v44Enhance() {
  if (!v44Reduced()) {
    const h1 = $('.hero h1:not([data-v44])');
    if (h1) { h1.dataset.v44 = '1'; v44SplitHero(h1); }
    const groups = ['.stats .stat', '.quick-actions .quick', '.bento article', '.steps article',
      '.plans .plan', '.customers .customer-card', '.feature-strip-grid .fs-item'];
    groups.forEach(sel => {
      $$(sel + ':not([data-v44])').forEach((el, idx) => {
        el.dataset.v44 = '1'; el.classList.add('v44-pre');
        el.style.setProperty('--v44-d', ((idx % 8) * 55) + 'ms');
        if (v44IO) v44IO.observe(el); else el.classList.add('v44-in');
      });
    });
  }
  $$('.stat strong:not([data-v44-count]),.plan-price strong:not([data-v44-count]),.owner-stats strong:not([data-v44-count]),.v46-stat strong:not([data-v44-count])')
    .forEach(el => {
      el.dataset.v44Count = '1';
      if (v44IO && !v44Reduced()) v44IO.observe(el); else v44CountUp(el);
    });
}
let v44Queued = false;
function v44QueueEnhance() {
  if (v44Queued) return; v44Queued = true;
  requestAnimationFrame(() => { v44Queued = false; try { v44Enhance(); } catch {} });
}
/* Animate UI ripple on primary buttons (delegated, survives re-render) */
document.addEventListener('pointerdown', e => {
  if (v44Reduced()) return;
  const btn = e.target.closest && e.target.closest('.btn');
  if (!btn || btn.disabled) return;
  const r = btn.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2.1;
  const rip = document.createElement('span');
  rip.className = 'v44-ripple'; rip.setAttribute('aria-hidden', 'true');
  rip.style.width = rip.style.height = size + 'px';
  rip.style.left = (e.clientX - r.left) + 'px'; rip.style.top = (e.clientY - r.top) + 'px';
  btn.appendChild(rip); setTimeout(() => rip.remove(), 580);
}, { passive: true });
/* dnd-kit pattern: drag programs by the ⠿ handle; order only,
   same user.programs array + same save(db) storage, no schema change */
function bindProgramDrag(db, user) {
  const list = $('.v44-prog-list'); if (!list) return;
  $$('.v44-drag-handle', list).forEach(handle => {
    handle.addEventListener('pointerdown', e => {
      const item = handle.closest('.v44-prog'); if (!item) return;
      e.preventDefault();
      const startX = e.clientX, startY = e.clientY;
      let baseX = 0, baseY = 0, moved = false;
      item.classList.add('v44-dragging'); item.classList.remove('v44-settle');
      /* No pointer capture: re-inserting the item while reordering drops
         capture in real browsers, so move/up listen on window instead. */
      const onMove = ev => {
        const dx = ev.clientX - startX + baseX, dy = ev.clientY - startY + baseY;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
        item.style.transform = `translate(${dx}px,${dy}px) scale(1.03)`;
        const siblings = $$('.v44-prog', list).filter(x => x !== item);
        for (const sib of siblings) {
          const r = sib.getBoundingClientRect();
          if (ev.clientX < r.left - 6 || ev.clientX > r.right + 6 || ev.clientY < r.top - 10 || ev.clientY > r.bottom + 10) continue;
          const rtl = getComputedStyle(list).direction === 'rtl';
          const before = rtl ? ev.clientX > r.left + r.width / 2 : ev.clientX < r.left + r.width / 2;
          const ref = before ? sib : sib.nextSibling;
          if (ref === item || item.nextSibling === ref) continue;
          const beforeRect = item.getBoundingClientRect();
          list.insertBefore(item, ref === $('#program-add') ? ref : ref);
          const afterRect = item.getBoundingClientRect();
          baseX += beforeRect.left - afterRect.left;
          baseY += beforeRect.top - afterRect.top;
          item.style.transform = `translate(${ev.clientX - startX + baseX}px,${ev.clientY - startY + baseY}px) scale(1.03)`;
          break;
        }
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        item.classList.add('v44-settle'); item.style.transform = '';
        setTimeout(() => item.classList.remove('v44-dragging', 'v44-settle'), 240);
        if (!moved) return;
        const order = $$('.v44-prog', list).map(x => x.dataset.progItem);
        const byId = Object.fromEntries((user.programs || []).map(p => [p.id, p]));
        if (order.length === (user.programs || []).length && order.every(id => byId[id])) {
          user.programs = order.map(id => byId[id]);
          save(db); toast('اتحفظ ترتيب البرامج ✅');
        }
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  });
}
/* Re-enhance after every render (router swaps #app innerHTML) */
const v44AppEl = document.getElementById('app');
if (v44AppEl && 'MutationObserver' in window) {
  new MutationObserver(muts => {
    const relevant = muts.some(m =>
      !(m.target.closest && m.target.closest('[data-v44-count]')) &&
      ![...m.addedNodes].some(n => n.nodeType === 1 && (n.classList.contains('v44-ripple') || n.classList.contains('v44-spark'))));
    if (relevant) v44QueueEnhance();
  }).observe(v44AppEl, { childList: true, subtree: true });
}
v44QueueEnhance();
window.LolyMotion = { cubicBezier, countUp: v44CountUp, celebrate: affectCelebrate };
/* Loly Card v45 — visible motion: tilt+shine, tab transitions,
   progress/stamp replays, bigger counters. Patterns only. */
(function v45Motion(){
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function bindTilt(el){
    if (!el || el.dataset.v45Tilt || reduced()) return;
    el.dataset.v45Tilt = '1'; el.classList.add('v45-tilt');
    let raf = 0;
    const move = e => {
      const p = e.touches ? e.touches[0] : e; if (!p) return;
      const r = el.getBoundingClientRect(); if (!r.width) return;
      const x = (p.clientX - r.left) / r.width - .5, y = (p.clientY - r.top) / r.height - .5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `perspective(900px) rotateX(${(-y*11).toFixed(2)}deg) rotateY(${(x*13).toFixed(2)}deg) translateY(-5px) scale(1.02)`;
        const shine = el.querySelector('.lc-shine');
        if (shine) shine.style.transform = `translateX(${(x*72).toFixed(1)}%) rotate(8deg)`;
      });
    };
    const leave = () => { el.style.transform = ''; const s = el.querySelector('.lc-shine'); if (s) s.style.transform = ''; };
    el.addEventListener('pointermove', move, { passive: true });
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointerup', () => setTimeout(leave, 260));
  }
  function enhance(){
    if (reduced()) return;
    $$('.dash-mini .loyal-card,.designer-preview .loyal-card,.auth-side .loyal-card,.join-card-preview .loyal-card')
      .forEach(bindTilt);
    $$('.lc-progress i:not([data-v45])').forEach(bar => {
      bar.dataset.v45 = '1'; const w = bar.style.width;
      bar.style.width = '0%';
      requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = w; }));
    });
  }
  let queued = false;
  const queue = () => { if (queued) return; queued = true;
    requestAnimationFrame(() => { queued = false; try { enhance(); } catch {} }); };
  const app = document.getElementById('app');
  if (app && 'MutationObserver' in window)
    new MutationObserver(queue).observe(app, { childList: true, subtree: true });
  document.addEventListener('click', e => {
    if (reduced() || !e.target.closest) return;
    if (!e.target.closest('[data-tab],[data-go-tab]')) return;
    setTimeout(() => {
      const body = document.getElementById('dash-body'); if (!body) return;
      body.classList.remove('v45-tab-in'); void body.offsetWidth;
      body.classList.add('v45-tab-in');
      setTimeout(() => body.classList.remove('v45-tab-in'), 560);
    }, 30);
  }, true);
  queue();
})();
const DB_KEY = 'kartak-db-v1', SESSION_KEY = 'kartak-session-v1', WALLET_KEY = 'kartak-wallet-key-v1';
const OWNER_KEY = 'loly-owner-key-v1', OWNER_SESSION = 'loly-owner-session-v1';
const WALLET_API = 'https://api.walletwallet.dev';
const SITE_CFG_KEY = 'loly-site-config-v2';
/* إعدادات البيع: رقم واتساب المالك وأسعار الباقات بالجنيه.
   بتتظبط من لوحة المالك (#/owner). لحد ما المشروع يتنقل لاستضافة مركزية،
   الإعداد بيتحفظ على جهاز المالك؛ والرقم النهائي يتحط هنا كقيمة افتراضية
   عشان يظهر لكل الزوار على أي جهاز. */
const SITE_DEFAULTS = { whatsapp: '01013299581', prices: { trial: 0, starter: 999, growth: 1999, pro: 3999 } };
function siteConfig() {
  let cfg = {};
  try { cfg = JSON.parse(localStorage.getItem(SITE_CFG_KEY)) || {}; } catch { cfg = {}; }
  return { whatsapp: String(cfg.whatsapp || SITE_DEFAULTS.whatsapp || ''),
    prices: { ...SITE_DEFAULTS.prices, ...(cfg.prices || {}) } };
}
function saveSiteConfig(cfg) { localStorage.setItem(SITE_CFG_KEY, JSON.stringify(cfg)); }
function waNumber(raw) {
  let d = String(raw || '').replace(/[^0-9]/g, '');
  if (d.startsWith('0020')) d = d.slice(2);
  else if (d.startsWith('0')) d = '20' + d.slice(1);
  return d;
}
function waLink(number, text) {
  const d = waNumber(number);
  return d.length >= 11 ? 'https://wa.me/' + d + '?text=' + encodeURIComponent(text) : '';
}
const PLANS = [
  { id: 'trial', name: 'تجربة', en: 'TRIAL', tier: 'trial', tag: 'جرّب على ١٠ كروت بس', popular: false,
    limits: { customers: 10, programs: 1, branches: 1, notifications: 50, campaigns: false, export: false, fullReports: false },
    features: ['برنامج ولاء واحد بتصميم محلك', 'حتى ١٠ كروت للتجربة', 'Apple وGoogle Wallet', 'QR كاونتر جاهز للطباعة', 'صفحة كاشير بكود تفعيل', '٥٠ إشعار شهريًا', 'رقّي لأي باقة مدفوعة وكمّل بنفس بياناتك'] },
  { id: 'starter', name: 'العادية', en: 'CLASSIC', tier: 'normal', tag: 'لمحل واحد بيبدأ', popular: false,
    limits: { customers: 100, programs: 1, branches: 1, notifications: 200, campaigns: false, export: false, fullReports: false },
    features: ['برنامج ولاء واحد بتصميم محلك', 'حتى ١٠٠ عميل وفرع واحد', 'Apple وGoogle Wallet', 'QR كاونتر جاهز للطباعة', 'وضع كاشير بـ PIN', '٢٠٠ إشعار شهريًا', 'تقارير آخر ٧ أيام'] },
  { id: 'growth', name: 'الفضية', en: 'SILVER', tier: 'silver', tag: 'للمحلات اللي بتكبر', popular: true,
    limits: { customers: 300, programs: 3, branches: 1, notifications: 2000, campaigns: true, export: true, fullReports: true },
    features: ['كل اللي في الباقة العادية', 'حتى ٣٠٠ عميل و٣ برامج ومكافآت', '٢٠٠٠ إشعار شهريًا وحملات للغايبين والعروض', 'تصدير بيانات العملاء', 'تحليلات وتقارير كاملة', 'أولوية في الدعم'] },
  { id: 'pro', name: 'الذهبية', en: 'GOLD', tier: 'gold', tag: 'للفروع والبراندات', popular: false,
    limits: { customers: 600, programs: 10, branches: 10, notifications: 20000, campaigns: true, export: true, fullReports: true },
    features: ['كل اللي في الباقة الفضية', 'حتى ٦٠٠ عميل و١٠ برامج ولاء', 'حتى ١٠ فروع على نفس الحساب', '٢٠٠٠٠ إشعار شهريًا', 'تنبيه قرب المحل لكل فرع', 'دعم مخصص وإعداد معاك خطوة بخطوة'] },
];
const PLAN_BY_ID = Object.fromEntries(PLANS.map(p => [p.id, p]));
function planOf(user) { return PLAN_BY_ID[user?.plan] || PLAN_BY_ID.starter; }
function planLimits(user) { return planOf(user).limits; }
function currentMonthKey() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
function notificationUsage(user) {
  if (!user.usage || user.usage.month !== currentMonthKey()) user.usage = { month: currentMonthKey(), notifications: 0 };
  return user.usage.notifications || 0;
}
/* حد إشعارات الباقة بيتحسب على كل إشعار فعلي بيتبعت، بما فيه إشعار
   الزيارة/المكافأة التلقائي، مش الحملات بس. الحجز بيتم قبل الإرسال
   عشان الإرسال المتوازي ما يعديش الحد، وبيترجع لو الإرسال فشل. */
function reserveNotification(user) {
  if (notificationUsage(user) >= planLimits(user).notifications) return false;
  user.usage.notifications = notificationUsage(user) + 1;
  return true;
}
function releaseNotification(user) {
  user.usage.notifications = Math.max(0, notificationUsage(user) - 1);
}
function notificationLimitMsg(user) {
  return 'خلصت إشعارات باقة ' + planOf(user).name + ' الشهر ده (' + planLimits(user).notifications + ' إشعار). الكارت اتحدّث، بس الإشعار ما اتبعتش. ' + (user.plan === 'pro' ? 'دي أعلى باقة عندنا، كلّم إدارة Loly Card عشان نشوف حل.' : 'رقّي الباقة من إدارة Loly Card عشان الإشعارات تكمل.');
}
function planUsage(db, user) {
  return { customers: db.customers.filter(c => c.owner === user.username).length,
    programs: (user.programs || []).length, branches: (user.branches || []).length,
    notifications: notificationUsage(user) };
}
function upgradeText(user, what) {
  if (user.plan === 'pro') return what + ' وصل لحد أعلى باقة عندنا (الذهبية: ' + planLimits(user).customers + ' عميل). كلّم إدارة Loly Card عشان نشوف حل يناسب حجم محلك.';
  const next = user.plan === 'trial' ? 'العادية' : user.plan === 'starter' ? 'الفضية' : 'الذهبية';
  return what + ' وصل لحد الباقة ' + planOf(user).name + '. رقّي للباقة ' + next + ' من إدارة Loly Card عشان تكمل.';
}
function planPriceText(plan) { return plan.id === 'trial' ? '١٠ كروت للتجربة' : siteConfig().prices[plan.id] + ' جنيه/شهر'; }
function planBadge(user) { const p = planOf(user); return `<span class="badge plan-account-badge tier-${p.tier}">باقة ${p.name} · ${planPriceText(p)}</span>`; }
function programOf(user, customer) {
  const list = user.programs || [];
  /* عزل البرامج: عميل مربوط ببرنامج معين يفضل على برنامجه هو بس.
     لو البرنامج اتشال، ما ننقلوش لبرنامج تاني (خصم يبقى اشتراك مثلًا)؛
     نرجّع نسخة من نوعه الأصلي عشان كرته ما يتغيّرش نوعه أبدًا. */
  if (customer && customer.programId) {
    return list.find(p => p.id === customer.programId) ||
      { id: customer.programId, name: customer.programName || 'برنامج سابق',
        cardType: CARD_TYPES[customer.programType] ? customer.programType : 'stamps',
        reward: customer.programReward || user.reward, stampsNeeded: user.stampsNeeded || 5,
        stampsPerVisit: 1, pointsPerVisit: 10, pointsNeeded: 100, discountPercent: 10,
        discountApplies: 'على كل الطلبات', discountExpiryDays: 0, discountMaxUses: 0, subVisits: 10, subDays: 30,
        carServices: 6, carWarrantyDays: 365, carRemindDays: 30,
        design: { ...defaultDesign(), ...(user.design || {}) } };
  }
  return list.find(p => p.id === user.activeProgramId) || list[0] ||
    { id: 'main', name: 'برنامج الولاء', reward: user.reward, stampsNeeded: user.stampsNeeded, design: user.design };
}
function programCustomers(db, user, programId) {
  return db.customers.filter(c => c.owner === user.username && c.programId === programId);
}
function activeProgram(user) { return programOf(user, null); }
const CARD_TYPES = { stamps:'كارت أختام', points:'كارت نقاط', discount:'كارت خصم', subscription:'كارت اشتراك', cars:'كارت سيارات' };
function cardTypeOf(program){ return CARD_TYPES[program?.cardType] ? program.cardType : 'stamps'; }
function programDescriptor(program){ const t=cardTypeOf(program);
  if(t==='cars') return 'صيانة وضمان · '+(program.carServices||6)+' مرات';
  if(t==='discount') return 'خصم '+(Number(program.discountPercent)||10)+'%';
  if(t==='points') return (program.pointsNeeded||100)+' نقطة = '+(program.reward||'هدية');
  if(t==='subscription') return (program.subVisits||10)+' زيارة';
  return (program.stampsNeeded||5)+' أختام = '+(program.reward||'هدية'); }
function programLabel(program){ const name=String(program?.name||'برنامج').trim();
  const type=CARD_TYPES[cardTypeOf(program)];
  return (name.includes(type) ? name : name+' — '+type)+' · '+programDescriptor(program); }
/* نص عرض البرنامج حسب نوعه، مصدر واحد لستاند الكاونتر وصورة الطباعة
   وهيدر اللوحة، عشان برنامج سيارات/نقاط ما يطلعش بنص الأختام. */
function programOfferText(program){ const t=cardTypeOf(program);
  if(t==='discount') return 'خصم '+(Number(program.discountPercent)||10)+'% '+(program.discountApplies||'على كل الطلبات');
  if(t==='points') return 'اجمع '+(program.pointsNeeded||100)+' نقطة وخد «'+(program.reward||'هدية')+'»';
  if(t==='subscription') return 'اشتراك '+(program.subVisits||10)+' زيارة على موبايلك';
  if(t==='cars') return 'كارت سيارات: '+(program.carServices||6)+' مرات صيانة وضمان '+(program.carWarrantyDays||365)+' يوم على موبايلك';
  return 'اجمع '+(program.stampsNeeded||5)+' أختام وخد «'+(program.reward||'هدية')+'»'; }
function programGoal(program){ const t=cardTypeOf(program);
  if(t==='points') return Math.max(10, Number(program.pointsNeeded)||100);
  if(t==='subscription') return Math.max(1, Number(program.subVisits)||10);
  if(t==='cars') return Math.max(1, Number(program.carServices)||6);
  return Math.max(2, Math.min(12, Number(program.stampsNeeded)||5)); }
function customerBalance(c, program){ const t=cardTypeOf(program);
  if(t==='points') return Math.max(0, Number(c.points)||0);
  if(t==='subscription') return Math.max(0, Number(c.visitsUsed)||0);
  if(t==='cars') return Math.max(0, Number(c.servicesUsed)||0);
  return Math.max(0, Number(c.stamps)||0); }
function customerReady(c, program){ const t=cardTypeOf(program);
  if(t==='discount') return true;
  if(t==='subscription') return customerBalance(c,program) < programGoal(program) && (!c.subExpiresAt || c.subExpiresAt > Date.now());
  if(t==='cars') return customerBalance(c,program) < programGoal(program) && (!c.carExpiresAt || c.carExpiresAt > Date.now());
  return customerBalance(c,program) >= programGoal(program); }
/* «جاهز» بلغة كل نوع: مكافأة كملت (أختام/نقاط)، خصم لسه شغال وله مرات،
   اشتراك فيه زيارات ومدته شغالة، أو صيانات وضمان سيارات لسه شغالين.
   قبل v43 شريحة «مكافأتك جاهزة» كانت بتستبعد الخصم والاشتراك والسيارات
   فتطلع صفر دايمًا مهما كان عندهم عملاء جاهزين يستخدموا كارتاتهم. */
function customerBenefitReady(c, program){ const t=cardTypeOf(program);
  if(t==='discount') return !discountExpired(c) && discountUsesLeft(c,program)>0;
  if(t==='subscription') return !subExpired(c) && subVisitsLeft(c,program)>0;
  if(t==='cars') return !carExpired(c) && carServicesLeft(c,program)>0;
  return customerBalance(c,program) >= programGoal(program); }
function customerNearDone(c, program){ const t=cardTypeOf(program), bal=customerBalance(c,program), goal=programGoal(program);
  if(t==='points') return bal<goal && goal-bal<=Math.max(1,Number(program.pointsPerVisit)||10);
  if(t==='discount') return discountMaxUses(program)>0 && discountUsesLeft(c,program)===1 && !discountExpired(c);
  if(t==='subscription') return subVisitsLeft(c,program)===1 && !subExpired(c);
  if(t==='cars') return carServicesLeft(c,program)===1 && !carExpired(c);
  return bal===goal-1; }
function subDueSoon(c){ return !!(c.subExpiresAt && c.subExpiresAt>Date.now() && c.subExpiresAt-Date.now()<=7*86400000); }
/* نصوص الحملات والغياب والقرب بلغة نوع البرنامج، مصدر واحد عشان
   كارت سيارات/نقاط/خصم/اشتراك ما يوصلهوش «تعالى اختم كارتك». */
function programRewardText(program){ const t=cardTypeOf(program);
  if(t==='discount') return 'خصم '+(Number(program.discountPercent)||10)+'% '+(program.discountApplies||'على كل الطلبات');
  if(t==='cars') return String(program.carReward||'').trim() || ('صيانة عربيتك وضمانها '+(program.carWarrantyDays||365)+' يوم');
  if(t==='subscription') return 'اشتراكك '+(program.subVisits||10)+' زيارة';
  return program.reward||'هدية'; }
function campaignTexts(user, program){ const t=cardTypeOf(program), shop=user.shop, reward=programRewardText(program);
  const act = t==='points' ? 'تعالى زوّد نقاطك' : t==='discount' ? 'تعالى استخدم خصمك' : t==='subscription' ? 'تعالى استخدم زيارة من اشتراكك' : t==='cars' ? 'تعالى اعمل صيانة عربيتك' : 'تعالى اختم كارتك';
  const next = t==='points' ? 'نقاطك الجاية تقربك من مكافأتك' : t==='discount' ? 'خصمك لسه شغال ومستنيك' : t==='subscription' ? 'زيارات اشتراكك لسه متاحة' : t==='cars' ? 'صيانتك المشمولة وضمانك لسه شغالين' : 'ختمك الجاي يقربك من مكافأتك';
  return {
    quiet: 'المحل فاضي دلوقتي عند '+shop+'، '+act+' من غير زحمة: '+reward+'.',
    absent: 'وحشتنا في '+shop+'، بقالك فترة غايب. كارتك مستنيك و'+next+': '+reward+'.',
    ready: t==='discount' ? 'خصمك جاهز في '+shop+': '+reward+'. تعالى استخدمه قبل ما يخلص.'
      : t==='subscription' ? 'زيارات اشتراكك متاحة في '+shop+': '+reward+'. تعالى استخدمها قبل ما الاشتراك يخلص.'
      : t==='cars' ? 'صيانة عربيتك المشمولة جاهزة في '+shop+': '+reward+'. تعالى اعملها وانت مطمن على الضمان.'
      : 'مبروك! مكافأتك جاهزة في '+shop+': '+reward+'. تعالى استلمها.',
    readyTitle: t==='discount' ? 'خصمك جاهز' : t==='subscription' ? 'زيارات اشتراكك متاحة' : t==='cars' ? 'صيانتك المشمولة جاهزة' : 'مكافأتك جاهزة',
    near: t==='points' ? 'انت قريب أوي من مكافأتك في '+shop+': '+reward+'. زيارة واحدة وتكمّل نقاطك.'
      : t==='discount' ? 'فاضلك مرة خصم واحدة في '+shop+': '+reward+'. تعالى استخدمها قبل ما تخلص.'
      : t==='subscription' ? 'فاضلك زيارة واحدة في اشتراكك في '+shop+'. تعالى استخدمها وجدّد اشتراكك.'
      : t==='cars' ? 'فاضلك صيانة واحدة مشمولة في '+shop+'. تعالى اعملها وراجع ضمان عربيتك.'
      : 'انت قريب أوي من مكافأتك في '+shop+': '+reward+'. زيارة واحدة وتكمّل أختامك.',
    nearTitle: t==='points' ? 'قربت تكمّل نقاطك' : t==='discount' ? 'فاضلك مرة خصم واحدة' : t==='subscription' ? 'فاضلك زيارة اشتراك واحدة' : t==='cars' ? 'فاضلك صيانة واحدة' : 'فاضلك ختم واحد',
    offer: 'عرض خاص لحاملي كارت '+shop+' النهاردة. '+act+' واسأل عن عرض الكارت.',
    week: 'أسبوع جديد في '+shop+' وكارتك مستنيك: '+next+': '+reward+'.',
    absentOne: name => 'وحشتنا يا '+name+' في '+shop+'. كارتك مستنيك و'+next+': '+reward+'.',
    readyOne: name => t==='discount' ? name+'، خصمك جاهز في '+shop+': '+reward+'. تعالى استخدمه.'
      : t==='subscription' ? name+'، زيارات اشتراكك متاحة في '+shop+'. تعالى استخدمها قبل ما الاشتراك يخلص.'
      : t==='cars' ? name+'، صيانة عربيتك المشمولة جاهزة في '+shop+'. تعالى اعملها وانت مطمن على الضمان.'
      : 'مبروك '+name+'! مكافأتك جاهزة في '+shop+': '+reward+'. تعالى استلمها.',
    nearShop: branchName => 'انت قريب من '+shop+(branchName?' ('+branchName+')':'')+'! '+act+(t==='stamps'||t==='points' ? ' واستلم مكافأتك لو كملت 🎁' : '')+'.',
  }; }
function progressText(c, program){ const t=cardTypeOf(program), bal=customerBalance(c,program), goal=programGoal(program);
  if(t==='points') return bal+' من '+goal+' نقطة';
  if(t==='discount'){ const mx=discountMaxUses(program); return 'خصم '+(Number(program.discountPercent)||10)+'%'+(mx?' · فاضل '+discountUsesLeft(c,program)+' من '+mx+' مرة':''); }
  if(t==='subscription') return bal+' من '+goal+' زيارة'+(c.subExpiresAt?' · لحد '+new Date(c.subExpiresAt).toLocaleDateString('ar-EG'):'');
  if(t==='cars') return bal+' من '+goal+' صيانة'+(c.carExpiresAt?' · الضمان لحد '+new Date(c.carExpiresAt).toLocaleDateString('ar-EG'):'');
  return Math.min(bal,goal)+' من '+goal; }
/* Wallet-safe progress: RLM forces RTL paragraph direction so a value that
   starts with a digit («0 من 100 نقطة») is not reordered by Apple/Google
   Wallet into «من 100 نقطة 0». Strip titles stay Latin+numbers only, because
   canvas letter-spacing breaks Arabic letter joining. */
function walletProgressText(c, program){ const t=cardTypeOf(program), bal=customerBalance(c,program), goal=programGoal(program);
  if(t==='points') return '\u200F'+bal+' من '+goal+' نقطة';
  if(t==='discount') return 'خصم '+(Number(program.discountPercent)||10)+'%';
  if(t==='subscription') return '\u200F'+bal+' من '+goal+' زيارة';
  if(t==='cars') return '\u200F'+bal+' من '+goal+' صيانة';
  return '\u200F'+Math.min(bal,goal)+' من '+goal; }
/* One source of truth for seal slots on the wallet strip and web card.
   Points/subscription seals are proportional to the real balance (floor,
   full only at the goal); discount has no progress, so no seal is filled.
   Never read the legacy stamps counter for non-stamp cards. */
function stripProgress(c, program){ const t=cardTypeOf(program), bal=customerBalance(c,program), goal=programGoal(program);
  if(t==='points'){ const slots=5;
    return { slots, filled: bal>=goal ? slots : Math.floor(bal/goal*slots), ready: bal>=goal,
      title: 'POINTS · '+bal+' / '+goal }; }
  if(t==='discount'){ return { slots:5, filled:0, ready:false,
      title: 'DISCOUNT '+(Number(program.discountPercent)||10)+'%' }; }
  if(t==='subscription'){ const slots=Math.min(goal,10);
    return { slots, filled: bal>=goal ? slots : Math.floor(bal/goal*slots), ready:false,
      title: 'VISITS · '+bal+' / '+goal }; }
  if(t==='cars'){ const slots=Math.min(goal,10);
    return { slots, filled: bal>=goal ? slots : Math.floor(bal/goal*slots), ready:false,
      title: 'SERVICE · '+bal+' / '+goal }; }
  const filled=Math.min(bal,goal);
  return { slots:goal, filled, ready: bal>=goal,
    title: bal>=goal ? 'REWARD READY ★' : 'SCAN TO STAMP · '+filled+'/'+goal }; }
/* cardHTML args for a real customer: seal slots/filled from stripProgress,
   labels in the card type's own words (never legacy stamps). */
function customerCardArgs(user, c, program){
  const t=cardTypeOf(program), prog=stripProgress(c,program), goal=programGoal(program), bal=customerBalance(c,program);
  const left=Math.max(0,goal-bal);
  return { shop:user.shop, reward: t==='cars' ? (String(program.carReward||'').trim() || 'صيانة وضمان عربيتك') : program.reward, stampsNeeded:prog.slots, stamps:prog.filled,
    hero: t==='points' ? { kind:'points', label:(program.design&&program.design.pointsLabel)||'POINTS BALANCE', big:String(bal), unit:'PTS', sub:'الهدف '+goal+' نقطة' }
      : t==='discount' ? { kind:'discount', label:(program.design&&program.design.discountBadge)||'MEMBER', big:(Number(program.discountPercent)||10)+'% OFF', unit:'', sub:(program.discountApplies||'على كل الطلبات')+(c.discountExpiresAt?' · لحد '+new Date(c.discountExpiresAt).toLocaleDateString('ar-EG'):'') }
      : t==='subscription' ? { kind:'subscription', label:(program.design&&program.design.subLabel)||'VISITS LEFT', big:left+' / '+goal, unit:'', sub:c.subExpiresAt ? 'صالح لحد '+new Date(c.subExpiresAt).toLocaleDateString('ar-EG') : 'اشتراك '+goal+' زيارة' }
      : t==='cars' ? { kind:'cars', label:(program.design&&program.design.carLabel)||'SERVICE LEFT', big:left+' / '+goal, unit:'', sub:[c.carModel||'', c.carPlate||'', c.carExpiresAt ? 'الضمان لحد '+new Date(c.carExpiresAt).toLocaleDateString('ar-EG') : ''].filter(Boolean).join(' · ') || ('صيانة '+goal+' مرة') }
      : null,
    heroPct: t==='discount' ? 100 : Math.min(100, Math.round(bal/goal*100)),
    design:program.design, customerName:c.name, code:c.code,
    countText: t==='discount' ? 'خصم '+(Number(program.discountPercent)||10)+'%' : progressText(c,program),
    rewardSuffix: t==='points' ? 'بعد '+goal+' نقطة' : t==='discount' ? 'خصم '+(Number(program.discountPercent)||10)+'% كل زيارة'
      : t==='subscription' ? 'اشتراك '+goal+' زيارة' : t==='cars' ? 'ضمان '+(program.carWarrantyDays||365)+' يوم' : 'بعد '+goal+' أختام',
    statusText: t==='discount' ? (discountMaxUses(program) && discountUsesLeft(c,program)<=0 ? 'خلصت مرات الخصم، راجع إدارة المحل' : 'الخصم شغال مع كل زيارة')
      : t==='subscription' ? (customerReady(c,program) ? 'الاشتراك شغال · فاضل '+left+' زيارة' : 'الاشتراك خلص، جدّده من المحل')
      : t==='cars' ? (customerReady(c,program) ? 'الضمان شغال' : 'خلصت الصيانات أو الضمان، جدّده من المحل')
      : prog.ready ? '★ المكافأة جاهزة للاستلام'
      : 'فاضل '+left+' '+(t==='points'?'نقطة':left===1?'ختم':'أختام')+' على المكافأة' };
}
/* ---------- حدود الكاشير وموافقة الإدارة ----------
   الكاشير يشتغل على قد قواعد البرنامج بس: خصم بعدد مرات محدد،
   مكافأة لما الرصيد يكمل، واشتراك بعدد زياراته. أي مرة زيادة
   (خصم خلصت مراته/مدته، مكافأة قبل ما تكمل، تجديد اشتراك)
   محتاجة موافقة من أدمن المحل نفسه من لوحته، والموافقة بتتستهلك
   مرة واحدة وبتتسجل في سجل النشاط. */
function adminApprovals(c){ if(!c.adminApprovals || typeof c.adminApprovals!=='object') c.adminApprovals={};
  return c.adminApprovals; }
function approvalCount(c, kind){ return Math.max(0, Math.round(Number((c.adminApprovals||{})[kind])||0)); }
function grantApproval(c, kind){ const a=adminApprovals(c); a[kind]=approvalCount(c,kind)+1; return a[kind]; }
function consumeApproval(c, kind){ if(approvalCount(c,kind)<=0) return false;
  adminApprovals(c)[kind]=approvalCount(c,kind)-1; return true; }
function discountMaxUses(program){ return Math.max(0, Math.round(Number(program.discountMaxUses)||0)); }
function discountUsesUsed(c){ return Math.max(0, Math.round(Number(c.discountUses ?? c.visits)||0)); }
function discountUsesLeft(c, program){ const max=discountMaxUses(program);
  if(!max) return Infinity;
  return Math.max(0, max - discountUsesUsed(c)) + approvalCount(c,'discount'); }
function discountExpired(c){ return !!(c.discountExpiresAt && c.discountExpiresAt<=Date.now()); }
function subExpired(c){ return !!(c.subExpiresAt && c.subExpiresAt<=Date.now()); }
function subVisitsLeft(c, program){ return Math.max(0, programGoal(program) - (Number(c.visitsUsed)||0)); }
function carExpired(c){ return !!(c.carExpiresAt && c.carExpiresAt<=Date.now()); }
function carServicesLeft(c, program){ return Math.max(0, programGoal(program) - (Number(c.servicesUsed)||0)); }
function carWarrantyDueSoon(c, program){ const days=Math.max(0, Number(program.carRemindDays)||0);
  return !!(days && c.carExpiresAt && c.carExpiresAt>Date.now() && c.carExpiresAt-Date.now()<=days*86400000); }
const ADMIN_APPROVAL_MSG = 'لازم موافقة إدارة المحل من لوحة الأدمن الأول، الكاشير ميقدرش يدي تاني لوحده.';
function applyDiscount(c, program, actor){
  const expired = discountExpired(c);
  const max = discountMaxUses(program), used = discountUsesUsed(c);
  const overLimit = !!max && used >= max;
  if(actor==='cashier' && (expired || overLimit)){
    if(!consumeApproval(c,'discount'))
      throw new Error((expired ? 'كارت الخصم خلصت مدته. ' : 'خلصت مرات الخصم المحددة للعميل ('+max+' مرة). ') + ADMIN_APPROVAL_MSG);
    if(expired) c.discountExpiresAt = Date.now()+Math.max(1,Number(program.discountExpiryDays)||30)*86400000;
  } else if(expired && actor!=='cashier'){
    c.discountExpiresAt = Date.now()+Math.max(1,Number(program.discountExpiryDays)||30)*86400000;
  }
  c.discountUses = used + 1;
  c.visits = (Number(c.visits)||0) + 1;
  c.rewards = (Number(c.rewards)||0) + 1;
  c.lastVisit = Date.now();
  const left = discountUsesLeft(c, program);
  return 'اتطبق خصم '+(Number(program.discountPercent)||10)+'%'+(max ? ' · فاضل '+left+' مرة' : '');
}
function addVisit(c, program, actor){ const t=cardTypeOf(program); c.lastVisit=Date.now();
  if(t==='points'){ const add=Math.max(1,Number(program.pointsPerVisit)||10); c.points=(Number(c.points)||0)+add; c.totalPoints=(Number(c.totalPoints)||0)+add; return '+'+add+' نقطة'; }
  if(t==='discount'){ return applyDiscount(c, program, actor||'admin'); }
  if(t==='subscription'){
    if(subExpired(c)) throw new Error('الاشتراك خلصت مدته. '+(actor==='cashier'?ADMIN_APPROVAL_MSG:'جدّده الأول.'));
    if(subVisitsLeft(c,program)<=0) throw new Error('زيارات الاشتراك خلصت. '+(actor==='cashier'?ADMIN_APPROVAL_MSG:'جدّده الأول.'));
    c.visitsUsed=(Number(c.visitsUsed)||0)+1; return 'زيارة '+c.visitsUsed+' من '+programGoal(program); }
  if(t==='cars'){
    if(carExpired(c)) throw new Error('ضمان العربية خلصت مدته. '+(actor==='cashier'?ADMIN_APPROVAL_MSG:'جدّده الأول.'));
    if(carServicesLeft(c,program)<=0) throw new Error('مرات الصيانة المشمولة خلصت. '+(actor==='cashier'?ADMIN_APPROVAL_MSG:'جدّده الأول.'));
    c.servicesUsed=(Number(c.servicesUsed)||0)+1; c.visits=(Number(c.visits)||0)+1;
    return 'صيانة '+c.servicesUsed+' من '+programGoal(program)+' · فاضل '+carServicesLeft(c,program); }
  const addS=Math.max(1,Math.min(12,Number(program.stampsPerVisit)||1)); c.stamps=Math.min(99,(Number(c.stamps)||0)+addS); c.totalStamps=(Number(c.totalStamps)||0)+addS; return c.stamps+' من '+programGoal(program); }
function redeemCard(c, program, actor){ const t=cardTypeOf(program); c.lastVisit=Date.now();
  if(t==='discount'){ return applyDiscount(c, program, actor||'admin'); }
  if(t==='subscription'){
    if(actor==='cashier' && !consumeApproval(c,'subscription'))
      throw new Error('تجديد الاشتراك مش من صلاحية الكاشير. '+ADMIN_APPROVAL_MSG);
    c.visitsUsed=0; c.subExpiresAt=Date.now()+Math.max(1,Number(program.subDays)||30)*86400000; c.rewards=(Number(c.rewards)||0)+1; return 'اتجدّد الاشتراك'; }
  if(t==='cars'){
    if(actor==='cashier' && !consumeApproval(c,'cars'))
      throw new Error('تجديد كارت السيارات مش من صلاحية الكاشير. '+ADMIN_APPROVAL_MSG);
    c.servicesUsed=0; c.carExpiresAt=Date.now()+Math.max(1,Number(program.carWarrantyDays)||365)*86400000; c.rewards=(Number(c.rewards)||0)+1; return 'اتجدّد كارت السيارات والضمان'; }
  const goal=programGoal(program);
  if(customerBalance(c,program)<goal){
    if(actor==='cashier' && consumeApproval(c,'reward')){
      if(t==='points') c.points=0; else c.stamps=0;
      c.rewards=(Number(c.rewards)||0)+1; return 'استلم المكافأة بموافقة الإدارة';
    }
    throw new Error('لسه ماكملش، الحالي '+progressText(c,program)+'.'+(actor==='cashier'?' '+ADMIN_APPROVAL_MSG:'')); }
  if(t==='points') c.points=Math.max(0,(Number(c.points)||0)-goal); else c.stamps=Math.max(0,(Number(c.stamps)||0)-goal);
  c.rewards=(Number(c.rewards)||0)+1; return 'استلم المكافأة'; }

function syncLegacyProgram(user) {
  const p = activeProgram(user); if (!p) return;
  user.reward = p.reward; user.stampsNeeded = p.stampsNeeded; user.design = { ...p.design };
}
function normalizeAccount(user) {
  if (!PLAN_BY_ID[user.plan]) user.plan = 'starter';
  user.design = { ...defaultDesign(), ...(user.design || {}) };
  if (!Array.isArray(user.programs) || !user.programs.length) {
    user.programs = [{ id: 'main', name: 'برنامج الولاء', reward: user.reward || 'هدية',
      stampsNeeded: user.stampsNeeded || 5, design: { ...user.design } }];
  }
  /* البرامج والفروع الموجودة ما تتمسحش لو الباقة نزلت؛ الحد بيمنع إضافة جديد بس. */
  user.programs = user.programs.slice(0, 10).map((p, i) => ({
    id: String(p.id || ('program-' + (i + 1))), name: String(p.name || ('برنامج ' + (i + 1))),
    reward: String(p.reward || user.reward || 'هدية'),
    stampsNeeded: Math.min(12, Math.max(2, Number(p.stampsNeeded) || 5)),
    stampsPerVisit: Math.max(1, Math.min(12, Number(p.stampsPerVisit)||1)),
    cardType: CARD_TYPES[p.cardType] ? p.cardType : 'stamps',
    pointsPerVisit: Math.max(1, Math.min(1000, Number(p.pointsPerVisit)||10)),
    pointsNeeded: Math.max(10, Math.min(100000, Number(p.pointsNeeded)||100)),
    discountPercent: Math.max(1, Math.min(90, Number(p.discountPercent)||10)),
    discountApplies: String(p.discountApplies || 'على كل الطلبات').slice(0, 64),
    discountExpiryDays: Math.max(0, Math.min(3650, Number(p.discountExpiryDays)||0)),
    discountMaxUses: Math.max(0, Math.min(10000, Math.round(Number(p.discountMaxUses)||0))),
    subVisits: Math.max(1, Math.min(365, Number(p.subVisits)||10)),
    subDays: Math.max(1, Math.min(3650, Number(p.subDays)||30)),
    carServices: Math.max(1, Math.min(365, Number(p.carServices)||6)),
    carReward: String(p.carReward || '').slice(0, 64),
    carWarrantyDays: Math.max(1, Math.min(3650, Number(p.carWarrantyDays)||365)),
    carRemindDays: Math.max(0, Math.min(365, Number(p.carRemindDays ?? 30)||0)),
    design: { ...defaultDesign(), ...(p.design || {}) } }));
  if (!user.programs.some(p => p.id === user.activeProgramId)) user.activeProgramId = user.programs[0].id;
  syncLegacyProgram(user);
  user.settings = { absentDays: 30, alerts: true, phone: '', address: '', lat: '', lng: '', radius: 300,
    nearMsg: '', cashierPinHash: '', cashierPinSalt: '', ...(user.settings || {}) };
  if (!Array.isArray(user.branches) || !user.branches.length) {
    user.branches = [{ id: 'branch-1', name: 'الفرع الرئيسي', address: user.settings.address || '',
      lat: user.settings.lat || '', lng: user.settings.lng || '', nearMsg: user.settings.nearMsg || '' }];
  }
  user.branches = user.branches.slice(0, 10).map((b, i) => ({
    id: String(b.id || ('branch-' + (i + 1))), name: String(b.name || ('فرع ' + (i + 1))),
    address: String(b.address || ''), lat: String(b.lat || ''), lng: String(b.lng || ''),
    nearMsg: String(b.nearMsg || user.settings.nearMsg || '') }));
  /* رسالة القرب الافتراضية القديمة بلغة الأختام بتتفضّى عشان تتولد
     بلغة نوع برنامج كل عميل؛ اللي كتب رسالته بنفسه بتفضل زي ما هي. */
  if (user.settings.nearMsg === 'انت قريب مننا، تعالى اختم كارتك!') user.settings.nearMsg = '';
  user.branches.forEach(b => { if (b.nearMsg === 'انت قريب مننا، تعالى اختم كارتك!') b.nearMsg = ''; });
  const first = user.branches[0];
  user.settings.address = first.address; user.settings.lat = first.lat; user.settings.lng = first.lng;
  if (first.nearMsg) user.settings.nearMsg = first.nearMsg;
  if (!Array.isArray(user.cashiers)) user.cashiers = [];
  user.cashiers = user.cashiers.slice(0, 50).map(c => ({
    id: String(c.id || ''), name: String(c.name || 'كاشير'),
    status: ['pending','active','revoked'].includes(c.status) ? c.status : 'pending',
    createdAt: Number(c.createdAt) || 0, exp: Number(c.exp) || 0,
    usedAt: Number(c.usedAt) || 0, tokenHash: String(c.tokenHash || '') })).filter(c => c.id);
  notificationUsage(user);
  return user;
}
function planWaText(plan) {
  if (plan.id === 'trial') return 'أهلًا، عايز أبدأ باقة تجربة Loly Card (١٠ كروت) لمحلي. ممكن تفعّلوهالي؟';
  return 'أهلًا، أنا مهتم بباقة «' + plan.name + '» في Loly Card (' +
    siteConfig().prices[plan.id] + ' جنيه/شهر). عايز أعرف تفاصيل الاشتراك وابدأ ازاي.';
}

const PRESETS = [
  { name: 'كرزي', c1: '#B01E30', c2: '#E0643C', preset: 'red' },
  { name: 'حبري', c1: '#1B2432', c2: '#35507A', preset: 'blue' },
  { name: 'زمردي', c1: '#0B5C46', c2: '#1E9E74', preset: 'green' },
  { name: 'عنبري', c1: '#9A5B0B', c2: '#E9A13B', preset: 'orange' },
  { name: 'وردي هادي', c1: '#A93A63', c2: '#E58BB0', preset: 'red' },
  { name: 'سماوي عميق', c1: '#0C5A74', c2: '#2FA3B8', preset: 'blue' },
  { name: 'أسود ذهبي', c1: '#191410', c2: '#8A6D2F', preset: 'dark' },
  { name: 'بنفسجي هادي', c1: '#46357E', c2: '#7C6BD9', preset: 'purple' },
];
const SHOP_TYPES = ['محل عادي', 'محل تليفونات', 'كافيه', 'مطعم', 'سوبر ماركت', 'ملابس', 'حلويات', 'عصائر', 'خدمات'];
const CARD_TEMPLATES = [
  { id: 'classic', name: 'الكارت الكلاسيك', hint: 'أختام دائرية ذهبية لأي محل' },
  { id: 'phone', name: 'براند التليفونات', hint: 'أسود وذهبي وأحمر · الأختام بطاريات' },
  { id: 'phone-blue', name: 'تليفونات أبيض وأزرق', hint: 'أبيض نظيف وأزرق · أختام موبايل' },
  { id: 'phone-neon', name: 'تليفونات بنفسجي نيون', hint: 'بنفسجي غامق نيون · برق في دوائر' },
  { id: 'phone-gold', name: 'تليفونات ذهبي فاتح', hint: 'ذهبي فاتح فخم · أختام كابلات شحن' },
  { id: 'royal-black', name: 'أسود ملكي', hint: 'أسود وذهبي ملكي · أختام تيجان' },
  { id: 'emerald-lux', name: 'زمردي فخم', hint: 'زمردي عميق وذهبي · أختام جواهر' },
  { id: 'rose-gold', name: 'روز جولد', hint: 'وردي معدني ناعم · أختام قلوب' },
  { id: 'platinum-night', name: 'بلاتيني ليلي', hint: 'كحلي وفضي بلاتيني · أختام نجوم' },
  { id: 'ruby-velvet', name: 'مخمل ياقوتي', hint: 'عنابي مخملي وذهبي · أختام ورود' },
  { id: 'coffee-cream', name: 'قهوة وكريمة', hint: 'بني قهوة وكريمي · أختام فناجين' },
];
const TEMPLATE_DESIGNS = {
  phone: { c1: '#11100E', c2: '#8A1408', preset: 'dark', icon: '⚡', pattern: 'none', bg: 'carbon', type: 'محل تليفونات', finish: 'metallic', tagline: 'هواتف وإكسسوارات' },
  'phone-blue': { c1: '#0B5ED7', c2: '#7EC3FF', preset: 'blue', icon: '📱', pattern: 'none', bg: 'clean', type: 'محل تليفونات', finish: 'glossy', tagline: 'هواتف وإكسسوارات' },
  'phone-neon': { c1: '#1B0533', c2: '#7C3AED', preset: 'purple', icon: '⚡', pattern: 'dots', bg: 'stars', type: 'محل تليفونات', finish: 'glossy', tagline: 'هواتف وإكسسوارات' },
  'phone-gold': { c1: '#C9962E', c2: '#E9C46A', preset: 'orange', icon: '🔌', pattern: 'none', bg: 'clean', type: 'محل تليفونات', finish: 'metallic', tagline: 'هواتف وإكسسوارات' },
  'royal-black': { c1: '#14110B', c2: '#8A6D2F', preset: 'dark', icon: '👑', pattern: 'dots', bg: 'royal', type: 'محل عادي', finish: 'metallic', tagline: 'تجربة ملكية' },
  'emerald-lux': { c1: '#06392B', c2: '#0E7A5F', preset: 'green', icon: '◆', pattern: 'diag', bg: 'royal', type: 'محل عادي', finish: 'metallic', tagline: 'فخامة تستاهلها' },
  'rose-gold': { c1: '#8E4453', c2: '#E8B4A0', preset: 'red', icon: '♥', pattern: 'circles', bg: 'aurora', type: 'محل عادي', finish: 'metallic', tagline: 'دلّع نفسك' },
  'platinum-night': { c1: '#101827', c2: '#5B6B82', preset: 'blue', icon: '★', pattern: 'stars', bg: 'stars', type: 'محل عادي', finish: 'metallic', tagline: 'اختم واكسب' },
  'ruby-velvet': { c1: '#4A0E18', c2: '#8E1F2F', preset: 'red', icon: '✿', pattern: 'circles', bg: 'royal', type: 'محل عادي', finish: 'matte', tagline: 'اختم واكسب' },
  'coffee-cream': { c1: '#3B2416', c2: '#8A5A33', preset: 'orange', icon: '☕', pattern: 'dots', bg: 'mesh', type: 'كافيه', finish: 'matte', tagline: 'قهوتك علينا' },
};
function isPhoneTemplate(t) { return !!TEMPLATE_DESIGNS[t]; }
const STAMP_ICONS = ['★', '⚡', '♥', '●', '✿', '☕', '◆'];
const PATTERNS = [['circles', 'دوائر'], ['lines', 'خطوط'], ['dots', 'نقاط'], ['grid', 'شبكة'], ['diag', 'مائل'], ['none', 'بدون']];
const BACKGROUNDS = [['aurora','شفق'],['mesh','شبكي ناعم'],['waves','موجات'],['stars','نجوم'],['royal','ملكي'],['carbon','كربون'],['sunset','غروب'],['clean','نضيف']];
let activeUsername = '';
function logoMark(cls='') {
  // Loly Card mark v6: geometric L + cherry stamp dot. No cartoon, scales to favicon.
  return `<svg class="loly-mark ${cls}" viewBox="0 0 64 64" role="img" aria-label="Loly Card" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2" width="60" height="60" rx="17" fill="#191410"/><path d="M24 16v28h22" fill="none" stroke="#FFFDF8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="45" cy="18" r="8" fill="#D92B3F"/><path d="m45 13.9 1.25 2.55 2.8.4-2.05 1.95.5 2.8-2.5-1.35-2.5 1.35.5-2.8-2.05-1.95 2.8-.4z" fill="#FFFDF8"/></svg>`;
}
const ICON_PATHS = {
  home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M4 12h16"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M3.5 20c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M15.8 5.1a3.5 3.5 0 0 1 0 6.3M17.6 15.3c1.9.7 3.2 2.3 3.6 4.7"/>',
  sliders: '<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.4"/><circle cx="9" cy="17" r="2.4"/>',
  bell: '<path d="M6 16.5v-5a6 6 0 0 1 12 0v5l1.4 2.8H4.6z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
  chart: '<path d="M4 20h16"/><path d="M7 20v-6M12 20V5M17 20v-9"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  wallet: '<rect x="2.8" y="6" width="18.4" height="12.5" rx="3"/><path d="M2.8 10h18.4"/><circle cx="16.6" cy="14.6" r="1.15" fill="currentColor" stroke="none"/>',
  gift: '<path d="M4 11.5h16V20H4zM3.5 7.5h17v4h-17zM12 7.5V20"/><path d="M12 7.5C9.2 7.5 7.6 6.1 7.9 4.7c.3-1.3 2-1.6 3-.5.8.9 1.1 3.3 1.1 3.3zm0 0c2.8 0 4.4-1.4 4.1-2.8-.3-1.3-2-1.6-3-.5-.8.9-1.1 3.3-1.1 3.3z"/>',
  star: '<path d="m12 3.6 2.6 5.3 5.8.85-4.2 4.1 1 5.8-5.2-2.75-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z"/>',
  qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 14h2.6v2.6H14zM20 14v.01M14 20v.01M17.4 17.4H20V20h-2.6z"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.5V12l3.4 2"/>',
  message: '<path d="M4.5 4h15A1.5 1.5 0 0 1 21 5.5v9A1.5 1.5 0 0 1 19.5 16H9.5L4 20.5v-15A1.5 1.5 0 0 1 4.5 4z"/>',
  pin: '<path d="M12 21s-6.8-5.5-6.8-10.8a6.8 6.8 0 0 1 13.6 0C18.8 15.5 12 21 12 21z"/><circle cx="12" cy="10.2" r="2.5"/>',
  camera: '<path d="M4.5 8h2.6l1.9-2.6h6L17 8h2.5A1.5 1.5 0 0 1 21 9.5v9A1.5 1.5 0 0 1 19.5 20h-15A1.5 1.5 0 0 1 3 18.5v-9A1.5 1.5 0 0 1 4.5 8z"/><circle cx="12" cy="13.6" r="3.4"/>',
  save: '<path d="M5.5 4h10L19 7.5V20H5.5z"/><path d="M8.5 4v4.8h7V4M8.5 20v-5.8h7V20"/>',
  download: '<path d="M12 4v10.5M7.2 10.4 12 15.2l4.8-4.8M4.8 20h14.4"/>',
  upload: '<path d="M12 14.5V4M7.2 8.4 12 3.6l4.8 4.8M4.8 20h14.4"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.34-5.66M20 3.8V8.6h-4.8"/>',
  lock: '<rect x="5" y="11" width="14" height="9.2" rx="2.2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  edit: '<path d="M4 20l1.05-4.05L16.55 4.45a2.12 2.12 0 0 1 3 3L8.05 18.95z"/><path d="m14.5 6.5 3 3"/>',
  trash: '<path d="M4 7h16M9.5 7V4.8h5V7M6.6 7l.95 13h9.1L17.4 7M10.2 11v5.6M13.8 11v5.6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.8 4.8"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M3 10h18"/>',
  zap: '<path d="M13 2.8 5.2 13.4h5L9.4 21.2 18.8 10h-5.4z"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2.6"/><circle cx="9" cy="10" r="1.8"/><path d="m4.2 18 4.8-4.8 3 3 3.4-3.4 4.4 4.4"/>',
  report: '<path d="M6 3.2h8.6L19 7.6v13.2H6z"/><path d="M14.6 3.2v4.4H19M9.4 12.2h5.6M9.4 16h5.6"/>',
  key: '<circle cx="8" cy="15.5" r="4.4"/><path d="m11.1 12.4 8.4-8.4M16.4 7.1l2.9 2.9M13.9 9.6l2.4 2.4"/>',
  send: '<path d="M21 3.2 10.6 13.6M21 3.2l-6.7 17.6-3.7-7.2L3.2 9.9z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
}
function extractCode(text) {
  const m = String(text || '').toUpperCase().match(/K-[A-Z0-9]{4,10}/);
  return m ? m[0] : String(text || '').trim().toUpperCase();
}

function defaultDesign() {
  return { template: 'classic', c1: PRESETS[0].c1, c2: PRESETS[0].c2, preset: 'red', icon: '★', pattern: 'circles', bg: 'aurora', type: 'محل عادي', logo: '', logoEmoji: '★', finish: 'glossy', tagline: 'اختم واكسب', stampLogo: false, logoAutoFit: true, walletInfo: 'tagline', walletInfoText: '' };
}
function seed() { return { users: [], customers: [], events: [] }; }
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function newSalt() { return [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function hashPassword(pw, salt) { return sha256(salt + ':' + pw); }
async function verifyPassword(user, pw) {
  if (user.passwordHash && user.salt) return (await hashPassword(pw, user.salt)) === user.passwordHash;
  return user.password !== undefined && user.password === pw; // حساب قديم قبل التشفير
}
async function setUserPassword(user, pw) {
  user.salt = newSalt(); user.passwordHash = await hashPassword(pw, user.salt); delete user.password;
}
function genPassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  return [...crypto.getRandomValues(new Uint8Array(10))].map(b => chars[b % chars.length]).join('');
}
function b64urlEncode(obj) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  let t = String(str || '').trim();
  const m = t.match(/#\/(?:activate|plan|join)\/([A-Za-z0-9_-]+)/); if (m) t = m[1];
  t = t.replace(/-/g, '+').replace(/_/g, '/');
  while (t.length % 4) t += '=';
  return JSON.parse(decodeURIComponent(escape(atob(t))));
}
function activationLink(user) {
  normalizeAccount(user);
  const payload = { v: 2, iat: Date.now(), username: user.username, shop: user.shop, plan: user.plan,
    reward: user.reward, stampsNeeded: user.stampsNeeded, design: user.design,
    programs: user.programs, activeProgramId: user.activeProgramId, branches: user.branches,
    salt: user.salt, passwordHash: user.passwordHash };
  return location.origin + location.pathname + '#/activate/' + b64urlEncode(payload);
}
/* لينك تحديث الباقة (v25): الباقة محفوظة في localStorage على جهاز العميل،
   فتغييرها عند المالك ما يوصلش لوحده لحد الاستضافة المركزية. اللينك ده
   بيحدّث الباقة بس: ما بيحملش باسورد ولا تصميم، وموقّع بإثبات مربوط
   بهاش باسورد الحساب المحفوظ على جهاز العميل، فتعديل الباقة في اللينك
   أو تزويره من حد ما يعرفش الهاش بيترفض. العميل يفتحه مرة واحدة على
   نفس المتصفح اللي فعّل عليه حسابه فتتحدث حدوده فورًا وبياناته زي ما هي. */
async function planProof(user, plan, iat) {
  return sha256('loly-plan-v1:' + (user.passwordHash || '') + ':' + user.username + ':' + plan + ':' + iat);
}
async function planUpdateLink(user) {
  const iat = Date.now();
  const payload = { v: 1, kind: 'plan', username: user.username, shop: user.shop,
    plan: user.plan, iat, proof: await planProof(user, user.plan, iat) };
  return location.origin + location.pathname + '#/plan/' + b64urlEncode(payload);
}
function planLimitsText(user) {
  const l = planLimits(user);
  return 'حتى ' + l.customers + ' عميل · ' + l.programs + ' برنامج · ' + l.branches +
    ' فرع · ' + l.notifications + ' إشعار شهريًا';
}
/* لينك انضمام العميل من QR الكاونتر: بيحمل بيانات عرض المحل بس
   (اسم، مكافأة، أختام، ألوان، واتساب المحل) من غير أي سر.
   العميل يطلب كرته واتساب، والمحل يصدر له كارت المحفظة من لوحته. */
function joinLink(user) {
  const program = activeProgram(user);
  const payload = { v: 2, username: user.username, programId: program.id, shop: user.shop, reward: program.reward, stampsNeeded: program.stampsNeeded,
    cardType: cardTypeOf(program), stampsPerVisit: program.stampsPerVisit||1, pointsPerVisit: program.pointsPerVisit, pointsNeeded: program.pointsNeeded,
    discountPercent: program.discountPercent, discountApplies: program.discountApplies, discountExpiryDays: program.discountExpiryDays, discountMaxUses: program.discountMaxUses||0, subVisits: program.subVisits, subDays: program.subDays, carServices: program.carServices||6, carWarrantyDays: program.carWarrantyDays||365, carRemindDays: program.carRemindDays ?? 30, carLabel: (program.design&&program.design.carLabel)||'SERVICE LEFT',
    c1: program.design.c1, c2: program.design.c2, preset: program.design.preset, icon: program.design.icon,
    template: program.design.template || 'classic', type: program.design.type, tagline: program.design.tagline,
    stampLogo: !!program.design.stampLogo, logoAutoFit: program.design.logoAutoFit !== false, walletInfo: program.design.walletInfo || 'tagline', walletInfoText: walletInfoValue(user, program.design).value,
    phone: (user.settings && user.settings.phone) || '' };
  return location.origin + location.pathname + '#/join/' + b64urlEncode(payload);
}
function joinBenefit(d) {
  const reward = esc(d.reward || 'هدية');
  if (d.cardType === 'points') return {
    chip: 'كارت نقاط',
    headline: 'اجمع ' + (Number(d.pointsNeeded) || 100) + ' نقطة وخد «' + reward + '»',
    sub: 'كل زيارة +' + (Number(d.pointsPerVisit) || 10) + ' نقطة على كارتك، من غير تطبيق.',
    hero: { kind: 'points', label: 'POINTS BALANCE', big: '0', unit: 'PTS', sub: 'الهدف ' + (Number(d.pointsNeeded) || 100) + ' نقطة' } };
  if (d.cardType === 'discount') return {
    chip: 'كارت خصم',
    headline: 'خصم ' + (Number(d.discountPercent) || 10) + '% ' + esc(d.discountApplies || 'على كل الطلبات'),
    sub: 'كارتك على موبايلك، والخصم شغال مع كل زيارة' + (Number(d.discountMaxUses) ? ' لحد ' + Number(d.discountMaxUses) + ' مرة' : '') + (Number(d.discountExpiryDays) ? ' ولمدة ' + Number(d.discountExpiryDays) + ' يوم' : '') + '.',
    hero: { kind: 'discount', label: 'MEMBER', big: (Number(d.discountPercent) || 10) + '% OFF', unit: '', sub: esc(d.discountApplies || 'على كل الطلبات') } };
  if (d.cardType === 'subscription') return {
    chip: 'كارت اشتراك',
    headline: (Number(d.subVisits) || 10) + ' زيارة في اشتراك واحد',
    sub: 'اشتراكك على موبايلك وصالح ' + (Number(d.subDays) || 30) + ' يوم، من غير تطبيق.',
    hero: { kind: 'subscription', label: 'VISITS LEFT', big: (Number(d.subVisits) || 10) + ' / ' + (Number(d.subVisits) || 10), unit: '', sub: 'صالح ' + (Number(d.subDays) || 30) + ' يوم' } };
  if (d.cardType === 'cars') return {
    chip: 'كارت سيارات',
    headline: (Number(d.carServices) || 6) + ' مرات صيانة لعربيتك في كارت واحد',
    sub: 'ضمان وصيانة عربيتك على موبايلك لمدة ' + (Number(d.carWarrantyDays) || 365) + ' يوم، من غير تطبيق.',
    hero: { kind: 'cars', label: d.carLabel || 'SERVICE LEFT', big: (Number(d.carServices) || 6) + ' / ' + (Number(d.carServices) || 6), unit: '', sub: 'الضمان ' + (Number(d.carWarrantyDays) || 365) + ' يوم' } };
  return {
    chip: 'كارت أختام',
    headline: 'اجمع ' + (Number(d.stampsNeeded) || 5) + ' أختام وخد «' + reward + '»',
    sub: 'كل زيارة ' + ((Number(d.stampsPerVisit) || 1) > 1 ? Number(d.stampsPerVisit) + ' أختام' : 'ختم') + ' على كارتك، من غير تطبيق.',
    hero: null };
}
function joinPreviewHTML(d, design) {
  const b = joinBenefit(d);
  const isPhone = isPhoneTemplate(design.template);
  let strip;
  if (b.hero) {
    strip = `<div class="lc-hero lc-hero-${b.hero.kind} join-hero-strip" dir="ltr">
      ${b.hero.kind === 'discount' ? '<span class="lc-hero-gift" aria-hidden="true">🎁</span>' : ''}
      <div class="lc-hero-main"><small>${esc(b.hero.label)}</small>
      <strong>${esc(b.hero.big)}${b.hero.unit ? ` <em>${esc(b.hero.unit)}</em>` : ''}</strong>
      <span dir="rtl">${b.hero.sub}</span></div>
      ${b.hero.kind === 'discount' ? '<span class="lc-hero-gift" aria-hidden="true">🎁</span>' : ''}
    </div>`;
  } else {
    const needed = Math.min(12, Math.max(2, Number(d.stampsNeeded) || 5));
    const cells = Array.from({ length: needed }, (_, i) =>
      isPhone ? templateStamp(design.template, false, i === needed - 1)
        : `<span class="lc-stamp">${i === needed - 1 ? '★' : '<i></i>'}</span>`).join('');
    strip = `<div class="lc-stamps join-stamps ${design.template === 'phone' ? 'lc-batteries' : isPhone ? 'lc-circle-stamps' : ''}">${cells}</div>`;
  }
  const mark = isPhone && design.template.startsWith('phone') ? phoneBrandMark()
    : `<span class="lc-logo-emoji">${esc((TEMPLATE_DESIGNS[design.template] || {}).icon || design.icon || '★')}</span>`;
  return `<div class="loyal-card join-mini ${isPhone ? 'template-' + esc(design.template) : ''} bg-${esc(design.bg || 'aurora')} pattern-${esc(design.pattern)} finish-${esc(design.finish || 'glossy')}" style="--c1:${esc(design.c1)};--c2:${esc(design.c2)}">
    <div class="lc-shine"></div><div class="lc-orb"></div>
    <div class="join-mini-top">
      <div class="join-mini-shop"><span class="lc-logo join-mini-logo">${mark}</span>
        <span class="join-mini-names"><strong>${esc(d.shop)}</strong><small>${esc(design.tagline || 'اختم واكسب')}</small></span></div>
      <span class="lc-type">${b.chip}</span>
    </div>
    ${strip}
    <div class="join-mini-bottom">
      <span class="join-mini-name" id="join-preview-name">اسمك هنا</span>
      <span class="lc-code">K-NEW</span>
    </div>
  </div>`;
}
function joinView(payloadStr) {
  let d = null;
  try { d = b64urlDecode(payloadStr); } catch { d = null; }
  if (!d || !d.shop) {
    return `<section class="join-page join-page-plain"><div class="join-shell">
      <div class="join-form-card join-invalid">
        <h2>لينك الكارت مش سليم</h2>
        <p>امسح QR الكاونتر تاني من المحل، أو اطلب كارتك من الكاشير.</p>
      </div>
      <p class="join-foot">${logoMark('join-foot-mark')}<span dir="ltr">Loly Card</span></p>
    </div></section>`;
  }
  const design = { ...defaultDesign(), c1: d.c1 || defaultDesign().c1, c2: d.c2 || defaultDesign().c2,
    preset: d.preset || 'red', icon: d.icon || '★', template: d.template || 'classic',
    type: d.type || 'محل عادي', tagline: d.tagline || 'اختم واكسب', stampLogo: !!d.stampLogo, logoAutoFit: d.logoAutoFit !== false,
    walletInfo: d.walletInfo || 'tagline', walletInfoText: d.walletInfoText || '',
    bg: (TEMPLATE_DESIGNS[d.template] || {}).bg || 'aurora',
    pattern: (TEMPLATE_DESIGNS[d.template] || {}).pattern || 'circles',
    finish: (TEMPLATE_DESIGNS[d.template] || {}).finish || 'glossy' };
  const b = joinBenefit(d);
  return `<section class="join-page" style="--jc1:${esc(design.c1)};--jc2:${esc(design.c2)}">
    <div class="join-shell">
      <div class="join-main">
        <header class="join-head">
          <span class="join-chip"><i></i>${b.chip} · ${esc(d.shop)}</span>
          <h2>${b.headline}</h2>
          <p>${b.sub}</p>
        </header>
        ${joinPreviewHTML(d, design)}
      </div>
      <div class="join-form-card">
        <h3>اصدر كارتك في ثواني</h3>
        <p class="join-form-sub">اكتب اسمك ورقمك، والكارت يبقى على محفظة موبايلك.</p>
        <form id="join-form" novalidate>
          <label>اسمك<input name="name" required placeholder="مثال: أحمد محمد" autocomplete="name"></label>
          <label>رقم موبايلك<input name="phone" required inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel" dir="ltr" style="text-align:right"></label>
          ${d.cardType==='cars' ? `<label>نوع العربية والموديل<input name="carModel" maxlength="48" placeholder="مثال: هيونداي توسان 2024"></label>
          <label>رقم اللوحة أو الشاسيه (اختياري)<input name="carPlate" maxlength="24" placeholder="مثال: أ ب ج 1234"></label>` : ''}
          <p class="join-msg" id="join-msg" role="alert" hidden></p>
          <button class="btn full join-submit" type="submit">${icon('wallet')} اصدر كارتك دلوقتي</button>
          <div id="join-result"></div>
        </form>
        <p class="join-wallets"><span dir="ltr">Apple Wallet</span><i>·</i><span dir="ltr">Google Wallet</span><i>·</i>من غير تطبيق</p>
      </div>
      <p class="join-foot">${logoMark('join-foot-mark')}<span dir="ltr">Loly Card</span></p>
    </div>
  </section>`;
}
function bindJoin(payloadStr) {
  let d = null;
  try { d = b64urlDecode(payloadStr); } catch { d = null; }
  const form = $('#join-form');
  if (!form) return;
  const nameInput = form.querySelector('input[name=name]');
  const phoneInput = form.querySelector('input[name=phone]');
  const msg = $('#join-msg'), result = $('#join-result');
  const previewName = $('#join-preview-name');
  nameInput?.addEventListener('input', () => {
    if (previewName) previewName.textContent = nameInput.value.trim() || 'اسمك هنا';
    nameInput.classList.remove('join-invalid-input');
  });
  phoneInput?.addEventListener('input', () => phoneInput.classList.remove('join-invalid-input'));
  const showMsg = (text, ok) => {
    msg.textContent = text; msg.hidden = !text;
    msg.className = 'join-msg ' + (ok ? 'join-msg-ok' : 'join-msg-err');
  };
  form.addEventListener('submit', async e => {
    e.preventDefault(); const f = new FormData(e.target);
    const name = String(f.get('name') || '').trim(), phone = String(f.get('phone') || '').trim();
    const carModel = String(f.get('carModel') || '').trim().slice(0,48), carPlate = String(f.get('carPlate') || '').trim().slice(0,24);
    const digits = phone.replace(/[^0-9]/g,'');
    if (name.length < 2) { showMsg('اكتب اسمك كامل الأول.'); nameInput.classList.add('join-invalid-input'); nameInput.focus(); return; }
    if (digits.length < 10 || digits.length > 15) { showMsg('رقم الموبايل مش سليم، راجعه وحاول تاني.'); phoneInput.classList.add('join-invalid-input'); phoneInput.focus(); return; }
    showMsg('');
    const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'بنصدر كارتك…';
    try {
      const db = load();
      const shopUser = d && d.username ? db.users.find(u => u.username === d.username && u.active !== false) : null;
      if (shopUser) {
        activeUsername = shopUser.username;
        const program = (shopUser.programs||[]).find(p=>p.id===d.programId);
        if (!program) throw new Error('برنامج الكارت ده ما بقاش شغال عند المحل. اطلب QR جديد من الكاشير.');
        let c = db.customers.find(x => x.owner===shopUser.username && x.phone===phone && x.programId===program.id);
        if (!c) {
          if (db.customers.filter(x=>x.owner===shopUser.username).length >= planLimits(shopUser).customers)
            throw new Error('المحل وصل لحد عملاء باقته، كلّم المحل يرقّي الباقة.');
          c = { owner: shopUser.username, programId: program.id, programType: cardTypeOf(program), programName: program.name, programReward: program.reward, name, phone, code: newCode(), stamps:0, totalStamps:0, points:0, visitsUsed:0, rewards:0, createdAt:Date.now(), lastVisit:Date.now() };
          if (cardTypeOf(program)==='subscription') c.subExpiresAt = Date.now()+program.subDays*86400000;
          if (cardTypeOf(program)==='cars') { c.servicesUsed = 0; c.carExpiresAt = Date.now()+(program.carWarrantyDays||365)*86400000; c.carModel = carModel; c.carPlate = carPlate; }
          if (cardTypeOf(program)==='discount' && program.discountExpiryDays) c.discountExpiresAt = Date.now()+program.discountExpiryDays*86400000;
          db.customers.unshift(c); logEvent(db, shopUser.username, 'issue', 'انضمام ذاتي وإصدار كارت لـ '+name+' '+c.code); save(db);
        }
        if (!walletKey()) throw new Error('اتسجلت عند المحل، بس ربط المحفظة مش شغال على الجهاز ده. المحل يبعتلك لينك الكارت من لوحته.');
        const issued = await issueWalletPass(db, shopUser, c);
        showMsg('كارتك جاهز ✅ دوس زرار محفظتك وضيفه على موبايلك.', true);
        affectCelebrate(document.querySelector('.join-form-card'));
        result.innerHTML = '<div class="join-success">'
          + '<a class="btn full join-wallet-btn join-apple" href="'+esc(issued.shareUrl)+'" target="_blank" rel="noopener">ضيف على Apple Wallet</a>'
          + (issued.googleSaveUrl ? '<a class="btn full join-wallet-btn join-google" href="'+esc(issued.googleSaveUrl)+'" target="_blank" rel="noopener">ضيف على Google Wallet</a>' : '')
          + '<p class="join-code">كود كارتك: <strong dir="ltr">'+esc(c.code)+'</strong></p></div>';
        result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }
      // No central server yet: the shop account + WalletWallet key live on the
      // shop device, and the key must never travel in a public QR. Save the
      // request on this phone and hand it to the shop on WhatsApp; the shop
      // issues from its dashboard in one tap. True one-tap self-issue from
      // the customer phone unlocks with central hosting (key stays server-side).
      const pending = JSON.parse(localStorage.getItem('loly-join-pending')||'[]');
      pending.unshift({shop:d?.shop||'',name,phone,at:Date.now()});
      localStorage.setItem('loly-join-pending', JSON.stringify(pending.slice(0,20)));
      const waMsg = 'أهلًا ' + (d ? d.shop : '') + '، أنا ' + name + ' (' + phone + ') وعايز كارت ولاء Loly Card بتاع المحل.' + (carModel ? ' عربيتي: ' + carModel + (carPlate ? ' · ' + carPlate : '') + '.' : '');
      const link = d ? waLink(d.phone, waMsg) : '';
      if (link) { window.open(link, '_blank'); showMsg('طلبك اتسجل وفتحنا واتساب المحل، ابعت الرسالة وهيوصلك لينك تضيف بيه الكارت على محفظتك على طول.', true); }
      else { showMsg('طلبك اتسجل على موبايلك. المحل لسه مظبطش رقم واتساب، انسخ الرسالة دي وابعتهاله: ' + waMsg, true);
        if (navigator.clipboard) navigator.clipboard.writeText(waMsg).catch(()=>{}); }
    } catch (err) { showMsg(err.message); }
    finally { btn.disabled = false; btn.innerHTML = icon('wallet') + ' اصدر كارتك دلوقتي'; }
  });
}
function load() {
  let db;
  try { db = JSON.parse(localStorage.getItem(DB_KEY)) || seed(); } catch { db = seed(); }
  db.users = (db.users || []).filter(u => !(u.username === 'admin' && u.password === 'admin1234'));
  db.users.forEach(u => { u.active = u.active !== false; normalizeAccount(u); });
  db.events = db.events || [];
  db.customers = db.customers || [];
  /* عملاء اتضافوا من اللوحة قبل v43 من غير اسم/مكافأة البرنامج:
     نكمّلهم من برنامجهم الحالي عشان لو اتشال بعدين يفضل بياناته. */
  db.customers.forEach(c => {
    if (c.programName && c.programReward) return;
    const owner = db.users.find(u => u.username === c.owner);
    const prog = owner && (owner.programs || []).find(p => p.id === c.programId);
    if (prog) { c.programName = c.programName || prog.name; c.programReward = c.programReward || prog.reward; }
  });
  return db;
}
function save(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
function session() { return localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || ''; }
function setSession(u, remember=true){ localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); (remember?localStorage:sessionStorage).setItem(SESSION_KEY,u); }
function clearSession(){ localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); }
function logEvent(db, owner, type, text){ db.events=db.events||[]; db.events.unshift({owner,type,text,at:Date.now()}); db.events=db.events.slice(0,300); }
function currentUser(db) { const u = db.users.find(u => u.username === session()); return (u && u.active !== false) ? u : null; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function newCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no O/0/I/1 look-alikes
  return 'K-' + [...crypto.getRandomValues(new Uint8Array(6))].map(b => chars[b % chars.length]).join('');
}
/* كود الكارت من QR أو كتابة يدوية: نجرّب الكود زي ما هو، ولو ما اتلقاش
   نجرّب تبديل الحروف المتشابهة (O/0 وI/1) لأنها بتتلخبط في القراءة. */
function codeVariants(code) {
  const base = String(code || '').toUpperCase();
  const out = [base];
  const swap = (a, b) => base.split('').map(ch => ch === a ? b : ch === b ? a : ch).join('');
  for (const v of [swap('O', '0'), swap('I', '1'), swap('O', '0').split('').map(ch => ch === 'I' ? '1' : ch === '1' ? 'I' : ch).join('')]) {
    if (!out.includes(v)) out.push(v);
  }
  return out;
}
function findCustomerByCode(db, username, raw) {
  const code = extractCode(raw);
  const variants = codeVariants(code);
  const mine = db.customers.filter(x => x.owner === username);
  for (const v of variants) {
    const hit = mine.find(x => String(x.code).toUpperCase() === v);
    if (hit) return { customer: hit, code, matchedCode: v };
  }
  // Diagnosis: the card exists on this device but under another shop
  // account (e.g. scanner opened under a different shop login).
  for (const v of variants) {
    const other = db.customers.find(x => x.owner !== username && String(x.code).toUpperCase() === v);
    if (other) {
      const otherShop = db.users.find(u => u.username === other.owner);
      return { customer: null, code, otherShop: otherShop ? otherShop.shop : other.owner, otherCustomer: other };
    }
  }
  return { customer: null, code };
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  if (/✅|اتصدر|اتعمل البرنامج|أهلًا بيك/.test(msg)) affectCelebrate(t);
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3400);
}
function starsText(stamps, needed, icon) {
  return Array.from({ length: needed }, (_, i) => i < stamps ? icon : '☆').join(' ');
}

/* ---------- loyalty card visual ---------- */
function phoneBrandMark(cls='') {
  // Phone-shop brand mark rebuilt in SVG: handset, bolt and charging cable.
  return `<svg class="phone-brand-mark ${cls}" viewBox="0 0 72 64" role="img" aria-label="محل تليفونات" xmlns="http://www.w3.org/2000/svg"><rect x="15" y="4" width="30" height="50" rx="7" fill="none" stroke="currentColor" stroke-width="3.4"/><path d="M25 10h10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M34 17 25 34h7l-3 11 11-18h-7z" fill="#E9A13B"/><path d="M30 54v3c0 3 3 4 6 3 8-2 12-7 12-14V35" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><rect x="43" y="24" width="10" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M46 24v-4M50 24v-4" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
}
function batteryStamp(filled, gift=false) {
  return `<span class="lc-battery ${filled ? 'on' : ''} ${gift ? 'gift' : ''}" aria-hidden="true"><svg viewBox="0 0 44 64" xmlns="http://www.w3.org/2000/svg"><rect x="7" y="7" width="30" height="52" rx="8"/><path d="M17 3h10v5H17z"/><path class="lc-battery-bolt" d="M25 17 15 36h7l-3 12 12-20h-8z"/></svg></span>`;
}
function circleStamp(kind, filled, gift=false) {
  const inner = kind === 'phone-blue'
    ? '<rect x="17" y="9" width="16" height="32" rx="4"/><path d="M22 15h6M25 35h.01"/>'
    : kind === 'phone-gold'
    ? '<path d="M18 10v8a7 7 0 0 0 14 0v-8M14 10h8M28 10h8M25 25v7a8 8 0 0 1-8 8"/>'
    : '<path class="lc-circle-bolt" d="M28 8 15 28h8l-3 14 15-21h-9z"/>';
  return `<span class="lc-circle-stamp ${filled ? 'on' : ''} ${gift ? 'gift' : ''}" aria-hidden="true"><svg viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg">${inner}</svg></span>`;
}
function templateStamp(template, filled, gift=false) {
  if (template === 'phone') return batteryStamp(filled, gift);
  if (template.startsWith('phone-')) return circleStamp(template, filled, gift);
  if (isPhoneTemplate(template)) {
    const ic = (TEMPLATE_DESIGNS[template] || {}).icon || '★';
    return `<span class="lc-circle-stamp lc-icon-stamp ${filled ? 'on' : ''} ${gift ? 'gift' : ''}" aria-hidden="true">${gift ? '★' : ic}</span>`;
  }
  return '';
}
function walletInfoValue(user, design) {
  const d = { ...defaultDesign(), ...design };
  const mode = d.walletInfo || 'tagline';
  if (mode === 'none') return { label: '', value: '' };
  if (mode === 'custom' && String(d.walletInfoText || '').trim()) return { label: 'عرض الكارت', value: String(d.walletInfoText).trim().slice(0, 64) };
  if (mode === 'contact' && user && user.settings && user.settings.phone) return { label: 'للتواصل', value: String(user.settings.phone).slice(0, 64) };
  if (mode === 'address' && user && user.settings && user.settings.address) return { label: 'عنوان المحل', value: String(user.settings.address).slice(0, 64) };
  if ((mode === 'contact' || mode === 'address' || mode === 'custom') && String(d.walletInfoText || '').trim() && !user) return { label: mode === 'address' ? 'عنوان المحل' : mode === 'contact' ? 'للتواصل' : 'عرض الكارت', value: String(d.walletInfoText).trim().slice(0, 64) };
  const lines=[String(d.tagline || d.type || 'اختم واكسب')];
  if(user&&user.settings&&user.settings.phone)lines.push('للتواصل: '+user.settings.phone);
  if(user&&user.settings&&user.settings.address)lines.push(user.settings.address);
  return { label: 'عن المحل', value: lines.join('\n').slice(0, 160) };
}
function logoStampHTML(design, filled, gift=false) {
  const shape = design.template === 'phone' ? 'battery-shape' : 'circle-shape';
  return `<span class="lc-logo-stamp ${shape} ${filled ? 'on' : ''} ${gift ? 'gift' : ''}" aria-hidden="true"><img src="${esc(design.logo)}" alt="">${gift ? '<b>★</b>' : ''}</span>`;
}
function carHeroSVG() {
  return `<svg class="lc-hero-car" viewBox="0 0 1080 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="lcCarPaint" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset=".35" stop-color="#ffffff" stop-opacity=".35"/>
      <stop offset=".65" stop-color="#000000" stop-opacity=".18"/><stop offset="1" stop-color="#000000" stop-opacity=".55"/>
    </linearGradient><linearGradient id="lcCarGlass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3E6B7E"/><stop offset="1" stop-color="#060D14"/>
    </linearGradient></defs>
    <ellipse cx="545" cy="326" rx="430" ry="14" fill="#000" opacity=".45"/>
    <path d="M132 276C120 246 134 228 172 220C238 206 296 198 348 190C404 146 462 120 540 116C618 112 678 138 732 180C812 190 884 206 930 230C962 244 968 264 952 280L856 288A66 66 0 0 0 724 288L380 288A70 70 0 0 0 240 288L152 284Z" fill="url(#lcCarPaint)"/>
    <path d="M388 190C432 148 478 130 540 128C600 126 648 146 694 184C614 196 468 198 388 190Z" fill="url(#lcCarGlass)" stroke="#E9C46A" stroke-width="3"/>
    <path d="M168 234C400 206 700 206 940 244" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>
    <path d="M176 246C410 220 690 220 928 254" fill="none" stroke="#E9C46A" stroke-opacity=".8" stroke-width="2" stroke-linecap="round"/>
    <path d="M876 232C912 236 938 242 952 250C930 256 898 254 874 246Z" fill="#FFF6D8"/>
    <rect x="126" y="234" width="72" height="10" rx="5" fill="#FF2D3C"/>
    ${[310,790].map(cx=>`<circle cx="${cx}" cy="282" r="50" fill="#0A0A0C"/><circle cx="${cx}" cy="282" r="33" fill="#9AA3AD"/><circle cx="${cx}" cy="282" r="27" fill="#14171B"/>${[0,1,2,3,4].map(i=>{const a=-Math.PI/2+i*Math.PI*2/5;return `<line x1="${cx}" y1="284" x2="${cx+Math.cos(a)*24}" y2="${284+Math.sin(a)*24}" stroke="#D7DDE3" stroke-width="7" stroke-linecap="round"/>`;}).join('')}<circle cx="${cx}" cy="284" r="8" fill="#E9C46A"/>`).join('')}
    <rect x="0" y="321" width="1080" height="2" fill="#E9C46A" opacity=".7"/>
  </svg>`;
}
function cardHTML({ shop, reward, stampsNeeded, stamps = 0, design, customerName = '', code = '', qrId = '', countText = '', statusText = '', rewardSuffix = '', hero = null, heroPct = null }) {
  const d = { ...defaultDesign(), ...design };
  const done = stamps >= stampsNeeded;
  const isPhone = isPhoneTemplate(d.template);
  const useLogoStamp = !!(d.stampLogo && d.logo);
  const autoFit = d.logoAutoFit !== false;
  const cells = Array.from({ length: stampsNeeded }, (_, i) => {
    if (useLogoStamp) return logoStampHTML(d, i < stamps, done && i === stampsNeeded - 1);
    if (isPhone) return templateStamp(d.template, i < stamps, done && i === stampsNeeded - 1);
    if (i === stampsNeeded - 1 && done) return '<span class="lc-stamp gift">★</span>';
    return `<span class="lc-stamp ${i < stamps ? 'on' : ''}">${i < stamps ? esc(d.icon) : '<i></i>'}</span>`;
  }).join('');
  const pct = heroPct!=null ? heroPct : Math.min(100, Math.round(stamps / stampsNeeded * 100));
  const heroHTML = hero ? `<div class="lc-hero lc-hero-${esc(hero.kind)}" dir="ltr">
      ${hero.kind==='cars' ? carHeroSVG() : ''}
      ${hero.kind==='discount' ? '<span class="lc-hero-gift" aria-hidden="true">🎁</span>' : ''}
      <div class="lc-hero-main"><small>${esc(hero.label)}</small>
      <strong>${esc(hero.big)}${hero.unit ? ` <em>${esc(hero.unit)}</em>` : ''}</strong>
      <span dir="rtl">${esc(hero.sub)}</span></div>
      ${hero.kind==='discount' ? '<span class="lc-hero-gift" aria-hidden="true">🎁</span>' : ''}
    </div>` : '';
  const shopLogo = d.logo ? `<img class="lc-logo-img" src="${esc(d.logo)}" alt="لوجو المحل">` : (isPhone ? phoneBrandMark() : `<span class="lc-logo-emoji">${esc(d.logoEmoji || '★')}</span>`);
  const left = Math.max(0, stampsNeeded - stamps);
  return `<div class="loyal-card ${autoFit ? 'logo-autofit' : 'logo-manualfit'} ${isPhone ? 'template-' + esc(d.template) : ''} bg-${esc(d.bg || 'aurora')} pattern-${esc(d.pattern)} finish-${esc(d.finish || 'glossy')}" style="--c1:${esc(d.c1)};--c2:${esc(d.c2)}">
    <div class="lc-shine"></div><div class="lc-orb"></div><div class="lc-watermark">${logoMark()}</div>
    <div class="lc-top">
      <div class="lc-id"><div class="lc-loly-logo">${logoMark()}</div>
        <div><div class="lc-brand" dir="ltr">Loly Card</div><small class="lc-tag">${esc(d.tagline || 'اختم واكسب')}</small></div></div>
      <span class="lc-type">${esc(d.type)}</span>
    </div>
    <div class="lc-shop-row"><div class="lc-logo">${shopLogo}</div><div class="lc-shop">${esc(shop || 'اسم محلك')}</div></div>
    <p class="lc-reward">${icon('gift')} ${esc(reward || 'مكافأتك هنا')} <span>· ${esc(rewardSuffix || ('بعد ' + stampsNeeded + ' أختام'))}</span></p>
    ${hero ? heroHTML : `<div class="lc-stamps ${d.template === 'phone' ? 'lc-batteries' : isPhone ? 'lc-circle-stamps' : ''}">${cells}</div>`}
    ${isPhone ? `<div class="lc-phone-count"><strong>${esc(countText || (Math.min(stamps, stampsNeeded) + ' من ' + stampsNeeded))}</strong><span>${done && !statusText ? 'هديتك جاهزة' : esc(reward || 'الخامس هدية')}</span></div>` : ''}
    <div class="lc-progress"><i style="width:${pct}%"></i></div>
    <div class="lc-status">${esc(statusText || (done ? '★ المكافأة جاهزة للاستلام' : `فاضل ${left} ${left===1?'ختم':'أختام'} على المكافأة`))}</div>
    ${(() => { const info = walletInfoValue(null, d); return info.value ? `<div class="lc-wallet-info"><small>${esc(info.label)}</small><strong>${esc(info.value)}</strong></div>` : ''; })()}
    <div class="lc-bottom">
      <div>${customerName ? `<div class="lc-name">${esc(customerName)}</div>` : ''}${code ? `<span class="lc-code">${esc(code)}</span>` : `<span class="lc-name">${stamps}/${stampsNeeded} أختام</span>`}</div>
      ${qrId ? `<div class="lc-qr-wrap">${isPhone ? '<small>امسح للختم</small>' : ''}<div class="lc-qr" id="${qrId}"></div></div>` : '<div class="lc-chip" aria-hidden="true"></div>'}
    </div>
  </div>`;
}
function paintQRSize(elId, text, size) {
  const el = document.getElementById(elId); if (!el) return;
  if (window.QRCode) { el.innerHTML = ''; new QRCode(el, { text, width: size, height: size, correctLevel: QRCode.CorrectLevel.M }); }
  else el.innerHTML = '<span style="display:grid;place-items:center;width:' + size + 'px;height:' + size + 'px;color:#191410">' + icon('qr') + '</span>';
}
function paintQR(elId, text) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (window.QRCode) { el.innerHTML = ''; new QRCode(el, { text, width: 64, height: 64, correctLevel: QRCode.CorrectLevel.M }); }
  else el.innerHTML = '<span style="display:grid;place-items:center;width:64px;height:64px;color:#191410">' + icon('qr') + '</span>';
}

/* ---------- WalletWallet API ---------- */
function walletStorageKey() { return WALLET_KEY + '-' + (activeUsername || session() || 'guest'); }
function walletKey() {
  let k = (localStorage.getItem(walletStorageKey()) || '').trim();
  if (!k && activeUsername) {
    const legacy = (localStorage.getItem(WALLET_KEY) || '').trim();
    if (legacy) { localStorage.setItem(walletStorageKey(), legacy); localStorage.removeItem(WALLET_KEY); k = legacy; }
  }
  return k;
}
function keyFormatOk(k) { return /^ww_live_[0-9a-fA-F]{32}$/.test(k); }
function walletError(status, body) {
  const serverMsg = (body && (body.error || body.message)) || '';
  if (status === 401) return 'المفتاح مرفوض من الخدمة (401). اتأكد إنك نسخته كامل من لوحة WalletWallet، ولو كنت غيّرته أو عملت Rotate استخدم الجديد.';
  if (status === 400) return 'الخدمة رفضت بيانات الكارت (400)' + (serverMsg ? ': ' + serverMsg : '') + '. جرّب تاني، ولو اتكررت ابعت سكرين شوت بالرسالة دي.';
  if (status === 403) return 'الخدمة رفضت الطلب (403)' + (serverMsg ? ': ' + serverMsg : '') + '. ممكن الخطة الحالية وصلت لحدها أو الميزة محتاجة خطة أعلى (Pro).';
  if (status === 404) return 'الكارت ده مش موجود عند خدمة المحفظة (404). غالبًا اتصدر بمفتاح تاني أو اتلغى؛ اصدر كارت محفظة جديد للعميل.';
  if (status === 413) return 'بيانات الكارت أكبر من حد الخدمة (413)' + (serverMsg ? ': ' + serverMsg : '') + '. صورة الشريط أو اللوجو كبيرة زيادة.';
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
  if (!res.ok) {
    const err = new Error(walletError(res.status, body));
    err.status = res.status;
    err.serverMsg = (body && (body.error || body.message)) || '';
    throw err;
  }
  return body;
}
async function testWalletKey(key) {
  if (!key) throw new Error('الصق مفتاح API الأول.');
  if (!keyFormatOk(key)) throw new Error('شكل المفتاح غلط. لازم يبدأ بـ ww_live_ وبعده 32 حرف/رقم، من غير مسافات. انسخه من لوحة WalletWallet زي ما هو.');
  localStorage.setItem(walletStorageKey(), key);
  localStorage.removeItem('loly-wallet-rich');
  try {
    const usage = await walletFetch('/api/auth/usage');
    return usage;
  } catch (e) {
    localStorage.removeItem(walletStorageKey());
    throw e;
  }
}
function branchLocation(branch) {
  const lat = parseFloat(branch?.lat), lng = parseFloat(branch?.lng);
  if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { latitude: lat, longitude: lng };
}
function shopLocation(user) { return branchLocation((user.branches || [])[0]) || branchLocation(user.settings); }
function shopLocations(user) {
  return (user.branches || []).slice(0, planLimits(user).branches)
    .map(b => ({ branch: b, loc: branchLocation(b) })).filter(x => x.loc);
}

/* ---------- distinctive stamp artwork for the wallet card ---------- */
// The stamp is the hero: a gold scalloped seal with the shop icon inside,
// empty slots are dashed rings waiting to be stamped.
function hexRgb(hex){const m=/^#?([0-9a-f]{6})$/i.exec(hex||'');if(!m)return[176,30,48];const n=parseInt(m[1],16);return[n>>16&255,n>>8&255,n&255];}
function shade(hex,f){const[r,g,b]=hexRgb(hex);return`rgb(${Math.round(r*f)},${Math.round(g*f)},${Math.round(b*f)})`;}
function drawSeal(ctx,x,y,r,icon,filled,gift){
  ctx.save();ctx.translate(x,y);ctx.rotate(-0.14);
  if(filled){
    // scalloped gold seal
    ctx.beginPath();
    const teeth=18;
    for(let i=0;i<teeth*2;i++){const a=i/(teeth*2)*Math.PI*2;const rr=i%2?r*0.92:r;const px=Math.cos(a)*rr,py=Math.sin(a)*rr;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}
    ctx.closePath();
    const g=ctx.createRadialGradient(-r*0.35,-r*0.4,r*0.1,0,0,r*1.15);
    if(gift){g.addColorStop(0,'#FFE9A8');g.addColorStop(0.55,'#F2B93B');g.addColorStop(1,'#C77F1F');}
    else{g.addColorStop(0,'#FFF3C4');g.addColorStop(0.5,'#EFC25E');g.addColorStop(1,'#B97E1E');}
    ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=r*0.28;ctx.shadowOffsetY=r*0.12;
    ctx.fillStyle=g;ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.beginPath();ctx.arc(0,0,r*0.74,0,Math.PI*2);
    ctx.fillStyle=gift?'#8A1408':'#5C0E18';ctx.fill();
    ctx.lineWidth=Math.max(2,r*0.045);ctx.strokeStyle='rgba(255,253,248,.9)';
    ctx.setLineDash([r*0.12,r*0.09]);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#FFFDF8';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font=`800 ${r*0.82}px "Segoe UI Symbol","Apple Color Emoji",sans-serif`;
    ctx.fillText(gift?'★':icon,0,r*0.05);
  }else{
    ctx.beginPath();ctx.arc(0,0,r*0.94,0,Math.PI*2);
    ctx.fillStyle='rgba(0,0,0,.28)';ctx.fill();
    ctx.lineWidth=Math.max(3,r*0.07);ctx.strokeStyle='rgba(255,253,248,.85)';
    ctx.setLineDash([r*0.16,r*0.12]);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(0,0,r*0.68,0,Math.PI*2);
    ctx.lineWidth=Math.max(1.5,r*0.03);ctx.strokeStyle='rgba(255,253,248,.35)';ctx.stroke();
    ctx.fillStyle='rgba(255,253,248,.38)';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font=`700 ${r*0.72}px "Segoe UI Symbol","Apple Color Emoji",sans-serif`;
    ctx.fillText(icon,0,r*0.04);
  }
  ctx.restore();
}
function drawBattery(ctx,x,y,w,h,filled,gift){
  ctx.save();ctx.translate(x-w/2,y-h/2);
  const r=Math.min(18,w*0.18);
  ctx.beginPath();ctx.roundRect(0,8,w,h-8,r);
  if(filled){
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#FFE9A8');g.addColorStop(0.52,'#E9A13B');g.addColorStop(1,gift?'#D92B3F':'#B01E30');
    ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=18;ctx.shadowOffsetY=7;
    ctx.fillStyle=g;ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.lineWidth=4;ctx.strokeStyle='#F6D492';ctx.stroke();
    ctx.fillStyle='#FFFDF8';
    ctx.beginPath();ctx.moveTo(w*0.58,h*0.24);ctx.lineTo(w*0.34,h*0.54);ctx.lineTo(w*0.50,h*0.54);ctx.lineTo(w*0.42,h*0.80);ctx.lineTo(w*0.72,h*0.46);ctx.lineTo(w*0.55,h*0.46);ctx.closePath();ctx.fill();
  }else{
    ctx.fillStyle='rgba(0,0,0,.38)';ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle='rgba(255,253,248,.82)';ctx.setLineDash([10,8]);ctx.stroke();ctx.setLineDash([]);
  }
  ctx.fillStyle=filled?'#F6D492':'rgba(255,253,248,.75)';
  ctx.beginPath();ctx.roundRect(w*0.32,0,w*0.36,12,4);ctx.fill();
  ctx.restore();
}
function drawCircleStamp(ctx,x,y,r,kind,filled,gift){
  ctx.save();ctx.translate(x,y);
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
  if(filled){
    const g=ctx.createLinearGradient(-r,-r,r,r);
    if(kind==='phone-blue'){g.addColorStop(0,'#2E8CFF');g.addColorStop(1,'#0B4FB8');}
    else if(kind==='phone-gold'){g.addColorStop(0,'#F2D492');g.addColorStop(1,'#B97E1E');}
    else{g.addColorStop(0,'#3B0764');g.addColorStop(1,'#7C3AED');}
    ctx.shadowColor=kind==='phone-neon'?'rgba(168,85,247,.9)':'rgba(0,0,0,.35)';ctx.shadowBlur=kind==='phone-neon'?26:14;ctx.shadowOffsetY=6;
    ctx.fillStyle=g;ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.lineWidth=4;ctx.strokeStyle=kind==='phone-neon'?'#D8B4FE':kind==='phone-gold'?'#FFF3C4':'#BFE0FF';ctx.stroke();
  }else{
    ctx.fillStyle=kind==='phone-neon'?'rgba(20,4,40,.55)':'rgba(255,255,255,.35)';ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle=kind==='phone-blue'?'rgba(11,94,215,.65)':kind==='phone-gold'?'rgba(160,110,25,.65)':'rgba(216,180,254,.75)';
    ctx.setLineDash([10,8]);ctx.stroke();ctx.setLineDash([]);
  }
  ctx.strokeStyle=filled?'#FFFDF8':(kind==='phone-blue'?'rgba(11,94,215,.7)':kind==='phone-gold'?'rgba(140,95,20,.75)':'rgba(216,180,254,.8)');
  ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=Math.max(3,r*0.09);ctx.lineCap='round';ctx.lineJoin='round';
  const u=r/25;
  if(kind==='phone-blue'){
    ctx.beginPath();ctx.roundRect(-8*u,-16*u,16*u,32*u,4*u);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-3*u,-10*u);ctx.lineTo(3*u,-10*u);ctx.stroke();
    ctx.beginPath();ctx.arc(0,10*u,1.8*u,0,Math.PI*2);ctx.fill();
  }else if(kind==='phone-gold'){
    ctx.beginPath();ctx.moveTo(-7*u,-15*u);ctx.lineTo(-7*u,-7*u);ctx.arc(0,-7*u,7*u,Math.PI,0,true);ctx.lineTo(7*u,-15*u);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-11*u,-15*u);ctx.lineTo(-3*u,-15*u);ctx.moveTo(3*u,-15*u);ctx.lineTo(11*u,-15*u);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,7*u);ctx.arc(-8*u,7*u,8*u,0,Math.PI*0.85);ctx.stroke();
  }else{
    ctx.beginPath();ctx.moveTo(3*u,-17*u);ctx.lineTo(-10*u,3*u);ctx.lineTo(-2*u,3*u);ctx.lineTo(-5*u,17*u);ctx.lineTo(10*u,-4*u);ctx.lineTo(1*u,-4*u);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}

/* ظبط تلقائي للوجو: قص الحواف الشفافة/الفاضية أو ذات اللون الموحد حول
   اللوجو، ثم احتواؤه كاملًا في المنتصف من غير قص ولا تمديد ولا تشويه. */
function logoContentBox(img){
  try{
    const maxSide=512, sc=Math.min(1,maxSide/Math.max(img.width,img.height));
    const w=Math.max(1,Math.round(img.width*sc)), h=Math.max(1,Math.round(img.height*sc));
    const cv=document.createElement('canvas'); cv.width=w; cv.height=h;
    const ctx=cv.getContext('2d',{willReadFrequently:true}); ctx.drawImage(img,0,0,w,h);
    const data=ctx.getImageData(0,0,w,h).data;
    const px=(x,y)=>{const i=(y*w+x)*4;return [data[i],data[i+1],data[i+2],data[i+3]];};
    const corners=[px(0,0),px(w-1,0),px(0,h-1),px(w-1,h-1)];
    const opaqueCorners=corners.filter(c=>c[3]>200);
    // لون خلفية موحد لو أركان الصورة متقاربة جدًا
    let bg=null;
    if(opaqueCorners.length>=3){
      const avg=[0,1,2].map(k=>opaqueCorners.reduce((a,c)=>a+c[k],0)/opaqueCorners.length);
      const lum=(avg[0]+avg[1]+avg[2])/3;
      // نقص الحواف الموحدة الفاتحة/الغامقة جدًا بس، عشان خلفية لوجو ملونة كاملة متتاكلش
      if((lum>235||lum<18)&&opaqueCorners.every(c=>Math.abs(c[0]-avg[0])<18&&Math.abs(c[1]-avg[1])<18&&Math.abs(c[2]-avg[2])<18)) bg=avg;
    }
    let minX=w,minY=h,maxX=-1,maxY=-1;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const c=px(x,y);
      if(c[3]<12) continue; // شفاف = فاضي
      if(bg&&Math.abs(c[0]-bg[0])<22&&Math.abs(c[1]-bg[1])<22&&Math.abs(c[2]-bg[2])<22) continue;
      if(x<minX)minX=x; if(x>maxX)maxX=x; if(y<minY)minY=y; if(y>maxY)maxY=y;
    }
    if(maxX<0) return {x:0,y:0,w:img.width,h:img.height};
    const inv=1/sc, pad=Math.max(2,Math.round(Math.min(w,h)*0.01));
    minX=Math.max(0,minX-pad); minY=Math.max(0,minY-pad);
    maxX=Math.min(w-1,maxX+pad); maxY=Math.min(h-1,maxY+pad);
    return {x:minX*inv,y:minY*inv,w:(maxX-minX+1)*inv,h:(maxY-minY+1)*inv};
  }catch(e){ return {x:0,y:0,w:img.width,h:img.height}; }
}
function trimmedLogoCanvas(img,maxSide=512){
  const box=logoContentBox(img);
  const sc=Math.min(1,maxSide/Math.max(box.w,box.h));
  const cv=document.createElement('canvas');
  cv.width=Math.max(1,Math.round(box.w*sc)); cv.height=Math.max(1,Math.round(box.h*sc));
  cv.getContext('2d').drawImage(img,box.x,box.y,box.w,box.h,0,0,cv.width,cv.height);
  return cv;
}
async function autoFitLogoDataUrl(src){
  const img=await loadLogoImage(src); if(!img) return src;
  try{ return trimmedLogoCanvas(img).toDataURL('image/png'); }catch(e){ return src; }
}
async function fittedWalletLogoDataUrl(src){
  const img=await loadLogoImage(src); if(!img) return '';
  try{
    const t=trimmedLogoCanvas(img,512);
    const cv=document.createElement('canvas'); cv.width=cv.height=320;
    const ctx=cv.getContext('2d');
    const pad=320*0.08, avail=320-pad*2;
    const sc=Math.min(avail/t.width,avail/t.height);
    const dw=t.width*sc, dh=t.height*sc;
    ctx.drawImage(t,(320-dw)/2,(320-dh)/2,dw,dh);
    return cv.toDataURL('image/png');
  }catch(e){ return ''; }
}
function loadLogoImage(src){
  return new Promise(resolve=>{
    if(!src){resolve(null);return;}
    const img=new Image();
    img.onload=()=>resolve(img); img.onerror=()=>resolve(null);
    img.src=src;
  });
}
function drawLogoStamp(ctx,x,y,w,h,img,filled,gift,round,autoFit=true){
  ctx.save();ctx.translate(x-w/2,y-h/2);
  const r=round?Math.min(w,h)/2:Math.min(18,w*0.18);
  ctx.beginPath();ctx.roundRect(0,0,w,h,r);
  if(filled){
    ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=16;ctx.shadowOffsetY=6;
    ctx.fillStyle='#FFFDF8';ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.save();ctx.clip();
    const box=autoFit?logoContentBox(img):{x:0,y:0,w:img.width,h:img.height};
    const pad=autoFit?Math.min(w,h)*0.09:0;
    const sc=autoFit?Math.min((w-pad*2)/box.w,(h-pad*2)/box.h):Math.max(w/box.w,h/box.h);
    ctx.drawImage(img,box.x,box.y,box.w,box.h,(w-box.w*sc)/2,(h-box.h*sc)/2,box.w*sc,box.h*sc);
    ctx.restore();
    ctx.beginPath();ctx.roundRect(0,0,w,h,r);
    ctx.lineWidth=4;ctx.strokeStyle=gift?'#F2B93B':'rgba(255,253,248,.95)';ctx.stroke();
    if(gift){ctx.fillStyle='#F2B93B';ctx.font='800 34px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('★',w/2,-4);}
  }else{
    ctx.fillStyle='rgba(255,253,248,.30)';ctx.fill();
    ctx.save();ctx.clip();ctx.globalAlpha=.32;ctx.filter='grayscale(1)';
    const box=autoFit?logoContentBox(img):{x:0,y:0,w:img.width,h:img.height};
    const pad=autoFit?Math.min(w,h)*0.09:0;
    const sc=autoFit?Math.min((w-pad*2)/box.w,(h-pad*2)/box.h):Math.max(w/box.w,h/box.h);
    ctx.drawImage(img,box.x,box.y,box.w,box.h,(w-box.w*sc)/2,(h-box.h*sc)/2,box.w*sc,box.h*sc);
    ctx.restore();
    ctx.beginPath();ctx.roundRect(0,0,w,h,r);
    ctx.lineWidth=4;ctx.strokeStyle='rgba(255,253,248,.85)';ctx.setLineDash([10,8]);ctx.stroke();ctx.setLineDash([]);
  }
  ctx.restore();
}
/* Per-type strip heroes (own layout, drawn in code): points/subscription get
   a big balance box, discount a dashed coupon frame with gift marks.
   Only the stamps type draws seal circles. Latin+numbers only on canvas. */
function drawGiftMark(ctx,x,y,s,color){
  ctx.save();ctx.translate(x,y);ctx.strokeStyle=color;ctx.fillStyle=color;
  ctx.lineWidth=Math.max(3,s*0.07);ctx.lineJoin='round';ctx.lineCap='round';
  ctx.strokeRect(-s*0.42,-s*0.05,s*0.84,s*0.5);
  ctx.strokeRect(-s*0.5,-s*0.28,s,s*0.23);
  ctx.beginPath();ctx.moveTo(0,-s*0.28);ctx.lineTo(0,s*0.45);ctx.stroke();
  ctx.beginPath();ctx.ellipse(-s*0.18,-s*0.42,s*0.18,s*0.13,-0.5,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.ellipse(s*0.18,-s*0.42,s*0.18,s*0.13,0.5,0,Math.PI*2);ctx.stroke();
  ctx.restore();
}
function drawBalanceBox(ctx,label,big,unit,ink,light){
  const x=190,y=58,w=700,h=244;
  ctx.save();
  ctx.beginPath();ctx.roundRect(x,y,w,h,34);
  ctx.fillStyle=light?'rgba(255,255,255,.55)':'rgba(0,0,0,.30)';ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle=light?'rgba(11,59,122,.25)':'rgba(255,253,248,.28)';ctx.stroke();
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='700 34px Alexandria,Arial,sans-serif';
  try{ctx.letterSpacing='8px';}catch(e){}
  ctx.fillText(label,540,y+52);
  try{ctx.letterSpacing='0px';}catch(e){}
  const bigSize=big.length>7?118:150;
  ctx.font='800 '+bigSize+'px Alexandria,Arial,sans-serif';
  const bw=ctx.measureText(big).width;
  ctx.font='800 54px Alexandria,Arial,sans-serif';
  const uw=unit?ctx.measureText(' '+unit).width:0;
  const startX=540-(bw+uw)/2;
  ctx.textAlign='left';
  ctx.font='800 '+bigSize+'px Alexandria,Arial,sans-serif';
  ctx.fillText(big,startX,y+158);
  if(unit){ctx.font='800 54px Alexandria,Arial,sans-serif';ctx.globalAlpha=.9;
    ctx.fillText(' '+unit,startX+bw,y+186);ctx.globalAlpha=1;}
  ctx.restore();
}
/* كارت سيارات: مشهد سينمائي كامل مرسوم بالكود — عربية رياضية مفصّلة
   بتدرجات ولمعة وإضاءة، من غير بوكس قالب ولا نقشة مربعات. ألوان
   الدهان والخلفية جاية من ألوان المحل (c1/c2). */
function drawCarService(ctx,label,left,goal,ink,light,expiryAt,design){
  const d=design||{}, c1=/^#[0-9a-fA-F]{6}$/.test(d.c1||'')?d.c1:'#0B3D2E',
        c2=/^#[0-9a-fA-F]{6}$/.test(d.c2||'')?d.c2:'#178A50';
  const mix=(a,b,t)=>{const A=hexRgb(a),B=hexRgb(b);
    return 'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')';};
  const gold='#E9C46A';
  ctx.save();
  /* خلفية داكنة فخمة بتدرج مدروس من لون المحل */
  /* خلفية المشهد هي خلفية الشريط كله (1125x432) مرسومة مرة واحدة،
     عشان المشهد المصغّر في المنطقة الآمنة ما يبانش كمستطيل منفصل */
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  let fullBg=ctx.createLinearGradient(0,0,ctx.canvas.width,ctx.canvas.height);
  fullBg.addColorStop(0,shade(c1,0.32));fullBg.addColorStop(0.55,shade(c1,0.62));fullBg.addColorStop(1,'#060807');
  ctx.fillStyle=fullBg;ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
  ctx.restore();
  /* كشاف إضاءة خلف العربية */
  let spot=ctx.createRadialGradient(560,190,40,560,190,560);
  spot.addColorStop(0,'rgba(255,246,220,.30)');spot.addColorStop(0.55,'rgba(255,246,220,.10)');spot.addColorStop(1,'rgba(255,246,220,0)');
  ctx.fillStyle=spot;ctx.fillRect(-220,-220,1520,800);
  let halo=ctx.createRadialGradient(980,10,10,980,10,420);
  halo.addColorStop(0,'rgba(233,196,106,.16)');halo.addColorStop(1,'rgba(233,196,106,0)');
  ctx.fillStyle=halo;ctx.fillRect(-220,-220,1520,800);
  /* أرضية عاكسة وخط أفق ذهبي */
  let floor=ctx.createLinearGradient(0,322,0,360);
  floor.addColorStop(0,mix(c1,'#000000',0.55));floor.addColorStop(1,'#030404');
  ctx.fillStyle=floor;ctx.fillRect(0,322,1080,38);
  let horizon=ctx.createLinearGradient(0,0,1080,0);
  horizon.addColorStop(0,'rgba(233,196,106,0)');horizon.addColorStop(0.5,'rgba(233,196,106,.85)');horizon.addColorStop(1,'rgba(233,196,106,0)');
  ctx.fillStyle=horizon;ctx.fillRect(0,321,1080,2);
  /* ظل العربية وانعكاس نورها على الأرض */
  ctx.save();ctx.translate(545,326);ctx.scale(1,0.055);
  let sh=ctx.createRadialGradient(0,0,10,0,0,430);
  sh.addColorStop(0,'rgba(0,0,0,.75)');sh.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=sh;ctx.beginPath();ctx.arc(0,0,430,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.save();ctx.translate(545,332);ctx.scale(1,0.045);
  let refl=ctx.createRadialGradient(0,0,10,0,0,380);
  refl.addColorStop(0,mix(c2,'#FFFFFF',0.25).replace('rgb','rgba').replace(')',',.35)'));
  refl.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=refl;ctx.beginPath();ctx.arc(0,0,380,0,Math.PI*2);ctx.fill();ctx.restore();

  /* جسم العربية */
  const body=new Path2D();
  body.moveTo(132,276);
  body.bezierCurveTo(120,246,134,228,172,220);
  body.bezierCurveTo(238,206,296,198,348,190);
  body.bezierCurveTo(404,146,462,120,540,116);
  body.bezierCurveTo(618,112,678,138,732,180);
  body.bezierCurveTo(812,190,884,206,930,230);
  body.bezierCurveTo(962,244,968,264,952,280);
  body.lineTo(856,288);
  body.arc(790,288,66,0,Math.PI,true);
  body.lineTo(380,288);
  body.arc(310,288,70,0,Math.PI,true);
  body.lineTo(152,284);
  body.closePath();
  let paint=ctx.createLinearGradient(0,120,0,292);
  paint.addColorStop(0,mix(c2,'#FFFFFF',0.34));
  paint.addColorStop(0.34,mix(c2,'#FFFFFF',0.12));
  paint.addColorStop(0.62,c1);
  paint.addColorStop(1,shade(c1,0.38));
  ctx.fillStyle=paint;ctx.fill(body);
  /* لمعة معدنية ونقط دهان داخل الجسم */
  ctx.save();ctx.clip(body);
  let sheen=ctx.createLinearGradient(120,120,760,300);
  sheen.addColorStop(0,'rgba(255,255,255,.34)');sheen.addColorStop(0.42,'rgba(255,255,255,.05)');
  sheen.addColorStop(0.62,'rgba(255,255,255,.20)');sheen.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=sheen;ctx.fillRect(100,110,900,190);
  ctx.fillStyle='rgba(255,255,255,.10)';
  for(let i=0;i<90;i++){const fx=140+((i*173)%800),fy=140+((i*97)%140);ctx.fillRect(fx,fy,2,2);}
  let skirt=ctx.createLinearGradient(0,252,0,290);
  skirt.addColorStop(0,'rgba(0,0,0,0)');skirt.addColorStop(1,'rgba(0,0,0,.55)');
  ctx.fillStyle=skirt;ctx.fillRect(100,248,900,44);
  ctx.restore();
  ctx.lineWidth=2;ctx.strokeStyle='rgba(255,255,255,.38)';ctx.stroke(body);
  /* خط كتف كروم + خط ذهبي رفيع */
  ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(168,234);
  ctx.bezierCurveTo(400,206,700,206,940,244);
  ctx.lineWidth=3;ctx.strokeStyle='rgba(255,255,255,.60)';ctx.stroke();
  ctx.beginPath();ctx.moveTo(176,246);
  ctx.bezierCurveTo(410,220,690,220,928,254);
  ctx.lineWidth=2;ctx.strokeStyle='rgba(233,196,106,.75)';ctx.stroke();
  /* باب ومقبض وفتحة هواء جانبية */
  ctx.beginPath();ctx.moveTo(566,202);ctx.bezierCurveTo(560,232,560,258,566,284);
  ctx.lineWidth=2.5;ctx.strokeStyle='rgba(0,0,0,.30)';ctx.stroke();
  ctx.beginPath();ctx.roundRect(596,216,44,8,4);
  ctx.fillStyle='rgba(255,255,255,.55)';ctx.fill();
  ctx.beginPath();ctx.moveTo(430,262);ctx.bezierCurveTo(500,250,560,252,612,266);
  ctx.bezierCurveTo(540,276,478,274,430,270);ctx.closePath();
  ctx.fillStyle='rgba(255,255,255,.13)';ctx.fill();
  ctx.beginPath();ctx.moveTo(196,252);ctx.bezierCurveTo(250,232,320,226,384,236);
  ctx.lineWidth=5;ctx.strokeStyle='rgba(255,255,255,.20)';ctx.stroke();
  /* زجاج المقصورة */
  const glass=new Path2D();
  glass.moveTo(388,190);
  glass.bezierCurveTo(432,148,478,130,540,128);
  glass.bezierCurveTo(600,126,648,146,694,184);
  glass.bezierCurveTo(614,196,468,198,388,190);
  glass.closePath();
  let gg=ctx.createLinearGradient(0,132,0,204);
  gg.addColorStop(0,'#3E6B7E');gg.addColorStop(0.45,'#122A38');gg.addColorStop(1,'#060D14');
  ctx.fillStyle=gg;ctx.fill(glass);
  ctx.save();ctx.clip(glass);
  ctx.fillStyle='rgba(255,255,255,.22)';
  ctx.beginPath();ctx.moveTo(452,204);ctx.lineTo(548,132);ctx.lineTo(592,132);ctx.lineTo(512,204);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.12)';
  ctx.beginPath();ctx.moveTo(600,204);ctx.lineTo(678,140);ctx.lineTo(700,146);ctx.lineTo(634,204);ctx.closePath();ctx.fill();
  ctx.restore();
  ctx.lineWidth=3;ctx.strokeStyle='rgba(233,196,106,.85)';ctx.stroke(glass);
  ctx.beginPath();ctx.moveTo(548,140);ctx.lineTo(552,198);
  ctx.lineWidth=7;ctx.strokeStyle=shade(c1,0.55);ctx.stroke();
  /* مراية جانبية */
  ctx.beginPath();ctx.ellipse(706,190,16,9,-0.25,0,Math.PI*2);
  ctx.fillStyle=mix(c2,'#FFFFFF',0.2);ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle='rgba(0,0,0,.35)';ctx.stroke();
  /* فانوس أمامي وشعاعه + فانوس خلفي */
  let beam=ctx.createLinearGradient(948,246,1080,258);
  beam.addColorStop(0,'rgba(255,244,190,.55)');beam.addColorStop(1,'rgba(255,244,190,0)');
  ctx.fillStyle=beam;
  ctx.beginPath();ctx.moveTo(946,238);ctx.lineTo(1080,246);ctx.lineTo(1080,282);ctx.lineTo(952,260);ctx.closePath();ctx.fill();
  ctx.save();ctx.shadowColor='rgba(255,240,180,.95)';ctx.shadowBlur=22;
  ctx.beginPath();ctx.moveTo(858,226);ctx.bezierCurveTo(898,230,928,238,946,248);
  ctx.bezierCurveTo(918,254,884,250,856,240);ctx.closePath();
  ctx.fillStyle='#FFF6D8';ctx.fill();ctx.restore();
  ctx.save();ctx.shadowColor='rgba(255,45,60,.9)';ctx.shadowBlur=18;
  ctx.beginPath();ctx.roundRect(130,230,70,10,5);
  ctx.fillStyle='#FF2D3C';ctx.fill();ctx.restore();
  /* عجلات مفصّلة */
  const wheel=(cx)=>{
    ctx.beginPath();ctx.arc(cx,282,50,0,Math.PI*2);ctx.fillStyle='#0A0A0C';ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='rgba(255,255,255,.16)';ctx.stroke();
    ctx.beginPath();ctx.arc(cx,282,33,0,Math.PI*2);
    let rim=ctx.createRadialGradient(cx-10,270,4,cx,282,35);
    rim.addColorStop(0,'#F4F6F8');rim.addColorStop(0.6,'#9AA3AD');rim.addColorStop(1,'#4A5158');
    ctx.fillStyle=rim;ctx.fill();
    ctx.beginPath();ctx.arc(cx,282,27,0,Math.PI*2);ctx.fillStyle='#14171B';ctx.fill();
    ctx.strokeStyle='#D7DDE3';ctx.lineWidth=7;ctx.lineCap='round';
    for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;
      ctx.beginPath();ctx.moveTo(cx,282);
      ctx.lineTo(cx+Math.cos(a)*27,282+Math.sin(a)*27);ctx.stroke();}
    ctx.beginPath();ctx.arc(cx,282,9,0,Math.PI*2);ctx.fillStyle=gold;ctx.fill();
    ctx.beginPath();ctx.arc(cx,282,44,Math.PI*1.08,Math.PI*1.55);
    ctx.lineWidth=4;ctx.strokeStyle='rgba(255,255,255,.35)';ctx.stroke();
  };
  wheel(310);wheel(790);
  /* أقواس العجلات */
  ctx.lineWidth=4;ctx.strokeStyle='rgba(255,255,255,.28)';
  ctx.beginPath();ctx.arc(310,288,68,Math.PI,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.arc(790,288,64,Math.PI,Math.PI*2);ctx.stroke();

  /* النص مدمج في المشهد: عنوان صغير ورقم كبير ونقط تقدم */
  ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillStyle=gold;ctx.font='700 29px Alexandria,Arial,sans-serif';
  try{ctx.letterSpacing='7px';}catch(e){}
  ctx.fillText(label,86,50);
  try{ctx.letterSpacing='0px';}catch(e){}
  ctx.save();ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=14;ctx.shadowOffsetY=4;
  ctx.fillStyle='#FFFDF8';ctx.font='800 92px Alexandria,Arial,sans-serif';
  ctx.fillText(left+' / '+goal,82,122);ctx.restore();
  ctx.fillStyle=gold;ctx.fillRect(88,168,118,4);
  if(goal<=12){for(let i=0;i<goal;i++){
    ctx.beginPath();ctx.arc(96+i*26,192,7,0,Math.PI*2);
    ctx.fillStyle=i<left?gold:'rgba(255,253,248,.22)';ctx.fill();}}
  if(expiryAt){
    ctx.textAlign='right';
    ctx.fillStyle='rgba(255,253,248,.72)';ctx.font='700 21px Alexandria,Arial,sans-serif';
    try{ctx.letterSpacing='4px';}catch(e){}
    ctx.fillText('WARRANTY UNTIL',994,46);
    try{ctx.letterSpacing='0px';}catch(e){}
    ctx.fillStyle='#FFFDF8';ctx.font='800 36px Alexandria,Arial,sans-serif';
    ctx.fillText(new Date(expiryAt).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),994,84);
  }
  ctx.restore();
}
function drawDiscountCoupon(ctx,percent,ink,light,badge){
  const x=110,y=52,w=860,h=256;
  ctx.save();
  ctx.beginPath();ctx.roundRect(x,y,w,h,30);
  ctx.fillStyle=light?'rgba(255,255,255,.45)':'rgba(0,0,0,.22)';ctx.fill();
  ctx.lineWidth=5;ctx.strokeStyle=light?'rgba(11,59,122,.55)':'rgba(255,253,248,.8)';
  ctx.setLineDash([18,13]);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='700 32px Alexandria,Arial,sans-serif';
  try{ctx.letterSpacing='10px';}catch(e){}
  ctx.fillText(badge||'MEMBER',540,y+50);
  try{ctx.letterSpacing='0px';}catch(e){}
  ctx.font='800 138px Alexandria,Arial,sans-serif';
  ctx.fillText(percent+'% OFF',540,y+158);
  drawGiftMark(ctx,x+92,y+150,86,ink);
  drawGiftMark(ctx,x+w-92,y+150,86,ink);
  ctx.restore();
}
async function walletStripDataUrl(user,customer){
  try{
    const program=programOf(user,customer),d=program.design;
    const prog=stripProgress(customer,program),needed=prog.slots,stamps=prog.filled,ready=prog.ready;
    const cv=document.createElement('canvas');cv.width=1125;cv.height=432; /* Apple store-card strip 375x144pt @3x */
    const ctx=cv.getContext('2d');
    const bg=ctx.createLinearGradient(0,0,1080,360);
    const lightStrip = d.template==='phone-blue'||d.template==='phone-gold'||d.template==='rose-gold';
    if(d.template==='phone'){bg.addColorStop(0,'#0B0A09');bg.addColorStop(0.62,'#1B1712');bg.addColorStop(1,'#8A1408');}
    else if(d.template==='phone-blue'){bg.addColorStop(0,'#FFFFFF');bg.addColorStop(0.62,'#EAF4FF');bg.addColorStop(1,'#CDE7FF');}
    else if(d.template==='phone-neon'){bg.addColorStop(0,'#12002B');bg.addColorStop(0.6,'#2A0654');bg.addColorStop(1,'#4C1D95');}
    else if(d.template==='phone-gold'){bg.addColorStop(0,'#FFFBF0');bg.addColorStop(0.62,'#F7E7C3');bg.addColorStop(1,'#E9C46A');}
    else if(TEMPLATE_DESIGNS[d.template]){bg.addColorStop(0,shade(d.c1,0.75));bg.addColorStop(0.58,d.c1);bg.addColorStop(1,d.c2);}
    else{bg.addColorStop(0,shade(d.c1,0.72));bg.addColorStop(0.55,d.c1);bg.addColorStop(1,d.c2);}
    ctx.fillStyle=bg;ctx.fillRect(0,0,1125,432);
    // rich glow + watermark stamp pattern
    let glow=ctx.createRadialGradient(930,20,10,930,20,520);
    glow.addColorStop(0,'rgba(233,161,59,.65)');glow.addColorStop(1,'rgba(233,161,59,0)');
    ctx.fillStyle=glow;ctx.fillRect(0,0,1125,432);
    glow=ctx.createRadialGradient(60,360,10,60,360,460);
    glow.addColorStop(0,'rgba(255,255,255,.30)');glow.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=glow;ctx.fillRect(0,0,1125,432);
    ctx.fillStyle=lightStrip?'rgba(11,94,215,.06)':'rgba(255,253,248,.055)';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='700 34px "Segoe UI Symbol","Apple Color Emoji",sans-serif';
    for(let row=0;row<4;row++)for(let col=0;col<12;col++){
      ctx.save();ctx.translate(48+col*94+(row%2?47:0),42+row*92);ctx.rotate(-0.25);
      ctx.fillText(d.icon||'★',0,0);ctx.restore();
    }
    // shine sweep
    const shine=ctx.createLinearGradient(120,0,760,360);
    shine.addColorStop(0,'rgba(255,255,255,0)');shine.addColorStop(0.5,'rgba(255,255,255,.20)');shine.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=shine;ctx.fillRect(0,0,1125,432);
    /* Artwork below is authored in 1080x360. Measured on a real iPhone
       (v40 screenshot vs the v38 preview): Wallet/WalletWallet still
       crop-fills the strip, losing ~7% of the image width on EACH side
       (SERVICE LEFT lost its S, the warranty date lost its last digit)
       even at 1125x432. So shrink the whole artwork into a central safe
       zone: scale 0.86 puts the leftmost text at ~15% of the canvas
       width and the rightmost at ~85%, with only background (already
       painted full-canvas above) in the outer bands. Any crop up to
       ~13% per side now eats background only, never text or stamps. */
    const SAFE=0.86;
    ctx.setTransform(SAFE,0,0,SAFE,(1125-1080*SAFE)/2,(432-360*SAFE)/2);
    const type=cardTypeOf(program), bal=customerBalance(customer,program), goal=programGoal(program);
    const ink=d.template==='phone-blue'?'#0B3B7A':d.template==='phone-gold'?'#6B4E00':'rgba(255,253,248,.96)';
    if(type==='points'){ drawBalanceBox(ctx,(d.pointsLabel||'POINTS BALANCE').toUpperCase(),String(bal),'PTS',ink,lightStrip); return cv.toDataURL('image/png'); }
    if(type==='discount'){ drawDiscountCoupon(ctx,Number(program.discountPercent)||10,ink,lightStrip,(d.discountBadge||'MEMBER').toUpperCase()); return cv.toDataURL('image/png'); }
    if(type==='subscription'){ drawBalanceBox(ctx,(d.subLabel||'VISITS LEFT').toUpperCase(),Math.max(0,goal-bal)+' / '+goal,'',ink,lightStrip); return cv.toDataURL('image/png'); }
    if(type==='cars'){ drawCarService(ctx,(d.carLabel||'SERVICE LEFT').toUpperCase(),Math.max(0,goal-bal),goal,ink,lightStrip,customer.carExpiresAt,d); return cv.toDataURL('image/png'); }
    // SCAN TO STAMP
    ctx.fillStyle=ink;
    ctx.font='800 40px Alexandria,Arial,sans-serif';
    try{ctx.letterSpacing='10px';}catch(e){}
    ctx.fillText(prog.title,540,52);
    try{ctx.letterSpacing='0px';}catch(e){}
    // stamp seals row
    const spacing=Math.min(168,940/needed),r=Math.min(66,spacing*0.40);
    const x0=540-(needed-1)*spacing/2;
    const logoImg=(d.stampLogo&&d.logo)?await loadLogoImage(d.logo):null;
    for(let i=0;i<needed;i++){
      const gift=ready&&i===needed-1;
      if(logoImg){
        const bw=d.template==='phone'?Math.min(92,spacing*0.58):r*2, bh=d.template==='phone'?150:r*2;
        drawLogoStamp(ctx,x0+i*spacing,d.template==='phone'?205:198,bw,bh,logoImg,i<stamps,gift,d.template!=='phone',d.logoAutoFit!==false);
      }
      else if(d.template==='phone') drawBattery(ctx,x0+i*spacing,205,Math.min(92,spacing*0.58),150,i<stamps,gift);
      else if(d.template.startsWith('phone-')) drawCircleStamp(ctx,x0+i*spacing,198,gift?r*1.12:r,d.template,i<stamps,gift);
      else if(isPhoneTemplate(d.template)) drawSeal(ctx,x0+i*spacing,198,gift?r*1.12:r,(TEMPLATE_DESIGNS[d.template]||{}).icon||d.icon||'★',i<stamps,gift);
      else drawSeal(ctx,x0+i*spacing,198,gift?r*1.12:r,d.icon||'★',i<stamps,gift);
    }
    return cv.toDataURL('image/png');
  }catch(e){
    /* بديل أصغر بنفس النسبة لو توليد الشريط الكامل فشل على الجهاز
       (كانفس كبير/خط/صورة): شريط بسيط بألوان المحل بدل ما التحديث
       يقف خالص أو يتبعت من غير شريط فيتمسح من الكارت. */
    try{
      const program=programOf(user,customer),d=program.design;
      const cv=document.createElement('canvas');cv.width=750;cv.height=288;
      const ctx=cv.getContext('2d');
      const bg=ctx.createLinearGradient(0,0,750,288);
      bg.addColorStop(0,shade(d.c1||'#B01E30',0.72));bg.addColorStop(1,d.c2||'#E0643C');
      ctx.fillStyle=bg;ctx.fillRect(0,0,750,288);
      ctx.fillStyle='rgba(255,253,248,.96)';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='800 64px Arial,sans-serif';
      ctx.fillText(String(user.shop||'Loly Card').slice(0,24),375,120);
      ctx.font='700 40px Arial,sans-serif';
      ctx.fillText(CARD_TYPES[cardTypeOf(program)]||'',375,200);
      return cv.toDataURL('image/png');
    }catch(e2){return '';}
  }
}
function walletLogoDataUrl(){
  try{
    const cv=document.createElement('canvas');cv.width=320;cv.height=320;
    const ctx=cv.getContext('2d');
    ctx.fillStyle='#191410';
    ctx.beginPath();ctx.roundRect(6,6,308,308,86);ctx.fill();
    ctx.strokeStyle='#FFFDF8';ctx.lineWidth=42;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(122,82);ctx.lineTo(122,228);ctx.lineTo(238,228);ctx.stroke();
    ctx.beginPath();ctx.arc(228,92,42,0,Math.PI*2);ctx.fillStyle='#D92B3F';ctx.fill();
    ctx.fillStyle='#FFFDF8';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='800 52px Arial,sans-serif';ctx.fillText('★',228,96);
    return cv.toDataURL('image/png');
  }catch(e){return '';}
}
function stampRowText(stamps,needed,icon){
  return Array.from({length:needed},(_,i)=>i<stamps?`⬤${icon}`:'◯').join('  ');
}

async function passPayload(user, customer, opts = {}) {
  const program = programOf(user, customer);
  const d = program.design;
  const needed = programGoal(program);
  const type = cardTypeOf(program);
  const bal = customerBalance(customer, program);
  const left = Math.max(0, needed - bal);
  const ready = type==='discount' ? true : (type==='subscription'||type==='cars') ? customerReady(customer,program) : bal >= needed;
  const progLabel = type==='points'?'POINTS':type==='discount'?'DISCOUNT':type==='subscription'?'VISITS LEFT':type==='cars'?'SERVICE LEFT':'STAMPS';
  const progValue = (type==='subscription'||type==='cars') ? '\u200F'+left+' / '+needed : walletProgressText(customer, program);
  const expiryAt = type==='subscription' ? customer.subExpiresAt : type==='cars' ? customer.carExpiresAt : type==='discount' ? customer.discountExpiresAt : 0;
  const validUntil = expiryAt
    ? { label:'VALID UNTIL', value:new Date(expiryAt).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) } : null;
  const rewardValue = type==='discount' ? (program.discountApplies||'على كل الطلبات') : type==='cars' ? String(program.carReward||'').trim() : program.reward;
  const rich = !!opts.rich;
  const body = {
    logoText: user.shop.slice(0, 64),
    organizationName: user.shop.slice(0, 64),
    description: ('كارت ولاء ' + user.shop + ' — Loly Card').slice(0, 128),
    colorPreset: d.preset || 'purple',
    barcodeValue: customer.code,
    barcodeFormat: 'QR',
    barcodeAltText: (type==='points'?'SCAN FOR POINTS':type==='discount'?'SCAN FOR DISCOUNT':type==='subscription'?'SCAN VISIT':type==='cars'?'SCAN SERVICE':'SCAN TO STAMP') + ' · ' + customer.code,
    // Apple Wallet draws primaryFields ON TOP of stripURL, so with the strip
    // artwork there is deliberately NO primary field: the seals + SCAN TO
    // STAMP stay fully visible and REWARD sits in secondaryFields below the
    // strip. Without strip artwork the stamp row is the primary field.
    primaryFields: rich ? [] : [
      { label: type!=='stamps' ? CARD_TYPES[type] : (ready ? '🎁 REWARD READY' : 'SCAN TO STAMP · امسح واختم'),
        value: type==='stamps' ? stampRowText(customer.stamps, needed, (TEMPLATE_DESIGNS[d.template] || {}).icon || d.icon || '★') : progValue }
    ],
    // Apple allows 4 secondary+auxiliary fields combined on a QR store card.
    // With an info row chosen: 3 secondary + 1 auxiliary (the info row fills
    // the space above the QR; the status line is dropped, count stays in the
    // header/strip). With 'none': the original 4 secondary fields.
    // WalletWallet API لا يدعم auxiliaryFields (المفتاح غير المعروف بيتم تجاهله)،
    // فصف المعلومات بيتبعت كحقل رابع في secondaryFields عشان يظهر فعليًا على الكارت.
    /* كارت السيارات: 3 خانات بس (العميل، العربية، انتهاء الضمان) من غير
       تكرار العدد اللي في الشريط، والخانة الرابعة لمعلومات المحل اللي
       اختارها أو مكافأة كتبها بنفسه في إعدادات السيارات. */
    secondaryFields: type==='cars' ? [
      { label: 'العميل', value: customer.name },
      ...((customer.carModel || customer.carPlate) ? [{ label: 'العربية', value: [customer.carModel, customer.carPlate].filter(Boolean).join(' · ') }] : []),
      ...(validUntil ? [{ ...validUntil, changeMessage: '⭐ اتحدّث كارتك في ' + user.shop + '، الضمان لحد %@' }]
        : [{ label: 'الحالة', value: ready ? 'الضمان شغال' : 'خلصت الصيانات أو الضمان، جدّده من المحل' }]),
      ...(rewardValue ? [{ label: 'REWARD', value: rewardValue }]
        : walletInfoValue(user, d).value ? [walletInfoValue(user, d)] : [])
    ].slice(0, 4) : validUntil ? [
      { label: 'REWARD', value: rewardValue },
      { label: progLabel, value: progValue,
        changeMessage: '⭐ اتحدّث كارتك في ' + user.shop + '، بقيت %@' },
      { label: 'العميل', value: customer.name },
      validUntil
    ] : walletInfoValue(user, d).value ? [
      { label: 'REWARD', value: rewardValue },
      { label: progLabel, value: progValue,
        changeMessage: '⭐ اتحدّث كارتك في ' + user.shop + '، بقيت %@' },
      { label: 'العميل', value: customer.name },
      walletInfoValue(user, d)
    ] : [
      { label: 'REWARD', value: rewardValue },
      { label: progLabel, value: progValue,
        changeMessage: '⭐ اتحدّث كارتك في ' + user.shop + '، بقيت %@' },
      { label: 'العميل', value: customer.name },
      { label: 'الحالة', value: type==='discount' ? 'الخصم شغال مع كل زيارة' : type==='subscription' ? (ready ? 'الاشتراك شغال' : 'الاشتراك خلص، جدّده من المحل') : type==='cars' ? (ready ? 'الضمان شغال · فاضل ' + left + ' صيانة' : 'خلصت الصيانات أو الضمان، جدّده من المحل') : ready ? '🎁 المكافأة جاهزة' : 'فاضل ' + left + (type==='points' ? ' نقطة' : ' أختام') }
    ],
    headerFields: [{ label: type==='stamps'?'REWARD CARD':CARD_TYPES[type],
      value: type==='discount' ? (program.discountPercent||10)+'%'
        : type==='cars' ? ('\u200E'+left+' / '+needed+(customer.carPlate ? ' · '+customer.carPlate : '')) : progValue,
      /* السيارات: الهيدر هو حقل العدد اللي بيتغير مع كل صيانة، ولازم
         changeMessage عليه عشان Apple تولّد بانر؛ من غيره (v36) تحديث
         الرصيد كان بيعدي بصمت وبيعتمد على حقل الإشعار بس. */
      ...(type==='cars' ? { changeMessage: '⭐ اتسجلت صيانة في '+user.shop+'، فاضل %@' } : {}) }],
    backFields: [
      { label: 'كود الكارت', value: customer.code },
      { label: 'ازاي تكسب؟', value: type==='points' ? 'كل زيارة +' + (program.pointsPerVisit||10) + ' نقطة، وبعد ' + needed + ' نقطة تاخد: ' + program.reward : type==='discount' ? 'امسح الكارت مع كل زيارة وخد خصم ' + (program.discountPercent||10) + '% ' + (program.discountApplies||'على كل الطلبات') + '.' : type==='subscription' ? 'اشتراك ' + needed + ' زيارة خلال ' + (program.subDays||30) + ' يوم.' : type==='cars' ? 'كارت سيارات: ' + needed + ' مرات صيانة مشمولة وضمان ' + (program.carWarrantyDays||365) + ' يوم. امسح الكارت مع كل صيانة.' + (rewardValue ? ' مكافأتك: ' + rewardValue + '.' : '') : 'اختم مع كل زيارة، وبعد ' + needed + ' أختام تاخد: ' + program.reward },
      ...((type==='subscription' && customer.subExpiresAt) ? [{ label: 'الاشتراك لحد', value: new Date(customer.subExpiresAt).toISOString().slice(0,10) }] : []),
      ...((type==='cars' && customer.carModel) ? [{ label: 'العربية', value: customer.carModel + (customer.carPlate ? ' · ' + customer.carPlate : '') }] : []),
      ...((type==='cars' && customer.carExpiresAt) ? [{ label: 'الضمان لحد', value: new Date(customer.carExpiresAt).toISOString().slice(0,10) }] : []),
      ...((user.settings && user.settings.address) ? [{ label: 'عنوان المحل', value: user.settings.address }] : []),
      ...((user.settings && user.settings.phone) ? [{ label: 'تليفون المحل', value: user.settings.phone }] : []),
      ...(opts.designRevision ? [{ label: 'تحديث الشكل', value: String(opts.designRevision).slice(0, 64) }] : []),
      { label: 'Loly Card', value: 'كارت ولاء رقمي على موبايلك، أختامك بتتحدّث لوحدها.' }
    ],
    sharingProhibited: true
  };
  // Official WalletWallet notification field: the lock-screen banner fires
  // when this value changes. Plain updates OMIT it (the service keeps the
  // current message and no banner fires), so a message send is a single PUT
  // whose only notification-relevant change is this field.
  if (opts.notification) body.notification = String(opts.notification).slice(0, 256);
  /* تحديث صامت قبل إشعار محسوب: نشيل changeMessage عشان تغيير الرصيد
     ما يطلّعش بانر مجاني بره حد إشعارات الباقة؛ البانر الوحيد بيبقى
     من حقل notification اللي اتحسب على الحد. */
  if (opts.quietUpdate) {
    [body.secondaryFields, body.headerFields].forEach(list =>
      (list || []).forEach(f => { delete f.changeMessage; }));
  }
  /* موقع قرب المحل بيتحط في الجسم القياسي كمان مش الغني بس، عشان
     الوقوع من الغني للقياسي (رفض Pro) ما يمسحش الموقع من الكارت بصمت. */
  if (!opts.noLocations) {
    const locations = shopLocations(user);
    if (locations.length) {
      body.locations = locations.map(({ branch, loc }) => {
        const custom = String(branch.nearMsg || user.settings?.nearMsg || '').trim();
        const near = (custom && custom !== 'انت قريب مننا، تعالى اختم كارتك!')
          ? custom : campaignTexts(user, program).nearShop(branch.name);
        return { ...loc, relevantText: near.slice(0, 128) };
      });
    }
  }
  if (rich) {
    // Pro/trial branding: exact shop color, gold-seal strip artwork, Loly logo.
    /* v46: اللون المخصص ميزة Pro عند WalletWallet وبترجع 400 على
       الخطة المجانية؛ noCustomColor بيشيله ويسيب colorPreset الافتراضي
       المقبول، والشريط واللوجو يفضلوا زي ما هما. */
    if (!opts.noCustomColor && /^#[0-9a-fA-F]{6}$/.test(d.c1 || '')) body.color = d.c1;
    const strip = await walletStripDataUrl(user, customer);
    /* ما تبعتش كارت غني من غير شريط بصمت: PUT بيستبدل الجسم كله،
       فغياب stripURL بيمسح الشريط من الكارت بدل ما يحدّثه. */
    if (!strip) throw new Error('صورة شريط الكارت ما اتولدتش على الجهاز ده، فالتحديث وقف قبل ما يبوّظ شكل الكارت. جرّب من متصفح تاني أو قلّل حجم اللوجو.');
    body.stripURL = strip;
    const logo = (d.logo && /^data:image\//.test(d.logo)) ? ((d.logoAutoFit!==false ? await fittedWalletLogoDataUrl(d.logo) : d.logo) || walletLogoDataUrl()) : walletLogoDataUrl();
    if (!logo) throw new Error('لوجو الكارت ما اتولدش على الجهاز ده، فالتحديث وقف قبل ما يمسح اللوجو من الكارت.');
    body.logoURL = logo; body.iconURL = walletLogoDataUrl() || logo;
  }
  return body;
}
function isProRejection(e) {
  /* رفض Pro الحقيقي بس: 403 من الخدمة بيقول إن الميزة/الخطة مقفولة.
     أي خطأ تاني فيه كلمة strip/logo (حجم صورة 400/413 مثلًا) مش رفض
     خطة، وممنوع يفعّل الرجوع الصامت لنسخة من غير شريط ولا يسمّم
     علم loly-wallet-rich على طول. */
  const msg = String((e && (e.serverMsg || e.message)) || '');
  return !!(e && e.status === 403 && /pro|upgrade|plan|trial|feature|branding|pass manager|requires/i.test(msg));
}
function isColorRejection(e) {
  /* v46: WalletWallet بترفض اللون المخصص على الخطة المجانية بـ 400
     "Custom color is a Pro-only feature" (مش 403)، فكانت بتعدي من
     isProRejection والتحديث كله يفشل. ده رفض لون بس: نعيد من غير
     اللون المخصص بدل ما نوقّع الكارت كله. */
  const msg = String((e && (e.serverMsg || e.message)) || '');
  return !!(e && (e.status === 400 || e.status === 403) &&
    /custom colou?r|colou?r[^.]{0,40}pro|pro[^.]{0,40}colou?r/i.test(msg));
}
const COLOR_DROPPED_NOTE = 'ملحوظة: اللون المخصص اتشال لأن خطة WalletWallet الحالية مش بتسمح بيه (ميزة Pro)، فالكارت اتحدّث باللون الافتراضي المقبول في الخطة — ده مش فشل، وكل حاجة تانية (الشريط واللوجو والأختام) اتحدّثت عادي.';
async function walletWrite(path, method, user, customer, opts = {}) {
  const requireRich = !!opts.requireRich;
  const richOff = localStorage.getItem('loly-wallet-rich') === 'off';
  const send = async extra => walletFetch(path, { method,
    body: JSON.stringify(await passPayload(user, customer, { ...opts, ...extra })) });
  /* تحديث الشكل (requireRich) بيجرّب الغني دايمًا حتى لو العلم مقفول،
     وممنوع يرجع لنسخة قياسية من غير شريط ويقول نجح: PUT بيستبدل
     الجسم كله، فالنسخة القياسية بتمسح الشريط واللوجو والموقع.
     الاستثناء الوحيد v46: رفض اللون المخصص (400) بيعيد الغني نفسه
     من غير اللون بس، فالشريط واللوجو يفضلوا والتحديث ينجح. */
  if (requireRich || !richOff) {
    try {
      const res = await send({ rich: true });
      localStorage.removeItem('loly-wallet-rich');
      return { ...(res || {}), rich: true };
    } catch (e) {
      if (isColorRejection(e)) {
        try {
          const res = await send({ rich: true, noCustomColor: true });
          return { ...(res || {}), rich: true, colorDropped: true, warning: COLOR_DROPPED_NOTE };
        } catch (e2) {
          if (!isProRejection(e2)) throw e2;
          localStorage.setItem('loly-wallet-rich', 'off');
          if (requireRich) throw new Error('الخدمة رفضت تحديث الشكل الغني (الشريط واللوجو مميزات Pro/تجربة): ' + (e2.serverMsg || e2.message) + ' — ما بعتش نسخة من غير شريط عشان ما أمسحش شكل الكارت. فعّل Pro أو جدّد التجربة من WalletWallet وبعدين حدّث تاني.');
        }
      } else if (!isProRejection(e)) throw e;
      else {
        localStorage.setItem('loly-wallet-rich', 'off');
        if (requireRich) throw new Error('الخدمة رفضت تحديث الشكل الغني (الشريط واللوجو واللون مميزات Pro/تجربة): ' + (e.serverMsg || e.message) + ' — ما بعتش نسخة من غير شريط عشان ما أمسحش شكل الكارت. فعّل Pro أو جدّد التجربة من WalletWallet وبعدين حدّث تاني.');
      }
    }
  }
  try {
    const res = await send({});
    return { ...(res || {}), rich: false };
  } catch (e) {
    /* الجسم القياسي مفيهوش لون مخصص أصلًا، بس لو الخدمة رفضته بسبب
       اللون (preset قديم مثلًا) نعيد مرة واحدة من غير أي لون مخصص
       وبالـ preset الافتراضي بدل فشل الإصدار/التحديث. */
    if (isColorRejection(e)) {
      const res = await send({ noCustomColor: true });
      return { ...(res || {}), rich: false, colorDropped: true, warning: COLOR_DROPPED_NOTE };
    }
    /* لو الخدمة رفضت الجسم القياسي بسبب الموقع/الخطة، نعيد من غير
       موقع عشان الكارت يتحدّث، بس نرجّع تحذير واضح إن قرب المحل
       اتشال من الكارت ده بدل ما يختفي بصمت. */
    const hasLoc = shopLocations(user).length && !opts.noLocations;
    if (!hasLoc || !(isProRejection(e) || /location|relevant/i.test(String(e.serverMsg || e.message || '')))) throw e;
    const res = await send({ noLocations: true });
    return { ...(res || {}), rich: false, locationsDropped: true,
      warning: 'الكارت اتحدّث، بس خدمة المحفظة رفضت موقع قرب المحل على الخطة الحالية، فإشعار القرب اتشال من كارت ' + customer.name + '. فعّل Pro أو راجع خطة WalletWallet عشان يرجع.' };
  }
}
async function walletPutStored(path, body) {
  /* جسم مخزن من أيام التجربة ممكن يكون فيه لون مخصص؛ لو الخطة
     الحالية رفضته (400) نشيله ونعيد بدل ما الإشعار يفشل. */
  try {
    return await walletFetch(path, { method: 'PUT', body: JSON.stringify(body) });
  } catch (e) {
    if (!isColorRejection(e) || !('color' in body)) throw e;
    const clean = { ...body }; delete clean.color;
    return walletFetch(path, { method: 'PUT', body: JSON.stringify(clean) });
  }
}
async function sendWalletMessage(db, user, customer, text) {
  if (!customer.walletSerial) throw new Error('العميل ده لسه معندوش كارت محفظة صادر. اصدره من «كارت المحفظة» عند العميل الأول.');
  if (!walletKey()) throw new Error('اربط مفتاح WalletWallet الأول من تبويب «ربط المحفظة».');
  /* كل إشعار فعلي بيتحسب على حد الباقة: حملة أو رسالة أو إشعار زيارة.
     بنحجز مكان قبل الإرسال ونرجّعه لو فشل، عشان العدّاد يبقى حقيقي. */
  if (!reserveNotification(user)) { const err = new Error(notificationLimitMsg(user)); err.notificationLimit = true; throw err; }
  try { return await sendWalletMessageInner(db, user, customer, text); }
  catch (e) { releaseNotification(user); save(db); throw e; }
}
async function sendWalletMessageInner(db, user, customer, text) {
  let msg = String(text || '').trim();
  if (!msg) throw new Error('اكتب نص الرسالة الأول.');
  const path = '/api/passes/' + encodeURIComponent(customer.walletSerial);
  // Official WalletWallet rule: for the banner/notification to fire (Apple
  // and Google), send the message in an update that changes NO other field
  // with a changeMessage. Regenerating the whole payload here could also
  // change design/strip/stamps fields in the same PUT and suppress it, so
  // read the stored body and send it back with only `notification` changed.
  let res = null, storedBody = null;
  try {
    const stored = await walletFetch(path + '/body');
    storedBody = stored && stored.body && typeof stored.body === 'object' ? stored.body : null;
  } catch (e) {
    if (/404|401|429/.test(String(e && e.message || ''))) throw e;
    storedBody = null; // جسم الكارت مش مقروء على الخطة: نروح للمسار البديل
  }
  if (storedBody) {
    if (storedBody.notification === msg || customer.lastNotification === msg) {
      msg = msg + ' · ' + new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    /* لو PUT الإشعار فشل (500 مثلًا) الخطأ يطلع على طول من غير كتابات
       زيادة عند الخدمة؛ قبل v43 كان بيقع للمسار البديل ويعيد كتابة
       الكارت والإشعار تاني قبل ما يفشل نهائيًا. */
    res = await walletPutStored(path, { ...storedBody, notification: msg.slice(0, 256) });
  }
  if (!res) {
    /* ما تبعتش payload متولد من جديد + إشعار في PUT واحدة: أي اختلاف
       في الشريط/التصميم مع الإشعار في نفس الطلب ممكن يكتم البانر.
       حدّث الكارت الأول من غير إشعار، وبعدين اقرأ الجسم المخزن وابعت
       تغيير حقل الإشعار لوحده بس. */
    await issueWalletPass(db, user, customer);
    const stored2 = await walletFetch(path + '/body');
    const storedBody2 = stored2 && stored2.body && typeof stored2.body === 'object' ? stored2.body : null;
    if (!storedBody2) throw new Error('الكارت اتحدّث، بس خدمة المحفظة ما رجعتش جسم الكارت عشان نبعت الإشعار لوحده. حاول تاني بعد دقيقة.');
    if (storedBody2.notification === msg || customer.lastNotification === msg) {
      msg = msg + ' · ' + new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    res = await walletPutStored(path, { ...storedBody2, notification: msg.slice(0, 256) });
  }
  if (res && res.unchanged) throw new Error('الخدمة ردت إن مفيش تغيير على الكارت، فالإشعار ماطلعش. غيّر نص الرسالة وحاول تاني.');
  customer.lastNotification = msg; customer.notifV2 = true; customer.notifSeeded = true;
  logEvent(db, user.username, 'notify', 'إشعار محفظة لـ ' + customer.name + ': ' + String(text).trim().slice(0, 80));
  save(db);
  return { msg, notifiedDevices: (res && typeof res.notifiedDevices === 'number') ? res.notifiedDevices : null };
}
async function verifyDesignPass(customer, opts = {}) {
  /* تحقق من عند الخدمة نفسها: الجسم المخزن لازم يكون فيه stripURL
     ومراجعة الشكل اللي بعتّناها. لو قراءة الجسم مقفولة على الخطة
     (403) بنقول غير متحقق بدل ما ندّعي نجاح كامل. */
  try {
    const stored = await walletFetch('/api/passes/' + encodeURIComponent(customer.walletSerial) + '/body');
    const body = stored && stored.body && typeof stored.body === 'object' ? stored.body : null;
    if (!body) return { verified: false, note: 'الخدمة ما رجعتش جسم الكارت للتحقق' };
    if (!body.stripURL) throw new Error('التحقق من الخدمة: جسم الكارت المخزن مفيهوش stripURL، يعني الشريط الجديد ما اتحفظش عند الخدمة.');
    if (opts.designRevision && !(body.backFields || []).some(f => f.label === 'تحديث الشكل' && f.value === String(opts.designRevision).slice(0, 64))) {
      throw new Error('التحقق من الخدمة: مراجعة الشكل الجديدة مش موجودة في جسم الكارت المخزن، فالتحديث ما وصلش للخدمة زي ما اتبعت.');
    }
    return { verified: true, note: '' };
  } catch (e) {
    if (e && e.status === 403) return { verified: false, note: 'قراءة جسم الكارت للتحقق مقفولة على الخطة الحالية (403)' };
    throw e;
  }
}
async function syncWalletPassList(db, user, list, onProgress, opts = {}) {
  let ok = 0, done = 0; const fails = []; const details = [];
  // 5 at a time stays well under WalletWallet's 60 writes/minute.
  for (let i = 0; i < list.length; i += 5) {
    await Promise.all(list.slice(i, i + 5).map(async c => {
      try {
        const r = await issueWalletPass(db, user, c, opts);
        if (r && r.unchanged && (opts.requireRich || opts.designRevision)) {
          /* unchanged:true = الخدمة ما بعتتش push أصلًا، فده مش نجاح
             تحديث شكل مهما كانت الرسالة العامة بتقول. */
          throw new Error('الخدمة ردت unchanged:true يعني الجسم مطابق للمخزن ومفيش push اتبعت للموبايل، فالشكل ما اتحدّثش على الجهاز.');
        }
        const verify = opts.requireRich ? await verifyDesignPass(c, opts) : { verified: false, note: '' };
        ok++;
        details.push({ name: c.name, ok: true, unchanged: !!(r && r.unchanged), rich: !!(r && r.rich), colorDropped: !!(r && r.colorDropped),
          verified: verify.verified, verifyNote: verify.note,
          notifiedDevices: (r && typeof r.notifiedDevices === 'number') ? r.notifiedDevices : null });
      }
      catch (e) { fails.push(c.name + ': ' + e.message); details.push({ name: c.name, ok: false, error: e.message }); }
      done++; if (onProgress) onProgress(done, list.length, ok, fails.length);
    }));
  }
  return { total: list.length, ok, fails, details, colorDropped: details.filter(d => d.ok && d.colorDropped).length };
}
async function syncAllWalletPasses(db, user) {
  return syncWalletPassList(db, user, db.customers.filter(c => c.owner === user.username && c.walletSerial),
    null, { requireRich: true, designRevision: new Date().toLocaleString('ar-EG') });
}
async function issueWalletPass(db, user, customer, opts = {}) {
  if (!walletKey()) throw new Error('لسه مفيش مفتاح مربوط. روح تبويب «ربط المحفظة» والصق مفتاح WalletWallet الأول.');
  if (!keyFormatOk(walletKey())) throw new Error('المفتاح المحفوظ شكله غلط. امسحه من تبويب «ربط المحفظة» والصق الصح.');
  let result;
  if (customer.walletSerial) {
    result = await walletWrite('/api/passes/' + encodeURIComponent(customer.walletSerial), 'PUT', user, customer, opts);
    result = { serialNumber: customer.walletSerial, shareUrl: customer.walletShareUrl, googleSaveUrl: customer.walletGoogleUrl, ...(result || {}) };
  } else {
    result = await walletWrite('/api/passes', 'POST', user, customer, opts);
  }
  if (!result || (!result.shareUrl && !customer.walletSerial)) throw new Error('الخدمة ردت من غير لينك كارت. حاول تاني، ولو اتكررت جرّب مفتاح جديد من اللوحة.');
  if (!customer.walletSerial) { customer.notifSeeded = true; customer.notifV2 = true; }
  customer.walletSerial = result.serialNumber || customer.walletSerial || '';
  customer.walletShareUrl = result.shareUrl;
  customer.walletGoogleUrl = result.googleSaveUrl || customer.walletGoogleUrl || '';
  save(db);
  return result;
}
async function syncWalletPass(db, user, customer, notifyText, opts = {}) {
  if (!customer.walletSerial) return;
  if (!walletKey()) {
    /* عميل عنده كارت صادر والمفتاح مش مربوط على الجهاز ده: الزيارة
       اتسجلت عند المحل، بس لازم صاحب المحل يعرف إن كارت المحفظة
       ما اتحدّثش بدل ما تعدي بصمت. */
    toast('اتسجل عندك، بس كارت محفظة ' + customer.name + ' ما اتحدّثش لأن مفتاح WalletWallet مش مربوط على الجهاز ده. اربطه من تبويب «ربط المحفظة» وبعدين حدّث الكارت.');
    return;
  }
  try {
    if (notifyText) {
      // Visit update: push new balance first (quietly, no free banner),
      // then a notification-only PUT counted against the plan limit.
      const issued = await issueWalletPass(db, user, customer, { quietUpdate: true });
      const r = await sendWalletMessage(db, user, customer, notifyText);
      if (issued && issued.warning) toast(issued.warning);
      else if (r.notifiedDevices === 0) toast('الكارت اتحدّث، بس الخدمة مش شايفة جهاز Apple مسجل. كارت Google ممكن يكون وصله عادي، وGoogle بتسمح بـ 3 إشعارات لكل كارت في 24 ساعة.');
    } else {
      const issued = await issueWalletPass(db, user, customer, opts);
      if (issued && issued.warning) toast(issued.warning);
    }
  } catch (e) {
    /* حد الإشعارات: الكارت اتحدّث فعلًا والإشعار بس اللي وقف، فالرسالة
       بتتقال زي ما هي من غير «تحديث الكارت فشل» المتناقضة. */
    if (e && e.notificationLimit) toast('اتسجل عندك و' + e.message);
    else toast('اتسجل عندك، بس تحديث كارت المحفظة فشل: ' + e.message);
  }
}

/* ---------- chrome ---------- */
function renderChrome(user) {
  $('#topbar').innerHTML = `
    <a class="brand" href="#/">${logoMark('brand-mark')}<span dir="ltr">Loly Card<small>LOYALTY BUSINESS</small></span></a>
    <nav class="main">
      <a href="#/">الرئيسية</a><a href="#/features">المميزات</a><a href="#/pricing">الباقات</a><a href="#/designer">صمّم الكارت</a>
      ${user
        ? `<a href="#/dashboard">لوحة التحكم</a><a class="btn small" href="#/dashboard">${esc(user.shop)}</a>`
        : `<a href="#/login">تسجيل الدخول</a><a class="btn small" href="#/login">دخول البزنس</a>`}
    </nav>`;
  $('#site-footer').innerHTML = `
    <span class="footer-brand">${logoMark('footer-mark')}<span class="footer-name"><strong dir="ltr">Loly Card</strong><small>LOYALTY BUSINESS</small></span></span>
    <span class="footer-slogan">جذب .. احتفظ .. <em>كبّر عملك</em></span>
    <span class="footer-copy">© ${new Date().getFullYear()} Loly Card — كروت ولاء رقمية لأي محل عادي</span>`;
}

/* ---------- home ---------- */
function homeView(user) {
  const demo = { shop: 'محلّك هنا', reward: 'الخامس هدية', stampsNeeded: 5, stamps: 3, design: defaultDesign(), customerName: 'عميلك', code: 'K-DEMO1', qrId: 'hero-qr' };
  const marqueeItems = ['Apple Wallet','Google Wallet','أختام ومكافآت','نقط وخصومات','اشتراكات','كارت سيارات','تنبيه الغايب','قرب المحل','QR الكاونتر','من غير تطبيق'];
  const marqueeGroup = `<div class="v46-marquee-group">${marqueeItems.map(t => `<span class="v46-marquee-item"><i aria-hidden="true">★</i>${t}</span>`).join('')}</div>`;
  return `<section class="hero hero-v14">
    <span class="v46-beam" aria-hidden="true"></span>
    <div class="hero-copy">
      <span class="v46-hero-badge">${logoMark('v46-badge-mark')}<span>كروت ولاء رقمية لأي محل عادي</span></span>
      <h1>عميلك يرجعلك تاني… بكارت <span class="hl">على موبايله</span> مش في جيبه.</h1>
      <p class="lead">كارت بـ QR يتضاف على Apple Wallet أو Google Wallet في ثانية، ختم مع كل زيارة، ومكافأة لما يكمّل. وتنبيه لما العميل يغيب، ورسالة جاهزة لما المحل يبقى فاضي.</p>
      <div class="hero-cta">
        <a class="btn hero-btn" href="${user ? '#/dashboard' : '#/login'}"><span class="hero-btn-chev">›</span> افتح لوحة التحكم</a>
        <a class="btn ghost hero-btn2" href="#/designer">جرّب تصميم الكارت</a>
      </div>
      <div class="v46-hero-stats" aria-label="أرقام Loly Card">
        <div class="v46-stat"><strong>5</strong><span>أنواع كروت</span></div>
        <div class="v46-stat"><strong>10</strong><span>كروت تجربة</span></div>
        <div class="v46-stat"><strong>2</strong><span dir="ltr">Apple + Google</span></div>
      </div>
    </div>
    <div class="hero-phone" role="img" aria-label="موبايل عليه كارت Loly Card مضاف للمحفظة — Added to Wallet">
      <span class="pm-halo" aria-hidden="true"></span>
      <div class="phone-mock" aria-hidden="true">
        <span class="pm-side pm-side-a"></span><span class="pm-side pm-side-b"></span><span class="pm-side pm-side-c"></span>
        <div class="pm-screen">
          <div class="pm-status"><span dir="ltr">9:41</span><span class="pm-island"></span>
            <svg class="pm-sig" viewBox="0 0 66 14" fill="currentColor"><rect x="0" y="9" width="3" height="5" rx="1"/><rect x="5" y="7" width="3" height="7" rx="1"/><rect x="10" y="5" width="3" height="9" rx="1"/><rect x="15" y="3" width="3" height="11" rx="1"/><path d="M26 10.6a7.5 7.5 0 0 1 10 0l-2 2.2a4.6 4.6 0 0 0-6 0zM28.8 7.4a11 11 0 0 1 4.4 0l-2.2 2.4a7.6 7.6 0 0 0 0 0z" transform="translate(0,-1)"/><rect x="45" y="3" width="17" height="9" rx="3" fill="none" stroke="currentColor" opacity=".45"/><rect x="47" y="5" width="12" height="5" rx="1.6"/><path d="M64.5 6v3a2.2 2.2 0 0 0 0-3z" opacity=".45"/></svg>
          </div>
          <div class="pm-card">
            <span class="pm-card-shine"></span>
            ${logoMark('pm-logo')}
            <strong dir="ltr">Loly Card</strong>
            <small>LOYALTY BUSINESS</small>
            <div class="pm-stamps"><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i></div>
            <span class="pm-stamps-label" dir="ltr">SCAN TO STAMP · 3/5</span>
          </div>
          <div class="pm-added">
            <span class="pm-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5 9.5 17.5 19.5 6.5"/></svg></span>
            <strong dir="ltr">Added to Wallet</strong>
            <small>الكارت بقى على موبايل عميلك</small>
          </div>
          <span class="pm-homebar"></span>
        </div>
      </div>
      <div class="pm-chip" aria-hidden="true"><span class="pm-chip-star">★</span><span><strong>ختم جديد</strong><small>عميلك قرب من المكافأة</small></span></div>
    </div>
  </section>

  <div class="v46-marquee" aria-label="مميزات Loly Card">
    <div class="v46-marquee-track">${marqueeGroup}<div class="v46-marquee-group" aria-hidden="true">${marqueeItems.map(t => `<span class="v46-marquee-item"><i aria-hidden="true">★</i>${t}</span>`).join('')}</div></div>
  </div>

  <section class="feature-strip reveal" aria-label="مميزات أقوى لعملك">
    <h2><span></span>مميزات أقوى لعملك<span></span></h2>
    <div class="feature-strip-grid">
      <div class="fs-item"><span class="fs-ic">${icon('wallet')}</span><strong dir="ltr">Google Wallet &amp;<br>Apple Wallet</strong></div>
      <div class="fs-item"><span class="fs-ic">${icon('card')}</span><strong>من غير تطبيق للعميل</strong></div>
      <div class="fs-item"><span class="fs-ic">${icon('chart')}</span><strong>أختام ومكافآت</strong></div>
      <div class="fs-item"><span class="fs-ic">${icon('gift')}</span><strong>تصميم على ذوقك</strong></div>
    </div>
  </section>

  <section id="features" class="reveal">
    <div class="sec-head"><span class="eyebrow">ليه Loly Card؟</span><h2>كل اللي محتاجه عشان عميلك يرجع</h2>
    <p>من أول QR لحد المكافأة، في مكان واحد وبشكل يليق بمحلك.</p></div>
    <div class="bento">
      <article class="wide"><div class="icon">${icon('qr')}</div><h3>QR في ثانية، من غير تطبيق</h3>
        <p>العميل يمسح الكود، الكارت يتضاف على Apple Wallet أو Google Wallet على طول. لا تنزيل، لا تسجيل، لا كارت ورق يضيع.</p></article>
      <article><div class="icon tint-cherry">${icon('star')}</div><h3>أختام ومكافأة</h3><p>ختم بضغطة واحدة من لوحتك، والكارت على موبايل العميل يتحدّث لوحده. لما يكمّل، المكافأة تجهز والدورة تتصفّر.</p></article>
      <article><div class="icon tint-amber">${icon('sliders')}</div><h3>تصميم الكارت على ذوقك</h3><p>لون، نقشة، شكل الختم، اسم المحل والمكافأة — بمعاينة حية وانت بتظبط، زي ما العميل هيشوفه بالظبط.</p></article>
      <article><div class="icon tint-green">${icon('clock')}</div><h3>الغايب يرجع</h3><p>تنبيه بالعميل اللي غاب شهر أو أكتر، ورسالة جاهزة ترجّعه قبل ما ينساك.</p></article>
      <article><div class="icon tint-cherry">${icon('message')}</div><h3>المحل فاضي؟ املاه</h3><p>رسائل جاهزة للأوقات الفاضية والمكافآت الجاهزة، تنسخها وتبعتها واتساب في ثواني.</p></article>
      <article><div class="icon tint-ink">${icon('chart')}</div><h3>لوحة تحكم واضحة</h3><p>عملاؤك، أختامهم، مكافآتهم الجاهزة والغايبين — كل ده قدامك من أول نظرة.</p></article>
    </div>
  </section>

  <section class="reveal">
    <div class="sec-head"><span class="eyebrow">ازاي بيشتغل؟</span><h2>تلات خطوات وخلاص</h2></div>
    <div class="steps">
      <article><h3>صمّم كارت محلك</h3><p>اختار اللون والمكافأة وعدد الأختام، وشوف الكارت بيتشكل قدامك لحظة بلحظة.</p></article>
      <article><h3>اصدر كارت للعميل</h3><p>اسم العميل وبس، ويطلع له كارت بـ QR يضيفه على محفظة موبايله.</p></article>
      <article><h3>اختم وكافئ</h3><p>كل زيارة ختم، ولما يكمّل يستلم مكافأته وتبدأ دورة جديدة.</p></article>
    </div>
  </section>

  <section class="reveal">
    <div class="sec-head"><span class="eyebrow">التنبيهات</span><h2>مش كارت وخلاص… سبب يرجّع عميلك</h2>
    <p>إشعار مع الختم، تنبيه بالمكافأة الجاهزة، رسالة للغايب، والكارت يظهر على شاشة القفل لما العميل يقرب من محلك.</p></div>
    <div class="bento">
      <article><div class="icon tint-amber">${icon('star')}</div><h3>ختم يوصل فورًا</h3><p>كل ختم يحدّث كارت المحفظة ويوصل العميل إشعار بعدد أختامه.</p></article>
      <article><div class="icon tint-cherry">${icon('gift')}</div><h3>مكافأة جاهزة</h3><p>لما يكمّل، يعرف إن مكافأته مستنياه عندك ويرجع يستلمها.</p></article>
      <article><div class="icon tint-green">${icon('pin')}</div><h3>قرب المحل</h3><p>الكارت يظهر على شاشة القفل لما العميل يقرب من موقع محلك.</p></article>
    </div>
  </section>

  <section class="reveal">
    <div class="sec-head"><span class="eyebrow">ابدأ ببساطة</span><h2>جرّب بنفسك قبل ما تعتمد</h2>
    <p>حساب محلك بيطلع من إدارة Loly Card بس، وبيوصلك يوزر وباسورد جاهزين. صمّم الكارت، واصدر أول كارت لعميلك.</p></div>
    <div class="steps">
      <article><h3>حساب من الإدارة</h3><p>مفيش تسجيل عام: حسابك بيطلع من لوحة مالك Loly Card وبيوصلك جاهز.</p></article>
      <article><h3>كارت على المحفظة</h3><p>QR واحد يضيف الكارت على Apple Wallet أو Google Wallet.</p></article>
      <article><h3>تنبيهات وتقارير</h3><p>تابع الغايبين والمكافآت الجاهزة وابعت إشعار في الوقت الصح.</p></article>
    </div>
  </section>

  <section id="pricing" class="reveal">
    <div class="sec-head"><span class="eyebrow">الباقات والأسعار</span><h2>باقة على قد محلك، بالجنيه المصري</h2>
    <p>اشتراك شهري بسيط من غير تعقيد. اختار الباقة وكلّمنا واتساب، وحساب محلك بيطلع جاهز من الإدارة.</p></div>
    <div class="plans">${PLANS.map(plan => {
      const link = waLink(siteConfig().whatsapp, planWaText(plan));
      return `<article class="plan plan-${plan.tier} ${plan.popular ? 'popular' : ''}">
        ${plan.popular ? '<span class="plan-badge">★ الأكثر اختيارًا</span>' : ''}
        <div class="plan-visual" aria-hidden="true">
          <div class="pv-top">${logoMark('pv-mark')}<div class="pv-brand"><strong>Loly Card</strong><small>LOYALTY BUSINESS</small></div><span class="pv-tier">${plan.en}</span></div>
          <div class="pv-mid"><span class="plan-chip"><i></i></span><svg class="pv-wave" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 8.5a5 5 0 0 1 0 7"/><path d="M9.5 6a9 9 0 0 1 0 12"/><path d="M13 3.5a13 13 0 0 1 0 17"/></svg></div>
          <div class="pv-bottom"><span class="pv-stamps"><i class="on">★</i><i class="on">★</i><i class="on">★</i><i>★</i><i>★</i></span><span class="pv-num">•••• ${plan.en}</span></div>
        </div>
        <div class="plan-body">
        <h3>الباقة ${plan.name}</h3><p class="plan-tag">${plan.tag}</p>
        ${plan.id === 'trial'
          ? `<p class="plan-price"><strong>١٠</strong><span class="plan-cur">كروت</span><span class="plan-per">للتجربة</span></p>`
          : `<p class="plan-price"><strong>${siteConfig().prices[plan.id]}</strong><span class="plan-cur">جنيه</span><span class="plan-per">/ شهريًا</span></p>`}
        <ul>${plan.features.map(f => `<li><span class="plan-check">${icon('check')}</span>${f}</li>`).join('')}</ul>
        ${link
          ? `<a class="btn ${plan.popular ? 'v46-shimmer' : 'ghost'} full wa-btn" href="${link}" target="_blank" rel="noopener">${icon('message')} ${plan.id === 'trial' ? 'ابدأ التجربة واتساب' : 'اشترك واتساب'}</a>`
          : `<button class="btn ${plan.popular ? '' : 'ghost'} full wa-btn" type="button" data-plan-wa="${plan.id}">${icon('message')} ${plan.id === 'trial' ? 'ابدأ التجربة واتساب' : 'اشترك واتساب'}</button>`}
        </div>
      </article>`; }).join('')}</div>
    <p class="field-hint center" style="margin-top:18px">الدفع والاشتراك بيتموا بالتواصل المباشر واتساب، وحسابك بيوصلك يوزر وباسورد جاهزين. مفيش تسجيل عام على الموقع.</p>
  </section>

  <section class="reveal">
    <div class="sec-head"><span class="eyebrow">أسئلة شائعة</span><h2>قبل ما تبدأ</h2></div>
    <details class="faq"><summary>العميل محتاج ينزّل تطبيق؟</summary><p>لا. الكارت بيتضاف على Apple Wallet في الآيفون أو Google Wallet في الأندرويد من لينك أو QR، والمحفظة موجودة أصلًا على الموبايل.</p></details>
    <details class="faq"><summary>الكارت بيطلع ازاي فعليًا؟</summary><p>من لوحة التحكم بعد ربط مفتاح خدمة الكروت WalletWallet. زرار «كارت المحفظة» عند كل عميل بيولّد لينك وQR العميل يمسحه فيتضاف الكارت على موبايله، والأختام بتتحدّث عليه بعد كده.</p></details>
    <details class="faq"><summary>ينفع لأي محل؟</summary><p>أيوه، Loly Card معمول لأي محل عادي: كافيه، مطعم، سوبر ماركت، ملابس، حلويات أو خدمات. انت بتحدد المكافأة وعدد الأختام وشكل الكارت.</p></details>
  </section>

  <section class="cta reveal">${logoMark()}<h2>جاهز عميلك يرجعلك؟</h2>
    <p>ادخل بالحساب اللي وصلك من إدارة Loly Card، صمّم الكارت، واصدر أول كارت لعميلك.</p>
    <div class="row wrap" style="justify-content:center">
      <a class="btn lime" href="${user ? '#/dashboard' : '#/login'}">${user ? 'افتح لوحة التحكم' : 'تسجيل دخول البزنس'}</a>
      ${waLink(siteConfig().whatsapp, 'أهلًا، عايز أشترك في Loly Card لمحلي. ممكن التفاصيل؟')
        ? `<a class="btn ghost" href="${waLink(siteConfig().whatsapp, 'أهلًا، عايز أشترك في Loly Card لمحلي. ممكن التفاصيل؟')}" target="_blank" rel="noopener">${icon('message')} كلّمنا واتساب</a>`
        : `<button class="btn ghost" type="button" data-plan-wa="growth">${icon('message')} كلّمنا واتساب</button>`}
    </div>
  </section>`;
}
function bindHome() {
  $$('[data-plan-wa]').forEach(b => b.onclick = () =>
    toast('رقم واتساب الاشتراك لسه بيتظبط من إدارة Loly Card. جرّب كمان شوية.'));
  paintQR('hero-qr', 'K-DEMO1'); paintQR('hero-qr-back', 'K-DEMO1');
  const scene = $('#scene3d'), card3d = $('#card3d');
  if (scene && card3d) {
    let flipped = false, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const paintTilt = () => {
      cx += (tx - cx) * .12; cy += (ty - cy) * .12;
      card3d.style.setProperty('--ry', ((flipped ? 180 : -15) + (flipped ? -cx : cx) * 17) + 'deg');
      card3d.style.setProperty('--rx', (5 - cy * 12) + 'deg');
      card3d.style.setProperty('--mx', cx.toFixed(3));
      if (Math.abs(tx - cx) > .002 || Math.abs(ty - cy) > .002) raf = requestAnimationFrame(paintTilt);
      else raf = 0;
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(paintTilt); };
    scene.addEventListener('pointermove', e => {
      const r = scene.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2));
      queue();
    });
    scene.addEventListener('pointerleave', () => { tx = 0; ty = 0; queue(); });
    const flip = $('#flip-card');
    if (flip) flip.onclick = () => { flipped = !flipped; card3d.classList.toggle('flipped', flipped); queue(); };
  }
  $$('[data-hero-preset]').forEach(b => b.onclick = () => {
    $$('[data-hero-preset]').forEach(x => x.classList.remove('on')); b.classList.add('on');
    const p = PRESETS[Number(b.dataset.heroPreset)];
    $('#hero-card').innerHTML = cardHTML({ shop: 'محلّك هنا', reward: 'الخامس هدية', stampsNeeded: 5, stamps: 3, design: { ...defaultDesign(), c1: p.c1, c2: p.c2, preset: p.preset }, customerName: 'عميلك', code: 'K-DEMO1', qrId: 'hero-qr' });
    const back = $('#hero-card-back'); if (back) { back.style.setProperty('--c1', p.c1); back.style.setProperty('--c2', p.c2); }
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
function authTop() {
  return `<div class="auth-top"><a class="brand" href="#/">${logoMark('brand-mark')}<span dir="ltr">Loly Card<small>LOYALTY BUSINESS</small></span></a><a class="auth-home" href="#/">← ارجع للموقع</a></div>`;
}
function loginView() {
  return `${authTop()}<section class="auth-wrap auth-standalone">
    ${authSide(defaultDesign(), 'محلّك هنا', 'الخامس هدية', 5)}
    <div class="auth-form">
      <span class="eyebrow" dir="ltr">Loly Card Business</span><h2 style="margin-top:14px">تسجيل دخول البزنس</h2><p class="sub">ادخل بحساب محلك الخاص على Loly Card وكمل من مكان ما وقفت. كل محل له حسابه وبياناته لوحده.</p>
      <form id="login-form">
        <label>اسم المستخدم<input name="username" required autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" dir="ltr" style="text-align:left" placeholder="مثال: elnour-shop"></label>
        <label>كلمة المرور<span class="pass-wrap"><input name="password" type="password" required autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" dir="ltr" style="text-align:left" placeholder="••••••••"><button type="button" data-show-pass>إظهار</button></span></label>
        <div class="row between" style="margin-top:16px">
          <label class="check-row"><input type="checkbox" name="remember" checked> افتكرني على الجهاز ده</label>
          <span class="field-hint">نسيت كلمة المرور؟ كلّم إدارة Loly Card.</span>
        </div>
        <p class="error" id="login-error" hidden></p>
        <button class="btn full" type="submit" id="login-submit" style="margin-top:22px">دخول لوحة التحكم ←</button>
        <p class="field-hint center">${icon('lock')} حسابك خاص بمحلك، وعملاؤك وكروتك مش بيظهروا لأي محل تاني.</p>
      </form>
      <div class="demo-box"><strong>أول مرة تدخل من الجهاز ده؟</strong> اليوزر والباسورد لوحدهم مش كفاية: لازم تفعّل الحساب على المتصفح ده الأول. الصق لينك التفعيل اللي جالك من إدارة Loly Card هنا وهنفعّله وندخّلك على طول (ولو حسابك متفعل أصلًا وجالك لينك تحديث باقة، الصقه هنا برضو):
        <form id="activate-paste-form" style="margin-top:10px">
          <input name="link" required dir="ltr" style="text-align:left" placeholder="الصق لينك التفعيل أو تحديث الباقة هنا">
          <p class="error" id="activate-paste-error" hidden></p>
          <button class="btn full" type="submit" style="margin-top:10px">فعّل / حدّث حسابي وادخل ←</button>
        </form></div>
    </div>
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
      <h3>${icon('sliders')} صمّم شكل الكارت</h3>
      <p class="sub">كل تعديل بيظهر على المعاينة فورًا، زي ما عميلك هيشوف الكارت على موبايله بالظبط.</p>
      <div class="grid2">
        <label>اسم المحل<input id="${prefix}-shop" value="${esc(state.shop)}" placeholder="اسم محلك"></label>
        <label>نوع المحل<select id="${prefix}-type">${SHOP_TYPES.map(t => `<option ${t === d.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      </div>
      <label>قالب الكارت</label>
      <div class="template-grid" id="${prefix}-templates">${CARD_TEMPLATES.map(t => `<button type="button" class="template-choice template-${t.id} ${(d.template || 'classic') === t.id ? 'on' : ''}" data-template="${t.id}"><strong>${t.name}</strong><small>${t.hint}</small>${isPhoneTemplate(t.id) ? `<span class="template-batteries">${templateStamp(t.id,true)}${templateStamp(t.id,true)}${templateStamp(t.id,false)}</span>` : '<span class="template-seals">★ ★ ☆</span>'}</button>`).join('')}</div>
      <div class="grid2">
        <label>نوع الكارت<select id="${prefix}-cardtype">${Object.entries(CARD_TYPES).map(([v,l])=>`<option value="${v}" ${(state.cardType||'stamps')===v?'selected':''}>${l}</option>`).join('')}</select></label>
        <label data-tf="stamps points">المكافأة<input id="${prefix}-reward" value="${esc(state.reward)}" placeholder="مثال: الخامس هدية"></label>
      </div>
      <div class="grid2" id="${prefix}-type-fields">
        <label data-tf="stamps">عدد الأختام
          <span class="range-row"><input id="${prefix}-stamps" type="range" min="2" max="12" value="${state.stampsNeeded}"><output id="${prefix}-stamps-out">${state.stampsNeeded}</output></span>
        </label>
        <label data-tf="stamps">أختام كل زيارة (إضافة من كام)<input id="${prefix}-stamps-per" type="number" min="1" max="12" value="${state.stampsPerVisit||1}"></label>
        <label data-tf="points">نقاط كل زيارة<input id="${prefix}-points-per" type="number" min="1" max="1000" value="${state.pointsPerVisit||10}"></label>
        <label data-tf="points">النقاط المطلوبة للمكافأة<input id="${prefix}-points-needed" type="number" min="10" max="100000" step="10" value="${state.pointsNeeded||100}"></label>
        <label data-tf="discount">نسبة الخصم %<input id="${prefix}-discount" type="number" min="1" max="90" value="${state.discountPercent||10}"></label>
        <label data-tf="discount">الخصم على إيه؟<input id="${prefix}-discount-applies" maxlength="64" value="${esc(state.discountApplies||'على كل الطلبات')}" placeholder="مثال: على كل الطلبات"></label>
        <label data-tf="discount">مدة كارت الخصم بالأيام (0 = من غير انتهاء)<input id="${prefix}-discount-days" type="number" min="0" max="3650" value="${state.discountExpiryDays||0}"></label>
        <label data-tf="discount">الخصم يتطبق كام مرة لكل عميل؟ (0 = من غير حد)<input id="${prefix}-discount-max-uses" type="number" min="0" max="10000" value="${state.discountMaxUses||0}"></label>
        <label data-tf="points">عنوان بوكس النقاط على الكارت<input id="${prefix}-points-label" maxlength="24" value="${esc(d.pointsLabel||'POINTS BALANCE')}"></label>
        <label data-tf="discount">شارة كوبون الخصم على الكارت<input id="${prefix}-discount-badge" maxlength="24" value="${esc(d.discountBadge||'MEMBER')}"></label>
        <label data-tf="subscription">عنوان بوكس الاشتراك على الكارت<input id="${prefix}-sub-label" maxlength="24" value="${esc(d.subLabel||'VISITS LEFT')}"></label>
        <label data-tf="subscription">عدد زيارات الاشتراك<input id="${prefix}-sub-visits" type="number" min="1" max="365" value="${state.subVisits||10}"></label>
        <label data-tf="subscription">مدة الاشتراك بالأيام<input id="${prefix}-sub-days" type="number" min="1" max="3650" value="${state.subDays||30}"></label>
        <label data-tf="cars">عنوان بوكس الصيانة على الكارت<input id="${prefix}-car-label" maxlength="24" value="${esc(d.carLabel||'SERVICE LEFT')}"></label>
        <label data-tf="cars">عدد مرات الصيانة المشمولة<input id="${prefix}-car-services" type="number" min="1" max="365" value="${state.carServices||6}"></label>
        <label data-tf="cars">مدة الضمان/الصلاحية بالأيام<input id="${prefix}-car-warranty" type="number" min="1" max="3650" value="${state.carWarrantyDays||365}"></label>
        <label data-tf="cars">مكافأة إضافية على الكارت (اختياري، سيبها فاضية لو مفيش)<input id="${prefix}-car-reward" maxlength="64" value="${esc(state.carReward||'')}" placeholder="مثال: غسيل هدية مع كل صيانة"></label>
        <label data-tf="cars">تذكير قبل انتهاء الضمان بكام يوم؟ (0 = من غير تذكير)<input id="${prefix}-car-remind" type="number" min="0" max="365" value="${state.carRemindDays ?? 30}"></label>
      </div>
      <label>ألوان جاهزة</label>
      <div class="preset-grid" id="${prefix}-presets">${PRESETS.map((p, i) => `<button type="button" class="preset ${d.c1 === p.c1 && d.c2 === p.c2 ? 'on' : ''}" data-preset="${i}" title="${p.name}" aria-label="${p.name}" style="background:linear-gradient(135deg,${p.c1},${p.c2})"></button>`).join('')}</div>
      <div class="grid2">
        <label>لون أساسي<input id="${prefix}-c1" type="color" value="${esc(d.c1)}"></label>
        <label>لون تاني للتدرج<input id="${prefix}-c2" type="color" value="${esc(d.c2)}"></label>
      </div>
      <div data-tf="stamps"><label>شكل الختم</label>
      <div class="choice-row" id="${prefix}-icons">${STAMP_ICONS.map(ic => `<button type="button" class="choice ${d.icon === ic ? 'on' : ''}" data-icon="${ic}">${ic}</button>`).join('')}</div>
      </div><label>خلفية الكارت</label>
      <div class="bg-grid" id="${prefix}-bgs">${BACKGROUNDS.map(([v, label]) => `<button type="button" class="bg-choice bg-${v} ${d.bg === v ? 'on' : ''}" data-bg="${v}" style="--c1:${esc(d.c1)};--c2:${esc(d.c2)}"><span>${label}</span></button>`).join('')}</div>
      <label>نقشة إضافية</label>
      <div class="choice-row" id="${prefix}-patterns">${PATTERNS.map(([v, label]) => `<button type="button" class="choice ${d.pattern === v ? 'on' : ''}" data-pattern="${v}">${label}</button>`).join('')}</div>
      <label>لوجو المحل داخل الكارت</label>
      <div class="logo-tools">
        <div class="logo-preview" id="${prefix}-logo-preview">${d.logo ? `<img src="${esc(d.logo)}" alt="لوجو">` : esc(d.logoEmoji || '★')}</div>
        <div>
          <label class="btn small ghost logo-upload">${icon('camera')} ارفع لوجو<input id="${prefix}-logo-file" type="file" accept="image/*" hidden></label>
          ${d.logo ? `<button type="button" class="btn small ghost" id="${prefix}-logo-remove">شيل اللوجو</button>` : ''}
          <div class="choice-row" id="${prefix}-logo-emojis">${['★','♥','☕','🍔','🛍️','✂️','💎','🌿'].map(e=>`<button type="button" class="choice ${!d.logo && d.logoEmoji===e?'on':''}" data-logo-emoji="${e}">${e}</button>`).join('')}</div>
          <p class="field-hint">ارفع صورة لوجو محلك وهتظهر جوه الكارت، أو اختار رمز جاهز.</p>
          <div data-tf="stamps"><label class="check-row" style="margin-top:10px"><input type="checkbox" id="${prefix}-stamp-logo" ${d.stampLogo ? 'checked' : ''}> الختم يبقى لوجو المحل نفسه</label>
          <label class="check-row" style="margin-top:8px"><input type="checkbox" id="${prefix}-logo-autofit" ${d.logoAutoFit !== false ? 'checked' : ''}> ظبط تلقائي لمكان اللوجو في الختم</label>
          <p class="field-hint">بيقص الحواف الفاضية حول اللوجو ويوسّطه ويحجمه جوه الختم تلقائيًا من غير قص ولا تشويه، مهما كان مقاسه مربع أو عريض أو طويل.</p>
          <p class="field-hint" id="${prefix}-stamp-logo-hint">${d.logo ? 'الأختام الممتلئة هتظهر لوجو محلك، والفارغة نسخة باهتة منه.' : 'ارفع لوجو المحل الأول عشان الختم يبقى اللوجو، ولحد وقتها هيظهر شكل الختم العادي.'}</p>
          </div>
        </div>
      </div>
      <div class="grid2">
        <label>صف المعلومات تحت بيانات الكارت<select id="${prefix}-wallet-info">
          <option value="tagline" ${(d.walletInfo||'tagline')==='tagline'?'selected':''}>جملة المحل</option>
          <option value="custom" ${d.walletInfo==='custom'?'selected':''}>عرض حالي / نص من عندك</option>
          <option value="contact" ${d.walletInfo==='contact'?'selected':''}>رقم التواصل</option>
          <option value="address" ${d.walletInfo==='address'?'selected':''}>عنوان المحل</option>
          <option value="none" ${d.walletInfo==='none'?'selected':''}>من غير صف إضافي</option>
        </select></label>
        <label>نص العرض الحالي<input id="${prefix}-wallet-info-text" value="${esc(d.walletInfoText || '')}" maxlength="64" placeholder="مثال: خصم 10% لحاملي الكارت"></label>
      </div>
      <p class="field-hint">الصف ده شغال افتراضيًا وبيظهر ضمن بيانات الكارت في المحفظة (جملة المحل، وبيتضاف لها رقم التواصل والعنوان من إعدادات البزنس لو موجودين). بصراحة: Apple مثبتة ارتفاع الكارت ومكان الـ QR تحت، فجزء من المساحة الفاضية فوق الـ QR هيفضل موجود مهما عملنا — ده أقصى ملء متاح فعليًا.</p>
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
        <p class="preview-note">ده شكل الكارت على موبايل العميل. الأختام والـ QR بيتحدّثوا مع كل زيارة.</p>
      </div>
    </div>
  </div>`;
}
function bindDesigner(state, prefix, onChange) {
  const paint = () => {
    const needed = state.stampsNeeded;
    const previewDesign = { ...state.design };
    if ((previewDesign.walletInfo === 'contact' || previewDesign.walletInfo === 'address') && state.settings) {
      previewDesign.walletInfoText = previewDesign.walletInfo === 'contact' ? (state.settings.phone || '') : (state.settings.address || '');
      if (!previewDesign.walletInfoText) previewDesign.walletInfo = 'tagline';
    }
    const typeReward = state.cardType==='discount' ? 'خصم '+(state.discountPercent||10)+'%' : state.cardType==='points' ? (state.pointsNeeded||100)+' نقطة = '+state.reward : state.cardType==='subscription' ? 'اشتراك '+(state.subVisits||10)+' زيارة' : state.cardType==='cars' ? (String(state.carReward||'').trim() || ('صيانة '+(state.carServices||6)+' مرة · ضمان '+(state.carWarrantyDays||365)+' يوم')) : state.reward;
    const demoProgram = { cardType: state.cardType, stampsNeeded: needed, stampsPerVisit: state.stampsPerVisit, pointsNeeded: state.pointsNeeded,
      discountPercent: state.discountPercent, discountApplies: state.discountApplies, discountExpiryDays: state.discountExpiryDays, discountMaxUses: state.discountMaxUses||0,
      subVisits: state.subVisits, subDays: state.subDays, carServices: state.carServices||6, carWarrantyDays: state.carWarrantyDays||365, carRemindDays: state.carRemindDays ?? 30, carReward: state.carReward || '', reward: state.reward, design: previewDesign };
    const demoGoal = programGoal(demoProgram);
    const demoCustomer = { name: 'عميلك', code: 'K-DEMO1', stamps: Math.max(1, needed - 2),
      points: Math.floor(demoGoal * 0.6), visitsUsed: Math.floor(demoGoal * 0.4),
      subExpiresAt: Date.now() + Math.max(1, Number(state.subDays)||30)*86400000,
      servicesUsed: Math.floor(demoGoal * 0.4), carModel: 'هيونداي توسان 2024', carPlate: 'أ ب ج 1234',
      carExpiresAt: Date.now() + Math.max(1, Number(state.carWarrantyDays)||365)*86400000,
      discountExpiresAt: Number(state.discountExpiryDays) ? Date.now() + Number(state.discountExpiryDays)*86400000 : 0 };
    $('#' + prefix + '-preview').innerHTML = cardHTML({
      ...customerCardArgs({ shop: state.shop }, demoCustomer, demoProgram),
      reward: typeReward, qrId: prefix + '-qr'
    });
    paintQR(prefix + '-qr', 'K-DEMO1');
    if (onChange) onChange(state);
  };
  $$('#' + prefix + '-templates .template-choice').forEach(b => b.onclick = () => {
    $$('#' + prefix + '-templates .template-choice').forEach(x => x.classList.remove('on')); b.classList.add('on');
    state.design.template = b.dataset.template;
    if (TEMPLATE_DESIGNS[state.design.template]) {
      Object.assign(state.design, TEMPLATE_DESIGNS[state.design.template]);
      const typeEl = $('#' + prefix + '-type'); if (typeEl) typeEl.value = state.design.type;
      const tagEl = $('#' + prefix + '-tagline'); if (tagEl) tagEl.value = state.design.tagline;
      const finEl = $('#' + prefix + '-finish'); if (finEl) finEl.value = state.design.finish;
      $('#' + prefix + '-c1').value = state.design.c1; $('#' + prefix + '-c2').value = state.design.c2;
      $$('#' + prefix + '-presets .preset').forEach(x => x.classList.remove('on'));
      $$('#' + prefix + '-icons .choice').forEach(x => x.classList.toggle('on', x.dataset.icon === state.design.icon));
      $$('#' + prefix + '-bgs .bg-choice').forEach(x => x.classList.toggle('on', x.dataset.bg === state.design.bg));
      $$('#' + prefix + '-patterns .choice').forEach(x => x.classList.toggle('on', x.dataset.pattern === state.design.pattern));
    }
    paint();
  });
  $('#' + prefix + '-shop').addEventListener('input', e => { state.shop = e.target.value; paint(); });
  $('#' + prefix + '-reward').addEventListener('input', e => { state.reward = e.target.value; paint(); });
  $('#' + prefix + '-type').addEventListener('change', e => { state.design.type = e.target.value; paint(); });
  $('#' + prefix + '-stamps').addEventListener('input', e => {
    state.stampsNeeded = Number(e.target.value);
    $('#' + prefix + '-stamps-out').textContent = e.target.value; paint();
  });
  const showTypeFields = () => { const t = state.cardType || 'stamps';
    $$('#' + prefix + ' [data-tf], .designer [data-tf]').forEach(el => el.style.display = el.dataset.tf.split(' ').includes(t) ? '' : 'none'); };
  const ctEl = $('#' + prefix + '-cardtype');
  if (ctEl) ctEl.addEventListener('change', e => { state.cardType = e.target.value; showTypeFields(); paint(); });
  [['stamps-per','stampsPerVisit'],['points-per','pointsPerVisit'],['points-needed','pointsNeeded'],['discount','discountPercent'],['sub-visits','subVisits'],['sub-days','subDays'],['car-services','carServices'],['car-warranty','carWarrantyDays'],['car-remind','carRemindDays'],['discount-days','discountExpiryDays'],['discount-max-uses','discountMaxUses']]
    .forEach(([id,key]) => { const el = $('#' + prefix + '-' + id);
      if (el) el.addEventListener('input', e => { state[key] = Math.max((key==='discountExpiryDays'||key==='discountMaxUses'||key==='carRemindDays')?0:1, Number(e.target.value)||0); paint(); }); });
  [['points-label','pointsLabel'],['discount-badge','discountBadge'],['sub-label','subLabel'],['car-label','carLabel']]
    .forEach(([id,key]) => { const el = $('#' + prefix + '-' + id);
      if (el) el.addEventListener('input', e => { state.design[key] = e.target.value; paint(); }); });
  const crEl = $('#' + prefix + '-car-reward');
  if (crEl) crEl.addEventListener('input', e => { state.carReward = e.target.value; paint(); });
  const daEl = $('#' + prefix + '-discount-applies');
  if (daEl) daEl.addEventListener('input', e => { state.discountApplies = e.target.value; paint(); });
  showTypeFields();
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
  $$('#' + prefix + '-bgs .bg-choice').forEach(b => b.onclick = () => {
    $$('#' + prefix + '-bgs .bg-choice').forEach(x => x.classList.remove('on')); b.classList.add('on');
    state.design.bg = b.dataset.bg; paint();
  });
  const tag=$('#'+prefix+'-tagline'); if(tag) tag.addEventListener('input',e=>{state.design.tagline=e.target.value;paint();});
  const fin=$('#'+prefix+'-finish'); if(fin) fin.addEventListener('change',e=>{state.design.finish=e.target.value;paint();});
  $$('#'+prefix+'-logo-emojis .choice').forEach(b=>b.onclick=()=>{state.design.logo='';state.design.logoEmoji=b.dataset.logoEmoji;
    const pv=$('#'+prefix+'-logo-preview'); if(pv) pv.textContent=b.dataset.logoEmoji; paint();});
  const lf=$('#'+prefix+'-logo-file');
  if(lf) lf.addEventListener('change',()=>{ const file=lf.files&&lf.files[0]; if(!file)return;
    if(file.size>1500000){toast('الصورة كبيرة، اختار لوجو أصغر من 1.5MB.');return;}
    const img=new Image(); const url=URL.createObjectURL(file);
    img.onload=()=>{ let cv;
      if(state.design.logoAutoFit!==false){ cv=trimmedLogoCanvas(img,512); }
      else{ cv=document.createElement('canvas'); const s=Math.min(320,Math.max(img.width,img.height));
        cv.width=cv.height=s; const ctx=cv.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,s,s);
        const scale=Math.min(s/img.width,s/img.height); const w=img.width*scale,h=img.height*scale;
        ctx.drawImage(img,(s-w)/2,(s-h)/2,w,h); }
      state.design.logo=cv.toDataURL('image/png');
      const pv=$('#'+prefix+'-logo-preview'); if(pv) pv.innerHTML=`<img src="${state.design.logo}" alt="لوجو">`;
      URL.revokeObjectURL(url); const hintEl=$('#'+prefix+'-stamp-logo-hint'); if(hintEl)hintEl.textContent='الأختام الممتلئة هتظهر لوجو محلك، والفارغة نسخة باهتة منه.'; paint(); toast('اتحط اللوجو واتظبط مكانه تلقائيًا، احفظ التصميم عشان يثبت.'); };
    img.onerror=()=>toast('مش عارف أقرأ الصورة دي، جرّب PNG أو JPG.');
    img.src=url; });
  const lr=$('#'+prefix+'-logo-remove'); if(lr) lr.onclick=()=>{state.design.logo='';paint();toast('اتشال اللوجو، احفظ التصميم.');};
  const sl=$('#'+prefix+'-stamp-logo'); if(sl) sl.addEventListener('change',e=>{state.design.stampLogo=e.target.checked;paint();
    if(e.target.checked&&!state.design.logo)toast('ارفع لوجو المحل الأول عشان الختم يبقى اللوجو.');});
  const af=$('#'+prefix+'-logo-autofit'); if(af) af.addEventListener('change',async e=>{state.design.logoAutoFit=e.target.checked;
    if(e.target.checked&&state.design.logo){ state.design.logo=await autoFitLogoDataUrl(state.design.logo);
      const pv=$('#'+prefix+'-logo-preview'); if(pv) pv.innerHTML=`<img src="${state.design.logo}" alt="لوجو">`; }
    paint(); toast(e.target.checked?'الظبط التلقائي شغال: اللوجو اتوسّط جوه الختم.':'الظبط التلقائي وقف.');});
  const wi=$('#'+prefix+'-wallet-info'); if(wi) wi.addEventListener('change',e=>{state.design.walletInfo=e.target.value;paint();});
  const wit=$('#'+prefix+'-wallet-info-text'); if(wit) wit.addEventListener('input',e=>{state.design.walletInfoText=e.target.value;if(state.design.walletInfo==='custom')paint();});
  paint();
  return paint;
}
function designerPage(user) {
  return `<section>
    <div class="sec-head"><span class="eyebrow">استوديو تصميم الكارت</span><h2>صمّم كارت محلك بنفسك</h2>
    <p>جرّب الألوان والنقشات وشكل الختم بمعاينة حية، وادخل بحساب محلك عشان تصدره لعملائك.</p></div>
    <div id="designer-slot"></div>
  </section>`;
}


/* ---------- cashier activation (one-time code + device binding) ----------
   Owner (app or panel) or shop settings mint a signed activation link +
   6-digit code. Proof is tied to the shop password hash, so a forwarded
   link alone cannot enter: the code is required, expires in 48h, works
   once, then this device is remembered. Without central hosting the
   registry lives in the shop account on this device; a cashier on a
   separate phone syncs for real only once central hosting exists. */
const CASHIER_DEVICE_KEY = 'loly-cashier-device-v1';
function cashierDevice() {
  try { return JSON.parse(localStorage.getItem(CASHIER_DEVICE_KEY)) || null; } catch { return null; }
}
async function cashierProof(user, cashierId, code, exp) {
  return sha256('loly-cashier-v1:' + (user.passwordHash || '') + ':' + user.username + ':' + cashierId + ':' + code + ':' + exp);
}
async function makeCashierActivation(user, name, db) {
  const cashierId = 'cashier-' + [...crypto.getRandomValues(new Uint8Array(6))]
    .map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  const iat = Date.now(), exp = iat + 48 * 3600 * 1000;
  const payload = { v: 1, kind: 'cashier', username: user.username, shop: user.shop,
    cashierId, name: String(name || 'كاشير').slice(0, 40), iat, exp,
    proof: await cashierProof(user, cashierId, code, exp) };
  /* لقطة سجل عملاء المحل وقت إصدار الكود (من الويب بس، لأن تطبيق المالك
     ما عندوش بيانات العملاء): بتخلي المسح يلاقي العميل حتى لو العميل
     اتسجل على جهاز تاني، وبتتدمج إضافة بس من غير ما تكتب فوق أرصدة
     موجودة. اللقطة بتقدم مع الوقت؛ المزامنة الحية محتاجة استضافة مركزية. */
  if (db) {
    payload.snapshotAt = iat;
    payload.programs = (user.programs || []).map(pr => ({ ...pr, design: { ...pr.design, logo: '' } }));
    /* كل حقول العميل المهمة لازم تسافر في اللقطة، خصوصًا كارت السيارات
       (servicesUsed/carExpiresAt/carModel/carPlate): سقوطها كان بيرجّع
       الصيانات صفر ويلغي انتهاء الضمان على جهاز الكاشير المنفصل. */
    payload.customers = db.customers.filter(c => c.owner === user.username).map(c => ({
      code: c.code, name: c.name, phone: c.phone || '', programId: c.programId,
      programType: c.programType || '', programName: c.programName || '',
      programReward: c.programReward || '',
      stamps: c.stamps || 0, totalStamps: c.totalStamps || 0, points: c.points || 0,
      totalPoints: c.totalPoints || 0, visits: c.visits || 0, discountUses: discountUsesUsed(c), adminApprovals: { ...(c.adminApprovals || {}) }, visitsUsed: c.visitsUsed || 0,
      servicesUsed: c.servicesUsed || 0, carExpiresAt: c.carExpiresAt || 0,
      carModel: c.carModel || '', carPlate: c.carPlate || '',
      rewards: c.rewards || 0, walletSerial: c.walletSerial || '',
      walletShareUrl: c.walletShareUrl || '', walletGoogleUrl: c.walletGoogleUrl || '',
      lastNotification: c.lastNotification || '', notifV2: !!c.notifV2, notifSeeded: !!c.notifSeeded,
      subExpiresAt: c.subExpiresAt || 0, discountExpiresAt: c.discountExpiresAt || 0,
      createdAt: c.createdAt || iat, lastVisit: c.lastVisit || iat }));
  }
  const link = location.origin + location.pathname + '#/cashier/' + b64urlEncode(payload);
  return { cashierId, code, exp, link, name: payload.name };
}
function cashierMessage(user, act) {
  return 'أهلًا ' + act.name + ' 👋\nاتعملك حساب كاشير على Loly Card لمحل ' + user.shop + '.\n' +
    'افتح اللينك ده على جهاز المحل اللي حسابه متفعل عليه:\n' + act.link + '\n' +
    'وكود التفعيل (مرة واحدة بس، وينتهي بعد ٤٨ ساعة): ' + act.code + '\n' +
    'ادخل الكود أول مرة بس، وبعدها الجهاز هيفتكرك وتفتح صفحة الكاشير على طول للمسح والختم بس.';
}
async function boundCashier(db) {
  const dev = cashierDevice();
  if (!dev || !dev.username || !dev.cashierId || !dev.token) return null;
  const user = db.users.find(u => u.username === dev.username && u.active !== false);
  if (!user) return null;
  normalizeAccount(user);
  const rec = user.cashiers.find(c => c.id === dev.cashierId);
  if (!rec || rec.status !== 'active') return null;
  if (rec.tokenHash !== await sha256('loly-cashier-device:' + dev.token)) return null;
  return { user, rec, dev };
}
function cashierShell(user, title, inner) {
  const d = activeProgram(user).design || {};
  return `<section class="cashier-page" style="--cc1:${esc(d.c1 || '#B01E30')};--cc2:${esc(d.c2 || '#E0643C')}">
    <div class="cashier-shell">
      <header class="cashier-top">
        <span class="cashier-shop-mark">${esc((user.shop || 'L').trim().charAt(0))}</span>
        <div class="cashier-top-names"><strong>${esc(user.shop)}</strong><small>${esc(title)}</small></div>
        <span class="cashier-only-badge">${icon('scan')} كاشير بس</span>
      </header>
      <div id="dash-body">${inner || ''}</div>
      <p class="cashier-foot">Loly Card · مسح وختم واستلام بس، من غير لوحة تحكم</p>
    </div>
  </section>`;
}
function cashierGateView(db, payloadStr) {
  let d = null;
  try { d = b64urlDecode(payloadStr); } catch { d = null; }
  const plain = inner => `<section class="cashier-page"><div class="cashier-shell">
    <div class="cashier-card">${inner}</div>
    <p class="cashier-foot">Loly Card · صفحة الكاشير</p></div></section>`;
  if (!d || d.kind !== 'cashier' || !d.username || !d.cashierId) {
    return plain(`<h2>لينك تفعيل الكاشير مش سليم</h2>
      <p class="sub">اطلب لينك وكود تفعيل جديد من إدارة Loly Card أو من صاحب المحل.</p>`);
  }
  const user = db.users.find(u => u.username === String(d.username).toLowerCase() && u.active !== false);
  if (!user) {
    return plain(`<h2>حساب المحل مش متفعل على الجهاز ده</h2>
      <p class="sub">صفحة كاشير ${esc(d.shop || 'المحل')} بتتفتح على جهاز المحل اللي حسابه متفعل عليه أصلًا، عشان عملاء المحل وكروتهم على الجهاز ده. فعّل حساب المحل الأول على الجهاز ده، وبعدين افتح لينك الكاشير تاني. اللينك لوحده مش بيدخّل حد.</p>`);
  }
  normalizeAccount(user);
  const rec = user.cashiers.find(c => c.id === d.cashierId);
  if (rec && rec.status === 'revoked') {
    return cashierShell(user, 'تفعيل الكاشير', `<div class="cashier-card"><h2>الكاشير ده اتلغى</h2>
      <p class="sub">تفعيل «${esc(rec.name)}» اتلغى من المحل. اطلب كود تفعيل جديد لو لسه هتشتغل كاشير.</p></div>`);
  }
  if (rec && rec.status === 'active') {
    return cashierShell(user, 'تفعيل الكاشير', `<div class="cashier-card"><h2>الكود ده اتستخدم خلاص</h2>
      <p class="sub">كود تفعيل «${esc(rec.name)}» اشتغل مرة واحدة على جهاز تاني، ومش بيشتغل تاني. لو ده جهازك واتقفلت بره، اطلب كود جديد من إدارة Loly Card أو صاحب المحل.</p></div>`);
  }
  if (Number(d.exp) && Date.now() > Number(d.exp)) {
    return cashierShell(user, 'تفعيل الكاشير', `<div class="cashier-card"><h2>الكود انتهت مدته</h2>
      <p class="sub">كود تفعيل الكاشير صالح ٤٨ ساعة بس. اطلب لينك وكود جديد.</p></div>`);
  }
  return cashierShell(user, 'تفعيل الكاشير لأول مرة', `<div class="cashier-card">
    <span class="eyebrow">أهلًا ${esc(d.name || 'كاشير')} 👋</span>
    <h2>فعّل صفحة الكاشير</h2>
    <p class="sub">اكتب كود التفعيل اللي وصلك من الإدارة أو صاحب المحل. الكود بيشتغل مرة واحدة بس، وبعدها الجهاز ده هيفتكرك وتفتح صفحة الكاشير على طول من غير كود.</p>
    <form id="cashier-activate-form">
      <label>كود التفعيل (٦ أرقام)<input name="code" required inputmode="numeric" autocomplete="one-time-code"
        pattern="[0-9]{6}" maxlength="6" dir="ltr" style="text-align:center;font-size:24px;letter-spacing:6px" placeholder="••••••"></label>
      <p class="error" id="cashier-activate-error" hidden></p>
      <button class="btn full" type="submit" style="margin-top:16px">${icon('lock')} فعّل وافتح الكاشير</button>
    </form>
    <p class="field-hint">اللينك لوحده مش بيدخّل حد: من غير الكود مفيش دخول، والكود بعد ما يشتغل مرة ما بيشتغلش تاني.</p>
  </div>`);
}
function bindCashierGate(db, payloadStr) {
  const form = $('#cashier-activate-form');
  if (!form) return;
  let d = null;
  try { d = b64urlDecode(payloadStr); } catch { d = null; }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const er = $('#cashier-activate-error');
    const fail = m => { er.textContent = m; er.hidden = false; };
    const code = String(new FormData(e.target).get('code') || '').trim();
    const user = db.users.find(u => u.username === String(d?.username || '').toLowerCase() && u.active !== false);
    if (!user || !d) return fail('حساب المحل مش موجود على الجهاز ده.');
    normalizeAccount(user);
    if (Date.now() > Number(d.exp || 0)) return fail('الكود انتهت مدته. اطلب كود جديد.');
    const rec = user.cashiers.find(c => c.id === d.cashierId);
    if (rec && rec.status !== 'pending') return fail('الكود ده اتستخدم أو اتلغى خلاص. اطلب كود جديد.');
    if (!/^[0-9]{6}$/.test(code)) return fail('الكود ٦ أرقام.');
    const proof = await cashierProof(user, d.cashierId, code, Number(d.exp));
    if (proof !== d.proof) return fail('الكود غلط. راجعه زي ما وصلك من الإدارة بالظبط.');
    let merged = 0;
    if (Array.isArray(d.programs)) {
      for (const pr of d.programs) {
        if (pr && pr.id && !user.programs.some(x => x.id === pr.id)) user.programs.push(pr);
      }
      normalizeAccount(user);
    }
    if (Array.isArray(d.customers)) {
      for (const sc of d.customers) {
        if (!sc || !sc.code) continue;
        if (db.customers.some(x => x.owner === user.username &&
            String(x.code).toUpperCase() === String(sc.code).toUpperCase())) continue;
        db.customers.push({ ...sc, owner: user.username });
        merged++;
      }
    }
    const token = [...crypto.getRandomValues(new Uint8Array(24))]
      .map(b => b.toString(16).padStart(2, '0')).join('');
    const tokenHash = await sha256('loly-cashier-device:' + token);
    const entry = { id: d.cashierId, name: String(d.name || 'كاشير'), status: 'active',
      createdAt: Number(d.iat) || Date.now(), exp: Number(d.exp) || 0,
      usedAt: Date.now(), tokenHash };
    /* دمج اللقطة فوق ممكن يكون استبدل مصفوفة الكاشير (normalizeAccount)،
       فندور على السجل من جديد قبل الحفظ. */
    const freshRec = user.cashiers.find(c => c.id === d.cashierId);
    if (freshRec) Object.assign(freshRec, entry); else user.cashiers.push(entry);
    localStorage.setItem(CASHIER_DEVICE_KEY, JSON.stringify(
      { username: user.username, cashierId: d.cashierId, name: entry.name, token }));
    logEvent(db, user.username, 'cashier', 'تفعيل كاشير ' + entry.name + ' على جهاز جديد');
    save(db);
    toast('اتفعّل الكاشير ✅ الجهاز ده هيفتكرك بعد كده.' + (merged ? ' واتزامن ' + merged + ' عميل من لقطة التفعيل.' : ''));
    location.hash = '#/scanner';
    render();
  });
}
function addVisitAmount(c, program, amount) {
  /* الكاشير على قد قاعدة البرنامج بس: نقاط/أختام الزيارة الواحدة
     زي ما الإدارة محدداها، ومفيش كمية حرة تنفخ الرصيد. الزيادة
     عن كده بونص من أدمن المحل نفسه من لوحته. */
  const t = cardTypeOf(program);
  const amt = Math.max(1, Math.round(Number(amount) || 1));
  c.lastVisit = Date.now();
  if (t === 'points') {
    const per = Math.max(1, Number(program.pointsPerVisit) || 10);
    if (amt > per) throw new Error('الكاشير يزوّد '+per+' نقطة بس في الزيارة زي ما الإدارة محددة. الزيادة بونص من أدمن المحل من لوحته.');
    c.points = (Number(c.points) || 0) + amt; c.totalPoints = (Number(c.totalPoints) || 0) + amt;
    return '+' + amt + ' نقطة';
  }
  if (t === 'discount') return applyDiscount(c, program, 'cashier');
  if (t === 'subscription') {
    if (subExpired(c)) throw new Error('الاشتراك خلصت مدته. ' + ADMIN_APPROVAL_MSG);
    const left = subVisitsLeft(c, program);
    if (left <= 0) throw new Error('زيارات الاشتراك خلصت. ' + ADMIN_APPROVAL_MSG);
    if (amt > left) throw new Error('الزيارات دي أكتر من اللي فاضل في الاشتراك (' + left + ').');
    c.visitsUsed = (Number(c.visitsUsed) || 0) + amt;
    return 'زيارة ' + c.visitsUsed + ' من ' + programGoal(program);
  }
  if (t === 'cars') {
    if (carExpired(c)) throw new Error('ضمان العربية خلصت مدته. ' + ADMIN_APPROVAL_MSG);
    const left = carServicesLeft(c, program);
    if (left <= 0) throw new Error('مرات الصيانة المشمولة خلصت. ' + ADMIN_APPROVAL_MSG);
    if (amt > left) throw new Error('الصيانات دي أكتر من اللي فاضل في الكارت (' + left + ').');
    c.servicesUsed = (Number(c.servicesUsed) || 0) + amt; c.visits = (Number(c.visits)||0) + amt;
    return 'صيانة ' + c.servicesUsed + ' من ' + programGoal(program) + ' · فاضل ' + carServicesLeft(c, program);
  }
  const perS = Math.max(1, Math.min(12, Number(program.stampsPerVisit) || 1));
  if (amt > perS) throw new Error('الكاشير يزوّد '+perS+' ختم بس في الزيارة زي ما الإدارة محددة. الزيادة بونص من أدمن المحل من لوحته.');
  c.stamps = Math.min(99, (Number(c.stamps) || 0) + amt);
  c.totalStamps = (Number(c.totalStamps) || 0) + amt;
  return c.stamps + ' من ' + programGoal(program);
}

/* ---------- dashboard ---------- */
let cashierMode = false;
const CASHIER_LOCK = 'loly-cashier-lock-v1';
function cashierLocked(user) { return !!user && sessionStorage.getItem(CASHIER_LOCK) === user.username; }
async function verifyCashierPin(user, pin) {
  if (!user.settings?.cashierPinHash) return false;
  return (await sha256(user.settings.cashierPinSalt + ':' + pin)) === user.settings.cashierPinHash;
}
let dashTab = 'overview';
function dashboardView(user, db) {
  if (cashierMode) {
    return cashierShell(user, 'وضع الكاشير — مسح وختم بس',
      `<div class="row" style="justify-content:flex-end;margin-bottom:12px">
        <button class="btn small ghost" id="exit-cashier" type="button">${icon('lock')} خروج بـ PIN</button></div>`);
  }
  const tabs = [['overview', 'home', 'نظرة عامة'], ['scan', 'scan', 'مسح QR'], ['counter', 'qr', 'QR الكاونتر'], ['customers', 'users', 'العملاء'], ['design', 'sliders', 'تصميم الكارت'], ['notifications', 'bell', 'التنبيهات'], ['reports', 'chart', 'تقارير'], ['settings', 'gear', 'إعدادات البزنس'], ['wallet', 'wallet', 'ربط المحفظة']];
  const mine = db ? db.customers.filter(c => c.owner === user.username) : [];
  const monthAgo = Date.now() - (user.settings?.absentDays || 30) * 24 * 3600 * 1000;
  const alerts = mine.filter(c => c.lastVisit < monthAgo || customerReady(c, programOf(user,c)) && cardTypeOf(programOf(user,c))!=='discount' && cardTypeOf(programOf(user,c))!=='subscription' && cardTypeOf(programOf(user,c))!=='cars').length;
  const usage = planUsage(db || {customers:[]}, user), limits = planLimits(user);
  return `<section class="dash-shell">
    <aside class="dash-side">
      <a class="brand dash-brand" href="#/">${logoMark('brand-mark')}<span dir="ltr">Loly Card<small>BUSINESS</small></span></a>
      <div class="dash-shop"><span class="dash-avatar">${esc((user.shop || 'L').trim().charAt(0))}</span>
        <div><strong>${esc(user.shop)}</strong><small dir="ltr">@${esc(user.username)}</small></div></div>
      <nav class="dash-nav">${tabs.map(([id, ic, label]) => `<button data-tab="${id}" class="${dashTab === id || (id === 'notifications' && dashTab === 'messages') ? 'on' : ''}">${icon(ic)}${label}${id === 'notifications' && alerts ? `<b class="nav-badge">${alerts}</b>` : ''}</button>`).join('')}</nav>
      <div class="dash-side-card">${logoMark('side-mark')}<strong>كارتك على موبايل عميلك</strong><small>${walletKey() ? 'المحفظة مربوطة على الجهاز ده' : 'اربط المحفظة عشان تصدر كروت Apple وGoogle Wallet'}</small></div>
      <button class="btn ghost full" id="enter-cashier" style="margin-bottom:10px">${icon('lock')} وضع الكاشير بـ PIN</button>
      <button class="btn ghost full" id="logout">تسجيل الخروج</button>
    </aside>
    <div class="dash-main">
      <div class="dash-head">
        <div><span class="eyebrow">لوحة تحكم البزنس</span><h2>${esc(user.shop)}</h2>
        <p class="muted" style="margin:6px 0 0">${planBadge(user)} ${esc(programLabel(activeProgram(user)))} · ${esc(programOfferText(activeProgram(user)))} · ${mine.length}/${limits.customers} عميل · ${usage.programs}/${limits.programs} برنامج · ${usage.branches}/${limits.branches} فرع · ${usage.notifications}/${limits.notifications} إشعار الشهر ده · ${alerts} تنبيه محتاج متابعة</p></div>
        <div class="dash-mini">${cardHTML(customerCardArgs(user, { name: 'عميلك', code: 'K-DEMO1', stamps: Math.min(3, activeProgram(user).stampsNeeded), points: Math.round((activeProgram(user).pointsNeeded||100)*0.6), visitsUsed: Math.round((activeProgram(user).subVisits||10)*0.4), servicesUsed: Math.round((activeProgram(user).carServices||6)*0.4), discountUses: 1, visits: 1, carModel: '', carPlate: '', subExpiresAt: Date.now()+(activeProgram(user).subDays||30)*86400000, carExpiresAt: Date.now()+(activeProgram(user).carWarrantyDays||365)*86400000, discountExpiresAt: 0 }, activeProgram(user)))}</div>
      </div>
      <div id="dash-body"></div>
    </div>
  </section>`;
}
function customerCardHTML(user, c) {
  const program = programOf(user, c), needed = programGoal(program), ready = customerReady(c, program), type = cardTypeOf(program);
  return `<div class="customer-card">
    ${cardHTML(customerCardArgs(user, c, program))}
    <div class="row between wrap"><span>${type==='discount' ? `<span class="badge ${discountUsesLeft(c,program)>0&&!discountExpired(c)?'green':''}">خصم ${program.discountPercent||10}%${discountMaxUses(program)?' · فاضل '+discountUsesLeft(c,program)+' من '+discountMaxUses(program)+' مرة':''}${discountExpired(c)?' · خلصت مدته':''}</span>` : (type==='subscription'||type==='cars') ? `<span class="badge ${ready?'green':''}">${progressText(c,program)}${ready?'':' · خلص'}${type==='cars'&&carWarrantyDueSoon(c,program)?' · الضمان قرب يخلص':''}</span>` : ready ? `<span class="badge green">${icon('gift')} المكافأة جاهزة</span>` : `<span class="badge">${progressText(c,program)}</span>`}
      <span class="badge">${esc(program.name)} · ${CARD_TYPES[type]}</span>
      ${c.walletSerial ? `<span class="badge green">${icon('wallet')} على المحفظة</span>` : '<span class="badge">لسه مش على المحفظة</span>'}</span>
      <span class="muted small">${c.phone ? esc(c.phone) + ' · ' : ''}آخر زيارة: ${new Date(c.lastVisit).toLocaleDateString('ar-EG')}</span></div>
    <div class="stamp-editor" aria-label="تعديل رصيد ${esc(c.name)} بحرية">
      <span>${icon('edit')} ${type==='points'?'عدّل النقاط بحرية':type==='subscription'?'عدّل الزيارات المستخدمة':type==='cars'?'عدّل مرات الصيانة المستخدمة':type==='discount'?'زيارات الخصم':'عدّل الأختام بحرية'}</span>
      <button class="step-btn" data-adjust="${c.code}" data-delta="-1" title="نقّص">−</button>
      <input type="number" min="0" max="${type==='points'?100000:365}" value="${type==='points'?(c.points||0):type==='subscription'?(c.visitsUsed||0):type==='cars'?(c.servicesUsed||0):type==='discount'?discountUsesUsed(c):c.stamps}" data-stamp-input="${c.code}" aria-label="الرصيد">
      <button class="step-btn" data-adjust="${c.code}" data-delta="1" title="زوّد">+</button>
      <button class="btn small ghost" data-set-stamps="${c.code}">حفظ العدد</button>
      <button class="btn small ghost" data-reset-stamps="${c.code}">تصفير</button>
      <button class="btn small ghost" data-edit-customer="${c.code}">${icon('edit')} بيانات العميل</button>
      <button class="btn small ghost" data-delete-customer="${c.code}">${icon('trash')} حذف</button>
    </div>
    <div class="admin-approval" aria-label="موافقة إدارة المحل">
      <span>${icon('lock')} موافقة الإدارة${approvalCount(c,type==='discount'?'discount':type==='subscription'?'subscription':type==='cars'?'cars':'reward')?` · <b>في ${approvalCount(c,type==='discount'?'discount':type==='subscription'?'subscription':type==='cars'?'cars':'reward')} موافقة جاهزة للكاشير</b>`:''}</span>
      ${type==='discount' ? `<button class="btn small ghost" data-approve="${c.code}" data-approve-kind="discount">وافق على مرة خصم إضافية</button>
      <button class="btn small ghost" data-reset-discount="${c.code}">صفّر مرات الخصم وجدّد المدة</button>`
      : type==='subscription' ? `<button class="btn small ghost" data-approve="${c.code}" data-approve-kind="subscription">وافق إن الكاشير يجدّد الاشتراك مرة</button>`
      : type==='cars' ? `<button class="btn small ghost" data-approve="${c.code}" data-approve-kind="cars">وافق إن الكاشير يجدّد كارت السيارات مرة</button>`
      : `<button class="btn small ghost" data-approve="${c.code}" data-approve-kind="reward">وافق على مكافأة إضافية للكاشير</button>
      <button class="btn small ghost" data-bonus="${c.code}">امنح بونص ${type==='points'?(program.pointsPerVisit||10)+' نقطة':(program.stampsPerVisit||1)+' ختم'}</button>`}
      <small class="muted">الكاشير ميقدرش يدي زيادة عن حد البرنامج لوحده؛ الموافقة من هنا بتتستهلك مرة واحدة وبتتسجل في النشاط.</small>
    </div>
    <div class="customer-actions">
      <button class="btn small" data-stamp="${c.code}">${type==='points'?'+ نقاط زيارة':type==='discount'?'سجّل زيارة بخصم':type==='subscription'?'سجّل زيارة اشتراك':type==='cars'?'سجّل صيانة':'+ ختم زيارة'}</button>
      <button class="btn small ghost" data-redeem="${c.code}">${type==='discount'?'تطبيق الخصم':type==='subscription'?'تجديد الاشتراك':type==='cars'?'تجديد كارت السيارات':'استلام المكافأة'}</button>
      <button class="btn small dark" data-wallet="${c.code}">${icon('wallet')} كارت المحفظة</button>
    </div>
  </div>`;
}
function bindCustomerActions(db, user, refresh) {
  const find = code => db.customers.find(x => x.code === code && x.owner === user.username);
  const applyStamps = async (c, next, reason, eventType = 'edit') => {
    const program = programOf(user,c), type = cardTypeOf(program);
    const field = type==='points'?'points':type==='subscription'?'visitsUsed':type==='cars'?'servicesUsed':type==='discount'?'discountUses':'stamps';
    const cap = type==='points'?100000:365;
    const clamped = Math.max(0, Math.min(cap, Math.round(Number(next) || 0)));
    const diff = clamped - (type==='discount' ? discountUsesUsed(c) : (Number(c[field])||0));
    if (!diff) { toast('العدد زي ما هو، مفيش تغيير.'); return; }
    c[field] = clamped; if (type==='discount') c.visits = clamped;
    if (type==='stamps') c.totalStamps = Math.max(0, (c.totalStamps || 0) + diff);
    if (type==='points') c.totalPoints = Math.max(0, (c.totalPoints || 0) + diff);
    c.lastVisit = Date.now();
    logEvent(db, user.username, eventType, reason + ' ' + c.name + ' بقت ' + progressText(c, program));
    save(db);
    toast(`اتعدّل رصيد ${c.name}: ${progressText(c, program)}`);
    if (refresh) refresh();
    if (diff > 0) affectCelebrate(document.querySelector(`[data-stamp="${c.code}"]`)?.closest('.customer-card'));
    const readyNow = (type==='stamps'||type==='points') && customerBalance(c,program) >= programGoal(program);
    await syncWalletPass(db, user, c, readyNow
      ? '🎁 مبروك! مكافأتك جاهزة للاستلام في '+user.shop+': '+(program.reward||'هدية')+' ('+progressText(c, program)+'). تعالى استلمها.'
      : '⭐ اتحدّث كارتك في '+user.shop+': '+progressText(c, program));
  };
  const balanceOf = c => { const t = cardTypeOf(programOf(user,c));
    return t==='points'?(c.points||0):t==='subscription'?(c.visitsUsed||0):t==='cars'?(c.servicesUsed||0):t==='discount'?discountUsesUsed(c):c.stamps; };
  $$('[data-stamp]').forEach(b => b.onclick = async () => { const c = find(b.dataset.stamp); if (!c) return;
    const program = programOf(user,c);
    if (cardTypeOf(program)==='stamps') { applyStamps(c, c.stamps + Math.max(1,Number(program.stampsPerVisit)||1), 'ختم زيارة لـ', 'stamp'); return; }
    try { const msg = addVisit(c, program); logEvent(db,user.username,'stamp','زيارة '+c.name+': '+msg); save(db);
      toast(c.name+': '+msg); if (refresh) refresh();
      affectCelebrate(document.querySelector(`[data-stamp="${c.code}"]`)?.closest('.customer-card'));
      const readyNow = cardTypeOf(program)==='points' && customerBalance(c,program) >= programGoal(program);
      await syncWalletPass(db,user,c, readyNow
        ? '🎁 مبروك! مكافأتك جاهزة للاستلام في '+user.shop+': '+(program.reward||'هدية')+' ('+progressText(c,program)+'). تعالى استلمها.'
        : '⭐ '+msg+' في '+user.shop);
    } catch(e){ toast(e.message); } });
  $$('[data-adjust]').forEach(b => b.onclick = () => { const c = find(b.dataset.adjust); if (c) applyStamps(c, balanceOf(c) + Number(b.dataset.delta), Number(b.dataset.delta) > 0 ? 'تزوييد ختم لـ' : 'تنقيص ختم من'); });
  $$('[data-set-stamps]').forEach(b => b.onclick = () => {
    const c = find(b.dataset.setStamps); const input = document.querySelector(`[data-stamp-input="${b.dataset.setStamps}"]`);
    if (c && input) applyStamps(c, input.value, 'تعديل يدوي لأختام');
  });
  $$('[data-reset-stamps]').forEach(b => b.onclick = async () => {
    const c = find(b.dataset.resetStamps);
    if (c && await confirmModal('تصفير رصيد', 'تصفّر رصيد ' + c.name + '؟', 'أيوه، صفّر')) applyStamps(c, 0, 'تصفير رصيد');
  });
  $$('[data-redeem]').forEach(b => b.onclick = async () => {
    const c = find(b.dataset.redeem); if (!c) return;
    try { const msg = redeemCard(c, programOf(user,c));
      logEvent(db, user.username, 'redeem', msg + ' ' + c.name); save(db);
      toast(c.name + ' ' + msg + ' · ' + progressText(c, programOf(user,c)));
      if (refresh) refresh();
      await syncWalletPass(db, user, c, '⭐ '+msg+' في '+user.shop);
    } catch(e){ toast(e.message); }
  });
  $$('[data-approve]').forEach(b => b.onclick = () => {
    const c = find(b.dataset.approve); if (!c) return;
    const kind = b.dataset.approveKind;
    const n = grantApproval(c, kind);
    const label = kind==='discount' ? 'مرة خصم إضافية' : kind==='subscription' ? 'تجديد اشتراك بالكاشير' : kind==='cars' ? 'تجديد كارت سيارات بالكاشير' : 'مكافأة إضافية بالكاشير';
    logEvent(db, user.username, 'approve', 'موافقة إدارة المحل: ' + label + ' لـ ' + c.name + ' (جاهز ' + n + ')');
    save(db); toast('اتسجلت موافقة الإدارة لـ ' + c.name + ': ' + label + '، الكاشير يقدر ينفذها مرة واحدة.');
    if (refresh) refresh();
  });
  $$('[data-reset-discount]').forEach(b => b.onclick = async () => {
    const c = find(b.dataset.resetDiscount); if (!c) return;
    const program = programOf(user,c);
    c.discountUses = 0; c.visits = 0;
    if (program.discountExpiryDays) c.discountExpiresAt = Date.now() + program.discountExpiryDays*86400000;
    c.lastVisit = Date.now();
    logEvent(db, user.username, 'approve', 'إدارة المحل صفّرت مرات خصم ' + c.name + ' وجدّدت مدة الكارت');
    save(db); toast('اتصفّرت مرات خصم ' + c.name + ' بموافقة الإدارة.');
    if (refresh) refresh();
    await syncWalletPass(db, user, c, '⭐ اتصفّرت مرات خصمك في '+user.shop+' وجدّدنا مدة كارتك بموافقة الإدارة. خصمك '+(Number(program.discountPercent)||10)+'% شغال من جديد.');
  });
  $$('[data-bonus]').forEach(b => b.onclick = async () => {
    const c = find(b.dataset.bonus); if (!c) return;
    const program = programOf(user,c), type = cardTypeOf(program);
    const amt = type==='points' ? Math.max(1,Number(program.pointsPerVisit)||10) : Math.max(1,Number(program.stampsPerVisit)||1);
    if (type==='points') { c.points=(Number(c.points)||0)+amt; c.totalPoints=(Number(c.totalPoints)||0)+amt; }
    else { c.stamps=Math.min(99,(Number(c.stamps)||0)+amt); c.totalStamps=(Number(c.totalStamps)||0)+amt; }
    c.lastVisit = Date.now();
    logEvent(db, user.username, 'approve', 'بونص من إدارة المحل لـ ' + c.name + ': +' + amt + (type==='points'?' نقطة':' ختم'));
    save(db); toast('اتمنح بونص الإدارة لـ ' + c.name + ' · ' + progressText(c, program));
    if (refresh) refresh();
    const readyNow = customerBalance(c,program) >= programGoal(program);
    await syncWalletPass(db, user, c, readyNow
      ? '🎁 مبروك! مكافأتك جاهزة للاستلام في '+user.shop+': '+(program.reward||'هدية')+' ('+progressText(c,program)+'). تعالى استلمها.'
      : '⭐ إدارة '+user.shop+' منحتك بونص: +'+amt+(type==='points'?' نقطة':' ختم')+' · '+progressText(c,program));
  });
  $$('[data-wallet]').forEach(b => b.onclick = () => { const c = find(b.dataset.wallet); if (c) walletFlow(db, user, c); });
  $$('[data-edit-customer]').forEach(b => b.onclick = async () => {
    const c = find(b.dataset.editCustomer); if (!c) return;
    const isCars = cardTypeOf(programOf(user,c)) === 'cars';
    const v = await formModal('بيانات العميل', [
      { name: 'name', label: 'اسم العميل', value: c.name, required: true },
      { name: 'phone', label: 'رقم الموبايل (اختياري)', value: c.phone || '', type: 'tel' },
      ...(isCars ? [
        { name: 'carModel', label: 'نوع العربية والموديل', value: c.carModel || '', maxlength: 48 },
        { name: 'carPlate', label: 'رقم اللوحة أو الشاسيه (اختياري)', value: c.carPlate || '', maxlength: 24 },
      ] : []),
    ], 'حفظ البيانات');
    if (!v) return;
    const newPhone = v.phone.trim();
    if (newPhone && newPhone !== (c.phone || '') &&
        db.customers.some(x => x !== c && x.owner === user.username && x.phone === newPhone) &&
        !await confirmModal('رقم مكرر', 'الرقم ده عند عميل تاني عندك. تحفظ الرقم المكرر لعميلين؟', 'أيوه، احفظ')) return;
    c.name = v.name.trim() || c.name; c.phone = newPhone;
    if (isCars) { c.carModel = v.carModel.trim().slice(0,48); c.carPlate = v.carPlate.trim().slice(0,24); }
    logEvent(db, user.username, 'edit', 'تعديل بيانات العميل ' + c.name); save(db);
    toast('اتعدّلت بيانات العميل'); if (refresh) refresh();
    /* التعديل يوصل لكارت المحفظة نفسه (الاسم/الموديل/اللوحة) بهدوء
       من غير بانر، بدل ما الكارت يفضل بالبيانات القديمة لحد زيارة جاية. */
    await syncWalletPass(db, user, c, null, { quietUpdate: true });
  });
  $$('[data-delete-customer]').forEach(b => b.onclick = async () => {
    const c = find(b.dataset.deleteCustomer); if (!c) return;
    if (!await confirmModal('حذف كارت عميل', 'تحذف كارت ' + c.name + ' نهائيًا من محلك؟', 'أيوه، احذف')) return;
    if (c.walletSerial && !walletKey()) {
      if (!await confirmModal('كارت المحفظة لسه عايش', c.name + ' عنده كارت محفظة صادر، ومفتاح المحفظة مش مربوط على الجهاز ده فمش هنقدر نلغيه من موبايله. تحذف العميل من عندك بس والكارت يفضل على موبايله (المسح هيرفضه)؟', 'أيوه، احذف من عندي بس')) return;
    } else if (c.walletSerial) {
      try { await walletFetch('/api/passes/' + encodeURIComponent(c.walletSerial), { method: 'DELETE' }); }
      catch (e) { toast('كارت محفظة ' + c.name + ' ما اتلغاش عند الخدمة، فما حذفناش العميل: ' + e.message); return; }
    }
    db.customers = db.customers.filter(x => x !== c);
    logEvent(db, user.username, 'delete', 'حذف كارت العميل ' + c.name); save(db);
    toast('اتحذف كارت العميل.'); if (refresh) refresh();
  });
}
function openModal(html) {
  $('#modal-root').innerHTML = `<div class="modal-back" id="modal-back"><div class="modal">${html}</div></div>`;
  $('#modal-back').addEventListener('click', e => { if (e.target.id === 'modal-back') closeModal(); });
}
function closeModal() { $('#modal-root').innerHTML = ''; }
/* واجهة داخلية بدل نوافذ المتصفح الأصلية: متصفح واتساب
   الداخلي ممكن يحجبهم فيرجعوا بصمت والزرار يبان ميت. كل التأكيدات
   والإدخالات بتتم في مودال الصفحة نفسها. */
function confirmModal(title, body, yesLabel) {
  return new Promise(resolve => {
    openModal(`<h3>${esc(title)}</h3>
      <p class="muted" style="line-height:1.9">${esc(body)}</p>
      <div class="row wrap" style="margin-top:16px">
        <button class="btn" id="modal-yes" type="button">${esc(yesLabel || 'أيوه، أكّد')}</button>
        <button class="btn ghost" id="modal-no" type="button">لأ، إلغاء</button></div>`);
    let done = false;
    const finish = v => { if (done) return; done = true; closeModal(); resolve(v); };
    $('#modal-yes').onclick = () => finish(true);
    $('#modal-no').onclick = () => finish(false);
    $('#modal-back').addEventListener('click', e => { if (e.target.id === 'modal-back') finish(false); });
  });
}
function formModal(title, fields, submitLabel) {
  return new Promise(resolve => {
    const fieldHTML = f => f.options
      ? `<label>${esc(f.label)}<select name="${esc(f.name)}">${f.options.map(o =>
          `<option value="${esc(o.value)}" ${String(o.value) === String(f.value ?? '') ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>`
      : `<label>${esc(f.label)}<input name="${esc(f.name)}" type="${esc(f.type || 'text')}"
          value="${esc(f.value ?? '')}" ${f.required ? 'required' : ''}
          ${f.maxlength ? `maxlength="${Number(f.maxlength)}"` : ''}
          ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''}
          ${f.dir ? `dir="${esc(f.dir)}"` : ''} autocomplete="${f.type === 'password' ? 'current-password' : 'off'}"></label>`;
    openModal(`<h3>${esc(title)}</h3>
      <form id="modal-form">${fields.map(fieldHTML).join('')}
        <div class="row wrap" style="margin-top:16px">
          <button class="btn" type="submit">${esc(submitLabel || 'حفظ')}</button>
          <button class="btn ghost" id="modal-cancel" type="button">إلغاء</button></div>
      </form>`);
    let done = false;
    const finish = v => { if (done) return; done = true; closeModal(); resolve(v); };
    $('#modal-cancel').onclick = () => finish(null);
    $('#modal-back').addEventListener('click', e => { if (e.target.id === 'modal-back') finish(null); });
    $('#modal-form').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target), out = {};
      fields.forEach(f => { out[f.name] = String(fd.get(f.name) ?? ''); });
      finish(out);
    });
    const first = $('#modal-form input, #modal-form select');
    if (first) setTimeout(() => first.focus(), 50);
  });
}

function scanBody(db, user, body, restricted, autoAdd) {
  body.innerHTML = `<div class="${restricted ? 'cashier-card' : 'panel'}"><h3>${icon('scan')} مسح QR العميل</h3>
    <p class="sub">${restricted ? 'وجّه الكاميرا على QR كارت العميل، وبعدها حدّد الكمية وزوّدها أو سلّم المكافأة. ده آخرك هنا: مسح وتزويد بس.' : 'وجّه الكاميرا على QR كارت العميل وهنلاقيه فورًا من عملاء محلك، وبعدها اختم أو عدّل أو سلّم المكافأة.'}</p>
    <div class="scan-stage" id="scan-stage">
      <video id="scan-video" playsinline muted></video>
      <div class="scan-frame"></div>
      <p id="scan-hint">اضغط «شغّل الكاميرا» واسمح للمتصفح باستخدامها</p>
    </div>
    <canvas id="scan-canvas" hidden></canvas>
    <div class="row wrap" style="margin-top:16px">
      <button class="btn" id="scan-start" type="button">${icon('camera')} شغّل الكاميرا</button>
      <button class="btn ghost" id="scan-stop" type="button" disabled>وقف الكاميرا</button>
      <label class="btn ghost logo-upload">${icon('image')} امسح من صورة<input id="scan-file" type="file" accept="image/*" hidden></label>
    </div>
    <form id="scan-manual" class="inline-form" style="margin-top:16px">
      <input name="code" placeholder="أو اكتب كود الكارت يدويًا K-XXXXXX" dir="ltr" style="text-align:left">
      <button class="btn dark" type="submit">ابحث عن العميل</button>
    </form>
    <p class="field-hint" id="scan-status"></p>
    <div id="scan-result" style="margin-top:18px"></div></div>`;
  let stream = null, raf = 0, scanning = false, lastCode = '', lastAt = 0;
  const status = t => { const el = $('#scan-status'); if (el) el.textContent = t; };
  const stopScan = () => {
    scanning = false; cancelAnimationFrame(raf);
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    const v = $('#scan-video'); if (v) v.srcObject = null;
    const s = $('#scan-start'), p = $('#scan-stop');
    if (s) s.disabled = false; if (p) p.disabled = true;
  };
  window.__lolyStopScan = stopScan;
  const showCustomer = raw => {
    const found = findCustomerByCode(db, user.username, raw);
    const code = found.code;
    const c = found.customer;
    const box = $('#scan-result');
    if (!c) {
      if (found.otherShop) {
        box.innerHTML = `<div class="empty"><span class="big">${logoMark('empty-mark')}</span>
          الكود <strong dir="ltr">${esc(code)}</strong> اتقرأ صح، بس الكارت ده تبع محل <strong>${esc(found.otherShop)}</strong>،
          وانت فاتح كاشير محل <strong>${esc(user.shop)}</strong>. افتح صفحة كاشير محل ${esc(found.otherShop)} (بلينك وكود التفعيل بتوعه) وامسح الكارت هناك، وهيتلاقى العميل ويتختم على برنامجه الصح.</div>`;
        status('الكارت تبع محل تاني: ' + found.otherShop);
        return;
      }
      box.innerHTML = `<div class="empty"><span class="big">${logoMark('empty-mark')}</span>الكود <strong dir="ltr">${esc(code || '—')}</strong> مش من عملاء محلك على الجهاز ده. اتأكد إن العميل مسجّل عندك، وإنك فاتح كاشير المحل الصح، وإن حساب المحل متفعل على الجهاز ده (بيانات العملاء على جهاز المحل لحد الاستضافة المركزية).</div>`;
      status('اتقرأ الكود بس العميل مش موجود عندك على الجهاز ده.');
      return;
    }
    status('لقينا العميل ' + c.name);
    if (restricted) {
      const program = programOf(user,c), ready = customerReady(c,program), type = cardTypeOf(program);
      const defAmt = type==='points' ? Math.max(1, Number(program.pointsPerVisit)||10)
        : type==='stamps' ? Math.max(1, Number(program.stampsPerVisit)||1) : 1;
      const amtLabel = type==='points' ? 'نقاط الزيارة (حد الإدارة '+defAmt+')' : type==='subscription' ? 'زوّد كام زيارة؟' : type==='cars' ? 'سجّل كام صيانة؟'
        : type==='discount' ? 'الخصم بيطبق على الزيارة دي' : 'أختام الزيارة (حد الإدارة '+defAmt+')';
      const maxAmt = type==='subscription' ? Math.max(1, subVisitsLeft(c,program)) : type==='cars' ? Math.max(1, carServicesLeft(c,program)) : defAmt;
      const discBlocked = type==='discount' && ((discountMaxUses(program) && discountUsesLeft(c,program)<=0) || (discountExpired(c) && approvalCount(c,'discount')<=0));
      const subBlocked = (type==='subscription' && (subVisitsLeft(c,program)<=0 || subExpired(c)))
        || (type==='cars' && (carServicesLeft(c,program)<=0 || carExpired(c)));
      const renewAllowed = (type==='subscription' && approvalCount(c,'subscription')>0)
        || (type==='cars' && approvalCount(c,'cars')>0);
      const rewardAllowed = ready || approvalCount(c,'reward')>0;
      const blockedMsg = discBlocked ? (discountExpired(c) ? 'كارت الخصم خلصت مدته. ' : 'خلصت مرات الخصم المحددة للعميل. ') + ADMIN_APPROVAL_MSG
        : subBlocked && !renewAllowed ? (type==='cars' ? 'مرات الصيانة خلصت أو الضمان انتهى. ' : 'زيارات الاشتراك خلصت أو مدته انتهت. ') + ADMIN_APPROVAL_MSG
        : (type==='points'||type==='stamps') && !ready && approvalCount(c,'reward')<=0 ? 'المكافأة لسه ماكملتش، والكاشير يزوّد على قد الزيارة بس. أي مكافأة أو بونص زيادة بموافقة أدمن المحل من لوحته.'
        : '';
      const approvalNote = approvalCount(c, type==='discount'?'discount':type==='subscription'?'subscription':type==='cars'?'cars':'reward')
        ? '<p class="cashier-approval-note">في موافقة إدارة جاهزة: تقدر تنفذ مرة إضافية واحدة بس.</p>' : '';
      box.innerHTML = `<div class="scan-found"><div class="customer-card">
        ${cardHTML(customerCardArgs(user, c, program))}
        <div class="row between wrap"><span><span class="badge ${ready?'green':''}">${progressText(c,program)}</span>
        <span class="badge">${esc(program.name)} · ${CARD_TYPES[type]}</span></span>
        <span class="muted small">${c.phone ? esc(c.phone) : ''}</span></div>
        ${approvalNote}
        ${blockedMsg ? `<p class="cashier-blocked" role="alert">${icon('lock')} ${esc(blockedMsg)}</p>` : ''}
        ${type==='discount' ? '' : `<div class="cashier-amount">
          <span>${amtLabel}</span>
          <button class="step-btn" type="button" data-amt-step="-1" aria-label="نقّص">−</button>
          <input type="number" min="1" max="${maxAmt}" value="${Math.min(defAmt,maxAmt)}" data-cashier-amount="${c.code}" aria-label="الكمية">
          <button class="step-btn" type="button" data-amt-step="1" aria-label="زوّد">+</button>
        </div>`}
        <div class="customer-actions">
          ${type==='discount' ? '' : `<button class="btn" data-cashier-stamp="${c.code}" ${subBlocked ? 'disabled' : ''}>${type==='points'?'+ زوّد النقاط':type==='subscription'?'+ زوّد زيارات':type==='cars'?'سجّل صيانة':'+ زوّد أختام'}</button>`}
          <button class="btn ${type==='discount'?'':'ghost'}" data-cashier-redeem="${c.code}" ${(type==='discount'&&!discBlocked)||((type==='subscription'||type==='cars')&&renewAllowed)||((type==='points'||type==='stamps')&&rewardAllowed) ? '' : 'disabled'}>${type==='discount'?'تطبيق الخصم':type==='subscription'?'تجديد الاشتراك بموافقة الإدارة':type==='cars'?'تجديد كارت السيارات بموافقة الإدارة':'استلام المكافأة'}</button>
        </div></div></div>`;
      const amtInput = box.querySelector('[data-cashier-amount]');
      box.querySelectorAll('[data-amt-step]').forEach(b => b.onclick = () => {
        if (!amtInput) return;
        const step = type==='points' ? defAmt : 1;
        amtInput.value = Math.min(maxAmt, Math.max(1, (Number(amtInput.value)||defAmt) + Number(b.dataset.amtStep) * step));
      });
      const stampBtn = box.querySelector('[data-cashier-stamp]');
      if (stampBtn) stampBtn.onclick = async () => {
        try { const msg = addVisitAmount(c, program, amtInput ? amtInput.value : 1);
          logEvent(db, user.username, 'stamp', 'زيارة كاشير ' + c.name + ': ' + msg);
          save(db); toast(c.name + ': ' + msg);
          showCustomer(c.code);
          const readyNow = (type==='stamps'||type==='points') && customerBalance(c,program) >= programGoal(program);
          await syncWalletPass(db, user, c, readyNow
            ? '🎁 مبروك! مكافأتك جاهزة للاستلام في '+user.shop+': '+(program.reward||'هدية')+' ('+progressText(c,program)+'). تعالى استلمها.'
            : '⭐ '+msg+' في '+user.shop);
        } catch(e){ toast(e.message); }
      };
      const redeemBtn = box.querySelector('[data-cashier-redeem]');
      if (redeemBtn) redeemBtn.onclick = async () => {
        try { const msg = redeemCard(c, program, 'cashier');
          logEvent(db, user.username, 'redeem', msg + ' ' + c.name + ' (كاشير)'); save(db);
          toast(c.name + ' ' + msg); showCustomer(c.code); await syncWalletPass(db, user, c, '⭐ '+msg+' في '+user.shop);
        } catch(e){ toast(e.message); }
      };
    } else {
      box.innerHTML = `<div class="scan-found">${customerCardHTML(user, c)}</div>`;
      bindCustomerActions(db, user, () => showCustomer(c.code));
    }
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  const decodeCanvas = canvas => {
    if (!window.jsQR) return '';
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const hit = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' });
    return hit ? hit.data : '';
  };
  const loop = () => {
    if (!scanning) return;
    const v = $('#scan-video'), canvas = $('#scan-canvas');
    if (v && canvas && v.readyState >= 2 && v.videoWidth) {
      const scale = Math.min(1, 720 / v.videoWidth);
      canvas.width = Math.round(v.videoWidth * scale); canvas.height = Math.round(v.videoHeight * scale);
      canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
      const text = decodeCanvas(canvas);
      if (text && (text !== lastCode || Date.now() - lastAt > 2500)) {
        lastCode = text; lastAt = Date.now();
        if (navigator.vibrate) navigator.vibrate(60);
        showCustomer(text);
      }
    }
    raf = requestAnimationFrame(loop);
  };
  $('#scan-start').onclick = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      status('المتصفح ده مش بيدعم الكاميرا هنا. جرّب صورة QR أو اكتب الكود يدويًا.'); return;
    }
    if (!window.jsQR) { status('مكتبة قراءة QR لسه بتحمّل. استنى ثواني وحاول تاني، أو اكتب الكود يدويًا.'); return; }
    try {
      status('بنفتح الكاميرا…');
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      const v = $('#scan-video'); v.srcObject = stream; await v.play();
      scanning = true;
      $('#scan-start').disabled = true; $('#scan-stop').disabled = false;
      $('#scan-hint').textContent = 'وجّه الكاميرا على QR الكارت';
      status('الكاميرا شغالة، قرّب QR من الإطار.');
      loop();
    } catch (e) {
      status('الكاميرا اترفضت أو مش متاحة. اسمح بالكاميرا من إعدادات الموقع، أو امسح من صورة، أو اكتب الكود يدويًا.');
    }
  };
  $('#scan-stop').onclick = () => { stopScan(); status('وقفت الكاميرا.'); };
  $('#scan-file').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = $('#scan-canvas');
      const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
      canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const text = decodeCanvas(canvas);
      if (text) showCustomer(text); else status('مش لاقي QR واضح في الصورة دي. جرّب صورة أقرب وأوضح.');
    };
    img.onerror = () => status('مش عارف أقرأ الصورة دي.');
    img.src = url;
  });
  $('#scan-manual').addEventListener('submit', e => {
    e.preventDefault();
    showCustomer(String(new FormData(e.target).get('code') || ''));
  });
  return;
}

function renderDashBody(db, user) {
  const body = $('#dash-body');
  if (cashierMode) { scanBody(db, user, body, true, false); return; }
  const mine = () => db.customers.filter(c => c.owner === user.username);
  const monthAgo = Date.now() - (user.settings?.absentDays || 30) * 24 * 3600 * 1000;

  if (dashTab === 'overview' || dashTab === 'customers') {
    const list = mine();
    const events = (db.events || []).filter(e => e.owner === user.username);
    const absentNow = list.filter(c => c.lastVisit < monthAgo);
    const readyNow = list.filter(c => customerReady(c, programOf(user,c)) && cardTypeOf(programOf(user,c))!=='discount' && cardTypeOf(programOf(user,c))!=='subscription' && cardTypeOf(programOf(user,c))!=='cars');
    const week = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(); day.setHours(0,0,0,0); day.setDate(day.getDate() - (6 - i));
      const next = day.getTime() + 86400000;
      return { label: day.toLocaleDateString('ar-EG', { weekday: 'short' }),
        count: events.filter(e => e.type === 'stamp' && e.at >= day.getTime() && e.at < next).length };
    });
    const maxWeek = Math.max(1, ...week.map(d => d.count));
    const overviewExtra = dashTab === 'overview' ? `
      <div class="quick-actions">
        <button class="quick" data-go-tab="scan"><span class="quick-ic tint-cherry">${icon('scan')}</span><strong>امسح كارت عميل</strong><small>بالكاميرا على طول</small></button>
        <button class="quick" data-go-tab="notifications"><span class="quick-ic tint-amber">${icon('bell')}</span><strong>مركز التنبيهات</strong><small>${absentNow.length} غايب · ${readyNow.length} مكافأة جاهزة</small></button>
        <button class="quick" data-go-tab="design"><span class="quick-ic tint-green">${icon('sliders')}</span><strong>طوّر شكل الكارت</strong><small>خلفيات ولوجو وألوان</small></button>
        <button class="quick" data-go-tab="wallet"><span class="quick-ic tint-ink">${icon('wallet')}</span><strong>ربط المحفظة</strong><small>${walletKey() ? 'مربوطة على الجهاز ده' : 'لسه محتاجة ربط'}</small></button>
      </div>
      <div class="dash-grid">
        <div class="panel" style="margin:0"><h3>${icon('chart')} أختام آخر ٧ أيام</h3>
          <div class="week-chart">${week.map(d => `<div class="week-col"><span>${d.count}</span><i style="height:${Math.max(8, d.count / maxWeek * 100)}%"></i><small>${d.label}</small></div>`).join('')}</div></div>
        <div class="panel" style="margin:0"><h3>${icon('bell')} محتاج متابعة</h3>
          ${readyNow.length ? `<p><strong>${readyNow.length}</strong> مكافأة جاهزة: ${readyNow.slice(0,3).map(c => esc(c.name)).join('، ')}</p>` : '<p class="muted">مفيش مكافآت مستنية الاستلام.</p>'}
          ${absentNow.length ? `<p><strong>${absentNow.length}</strong> عميل غايب: ${absentNow.slice(0,3).map(c => esc(c.name)).join('، ')}</p>` : '<p class="muted">مفيش غايبين دلوقتي</p>'}
          <button class="btn small" data-go-tab="notifications">افتح التنبيهات</button></div>
      </div>` : '';
    const stats = dashTab === 'overview' ? `<div class="stats">
      <div class="stat" style="--bar:#D92B3F"><strong>${list.length}</strong><span>عميل</span><small>معاهم كارت من محلك</small></div>
      <div class="stat" style="--bar:#E9A13B"><strong>${list.reduce((a, c) => a + (c.totalStamps || 0), 0)}</strong><span>ختم</span><small>إجمالي الأختام</small></div>
      <div class="stat" style="--bar:#178A50"><strong>${list.filter(c => customerReady(c, programOf(user,c)) && cardTypeOf(programOf(user,c))!=='discount' && cardTypeOf(programOf(user,c))!=='subscription' && cardTypeOf(programOf(user,c))!=='cars').length}</strong><span>مكافأة جاهزة</span><small>مستنية الاستلام</small></div>
      <div class="stat" style="--bar:#8A6D2F"><strong>${list.filter(c => c.lastVisit < monthAgo).length}</strong><span>غايب</span><small>غابوا ${user.settings?.absentDays || 30} يوم+</small></div>
    </div>` : '';
    body.innerHTML = `${stats}${overviewExtra}
      <div class="panel"><h3>${icon('plus')} عميل جديد</h3><p class="sub">اصدر كارت لعميلك، وبعدين ابعتهوله على المحفظة من زرار «كارت المحفظة».</p>
        <p class="field-hint">استخدام الباقة ${planOf(user).name}: ${list.length}/${planLimits(user).customers} عميل · ${user.programs.length}/${planLimits(user).programs} برنامج · ${notificationUsage(user)}/${planLimits(user).notifications} إشعار الشهر ده.</p>
        <form id="customer-form" class="inline-form">
          <input name="name" required placeholder="اسم العميل">
          <input name="phone" placeholder="رقم الموبايل (اختياري)" inputmode="tel">
          <select name="program" id="customer-program" aria-label="برنامج الولاء">${user.programs.map(pr => `<option value="${esc(pr.id)}" data-card-type="${cardTypeOf(pr)}" ${pr.id===user.activeProgramId?'selected':''}>${esc(programLabel(pr))}</option>`).join('')}</select>
          <span id="customer-car-fields" class="car-fields">
          <input name="carModel" maxlength="48" placeholder="نوع العربية والموديل (لكارت سيارات)">
          <input name="carPlate" maxlength="24" placeholder="رقم اللوحة/الشاسيه (اختياري)">
          </span>
          <button class="btn" type="submit">إصدار كارت</button>
        </form></div>
      <div class="panel"><div class="row between wrap"><h3>${icon('users')} العملاء</h3>
        <div class="search-box"><input id="search" placeholder="ابحث بالاسم أو الكود أو الرقم أو اللوحة/الموديل"></div></div>
        <div id="customers"></div></div>`;

    const paintCustomers = (filter = '') => {
      const q = filter.trim().toLowerCase();
      const qFlat = q.replace(/\s+/g, '');
      const shown = mine().filter(c => !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || (c.phone || '').includes(q)
        || (c.carModel || '').toLowerCase().includes(q)
        || (c.carPlate || '').toLowerCase().replace(/\s+/g, '').includes(qFlat));
      $('#customers').innerHTML = shown.length
        ? `<div class="customers">${shown.map(c => customerCardHTML(user, c)).join('')}</div>`
        : `<div class="empty"><span class="big">${logoMark('empty-mark')}</span>${mine().length ? 'مفيش عميل مطابق للبحث ده.' : 'لسه مفيش عملاء. اصدر أول كارت من فوق.'}</div>`;
      bindCustomerActions(db, user, () => paintCustomers($('#search') ? $('#search').value : ''));
    };
    paintCustomers();
    const programSelect = $('#customer-program'), carFields = $('#customer-car-fields');
    const syncCarFields = () => {
      const opt = programSelect && programSelect.selectedOptions[0];
      const isCars = !!opt && opt.dataset.cardType === 'cars';
      if (carFields) carFields.hidden = !isCars;
      if (!isCars && carFields) carFields.querySelectorAll('input').forEach(i => { i.value = ''; });
    };
    if (programSelect) programSelect.addEventListener('change', syncCarFields);
    syncCarFields();
    $$('[data-go-tab]').forEach(b => b.onclick = () => { dashTab = b.dataset.goTab; render(); });
    $('#search').addEventListener('input', e => paintCustomers(e.target.value.trim()));
    $('#customer-form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      if (mine().length >= planLimits(user).customers) { toast(upgradeText(user, 'عدد العملاء')); return; }
      const phone = String(f.get('phone') || '').trim();
      if (phone && mine().some(c => c.phone === phone) &&
          !await confirmModal('رقم مكرر', 'الرقم ده عنده كارت قبل كده. تصدر كارت تاني لنفس الرقم؟', 'أيوه، اصدر')) return;
      const ncProgramId = String(f.get('program') || user.activeProgramId); const nc={ owner: user.username, programId: ncProgramId, programType: cardTypeOf((user.programs||[]).find(p=>p.id===ncProgramId) || activeProgram(user)), name: String(f.get('name')).trim(), phone, code: newCode(), stamps: 0, totalStamps: 0, points: 0, visitsUsed: 0, rewards: 0, createdAt: Date.now(), lastVisit: Date.now() };
      const ncProgram = programOf(user, nc);
      nc.programName = ncProgram.name; nc.programReward = ncProgram.reward;
      if (cardTypeOf(ncProgram)==='subscription') nc.subExpiresAt = Date.now()+ncProgram.subDays*86400000;
      if (cardTypeOf(ncProgram)==='cars') { nc.servicesUsed = 0; nc.carExpiresAt = Date.now()+(ncProgram.carWarrantyDays||365)*86400000; nc.carModel = String(f.get('carModel')||'').trim().slice(0,48); nc.carPlate = String(f.get('carPlate')||'').trim().slice(0,24); }
      if (cardTypeOf(ncProgram)==='discount' && ncProgram.discountExpiryDays) nc.discountExpiresAt = Date.now()+ncProgram.discountExpiryDays*86400000;
      db.customers.unshift(nc); logEvent(db,user.username,'issue','إصدار كارت لـ '+nc.name+' '+nc.code);
      save(db); e.target.reset(); toast('اتصدر الكارت ابعته للعميل من زرار «كارت المحفظة».');
      renderDashBody(db, user);
      affectCelebrate(document.querySelector('.customers .customer-card'));
    });
    return;
  }

  if (dashTab === 'scan') { scanBody(db, user, body, false); return; }

  if (dashTab === 'counter') {
    const link = joinLink(user);
    const counterProgram = activeProgram(user);
    const hasPhone = waNumber(user.settings?.phone || '').length >= 11;
    body.innerHTML = `<div class="panel"><h3>${icon('qr')} QR الكاونتر الجاهز للطباعة</h3>
      <p class="sub">اطبع الستاند ده وحطه على الكاونتر أو الترابيزة. العميل يمسح QR بكاميرا موبايله، يكتب اسمه ورقمه، والكارت يتصدر له يضيفه على Apple Wallet أو Google Wallet.</p>
      <div class="row wrap" style="margin-bottom:12px">${user.programs.map(pr => `<button class="btn small ${pr.id===counterProgram.id?'':'ghost'}" data-counter-program="${esc(pr.id)}">${esc(pr.name)} · ${CARD_TYPES[cardTypeOf(pr)]}</button>`).join('')}</div>
      <p class="field-hint">الـ QR ده لبرنامج «${esc(counterProgram.name)}» بس. كل برنامج له QR انضمام لوحده، والعميل اللي ينضم منه بيبقى على البرنامج ده بس.</p>
      ${hasPhone ? '' : '<p class="error">لسه مفيش رقم واتساب للمحل، فطلب العميل مش هيوصل واتساب. حط رقم موبايل المحل من «إعدادات البزنس» الأول وبعدين اطبع.</p>'}
      <div class="standee" id="standee">
        <div class="standee-head">${logoMark('standee-mark')}<div><strong dir="ltr">Loly Card</strong><small>كارت ولاء ${esc(user.shop)}</small></div></div>
        <h4>امسح واطلب كارتك</h4>
        <p>${esc(programOfferText(counterProgram))}<br>الكارت على Apple Wallet وGoogle Wallet، من غير تطبيق</p>
        <div class="standee-qr" id="counter-qr"></div>
        <p class="standee-foot">وجّه كاميرا موبايلك على الكود · SCAN TO JOIN</p>
      </div>
      <div class="row wrap" style="margin-top:18px">
        <button class="btn" id="counter-download" type="button">${icon('download')} نزّل صورة طباعة عالية الجودة</button>
        <button class="btn ghost" id="counter-print" type="button">اطبع الستاند</button>
        <button class="btn ghost" id="counter-copy" type="button">انسخ لينك الانضمام</button>
      </div>
      <label style="margin-top:16px">لينك الانضمام اللي جوه الـ QR<input readonly dir="ltr" style="text-align:left" value="${esc(link)}" onclick="this.select()"></label>
      <div class="panel" style="margin-top:18px"><h3>${icon('scan')} صفحة ماسح الكاشير</h3>
      <p class="sub">الكاشير آخره مسح وتزويد واستلام بس، من غير لوحة تحكم. كل كاشير له لينك تفعيل وكود مرة واحدة من «إعدادات البزنس ← الكاشير» أو من تطبيق المالك: يدخل الكود أول مرة بس وبعدها الجهاز بيفتكره. اللينك لوحده من غير كود ما بيدخّلش حد.</p>
      <div class="row wrap"><a class="btn dark" href="#/scanner">افتح صفحة الكاشير</a>
      <button class="btn ghost" id="scanner-copy" type="button">انسخ لينك الكاشير</button></div>
      <label style="margin-top:14px">لينك الكاشير (للجهاز المتفعل)<input readonly dir="ltr" style="text-align:left" value="${esc(location.origin + location.pathname + '#/scanner')}" onclick="this.select()"></label></div>
      <p class="field-hint">لو غيّرت اسم المحل أو المكافأة أو رقم الواتساب، اطبع نسخة جديدة عشان الـ QR يبقى محدّث.</p></div>`;
    paintQRSize('counter-qr', link, 280);
    $$('[data-counter-program]').forEach(b => b.onclick = () => {
      user.activeProgramId = b.dataset.counterProgram; syncLegacyProgram(user); save(db); render();
    });
    const scCopy = $('#scanner-copy');
    if (scCopy) scCopy.onclick = async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname + '#/scanner'); toast('اتنسخ لينك الكاشير.'); } catch { toast('النسخ اترفض، انسخه يدويًا.'); } };
    $('#counter-copy').onclick = async () => {
      try { await navigator.clipboard.writeText(link); toast('اتنسخ لينك الانضمام.'); }
      catch { toast('النسخ اترفض، انسخ اللينك يدويًا.'); }
    };
    $('#counter-print').onclick = () => window.print();
    $('#counter-download').onclick = () => {
      const qrCanvas = $('#counter-qr canvas'), qrImg = $('#counter-qr img');
      const draw = qrSource => {
        const W = 1240, H = 1754, cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const x = cv.getContext('2d');
        x.fillStyle = '#FAF6EE'; x.fillRect(0, 0, W, H);
        x.fillStyle = '#191410'; x.fillRect(0, 0, W, 300);
        x.fillStyle = '#D92B3F'; x.fillRect(0, 300, W, 14);
        x.textAlign = 'center';
        x.fillStyle = '#FFFDF8'; x.font = '800 92px Alexandria, sans-serif';
        x.fillText('Loly Card', W / 2, 140);
        x.fillStyle = '#F6D492'; x.font = '600 54px Alexandria, sans-serif';
        x.fillText('كارت ولاء ' + user.shop, W / 2, 235);
        x.fillStyle = '#191410'; x.font = '800 96px Alexandria, sans-serif';
        x.fillText('امسح واطلب كارتك', W / 2, 480);
        x.fillStyle = '#5C5142'; x.font = '500 52px Alexandria, sans-serif';
        x.fillText(programOfferText(counterProgram), W / 2, 580);
        x.fillText('Apple Wallet وGoogle Wallet، من غير تطبيق', W / 2, 660);
        const qs = 760, qx = (W - qs) / 2, qy = 740;
        x.fillStyle = '#FFFFFF';
        x.beginPath(); x.roundRect(qx - 36, qy - 36, qs + 72, qs + 72, 48); x.fill();
        x.strokeStyle = '#E7DCC4'; x.lineWidth = 4; x.stroke();
        if (qrSource) x.drawImage(qrSource, qx, qy, qs, qs);
        x.fillStyle = '#191410'; x.font = '700 50px Alexandria, sans-serif';
        x.fillText('وجّه كاميرا موبايلك على الكود', W / 2, 1640);
        x.fillStyle = '#8A6D2F'; x.font = '600 40px Alexandria, sans-serif';
        x.fillText('SCAN TO JOIN', W / 2, 1705);
        const a = document.createElement('a');
        a.href = cv.toDataURL('image/png');
        a.download = 'loly-card-counter-qr.png'; a.click();
        toast('اتنزّلت صورة الستاند جاهزة للطباعة.');
      };
      if (qrCanvas) draw(qrCanvas);
      else if (qrImg && qrImg.src) { const im = new Image(); im.onload = () => draw(im); im.onerror = () => draw(null); im.src = qrImg.src; }
      else { toast('الـ QR لسه بيتحمّل، استنى ثواني وحاول تاني.'); }
    };
    return;
  }

  if (dashTab === 'design') {
    const program = activeProgram(user);
    const state = { shop: user.shop, reward: program.reward, stampsNeeded: program.stampsNeeded, cardType: cardTypeOf(program),
      stampsPerVisit: program.stampsPerVisit||1, pointsPerVisit: program.pointsPerVisit, pointsNeeded: program.pointsNeeded, discountPercent: program.discountPercent,
      discountApplies: program.discountApplies, discountExpiryDays: program.discountExpiryDays, discountMaxUses: program.discountMaxUses||0,
      subVisits: program.subVisits, subDays: program.subDays, carServices: program.carServices||6, carWarrantyDays: program.carWarrantyDays||365, carRemindDays: program.carRemindDays ?? 30, carReward: program.carReward || '', design: { ...program.design }, settings: user.settings || {} };
    body.innerHTML = `<div class="panel"><h3>${icon('gift')} برامج الولاء — الباقة ${planOf(user).name}</h3>
      <p class="sub">عندك ${user.programs.length} من ${planLimits(user).programs} برنامج. اختار البرنامج النشط وعدّل تصميمه ومكافأته تحت، والعملاء الجدد يقدروا يدخلوا أي برنامج من تبويب العملاء.</p>
      <div class="row wrap v44-prog-list">${user.programs.map(pr => `<span class="v44-prog" data-prog-item="${esc(pr.id)}"><button class="v44-drag-handle" type="button" title="اسحب لترتيب البرنامج" aria-label="اسحب لترتيب ${esc(pr.name)}">⠿</button><button class="btn small ${pr.id===user.activeProgramId?'':'ghost'}" data-program-select="${esc(pr.id)}">${esc(programLabel(pr))}</button></span>`).join('')}
      <button class="btn small dark" id="program-add">${icon('plus')} برنامج جديد</button></div>
      ${user.programs.length > 1 ? '<p class="field-hint">اسحب علامة ⠿ عشان ترتّب البرامج، والترتيب بيتحفظ على طول.</p>' : ''}
      <button class="btn full dark" id="sync-design-wallet-top" style="margin-top:14px">${icon('refresh')} تحديث شكل الكارت على المحفظة — ${esc(programLabel(program))}</button>
      <p class="field-hint">لو كارت المحفظة عند العميل لسه بالشكل القديم، اختار برنامجه من فوق ودوس الزرار ده، الشكل الجديد هيوصله من غير ما يستنى زيارة جاية.</p>
      <p class="field-hint" id="sync-design-status-top" aria-live="polite"></p>
      <p class="field-hint" id="program-status"></p></div><div id="designer-slot"></div>`;
    $$('[data-program-select]').forEach(b => b.onclick = () => {
      user.activeProgramId = b.dataset.programSelect; syncLegacyProgram(user); save(db); render();
    });
    bindProgramDrag(db, user);
    $('#program-add').onclick = async () => {
      if (user.programs.length >= planLimits(user).programs) {
        $('#program-status').textContent = upgradeText(user, 'عدد برامج الولاء'); toast(upgradeText(user, 'عدد برامج الولاء')); return;
      }
      const v = await formModal('برنامج ولاء جديد', [
        { name: 'name', label: 'اسم البرنامج الجديد', value: 'برنامج ' + (user.programs.length + 1), required: true },
        { name: 'cardType', label: 'نوع الكارت', value: 'stamps', options: [
          { value: 'stamps', label: 'كارت أختام' }, { value: 'points', label: 'كارت نقاط' },
          { value: 'discount', label: 'كارت خصم' }, { value: 'subscription', label: 'كارت اشتراك' },
          { value: 'cars', label: 'كارت سيارات' } ] },
        { name: 'reward', label: 'مكافأة البرنامج', value: 'هدية', required: true },
      ], 'اعمل البرنامج');
      if (!v || !v.name.trim() || !v.reward.trim()) return;
      const name = v.name, reward = v.reward;
      const cardType = CARD_TYPES[v.cardType] ? v.cardType : 'stamps';
      const id = 'program-' + Date.now().toString(36);
      user.programs.push({ id, name: name.trim(), reward: reward.trim(), stampsNeeded: 5, cardType,
        pointsPerVisit:10, pointsNeeded:100, discountPercent:10, discountApplies:'على كل الطلبات', discountExpiryDays:0, discountMaxUses:0, subVisits:10, subDays:30, carServices:6, carWarrantyDays:365, carRemindDays:30, carReward:'', design: { ...activeProgram(user).design } });
      user.activeProgramId = id; syncLegacyProgram(user);
      logEvent(db,user.username,'program','إنشاء برنامج ولاء ' + name.trim()); save(db); render();
      toast('اتعمل البرنامج، عدّل تصميمه واحفظه.');
    };
    $('#designer-slot').innerHTML = designerHTML(state, 'dash');
    bindDesigner(state, 'dash');
    const programWalletCustomers = () => programCustomers(db, user, program.id).filter(c => c.walletSerial);
    const actionsEl = $('#dash-actions');
    if (actionsEl) actionsEl.innerHTML = `<button class="btn full" id="save-design" type="button">${icon('save')} حفظ تصميم «${esc(program.name)}»</button>
      <button class="btn full dark" id="sync-design-wallet" type="button" style="margin-top:10px">${icon('refresh')} تحديث كروت المحفظة بالشكل الجديد (${programWalletCustomers().length} كارت)</button>
      <p class="field-hint center" id="sync-design-status" aria-live="polite">الحفظ بيطبّق الشكل الجديد على عملاء البرنامج ده. زرار التحديث بيبعته فورًا لكروت المحفظة الموجودة من غير ما يستنى الختم الجاي، ومن غير تغيير عدد الأختام.</p>`;
    const setSyncStatus = text => {
      const a = $('#sync-design-status'), b = $('#sync-design-status-top');
      if (a) a.textContent = text;
      if (b) b.textContent = text;
    };
    /* حفظ التصميم فعليًا: نفس منطق زرار الحفظ في صفحة المصمم العامة.
       (قبل v40 الزرار كان بينادي saveDesign/designDirty وهما مش معرّفين
       أصلًا، فالضغطة كانت بتقع بخطأ صامت والحفظ والتحديث ما يشتغلوش.) */
    const designSnapshot = src => JSON.stringify({
      shop: src.shop, reward: src.reward, stampsNeeded: src.stampsNeeded, cardType: src.cardType,
      stampsPerVisit: src.stampsPerVisit || 1, pointsPerVisit: src.pointsPerVisit, pointsNeeded: src.pointsNeeded,
      discountPercent: src.discountPercent, discountApplies: src.discountApplies,
      discountExpiryDays: src.discountExpiryDays || 0, discountMaxUses: src.discountMaxUses || 0,
      subVisits: src.subVisits, subDays: src.subDays, carServices: src.carServices || 6,
      carWarrantyDays: src.carWarrantyDays || 365, carRemindDays: src.carRemindDays ?? 30,
      carReward: src.carReward || '', design: src.design });
    const designDirty = () => designSnapshot(state) !== designSnapshot({
      shop: user.shop, reward: program.reward, stampsNeeded: program.stampsNeeded, cardType: cardTypeOf(program),
      stampsPerVisit: program.stampsPerVisit || 1, pointsPerVisit: program.pointsPerVisit, pointsNeeded: program.pointsNeeded,
      discountPercent: program.discountPercent, discountApplies: program.discountApplies,
      discountExpiryDays: program.discountExpiryDays || 0, discountMaxUses: program.discountMaxUses || 0,
      subVisits: program.subVisits, subDays: program.subDays, carServices: program.carServices || 6,
      carWarrantyDays: program.carWarrantyDays || 365, carRemindDays: program.carRemindDays ?? 30,
      carReward: program.carReward || '', design: program.design });
    const saveDesign = () => {
      user.shop = String(state.shop || '').trim() || user.shop;
      program.reward = String(state.reward || '').trim() || program.reward;
      program.stampsNeeded = state.stampsNeeded; program.cardType = state.cardType || cardTypeOf(program);
      program.stampsPerVisit = state.stampsPerVisit || 1; program.pointsPerVisit = state.pointsPerVisit; program.pointsNeeded = state.pointsNeeded;
      program.discountPercent = state.discountPercent; program.discountApplies = String(state.discountApplies || 'على كل الطلبات').slice(0, 64);
      program.discountExpiryDays = state.discountExpiryDays || 0; program.discountMaxUses = Math.max(0, Math.round(Number(state.discountMaxUses) || 0));
      program.subVisits = state.subVisits; program.subDays = state.subDays;
      program.carServices = state.carServices || 6; program.carWarrantyDays = state.carWarrantyDays || 365;
      program.carRemindDays = state.carRemindDays ?? 30; program.carReward = String(state.carReward || '').trim().slice(0, 64);
      program.design = { ...state.design };
      syncLegacyProgram(user);
      logEvent(db, user.username, 'design', 'حفظ تصميم برنامج ' + program.name);
      save(db);
    };
    /* تأكيد بضغطتين على نفس الزرار بدل تأكيد المتصفح:
       متصفح واتساب الداخلي ممكن يحجب نوافذ المتصفح فترجع بصمت
       والزرار يبان ميت. أول ضغطة بتسلّح الزرار وتبين رسالة،
       والتانية خلال 8 ثواني بتنفذ. */
    let syncArmedUntil = 0;
    const runDesignSync = async () => {
      const btn = $('#sync-design-wallet'), topBtn = $('#sync-design-wallet-top'), saveBtn = $('#save-design');
      try {
        const allProgram = programCustomers(db, user, program.id);
        const list = allProgram.filter(c => c.walletSerial);
        const noSerial = allProgram.filter(c => !c.walletSerial);
        const otherWallet = db.customers.filter(c => c.owner === user.username && c.walletSerial && c.programId !== program.id).length;
        if (!walletKey()) { setSyncStatus('لسه مفيش مفتاح WalletWallet مربوط على الجهاز ده. اربطه من تبويب «ربط المحفظة» الأول، وبعدها التحديث هيشتغل.'); toast('اربط مفتاح المحفظة الأول من تبويب «ربط المحفظة».'); return; }
        if (!list.length) {
          setSyncStatus('مفيش كروت محفظة صادرة لعملاء «' + program.name + '» على الجهاز ده'
            + (noSerial.length ? ' (في ' + noSerial.length + ' عميل في البرنامج من غير كارت محفظة صادر: ' + noSerial.map(c => c.name).join('، ') + ')' : '')
            + (otherWallet ? '. في ' + otherWallet + ' كارت محفظة في برامج تانية — اختار برنامج الكارت الصح من فوق الأول.' : '. اصدر كارت من تبويب العملاء الأول.'));
          toast('مفيش كروت محفظة في البرنامج ده على الجهاز ده.');
          return;
        }
        const dirty = designDirty();
        if (Date.now() > syncArmedUntil) {
          syncArmedUntil = Date.now() + 8000;
          setSyncStatus((dirty ? 'في تغييرات تصميم لسه ما اتحفظتش، هتتحفظ الأول. ' : '')
            + 'هتحدّث شكل ' + list.length + ' كارت محفظة لعملاء «' + program.name + '» وعدد الأختام مش هيتغير. دوس نفس الزرار تاني للتأكيد.');
          toast('دوس زرار التحديث تاني للتأكيد.');
          return;
        }
        syncArmedUntil = 0;
        if (dirty) saveDesign();
        [btn, topBtn, saveBtn].forEach(b => { if (b) b.disabled = true; });
        const topLabel = topBtn ? topBtn.innerHTML : '';
        if (topBtn) topBtn.textContent = 'جاري تحديث شكل الكارت…';
        try {
          setSyncStatus(`بنحدّث كروت المحفظة بالشكل الجديد… 0 من ${list.length}`);
          const r = await syncWalletPassList(db, user, list, (done, total, ok, failed) => {
            setSyncStatus(`بنحدّث كروت المحفظة بالشكل الجديد… ${done} من ${total} (نجح ${ok}${failed ? ' · فشل ' + failed : ''})`);
          }, { requireRich: true, designRevision: new Date().toLocaleString('ar-EG') });
          const lines = (r.details || []).map(d => d.ok
            ? '✅ ' + d.name + ': الخدمة قبلت الشكل الجديد وبعتت push' + (d.notifiedDevices === null ? '' : ' لـ ' + d.notifiedDevices + ' جهاز Apple مسجل') + (d.notifiedDevices === 0 ? ' — صفر جهاز Apple مسجل، يعني الكارت مش متثبت على آيفون أو اتمسح منه' : '') + (d.verified ? '، واتحققنا من جسم الكارت عند الخدمة وفيه الشريط الجديد' : d.verifyNote ? '، بس ' + d.verifyNote : '')
            : '❌ ' + d.name + ': ' + d.error);
          setSyncStatus((r.fails.length
            ? `خلص التحديث: نجح ${r.ok} من ${r.total} كارت، وفشل ${r.fails.length}. `
            : `اتحدّث ${r.ok} من ${r.total} كارت محفظة بالشكل الجديد. `)
            + (r.colorDropped ? `اللون المخصص اتشال من ${r.colorDropped} كارت لأن خطة WalletWallet الحالية مش بتسمح بيه (ميزة Pro)، واتحدّثوا باللون الافتراضي — ده مش فشل. ` : '')
            + lines.join(' · ')
            + (noSerial.length ? ' · عملاء البرنامج من غير كارت محفظة ما اتحدّثوش: ' + noSerial.map(c => c.name).join('، ') : ''));
          toast(r.fails.length ? 'التحديث خلص وفيه فشل، بص على النتيجة تحت الزرار.' : 'اتحدّث شكل الكارت على المحفظة ✅');
          logEvent(db, user.username, 'design', `تحديث شكل كروت المحفظة لبرنامج ${program.name}: نجح ${r.ok} من ${r.total}`);
          save(db);
        } finally {
          [btn, topBtn, saveBtn].forEach(b => { if (b) b.disabled = false; });
          if (topBtn && topLabel) topBtn.innerHTML = topLabel;
        }
      } catch (e) {
        setSyncStatus('تحديث الشكل وقف: ' + (e && e.message ? e.message : e));
        toast('تحديث الشكل وقف، بص على السبب تحت الزرار.');
      }
    };
    const syncTop = $('#sync-design-wallet-top');
    if (syncTop) syncTop.onclick = runDesignSync;
    const saveDesignBtn = $('#save-design');
    if (saveDesignBtn) saveDesignBtn.onclick = () => {
      try {
        saveDesign();
        setSyncStatus('اتحفظ تصميم «' + program.name + '» ✅ الشكل الجديد هيبان على كروت العملاء الجدد، ودوس «تحديث شكل الكارت على المحفظة» عشان يوصل للكروت الموجودة دلوقتي.');
        toast('اتحفظ تصميم البرنامج ✅');
      } catch (e) {
        setSyncStatus('الحفظ وقف: ' + (e && e.message ? e.message : e));
        toast('الحفظ وقف، بص على السبب تحت الزرار.');
      }
    };
    const syncBtn = $('#sync-design-wallet');
    if (syncBtn) syncBtn.onclick = runDesignSync;
    return;
  }

  if (dashTab === 'notifications' || dashTab === 'messages') {
    /* الإشعارات والحملات على برنامج واحد بس: البرنامج المختار حاليًا.
       عملاء باقي البرامج ما يوصلهمش إشعار برنامج مش بتاعهم. */
    const notifProgram = activeProgram(user);
    const list = programCustomers(db, user, notifProgram.id);
    const absentList = list.filter(c => c.lastVisit < monthAgo);
    const readyList = list.filter(c => customerBenefitReady(c, programOf(user,c)));
    const walletList = list.filter(c => c.walletSerial);
    const history = (db.events || []).filter(e => e.owner === user.username && ['notify','stamp','redeem','edit','approve','cashier'].includes(e.type)).slice(0, 15);
    const ct = campaignTexts(user, notifProgram);
    const segs = [
      ['المحل فاضي دلوقتي', ct.quiet, list],
      ['وحشتنا، غبت عنا', ct.absent, absentList],
      [ct.readyTitle, ct.ready, readyList],
      [ct.nearTitle, ct.near, list.filter(c => customerNearDone(c, programOf(user,c)))],
      ['عرض لحاملي الكارت', ct.offer, list],
      ['بداية أسبوع جديدة', ct.week, list],
      ...(cardTypeOf(notifProgram)==='cars' ? [['تذكير ضمان/صيانة العربية', `تذكير من ${user.shop}: ضمان عربيتك قرب يخلص أو صيانتك قربت. تعالى راجع كارت سياراتك وجدّد الضمان قبل ما ينتهي.`, list.filter(c => carWarrantyDueSoon(c, notifProgram) || carExpired(c) || carServicesLeft(c, notifProgram)<=1)]] : []),
      ...(cardTypeOf(notifProgram)==='subscription' ? [['تذكير انتهاء الاشتراك', `تذكير من ${user.shop}: اشتراكك قرب يخلص أو زياراتك قربت تخلص. تعالى استخدم اللي فاضلك وجدّد اشتراكك قبل ما ينتهي.`, list.filter(c => subDueSoon(c) || subExpired(c) || subVisitsLeft(c, notifProgram)<=1)]] : []),
    ];
    const walletCount = arr => arr.filter(c => c.walletSerial).length;
    const loc = shopLocation(user);
    body.innerHTML = `
      <div class="notif-hero">
        <div><span class="eyebrow">مركز التنبيهات</span><h3>رجّع عميلك في الوقت الصح</h3>
        <p>إشعار فعلي على شاشة قفل العميل اللي كارت المحفظة متثبت عنده، ورسائل جاهزة للي لسه معندوش كارت محفظة. تحديث الكارت بيوصله لوحده، وقرب المحل بيظهر الكارت عند العميل.</p></div>
        <div class="notif-kpis">
          <div><strong>${walletList.length}</strong><span>كارت محفظة</span></div>
          <div><strong>${absentList.length}</strong><span>غايب</span></div>
          <div><strong>${readyList.length}</strong><span>${esc(ct.readyTitle)}</span></div>
          <div><strong>${loc ? icon('pin') : '—'}</strong><span>${loc ? 'قرب المحل مفعّل' : 'قرب المحل لسه'}</span></div>
        </div>
      </div>
      ${walletKey() ? '<p class="ok-note">المحفظة مربوطة على الجهاز ده، الإشعارات الفعلية جاهزة للإرسال لعملاء المحفظة.</p>' : '<p class="error">لسه المحفظة مش مربوطة على الجهاز ده. اربطها من تبويب «ربط المحفظة» عشان الإشعار الفعلي يشتغل، ولحد وقتها انسخ الرسالة لواتساب.</p>'}
      <p class="${notificationUsage(user) >= planLimits(user).notifications ? 'error' : 'ok-note'}">باقة ${planOf(user).name}: استخدمت ${notificationUsage(user)} من ${planLimits(user).notifications} إشعار الشهر ده.${planLimits(user).campaigns ? '' : ' حملات الغايبين والعروض والرسائل الجماعية من الباقة الفضية.'}</p>
      <div class="panel"><h3>${icon('zap')} حملات جاهزة بضغطة</h3>
      <div class="row wrap" style="margin-bottom:12px">${user.programs.map(pr => `<button class="btn small ${pr.id===notifProgram.id?'':'ghost'}" data-notif-program="${esc(pr.id)}">${esc(pr.name)} · ${CARD_TYPES[cardTypeOf(pr)]}</button>`).join('')}</div>
      <p class="field-hint">الإشعارات دي لعملاء «${esc(notifProgram.name)}» بس (${list.length} عميل). بدّل البرنامج من فوق لو عايز تبعت لبرنامج تاني.</p>
      <p class="sub">اختار الموقف، واحنا مجهزين الرسالة والمجموعة الصح. الإشعار بيروح لعملاء Apple وGoogle Wallet، والنسخ لواتساب لأي عميل تاني.</p>
      <p class="field-hint">ملحوظة Google Wallet: جوجل بتسمح بـ 3 إشعارات بس لكل كارت في 24 ساعة، وبعدها الكارت بيتحدّث من غير إشعار لحد تاني يوم. ولازم إشعارات Google Wallet تبقى شغالة عند العميل من إعدادات موبايله.</p>
      <div class="msg-grid">${segs.map(([title, text, arr], i) => `
        <div class="msg-card"><h4>${title} <span class="badge">${arr.length} عميل</span> <span class="badge green">${icon('wallet')} ${walletCount(arr)} محفظة</span></h4><p>${esc(text)}</p>
        <div class="row wrap">
          <button class="btn small" data-send-msg="${i}" ${walletCount(arr) ? '' : 'disabled'}>${icon('send')} إرسال إشعار فعلي</button>
          <button class="btn small ghost" data-copy-msg="${i}">نسخ لواتساب</button>
        </div></div>`).join('')}</div>
      <p class="field-hint" id="send-status"></p></div>

      <div class="dash-grid">
        <div class="panel" style="margin:0"><h3>${icon('edit')} رسالة من عندك</h3>
          <p class="sub">اكتب أي رسالة وابعتها إشعار فعلي لعملاء المحفظة.</p>
          <form id="custom-msg-form">
            <label>نص الرسالة<textarea name="text" rows="3" maxlength="240" required placeholder="مثال: النهاردة عرض خاص لحاملي الكارت، تعالى استخدم كارتك"></textarea></label>
            <label>تبعت لمين؟<select name="seg">
              <option value="all">كل عملاء المحفظة (${walletCount(list)})</option>
              <option value="absent">الغايبين بس (${walletCount(absentList)})</option>
              <option value="ready">${esc(ct.readyTitle)} (${walletCount(readyList)})</option>
            </select></label>
            <button class="btn" type="submit" style="margin-top:16px">${icon('send')} إرسال الإشعار دلوقتي</button>
            <p class="field-hint" id="custom-status"></p>
          </form></div>
        <div class="panel" style="margin:0"><h3>${icon('pin')} تنبيهات تلقائية</h3>
          <ul class="auto-list">
            <li><strong>مع كل زيارة:</strong> العميل يوصله إشعار برصيد كارت «${esc(notifProgram.name)}» الجديد.</li>
            <li><strong>${esc(ct.readyTitle)}:</strong> إشعار بلغة نوع البرنامج لما ${cardTypeOf(notifProgram)==='stamps'||cardTypeOf(notifProgram)==='points' ? 'المكافأة تكمّل وتبقى جاهزة للاستلام' : 'المنفعة تبقى جاهزة للاستخدام'}.</li>
            ${cardTypeOf(notifProgram)==='subscription' ? '<li><strong>تذكير الاشتراك:</strong> شريحة جاهزة فوق للي اشتراكهم قرب يخلص أو زياراتهم قربت تخلص.</li>' : ''}
            ${cardTypeOf(notifProgram)==='cars' ? '<li><strong>تذكير الضمان:</strong> شريحة جاهزة فوق للي ضمانهم قرب يخلص أو صيانتهم قربت.</li>' : ''}
            <li><strong>قرب المحل:</strong> ${loc ? 'موقع محلك محفوظ وبيتحط في كارت المحفظة، والكارت يظهر على شاشة القفل قرب المحل (~100 متر عند Apple).' : 'لسه محتاج تحفظ موقع المحل من إعدادات البزنس عشان الكارت يظهر قرب المحل.'}</li>
            <li><strong>الغياب:</strong> ${absentList.length} عميل غايب ${user.settings?.absentDays || 30} يوم+ ومستني رسالة رجوع.</li>
          </ul>
          <div class="row wrap"><button class="btn small ghost" id="notif-settings">${icon('gear')} إعدادات القرب والغياب</button>
          <button class="btn small ghost" id="browser-notif">${icon('bell')} جرّب تنبيه جهازك</button></div>
          <p class="field-hint" id="browser-notif-status"></p></div>
      </div>

      <div class="panel"><h3>${icon('users')} مين محتاج رسالة دلوقتي؟</h3>
        ${readyList.length || absentList.length ? `<div class="notif-people">
          ${readyList.map(c => `<div class="notif-person"><div><strong>${icon('gift')} ${esc(c.name)}</strong><small>${esc(ct.readyTitle)} · ${c.walletSerial ? 'على المحفظة' : 'معندوش كارت محفظة'}</small></div>
            <button class="btn small" data-notify-one="${c.code}" data-kind="ready" ${c.walletSerial ? '' : 'disabled'}>إشعار</button></div>`).join('')}
          ${absentList.map(c => `<div class="notif-person"><div><strong>${icon('clock')} ${esc(c.name)}</strong><small>غايب من ${new Date(c.lastVisit).toLocaleDateString('ar-EG')} · ${c.walletSerial ? 'على المحفظة' : 'معندوش كارت محفظة'}</small></div>
            <button class="btn small" data-notify-one="${c.code}" data-kind="absent" ${c.walletSerial ? '' : 'disabled'}>إشعار</button></div>`).join('')}
        </div>` : '<p class="muted">مفيش غايبين ولا حد محتاج رسالة دلوقتي</p>'}
        <p class="field-hint" id="one-status"></p></div>

      <div class="panel"><h3>${icon('report')} آخر التنبيهات والنشاط</h3>
        ${history.length ? `<ul class="report-list">${history.map(e => `<li>${esc(e.text)} <small class="muted">· ${new Date(e.at).toLocaleString('ar-EG')}</small></li>`).join('')}</ul>` : '<p class="muted">أول إشعار أو ختم هيظهر هنا.</p>'}
      </div>`;
    const sendTo = async (arr, text, statusEl, campaign = false) => {
      const targets = arr.filter(c => c.walletSerial);
      if (campaign && !planLimits(user).campaigns) {
        statusEl.textContent = 'حملات الغايبين والعروض والرسائل الجماعية من الباقة الفضية. رقّي من إدارة Loly Card.';
        toast('الحملات من الباقة الفضية.'); return;
      }
      const remaining = planLimits(user).notifications - notificationUsage(user);
      if (targets.length > remaining) {
        statusEl.textContent = `مش هيتبعت: محتاج ${targets.length} إشعار وفاضل ${Math.max(0,remaining)} بس في باقة ${planOf(user).name} الشهر ده. رقّي الباقة أو ابعت لمجموعة أصغر.`;
        toast(upgradeText(user, 'عدد الإشعارات')); return;
      }
      if (!walletKey()) { statusEl.textContent = 'اربط مفتاح WalletWallet الأول من تبويب «ربط المحفظة»، وبعدها الإرسال هيشتغل.'; return; }
      if (!targets.length) { statusEl.textContent = 'مفيش عملاء كارت المحفظة متثبت عندهم في المجموعة دي لسه.'; return; }
      let ok = 0, noDevice = 0, done = 0; const fails = [];
      // Send in parallel (bounded) instead of one-by-one, so the last
      // customer in a campaign is not delayed by everyone before them.
      // 5 at a time stays well under WalletWallet's 60 writes/minute.
      let next = 0;
      const worker = async () => {
        while (next < targets.length) {
          const c = targets[next++];
          try { const r = await sendWalletMessage(db, user, c, text); ok++; save(db); if (r.notifiedDevices === 0) noDevice++; }
          catch (e) { fails.push(c.name + ': ' + e.message); }
          done++;
          statusEl.textContent = `بنبعت… ${done}/${targets.length}`;
        }
      };
      await Promise.all(Array.from({ length: Math.min(5, targets.length) }, worker));
      statusEl.textContent = `اتبعت الإشعار لـ ${ok} عميل على محفظته.`
        + (noDevice ? ` ملحوظة: ${noDevice} منهم مفيش جهاز Apple مسجل عند الخدمة (الرقم ده بيعد أجهزة Apple بس، وكارت Google Wallet ممكن يكون متثبت ووصله التحديث عادي).` : '')
        + (fails.length ? ` فشل ${fails.length}: ${fails.join(' · ')}` : '');
      toast(ok ? `اتبعت الإشعار لـ ${ok} عميل` : 'الإرسال فشل، شوف السبب تحت الرسالة.');
    };
    $$('[data-notif-program]').forEach(b => b.onclick = () => {
      user.activeProgramId = b.dataset.notifProgram; syncLegacyProgram(user); save(db); render();
    });
    $$('[data-copy-msg]').forEach(b => b.onclick = async () => {
      const text = segs[Number(b.dataset.copyMsg)][1];
      try { await navigator.clipboard.writeText(text); toast('اتنسخت الرسالة الصقها في واتساب.'); }
      catch { toast(text); }
    });
    $$('[data-send-msg]').forEach(b => b.onclick = async () => {
      const [title, text, arr] = segs[Number(b.dataset.sendMsg)];
      /* أي إرسال من الحملات الجاهزة حملة، حتى لو وصل لعميل محفظة واحد،
         عشان باقة من غير حملات ما تلفش عليها واحد واحد. */
      if (!await confirmModal('إرسال حملة «' + title + '»', 'تبعت إشعار «' + title + '» فعليًا لـ ' + walletCount(arr) + ' عميل محفظة؟', 'أيوه، ابعت')) return;
      sendTo(arr, text, $('#send-status'), true);
    });
    $$('[data-notify-one]').forEach(b => b.onclick = async () => {
      const c = list.find(x => x.code === b.dataset.notifyOne); if (!c) return;
      const text = b.dataset.kind === 'ready' ? ct.readyOne(c.name) : ct.absentOne(c.name);
      if (!await confirmModal('إشعار لـ ' + c.name, 'تبعت إشعار فعلي لـ ' + c.name + '؟', 'أيوه، ابعت')) return;
      /* رسالة الغياب/الرجوع حملة حتى لو لعميل واحد؛ إشعار المكافأة
         الجاهزة تنبيه حالة العميل نفسه فبيفضل متاح في أي باقة. */
      sendTo([c], text, $('#one-status'), b.dataset.kind !== 'ready');
    });
    $('#custom-msg-form').addEventListener('submit', async e => {
      e.preventDefault(); const f = new FormData(e.target);
      const arr = f.get('seg') === 'absent' ? absentList : f.get('seg') === 'ready' ? readyList : list;
      if (!await confirmModal('إرسال رسالة', 'تبعت الرسالة دي إشعار فعلي لـ ' + walletCount(arr) + ' عميل محفظة؟', 'أيوه، ابعت')) return;
      /* الرسالة الحرة عرض/حملة مهما كان عدد اللي هيوصلهم، حتى واحد. */
      sendTo(arr, String(f.get('text')), $('#custom-status'), true);
    });
    $('#notif-settings').onclick = () => { dashTab = 'settings'; render(); };
    $('#browser-notif').onclick = async () => {
      const st = $('#browser-notif-status');
      const msg = absentList.length ? `عندك ${absentList.length} عميل غايب في ${user.shop}.` : 'مفيش غايبين دلوقتي';
      if (!('Notification' in window)) { st.textContent = msg + ' (المتصفح مش بيدعم إشعارات الجهاز)'; return; }
      let perm = Notification.permission;
      if (perm === 'default') perm = await Notification.requestPermission();
      if (perm === 'granted') { new Notification('Loly Card — ' + user.shop, { body: msg }); st.textContent = 'اتبعت تنبيه على جهازك'; }
      else st.textContent = msg + ' — إشعارات المتصفح مقفولة.';
    };
    return;
  }

  if (dashTab === 'reports') {
    if (!planLimits(user).fullReports) {
      const list=mine(); const events=(db.events||[]).filter(e=>e.owner===user.username && e.at >= Date.now()-7*86400000);
      const week = Array.from({length:7},(_,i)=>{const day=new Date();day.setHours(0,0,0,0);day.setDate(day.getDate()-(6-i));
        return {label:day.toLocaleDateString('ar-EG',{weekday:'short'}),count:events.filter(e=>(e.type==='stamp'||e.type==='redeem')&&e.at>=day.getTime()&&e.at<day.getTime()+86400000).length};});
      const maxWeek=Math.max(1,...week.map(d=>d.count));
      body.innerHTML=`<div class="panel"><h3>${icon('chart')} تقارير آخر ٧ أيام — الباقة ${planOf(user).name}</h3>
        <p class="sub">عندك ${list.length}/${planLimits(user).customers} عميل. التحليلات الكاملة وتصدير بيانات العملاء من الباقة الفضية.</p>
        <div class="week-chart">${week.map(d=>`<div class="week-col"><span>${d.count}</span><i style="height:${Math.max(8,d.count/maxWeek*100)}%"></i><small>${d.label}</small></div>`).join('')}</div>
        <button class="btn ghost" id="export-locked">${icon('download')} تصدير العملاء CSV — الفضية</button></div>`;
      $('#export-locked').onclick=()=>toast('تصدير بيانات العملاء من الباقة الفضية. رقّي من إدارة Loly Card.');
      return;
    }
    const list=mine(); const events=(db.events||[]).filter(e=>e.owner===user.username);
    const absent=list.filter(c=>c.lastVisit<monthAgo);
    const top=[...list].sort((a,b)=>b.totalStamps-a.totalStamps).slice(0,5);
    body.innerHTML=`<div class="stats">
      <div class="stat" style="--bar:#D92B3F"><strong>${list.length}</strong><span>عميل</span><small>كروت صادرة</small></div>
      <div class="stat" style="--bar:#E9A13B"><strong>${list.reduce((a,c)=>a+c.totalStamps,0)}</strong><span>ختم</span><small>إجمالي الزيارات المختمة</small></div>
      <div class="stat" style="--bar:#178A50"><strong>${list.reduce((a,c)=>a+(c.rewards||0),0)}</strong><span>مكافأة</span><small>اتسلّمت فعلًا</small></div>
      <div class="stat" style="--bar:#8A6D2F"><strong>${absent.length}</strong><span>غايب</span><small>${user.settings?.absentDays||30} يوم أو أكتر</small></div>
    </div>
    <div class="panel"><div class="row between wrap"><h3>${icon('chart')} تقرير محلك</h3>
      <button class="btn small" id="export-csv">${icon('download')} تصدير العملاء CSV</button></div>
      <h4>أكتر عملاء بييجوا</h4>
      ${top.length?`<ol class="report-list">${top.map(c=>`<li><strong>${esc(c.name)}</strong> — ${c.totalStamps} ختم · ${c.rewards||0} مكافأة · آخر زيارة ${new Date(c.lastVisit).toLocaleDateString('ar-EG')}</li>`).join('')}</ol>`:'<p class="muted">لسه مفيش عملاء.</p>'}
      <h4>الغايبين اللي محتاجين رسالة</h4>
      ${absent.length?`<ul class="report-list">${absent.map(c=>`<li><strong>${esc(c.name)}</strong> — آخر زيارة ${new Date(c.lastVisit).toLocaleDateString('ar-EG')} ${c.phone?'· '+esc(c.phone):''}</li>`).join('')}</ul>`:'<p class="muted">مفيش غايبين دلوقتي</p>'}
    </div>
    <div class="panel"><h3>${icon('report')} آخر نشاط في محلك</h3>
      ${events.length?`<ul class="report-list">${events.slice(0,20).map(e=>`<li>${esc(e.text)} <small class="muted">· ${new Date(e.at).toLocaleString('ar-EG')}</small></li>`).join('')}</ul>`:'<p class="muted">النشاط هيظهر هنا مع أول ختم أو كارت.</p>'}
    </div>`;
    $('#export-csv').onclick=()=>{
      const rows=[['name','phone','code','stamps','totalStamps','rewards','lastVisit'],
        ...list.map(c=>[c.name,c.phone||'',c.code,c.stamps,c.totalStamps,c.rewards||0,new Date(c.lastVisit).toISOString()])];
      const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
      a.download='loly-card-customers.csv';a.click();URL.revokeObjectURL(a.href);toast('اتصدّر التقرير CSV');};
    return;
  }

  if (dashTab === 'settings') {
    const s=user.settings||{};
    const absent=mine().filter(c=>c.lastVisit<monthAgo);
    body.innerHTML=`<div class="panel"><h3>${icon('gear')} إعدادات البزنس الخاص</h3>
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
          <label>مكافأة البرنامج النشط<input name="reward" value="${esc(activeProgram(user).reward)}" required></label>
          <label>تنبيه الغياب بعد كام يوم؟<input name="absentDays" type="number" min="3" max="180" value="${s.absentDays||30}"></label>
        </div>
        <label class="check-row" style="margin-top:18px"><input type="checkbox" name="alerts" ${s.alerts?'checked':''}> فعّل تنبيهات الغايبين على الجهاز ده</label>
        <button class="btn" type="submit" style="margin-top:18px">${icon('save')} حفظ إعدادات البزنس</button>
      </form></div>

      <div class="panel"><h3>${icon('bell')} تنبيهات الغايبين</h3>
        <p class="sub">عندك <strong>${absent.length}</strong> عميل غايب ${s.absentDays||30} يوم+. التنبيه هنا على جهازك، والرسالة الجاهزة تنسخها واتساب. الإرسال التلقائي للعملاء محتاج خدمة رسائل مربوطة بعدين، ومش هنوهمك إنه شغال.</p>
        <div class="row wrap"><button class="btn" id="notify-absent">${icon('bell')} نبّهني دلوقتي</button>
        <button class="btn ghost" id="go-messages">${icon('message')} افتح الرسائل الجاهزة</button></div>
        <p class="field-hint" id="notify-status"></p></div>

      <div class="panel"><h3>${icon('gift')} باقتك الحالية</h3>
        <p>${planBadge(user)}</p>
        <p class="sub">العملاء ${mine().length}/${planLimits(user).customers} · البرامج ${user.programs.length}/${planLimits(user).programs} · الفروع ${user.branches.length}/${planLimits(user).branches} · الإشعارات ${notificationUsage(user)}/${planLimits(user).notifications} الشهر ده. تغيير الباقة من إدارة Loly Card، وبعدها افتح لينك تحديث الباقة اللي الإدارة تبعتهولك مرة واحدة على المتصفح ده وهتتحدث حدودك فورًا من غير ما يضيع أي عميل أو ختم.</p>
        ${waLink(siteConfig().whatsapp,'أهلًا، عايز أرقّي باقة محل '+user.shop+' في Loly Card.') ? `<a class="btn" target="_blank" rel="noopener" href="${waLink(siteConfig().whatsapp,'أهلًا، عايز أرقّي باقة محل '+user.shop+' في Loly Card.')}">${icon('message')} اطلب ترقية واتساب</a>` : ''}
      </div>
      <div class="panel"><h3>${icon('pin')} فروع المحل</h3>
        <p class="sub">باقتك ${planOf(user).name} فيها حتى ${planLimits(user).branches} فرع. كل فرع له عنوانه وموقعه ورسالة قرب، وبيتحطوا في كارت المحفظة.</p>
        <div class="notif-people">${user.branches.map((b,i)=>`<div class="notif-person"><div><strong>${esc(b.name)}</strong><small>${esc(b.address||'من غير عنوان')} ${b.lat&&b.lng?'· الموقع محفوظ':'· لسه مفيش موقع'}</small></div>
          <span class="row wrap"><button class="btn small ghost" data-branch-edit="${esc(b.id)}">عدّل</button>${i?`<button class="btn small ghost" data-branch-del="${esc(b.id)}">حذف</button>`:''}</span></div>`).join('')}</div>
        <button class="btn" id="branch-add" type="button" style="margin-top:16px">${icon('plus')} أضف فرع</button>
        <p class="field-hint" id="branch-status"></p>
      </div>
      <div class="panel"><h3>${icon('pin')} قرب المحل — الفرع الرئيسي</h3>
        <p class="sub">حط موقع محلك ورسالة القرب، والموقع بيتحط جوه كارت المحفظة نفسه: لما العميل يقرب من المحل (Apple بتظهر الكارت على شاشة القفل في حدود ~100 متر تقريبًا، والمسافة دي من Apple ومش بتتكبر لكيلومترات) بيظهر له الكارت بالرسالة دي. لازم العميل يكون مفعّل إظهار الكارت على شاشة القفل والموقع على موبايله.</p>
        <form id="loc-form">
          <div class="grid2">
            <label>خط العرض Lat<input name="lat" value="${esc(s.lat||'')}" dir="ltr" placeholder="31.0409"></label>
            <label>خط الطول Lng<input name="lng" value="${esc(s.lng||'')}" dir="ltr" placeholder="31.3785"></label>
          </div>
          <div class="grid2">
            <label>نصف قطر الاختبار بالمتر (لاختبارك انت بس)<input name="radius" type="number" min="50" max="5000" value="${s.radius||300}"></label>
            <label>رسالة القرب<input name="nearMsg" value="${esc(s.nearMsg||'')}" placeholder="سيبها فاضية وهنكتبها بلغة نوع برنامج كل عميل"></label>
          </div>
          <div class="row wrap" style="margin-top:18px">
            <button class="btn ghost" type="button" id="use-location">${icon('pin')} استخدم موقعي الحالي كمحل</button>
            <button class="btn" type="submit">${icon('save')} حفظ الموقع</button>
            <button class="btn dark" type="button" id="test-near">اختبر القرب</button>
            <button class="btn" type="button" id="sync-loc">${icon('pin')} حدّث كروت المحفظة بالموقع</button>
          </div><p class="field-hint" id="loc-status"></p>
        </form></div>

      <div class="panel"><h3>${icon('scan')} الكاشير — تفعيل بكود مرة واحدة</h3>
        <p class="sub">كل كاشير له لينك تفعيل وكود ٦ أرقام بيشتغل مرة واحدة وينتهي بعد ٤٨ ساعة. يدخل الكود أول مرة بس على جهاز المحل، وبعدها الجهاز بيفتكره ويفتح صفحة الكاشير على طول: مسح وتزويد واستلام بس، من غير لوحة تحكم. اللينك لوحده من غير كود ما بيدخّلش حد، وتقدر تعمل أكتر من كاشير وتلغي أي واحد.</p>
        <div class="notif-people">${(user.cashiers||[]).length ? user.cashiers.map(c => `<div class="notif-person">
          <div><strong>${esc(c.name)}</strong><small>${c.status==='active' ? 'متفعل على جهاز' + (c.usedAt ? ' من ' + new Date(c.usedAt).toLocaleDateString('ar-EG') : '') : c.status==='revoked' ? 'ملغي' : (c.exp && Date.now()>c.exp ? 'الكود انتهى، اعمل واحد جديد' : 'لسه ما اتفعلش · الكود صالح لحد ' + (c.exp ? new Date(c.exp).toLocaleString('ar-EG') : ''))}</small></div>
          <span class="row wrap">${c.status!=='revoked' ? `<button class="btn small ghost danger" data-cashier-revoke="${esc(c.id)}">إلغاء</button>` : ''}
          <button class="btn small ghost" data-cashier-del="${esc(c.id)}">حذف</button></span></div>`).join('')
          : '<p class="muted">لسه مفيش كاشير. اعمل أول كاشير من تحت.</p>'}</div>
        <form id="cashier-add-form" class="inline-form" style="margin-top:16px">
          <input name="name" required placeholder="اسم الكاشير، مثال: أحمد" maxlength="40">
          <button class="btn" type="submit">${icon('plus')} كاشير جديد + كود تفعيل</button>
        </form>
        <div id="cashier-created"></div>
        <p class="field-hint">الكود بيظهر مرة واحدة هنا، ابعته للكاشير في رسالة خاصة. إلغاء كاشير متفعل بيقفله على جهازه على طول.</p>
      </div>

      <div class="panel"><h3>${icon('lock')} وضع الكاشير بـ PIN</h3>
        <p class="sub">سلّم الموبايل أو التابلت للكاشير وانت مطمّن: وضع الكاشير بيفتح المسح والختم واستلام المكافأة بس، من غير إعدادات ولا عملاء ولا تقارير ولا مفتاح محفظة. الخروج منه بالـ PIN، وبيفضل مقفول حتى لو الصفحة اتحدّثت.</p>
        <p>${s.cashierPinHash ? `<span class="badge green">${icon('check')} PIN الكاشير متظبط</span>` : '<span class="badge">لسه مفيش PIN</span>'}</p>
        <form id="cashier-pin-form">
          <div class="grid2">
            <label>${s.cashierPinHash ? 'PIN جديد (٤ لـ ٦ أرقام)' : 'PIN الكاشير (٤ لـ ٦ أرقام)'}<input name="pin" type="password" inputmode="numeric" autocomplete="new-password" pattern="[0-9]{4,6}" required placeholder="••••"></label>
            <label>كلمة مرور حساب المحل للتأكيد<input name="password" type="password" autocomplete="current-password" required></label>
          </div>
          <div class="row wrap" style="margin-top:18px">
            <button class="btn" type="submit">${icon('save')} ${s.cashierPinHash ? 'غيّر الـ PIN' : 'احفظ الـ PIN'}</button>
            ${s.cashierPinHash ? '<button class="btn ghost" type="button" id="cashier-pin-remove">شيل الـ PIN</button>' : ''}
          </div>
          <p class="field-hint">بعد الحفظ، فعّل الوضع من زرار «وضع الكاشير بـ PIN» في القايمة الجانبية. الـ PIN بيتحفظ مشفّر ومش بيطلع في النسخة الاحتياطية.</p>
        </form></div>

      <div class="panel"><h3>${icon('lock')} حسابي</h3>
        <p class="sub">اسم المستخدم: <strong dir="ltr">${esc(user.username)}</strong></p>
        <div class="row wrap" style="margin-bottom:18px">
          <button class="btn ghost" type="button" id="backup-export">${icon('download')} نسخة احتياطية لبيانات محلي</button>
          <label class="btn ghost logo-upload">${icon('upload')} استرجاع نسخة<input id="backup-import" type="file" accept="application/json" hidden></label>
        </div>
        <p class="field-hint">النسخة فيها عملاء محلك وتصميمه وإعداداته بس، من غير كلمة المرور ومن غير مفتاح المحفظة. احفظها في مكان آمن.</p>
        <form id="pass-form" class="inline-form">
          <input name="current" type="password" placeholder="كلمة المرور الحالية" required>
          <input name="next" type="password" placeholder="الجديدة (٨+)" minlength="8" required>
          <button class="btn" type="submit">غيّر كلمة المرور</button>
        </form></div>`;
    $('#biz-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);
      user.shop=String(f.get('shop')).trim()||user.shop; user.design.type=String(f.get('type'));
      activeProgram(user).reward=String(f.get('reward')).trim()||activeProgram(user).reward; syncLegacyProgram(user); user.branches[0].address=String(f.get('address')||'').trim();
      user.settings={...user.settings,phone:String(f.get('phone')||'').trim(),address:String(f.get('address')||'').trim(),
        absentDays:Math.min(180,Math.max(3,Number(f.get('absentDays'))||30)),alerts:f.get('alerts')==='on'};
      logEvent(db,user.username,'settings','تحديث إعدادات البزنس');save(db);toast('اتحفظت إعدادات البزنس');render();});
    $('#notify-absent').onclick=async()=>{
      const st=$('#notify-status');
      const msg=absent.length?`عندك ${absent.length} عميل غايب في ${user.shop}. افتح الرسائل الجاهزة ورجّعهم.`:'مفيش غايبين دلوقتي';
      if(!('Notification' in window)){st.textContent=msg+' (المتصفح مش بيدعم إشعارات الجهاز)';toast(msg);return;}
      let perm=Notification.permission;
      if(perm==='default') perm=await Notification.requestPermission();
      if(perm==='granted'){new Notification('Loly Card — '+user.shop,{body:msg});st.textContent='اتبعت تنبيه على الجهاز ده';}
      else{st.textContent=msg+' — إشعارات المتصفح مقفولة، فعّلها من إعدادات الموقع.';toast(msg);} };
    $('#go-messages').onclick=()=>{dashTab='notifications';render();};
    const locStatus=t=>{$('#loc-status').textContent=t;};
    $('#use-location').onclick=()=>{ if(!navigator.geolocation){locStatus('المتصفح مش بيدعم الموقع.');return;}
      locStatus('بنحدد موقعك…');
      navigator.geolocation.getCurrentPosition(p=>{const f=$('#loc-form');f.lat.value=p.coords.latitude.toFixed(6);f.lng.value=p.coords.longitude.toFixed(6);
        locStatus('اتحط موقعك الحالي، اضغط حفظ الموقع.');},()=>locStatus('الموقع اترفض. اسمح بالموقع أو اكتب الإحداثيات يدويًا.')); };
    $('#loc-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);
      user.settings={...user.settings,lat:String(f.get('lat')||'').trim(),lng:String(f.get('lng')||'').trim(),
        radius:Math.min(5000,Math.max(50,Number(f.get('radius'))||300)),nearMsg:String(f.get('nearMsg')||'').trim()};
      Object.assign(user.branches[0],{lat:user.settings.lat,lng:user.settings.lng,nearMsg:user.settings.nearMsg});
      save(db);toast('اتحفظ موقع المحل');locStatus('اتحفظ. جرّب «اختبر القرب».');});
    $('#test-near').onclick=()=>{ const lat=parseFloat(user.settings.lat),lng=parseFloat(user.settings.lng);
      if(isNaN(lat)||isNaN(lng)){locStatus('احفظ موقع المحل الأول.');return;}
      if(!navigator.geolocation){locStatus('المتصفح مش بيدعم الموقع.');return;}
      locStatus('بنقيس المسافة…');
      navigator.geolocation.getCurrentPosition(p=>{const R=6371000,toRad=x=>x*Math.PI/180;
        const dLat=toRad(p.coords.latitude-lat),dLng=toRad(p.coords.longitude-lng);
        const a=Math.sin(dLat/2)**2+Math.cos(toRad(lat))*Math.cos(toRad(p.coords.latitude))*Math.sin(dLng/2)**2;
        const dist=Math.round(2*R*Math.asin(Math.sqrt(a)));
        locStatus(dist<=(user.settings.radius||300)?`انت جوه نطاق المحل (${dist} متر): ${user.settings.nearMsg||''}`:`انت على بعد ${dist} متر من المحل، بره نطاق ${user.settings.radius||300} متر.`);
      },()=>locStatus('الموقع اترفض من المتصفح.')); };
    $('#sync-loc').onclick=async()=>{ const st=$('#loc-status');
      if(!shopLocation(user)){st.textContent='احفظ موقع المحل الأول (Lat وLng) وبعدين حدّث الكروت.';return;}
      if(!walletKey()){st.textContent='اربط مفتاح WalletWallet الأول من تبويب «ربط المحفظة».';return;}
      st.textContent='بنحدّث كروت المحفظة بالموقع…';
      const r=await syncAllWalletPasses(db,user);
      st.textContent=r.total?`اتحدّث ${r.ok} من ${r.total} كارت بالموقع ورسالة القرب.`+(r.fails.length?' '+r.fails.join(' · '):''):'مفيش كروت محفظة صادرة لسه. الكروت الجديدة هتطلع بالموقع على طول.';
      logEvent(db,user.username,'location','تحديث كروت المحفظة بموقع المحل ('+r.ok+'/'+r.total+')');save(db); };
    $('#branch-add').onclick=async()=>{
      if(user.branches.length>=planLimits(user).branches){$('#branch-status').textContent=upgradeText(user,'عدد الفروع');toast(upgradeText(user,'عدد الفروع'));return;}
      const v=await formModal('فرع جديد',[
        {name:'name',label:'اسم الفرع',value:'فرع '+(user.branches.length+1),required:true},
        {name:'address',label:'عنوان الفرع',value:''},
        {name:'lat',label:'خط العرض Lat (اختياري)',value:'',dir:'ltr'},
        {name:'lng',label:'خط الطول Lng (اختياري)',value:'',dir:'ltr'},
      ],'أضف الفرع');
      if(!v||!v.name.trim())return;
      user.branches.push({id:'branch-'+Date.now().toString(36),name:v.name.trim(),address:v.address.trim(),lat:v.lat.trim(),lng:v.lng.trim(),nearMsg:user.settings.nearMsg||''});
      logEvent(db,user.username,'branch','إضافة فرع '+v.name.trim());save(db);render();toast('اتضاف الفرع. حدّث كروت المحفظة من قرب المحل عشان يظهر فيها.');
    };
    $$('[data-branch-edit]').forEach(btn=>btn.onclick=async()=>{
      const b=user.branches.find(x=>x.id===btn.dataset.branchEdit);if(!b)return;
      const v=await formModal('تعديل فرع',[
        {name:'name',label:'اسم الفرع',value:b.name,required:true},
        {name:'address',label:'عنوان الفرع',value:b.address||''},
        {name:'lat',label:'خط العرض Lat',value:b.lat||'',dir:'ltr'},
        {name:'lng',label:'خط الطول Lng',value:b.lng||'',dir:'ltr'},
      ],'حفظ الفرع');
      if(!v)return;
      Object.assign(b,{name:v.name.trim()||b.name,address:v.address.trim(),lat:v.lat.trim(),lng:v.lng.trim()});
      normalizeAccount(user);save(db);render();toast('اتعدّل الفرع.');
    });
    $$('[data-branch-del]').forEach(btn=>btn.onclick=async()=>{
      const b=user.branches.find(x=>x.id===btn.dataset.branchDel);if(!b)return;
      if(!await confirmModal('حذف فرع','تحذف فرع '+b.name+'؟','أيوه، احذف'))return;
      user.branches=user.branches.filter(x=>x!==b);normalizeAccount(user);save(db);render();toast('اتحذف الفرع.');
    });
    $('#backup-export').onclick=()=>{
      const data={app:'Loly Card',version:6,exportedAt:new Date().toISOString(),
        user:{shop:user.shop,reward:user.reward,stampsNeeded:user.stampsNeeded,design:user.design,programs:user.programs,activeProgramId:user.activeProgramId,branches:user.branches,settings:{...user.settings,cashierPinHash:'',cashierPinSalt:''},cashiers:(user.cashiers||[]).map(c=>({...c,tokenHash:''}))},
        customers:mine()};
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      a.download='loly-card-backup.json';a.click();URL.revokeObjectURL(a.href);toast('اتنزّلت النسخة الاحتياطية');};
    $('#backup-import').addEventListener('change',e=>{
      const file=e.target.files&&e.target.files[0];if(!file)return;
      file.text().then(async text=>{
        const data=JSON.parse(text);
        if(!data||data.app!=='Loly Card'||!Array.isArray(data.customers))throw new Error('bad');
        if(data.customers.length>planLimits(user).customers){toast('النسخة فيها '+data.customers.length+' عميل وباقتك '+planOf(user).name+' حدها '+planLimits(user).customers+'. رقّي الباقة الأول.');return;}
        if(!await confirmModal('استرجاع نسخة احتياطية','تسترجع النسخة دي؟ عملاء محلك الحاليين هيتبدلوا بعملاء النسخة.','أيوه، استرجع'))return;
        db.customers=db.customers.filter(c=>c.owner!==user.username)
          .concat(data.customers.map(c=>({...c,owner:user.username})));
        if(data.user){user.shop=data.user.shop||user.shop;user.reward=data.user.reward||user.reward;
          user.stampsNeeded=data.user.stampsNeeded||user.stampsNeeded;
          user.design={...defaultDesign(),...(data.user.design||{})};
          if(Array.isArray(data.user.programs))user.programs=data.user.programs;
          if(data.user.activeProgramId)user.activeProgramId=data.user.activeProgramId;
          if(Array.isArray(data.user.branches))user.branches=data.user.branches;
          user.settings={...user.settings,...(data.user.settings||{})};
          normalizeAccount(user);}
        logEvent(db,user.username,'backup','استرجاع نسخة احتياطية');save(db);toast('اتسترجعت النسخة');render();
      }).catch(()=>toast('الملف ده مش نسخة Loly Card صحيحة.'));});
    $('#cashier-add-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const name = String(new FormData(e.target).get('name') || '').trim() || 'كاشير';
      const act = await makeCashierActivation(user, name, db);
      user.cashiers = user.cashiers || [];
      user.cashiers.push({ id: act.cashierId, name: act.name, status: 'pending',
        createdAt: Date.now(), exp: act.exp, usedAt: 0, tokenHash: '' });
      logEvent(db, user.username, 'cashier', 'إصدار كود تفعيل كاشير ' + act.name);
      save(db);
      const msg = cashierMessage(user, act);
      const box = $('#cashier-created');
      box.innerHTML = `<div class="demo-box owner-created">
        <strong>كاشير «${esc(act.name)}» جاهز ✓</strong>
        <p>ابعتله الرسالة دي في رسالة خاصة. الكود بيشتغل مرة واحدة وينتهي بعد ٤٨ ساعة، ومش هيظهر تاني هنا.</p>
        <label>لينك التفعيل<input readonly dir="ltr" style="text-align:left" value="${esc(act.link)}" onclick="this.select()"></label>
        <p>كود التفعيل: <strong dir="ltr" style="font-size:22px;letter-spacing:4px">${esc(act.code)}</strong></p>
        <div class="row wrap"><button class="btn small" id="cashier-copy-msg" type="button">انسخ الرسالة كاملة</button>
        <a class="btn small ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">ابعت واتساب</a></div></div>`;
      $('#cashier-copy-msg').onclick = async () => {
        try { await navigator.clipboard.writeText(msg); toast('اتنسخت رسالة الكاشير.'); }
        catch { toast('النسخ اترفض، انسخ اللينك والكود يدويًا.'); }
      };
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      e.target.reset();
    });
    $$('[data-cashier-revoke]').forEach(b => b.onclick = async () => {
      const c = (user.cashiers || []).find(x => x.id === b.dataset.cashierRevoke); if (!c) return;
      if (!await confirmModal('إلغاء كاشير', 'تلغي كاشير ' + c.name + '؟ هيتقفل على جهازه ومش هيعرف يدخل تاني إلا بكود جديد.', 'أيوه، الغي')) return;
      c.status = 'revoked'; c.tokenHash = '';
      const dev = cashierDevice();
      if (dev && dev.username === user.username && dev.cashierId === c.id) localStorage.removeItem(CASHIER_DEVICE_KEY);
      logEvent(db, user.username, 'cashier', 'إلغاء كاشير ' + c.name); save(db); render();
      toast('اتلغى كاشير ' + c.name);
    });
    $$('[data-cashier-del]').forEach(b => b.onclick = async () => {
      const c = (user.cashiers || []).find(x => x.id === b.dataset.cashierDel); if (!c) return;
      if (!await confirmModal('حذف كاشير', 'تحذف كاشير ' + c.name + ' من القايمة؟', 'أيوه، احذف')) return;
      user.cashiers = user.cashiers.filter(x => x !== c);
      logEvent(db, user.username, 'cashier', 'حذف كاشير ' + c.name); save(db); render();
    });
    $('#cashier-pin-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);
      const pin=String(f.get('pin')||'');
      if(!/^[0-9]{4,6}$/.test(pin)){toast('الـ PIN لازم ٤ لـ ٦ أرقام.');return;}
      if(!(await verifyPassword(user,String(f.get('password'))))){toast('كلمة مرور الحساب غلط، الـ PIN ما اتحفظش.');return;}
      user.settings.cashierPinSalt=newSalt();
      user.settings.cashierPinHash=await sha256(user.settings.cashierPinSalt+':'+pin);
      logEvent(db,user.username,'cashier','تظبيط PIN الكاشير');save(db);toast('اتحفظ PIN الكاشير. فعّل الوضع من القايمة الجانبية.');render();});
    const pinRemove=$('#cashier-pin-remove');
    if(pinRemove)pinRemove.onclick=async()=>{
      const v=await formModal('شيل PIN الكاشير',[
        {name:'password',label:'اكتب كلمة مرور حساب المحل عشان تشيل PIN الكاشير',type:'password',required:true},
      ],'شيل الـ PIN');
      if(!v)return;
      if(!(await verifyPassword(user,v.password))){toast('كلمة المرور غلط، الـ PIN لسه موجود.');return;}
      user.settings.cashierPinHash='';user.settings.cashierPinSalt='';
      sessionStorage.removeItem(CASHIER_LOCK);
      logEvent(db,user.username,'cashier','إلغاء PIN الكاشير');save(db);toast('اتشال PIN الكاشير.');render();};
    $('#pass-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);
      if(!(await verifyPassword(user,String(f.get('current'))))){toast('كلمة المرور الحالية غلط.');return;}
      await setUserPassword(user,String(f.get('next')));logEvent(db,user.username,'password','تغيير كلمة المرور');save(db);e.target.reset();toast('اتغيرت كلمة المرور');});
    return;
  }

  if (dashTab === 'wallet') {
    const linked = !!walletKey();
    body.innerHTML = `<div class="panel"><h3>${icon('wallet')} ربط Apple وGoogle Wallet</h3>
      <p class="sub">الكروت بتطلع عن طريق خدمة <strong>WalletWallet</strong> اللي بتوقّع الكارت بشهادتها وتضيفه لمحفظة العميل.</p>
      <ol style="line-height:2.1;color:var(--ink2);padding-inline-start:22px;margin:0 0 18px">
        <li>اعمل حساب على <a href="https://www.walletwallet.dev/signup/" target="_blank" rel="noopener" style="color:var(--violet);font-weight:800">walletwallet.dev</a></li>
        <li>من لوحتهم انسخ مفتاح API اللي بيبدأ بـ <code dir="ltr">ww_live_</code></li>
        <li>الصقه هنا واضغط «اربط واختبر» — هنختبره مع الخدمة فورًا</li>
        <li>بعدها زرار «كارت المحفظة» عند أي عميل هيطلّع لينك وQR يضيف الكارت على موبايله</li>
      </ol>
      <p>${linked ? `<span class="badge green">${icon('check')} مربوط على الجهاز ده</span>` : '<span class="badge">لسه مش مربوط</span>'}</p>
      <form id="wallet-form">
        <label>مفتاح API<span class="pass-wrap"><input name="key" type="password" autocomplete="off" dir="ltr" style="text-align:left" placeholder="ww_live_…"><button type="button" data-show-pass>إظهار</button></span></label>
        <p class="field-hint">المفتاح بيتحفظ على جهازك ده بس وبيتبعت لخدمة WalletWallet مباشرة. ممنوع تبعته في شات، ولو اتبعت قبل كده اعمل Rotate من حساب الخدمة واستخدم الجديد.</p>
        <p class="error" id="wallet-error" hidden></p>
        <p id="wallet-ok" hidden style="background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;border-radius:12px;padding:11px 14px;font-weight:700;margin-top:14px"></p>
        <div class="row wrap" style="margin-top:18px">
          <button class="btn" type="submit" id="wallet-submit">اربط واختبر المفتاح</button>
          ${linked ? '<button class="btn ghost" type="button" id="wallet-unlink">فك الربط من الجهاز ده</button>' : ''}
          ${linked ? `<button class="btn dark" type="button" id="wallet-sync-all">${icon('refresh')} حدّث كل كروت المحفظة</button>` : ''}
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
        ok.textContent = 'اتربط بنجاح! المفتاح شغال.' + (used != null ? ` استخدمت ${used}${limit != null ? ' من ' + limit : ''} عملية الشهر ده.` : '') + ' روح تبويب العملاء واضغط «كارت المحفظة».';
        ok.hidden = false; e.target.reset(); toast('اتربطت المحفظة');
        setTimeout(() => renderDashBody(db, user), 1600);
      } catch (ex) {
        err.textContent = '' + ex.message; err.hidden = false;
      } finally { btn.disabled = false; btn.textContent = 'اربط واختبر المفتاح'; }
    });
    const syncAllBtn = $('#wallet-sync-all');
    if (syncAllBtn) syncAllBtn.onclick = async () => {
      const st = $('#wallet-sync-status'); st.textContent = 'بنحدّث كل كروت المحفظة بالتصميم والموقع الحالي…';
      try {
        const r = await syncAllWalletPasses(db, user);
        st.textContent = r.total
          ? `اتحدّث ${r.ok} من ${r.total} كارت` + (r.ok === r.total ? ' ✅' : '') + '. '
            + (r.colorDropped ? `اللون المخصص اتشال من ${r.colorDropped} كارت لأن خطة WalletWallet الحالية مش بتسمح بيه (ميزة Pro)، واتحدّثوا باللون الافتراضي المقبول في الخطة — ده مش فشل. ` : '')
            + (r.details || []).map(d => d.ok ? '✅ ' + d.name : '❌ ' + d.name + ': ' + d.error).join(' · ')
          : 'مفيش كروت محفظة صادرة لسه.';
      } catch (e) { st.textContent = 'التحديث وقف: ' + e.message; }
    };
    const unlink = $('#wallet-unlink');
    if (unlink) unlink.onclick = () => { localStorage.removeItem(walletStorageKey()); localStorage.removeItem(WALLET_KEY); toast('اتفك الربط من الجهاز ده.'); renderDashBody(db, user); };
    return;
  }
}

async function walletFlow(db, user, customer) {
  if (!walletKey()) {
    openModal(`<h3>${icon('wallet')} لسه مفيش ربط محفظة</h3>
      <p class="muted" style="line-height:1.9">عشان كارت <strong>${esc(customer.name)}</strong> يطلع على Apple أو Google Wallet، اربط مفتاح WalletWallet الأول من تبويب «ربط المحفظة». دقيقة واحدة وخلاص.</p>
      <button class="btn full" id="go-wallet-tab">روح لربط المحفظة</button>
      <button class="btn ghost full" onclick="document.getElementById('modal-root').innerHTML=''" style="margin-top:10px">بعدين</button>`);
    $('#go-wallet-tab').onclick = () => { closeModal(); dashTab = 'wallet'; render(); };
    return;
  }
  openModal(`<h3>${icon('wallet')} كارت محفظة ${esc(customer.name)}</h3>
    <p class="muted" style="line-height:1.9" id="wallet-flow-status">${customer.walletSerial ? 'بنحدّث الكارت على موبايل العميل…' : 'بنولّد الكارت من خدمة المحفظة…'}</p>
    <div id="wallet-flow-body"></div>`);
  try {
    const result = await issueWalletPass(db, user, customer);
    $('#wallet-flow-status').textContent = 'الكارت جاهز العميل يمسح الـ QR بموبايله أو يفتح اللينك، فيتضاف على Apple Wallet أو Google Wallet.'
      + (result.colorDropped ? ' ' + COLOR_DROPPED_NOTE : '');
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
      try { await navigator.clipboard.writeText(result.shareUrl); toast('اتنسخ لينك الكارت ابعته للعميل واتساب.'); }
      catch { toast(result.shareUrl); }
    };
    if (dashTab === 'overview' || dashTab === 'customers') { /* badge refresh on next paint */ }
  } catch (e) {
    $('#wallet-flow-status').innerHTML = '';
    $('#wallet-flow-body').innerHTML = `<p class="error" style="margin-top:0">${esc(e.message)}</p>
      <div class="row wrap" style="margin-top:16px">
        <button class="btn" id="wallet-retry">حاول تاني</button>
        <button class="btn ghost" id="go-wallet-tab2">راجع ربط المحفظة</button>
      </div>`;
    $('#wallet-retry').onclick = () => walletFlow(db, user, customer);
    $('#go-wallet-tab2').onclick = () => { closeModal(); dashTab = 'wallet'; render(); };
  }
}


/* ---------- owner control (المالك بس) ---------- */
function ownerRecord() { try { return JSON.parse(localStorage.getItem(OWNER_KEY)); } catch { return null; } }
function ownerUnlocked() { return sessionStorage.getItem(OWNER_SESSION) === '1' && !!ownerRecord(); }
async function setOwnerKey(key) {
  const salt = newSalt();
  localStorage.setItem(OWNER_KEY, JSON.stringify({ salt, hash: await sha256(salt + ':' + key) }));
}
async function checkOwnerKey(key) {
  const rec = ownerRecord(); if (!rec) return false;
  return (await sha256(rec.salt + ':' + key)) === rec.hash;
}
function ownerShell(inner) {
  return `${authTop()}<section class="owner-wrap">
    <span class="eyebrow" dir="ltr">Loly Card Owner</span>
    <h2 style="margin:12px 0 6px">لوحة تحكم المالك</h2>
    <p class="sub">من هنا بس بتطلع حسابات المحلات: يوزر وباسورد لكل عميل، وإيقاف وحذف وتغيير باسورد. الموقع نفسه مفيهوش تسجيل عام.</p>
    ${inner}</section>`;
}
function ownerView(db) {
  if (!ownerRecord()) {
    return ownerShell(`<div class="panel owner-panel">
      <h3>${icon('key')} أول مرة: اختار مفتاح المالك</h3>
      <p class="sub">المفتاح ده بتاعك انت بس، بيفتح لوحة التحكم على تليفونك. اختاره ٨ حروف على الأقل واحفظه في مكان آمن — مفيش استرجاع لو ضاع، ومش بيتبعت لأي مكان.</p>
      <form id="owner-setup-form">
        <label>مفتاح المالك<input name="key" type="password" required minlength="8" autocomplete="new-password" placeholder="٨ حروف على الأقل"></label>
        <label>اكتبه تاني<input name="key2" type="password" required minlength="8" autocomplete="new-password"></label>
        <p class="error" id="owner-error" hidden></p>
        <button class="btn full" type="submit" style="margin-top:18px">اعمل مفتاح المالك وافتح اللوحة</button>
      </form></div>`);
  }
  if (!ownerUnlocked()) {
    return ownerShell(`<div class="panel owner-panel">
      <h3>${icon('lock')} افتح لوحة المالك</h3>
      <form id="owner-unlock-form">
        <label>مفتاح المالك<input name="key" type="password" required autocomplete="current-password"></label>
        <p class="error" id="owner-error" hidden></p>
        <button class="btn full" type="submit" style="margin-top:18px">فتح اللوحة</button>
      </form></div>`);
  }
  const rows = db.users.map(u => {
    const cust = db.customers.filter(c => c.owner === u.username).length;
    return `<div class="owner-row">
      <div class="owner-row-main"><strong>${esc(u.shop)}</strong>
        <span dir="ltr">${esc(u.username)}</span>
        <small>${cust}/${planLimits(u).customers} عميل · ${u.programs.length}/${planLimits(u).programs} برنامج · ${u.branches.length}/${planLimits(u).branches} فرع · ${notificationUsage(u)}/${planLimits(u).notifications} إشعار · ${esc(programOfferText(activeProgram(u)))}</small>
        <label class="owner-plan-label">الباقة<select data-owner-plan="${esc(u.username)}">${PLANS.map(pl=>`<option value="${pl.id}" ${pl.id===u.plan?'selected':''}>${pl.name} — ${planPriceText(pl)}</option>`).join('')}</select></label></div>
      <span class="owner-status ${u.active ? 'on' : 'off'}">${u.active ? 'شغال' : 'موقوف'}</span>
      <div class="owner-actions">
        <button class="btn small" data-owner-planlink="${esc(u.username)}">لينك تحديث باقة</button>
        <button class="btn small ghost" data-owner-cashier="${esc(u.username)}">كاشير جديد + كود</button>
        <button class="btn small ghost" data-owner-link="${esc(u.username)}">باسورد جديد + لينك تفعيل</button>
        <button class="btn small ghost" data-owner-toggle="${esc(u.username)}">${u.active ? 'إيقاف' : 'تشغيل'}</button>
        <button class="btn small ghost danger" data-owner-del="${esc(u.username)}">حذف</button>
      </div></div>`;
  }).join('');
  return ownerShell(`
    <div class="owner-stats">
      <div class="panel"><strong>${db.users.length}</strong><span>حساب محل</span></div>
      <div class="panel"><strong>${db.users.filter(u => u.active).length}</strong><span>شغال</span></div>
      <div class="panel"><strong>${db.customers.length}</strong><span>عميل على الجهاز ده</span></div>
    </div>
    <div class="panel owner-panel">
      <h3>${icon('plus')} اطلع حساب محل جديد</h3>
      <form id="owner-create-form">
        <div class="grid2">
          <label>اسم المحل<input name="shop" required placeholder="مثال: محل النور"></label>
          <label>نوع المحل<select name="type">${SHOP_TYPES.map(t => `<option>${t}</option>`).join('')}</select></label>
        </div>
        <div class="grid2">
          <label>اسم المستخدم<input name="username" required dir="ltr" style="text-align:left" placeholder="elnour-shop"></label>
          <label>كلمة المرور<span class="pass-wrap"><input name="password" required minlength="8" dir="ltr" style="text-align:left"><button type="button" id="owner-gen-pass">ولّد</button></span></label>
        </div>
        <div class="grid2">
          <label>المكافأة<input name="reward" required placeholder="مثال: الخامس هدية"></label>
          <label>عدد الأختام<input name="stamps" type="number" min="2" max="12" value="5" required></label>
        </div>
        <label>باقة الحساب<select name="plan">${PLANS.map(pl=>`<option value="${pl.id}">${pl.name} — ${planPriceText(pl)} · ${pl.limits.customers} عميل · ${pl.limits.programs} برنامج · ${pl.limits.branches} فرع · ${pl.limits.notifications} إشعار</option>`).join('')}</select></label>
        <p class="error" id="owner-error" hidden></p>
        <button class="btn full" type="submit" style="margin-top:18px">اعمل الحساب وطلّع لينك التفعيل</button>
      </form>
      <div id="owner-created"></div>
    </div>
    <div class="panel owner-panel">
      <h3>${icon('users')} حسابات المحلات</h3>
      <p class="sub">تغيير باقة أي حساب من هنا بيتحفظ عندك، وبيطلعلك على طول «لينك تحديث باقة» برسالة جاهزة تبعتها للعميل. <strong>التحديث مش هيوصل تلقائيًا:</strong> هيتفعّل في حساب العميل أول ما يفتح اللينك مرة واحدة على نفس المتصفح اللي فعّل عليه حسابه، وعملاؤه وأختامه وتصميمه وباسورده زي ما هما. التحديث الفوري التلقائي من غير لينك محتاج الاستضافة المركزية.</p>
      <div id="owner-plan-update"></div>
      <div id="owner-cashier-created"></div>
      ${rows || '<p class="sub">لسه مفيش حسابات. اطلع أول حساب من فوق.</p>'}
    </div>
    <div class="panel owner-panel">
      <h3>${icon('message')} الباقات وتواصل واتساب</h3>
      <p class="sub">رقم واتساب اللي زرار «اشترك واتساب» في قسم الباقات بيفتح عليه، وأسعار الباقات بالجنيه في الشهر. بصراحة: الإعداد ده بيتحفظ على الجهاز ده لحد ما المشروع يتنقل لاستضافة مركزية؛ عشان الرقم يظهر لكل الزوار على أي جهاز، ابعته للإدارة يتحط ثابت في الموقع.</p>
      <form id="owner-site-form">
        <label>رقم واتساب الاشتراك<input name="whatsapp" value="${esc(siteConfig().whatsapp)}" inputmode="tel" dir="ltr" style="text-align:left" placeholder="01xxxxxxxxx"></label>
        <div class="grid2">
          <label>الباقة العادية (جنيه/شهر)<input name="starter" type="number" min="0" value="${siteConfig().prices.starter}"></label>
          <label>الباقة الفضية (جنيه/شهر)<input name="growth" type="number" min="0" value="${siteConfig().prices.growth}"></label>
        </div>
        <label>الباقة الذهبية (جنيه/شهر)<input name="pro" type="number" min="0" value="${siteConfig().prices.pro}"></label>
        <button class="btn full" type="submit" style="margin-top:18px">احفظ الباقات ورقم الواتساب</button>
      </form>
      <p class="field-hint">${siteConfig().whatsapp ? 'الرقم الحالي شغال على الجهاز ده: <strong dir="ltr">' + esc(siteConfig().whatsapp) + '</strong>' : 'لسه مفيش رقم محطوط، فزرار الواتساب في الباقات بيقول للزائر إن الرقم بيتظبط.'}</p>
    </div>
    <div class="panel owner-panel">
      <h3>${icon('key')} مفتاح المالك</h3>
      <form id="owner-change-key" class="inline-form">
        <input name="next" type="password" required minlength="8" placeholder="مفتاح مالك جديد (٨+)">
        <button class="btn small" type="submit">غيّر المفتاح</button>
        <button class="btn small ghost" type="button" id="owner-lock">اقفل اللوحة</button>
      </form>
      <p class="field-hint">بصراحة: نسخة GitHub Pages بياناتها على الجهاز ده، ولينك التفعيل بينقل الحساب لتليفون العميل. الإيقاف والحذف من هنا بيأثروا على نسخة الجهاز ده، وتغيير الباقة يوصل للعميل بلينك تحديث الباقة لما يفتحه؛ التحكم المركزي الفوري على كل الأجهزة بيشتغل لما السيرفر والبوت يتنشروا على استضافة دائمة.</p>
    </div>`);
}
function showActivation(db, user, password) {
  const link = activationLink(user);
  const msg = `حساب محلك على Loly Card جاهز 🎉\nباقتك: ${planOf(user).name} (${planPriceText(planOf(user))})\nافتح لينك التفعيل ده على تليفونك الأول:\n${link}\nوبعدين سجّل دخول:\nاليوزر: ${user.username}\nالباسورد: ${password}`;
  const box = $('#owner-created');
  if (box) box.innerHTML = `<div class="demo-box owner-created">
    <strong>اتعمل حساب ${esc(user.shop)} ✓ — الباقة ${planOf(user).name}</strong>
    <p>ابعت للعميل لينك التفعيل + اليوزر والباسورد في رسالة خاصة. العميل يفتح اللينك على تليفونه مرة واحدة، وبعدين يدخل باليوزر والباسورد.</p>
    <label>لينك التفعيل<input readonly dir="ltr" style="text-align:left" value="${esc(link)}" onclick="this.select()"></label>
    <div class="row wrap" style="margin-top:12px">
      <button class="btn small" id="owner-copy" type="button">انسخ الرسالة كاملة</button>
      <a class="btn small ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">ابعت واتساب</a>
    </div></div>`;
  const copy = $('#owner-copy');
  if (copy) copy.onclick = async () => {
    try { await navigator.clipboard.writeText(msg); toast('اتنسخت الرسالة، الصقها للعميل في رسالة خاصة.'); }
    catch { toast('النسخ اترفض من المتصفح، انسخ اللينك يدويًا.'); }
  };
  box?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
async function showPlanUpdate(user) {
  const box = $('#owner-plan-update'); if (!box) return;
  if (!user.passwordHash) {
    box.innerHTML = `<div class="demo-box owner-created"><strong>حساب ${esc(user.shop)} محتاج لينك تفعيل الأول</strong>
      <p>الحساب ده ما عندوش باسورد مشفّر محفوظ، فلينك تحديث الباقة مش هيتأكد منه على جهاز العميل. اعمل «باسورد جديد + لينك تفعيل» وابعتله الرسالة، وبعدها لينك تحديث الباقة هيشتغل.</p></div>`;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' }); return;
  }
  const link = await planUpdateLink(user);
  const msg = 'أهلًا ' + user.shop + ' 👋\nباقتك في Loly Card بقت الباقة ' + planOf(user).name +
    ' (' + planPriceText(planOf(user)) + '): ' + planLimitsText(user) +
    '.\nافتح لينك تحديث الباقة ده مرة واحدة على نفس المتصفح اللي فعّلت عليه حسابك، وهتتحدث باقتك فورًا من غير ما يضيع أي عميل أو ختم أو تصميم، وباسوردك زي ما هو:\n' + link;
  box.innerHTML = `<div class="demo-box owner-created plan-update-box">
    <strong>لينك تحديث باقة ${esc(user.shop)} جاهز — الباقة ${planOf(user).name} ✓</strong>
    <p>ابعت اللينك ده للعميل. <strong>التحديث مش هيوصل تلقائيًا:</strong> هيتفعّل في حسابه أول ما يفتح اللينك مرة واحدة على نفس المتصفح اللي فعّل عليه حسابه، وعملاؤه وأختامه وتصميمه وباسورده زي ما هما. التحديث الفوري التلقائي من غير لينك محتاج الاستضافة المركزية.</p>
    <label>لينك تحديث الباقة<input readonly dir="ltr" style="text-align:left" value="${esc(link)}" onclick="this.select()"></label>
    <div class="row wrap" style="margin-top:12px">
      <button class="btn small" id="owner-plan-copy" type="button">انسخ الرسالة كاملة</button>
      <a class="btn small ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">ابعت واتساب</a>
    </div></div>`;
  const copy = $('#owner-plan-copy');
  if (copy) copy.onclick = async () => {
    try { await navigator.clipboard.writeText(msg); toast('اتنسخت رسالة تحديث الباقة، الصقها للعميل.'); }
    catch { toast('النسخ اترفض من المتصفح، انسخ اللينك يدويًا.'); }
  };
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function bindOwner(db) {
  const err = m => { const e = $('#owner-error'); if (e) { e.textContent = m; e.hidden = false; } };
  $('#owner-setup-form')?.addEventListener('submit', async e => {
    e.preventDefault(); const f = new FormData(e.target);
    if (String(f.get('key')) !== String(f.get('key2'))) return err('المفتاحين مش زي بعض.');
    await setOwnerKey(String(f.get('key')));
    sessionStorage.setItem(OWNER_SESSION, '1'); render(); toast('اتعمل مفتاح المالك، اللوحة مفتوحة.');
  });
  $('#owner-unlock-form')?.addEventListener('submit', async e => {
    e.preventDefault(); const f = new FormData(e.target);
    if (!(await checkOwnerKey(String(f.get('key'))))) return err('مفتاح المالك غلط.');
    sessionStorage.setItem(OWNER_SESSION, '1'); render();
  });
  $('#owner-gen-pass')?.addEventListener('click', () => {
    const cf = $('#owner-create-form'); if (cf && cf.password) cf.password.value = genPassword();
  });
  const createForm = $('#owner-create-form');
  if (createForm && createForm.password && !createForm.password.value) createForm.password.value = genPassword();
  createForm?.addEventListener('submit', async e => {
    e.preventDefault(); const f = new FormData(e.target);
    const username = String(f.get('username')).trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) return err('اسم المستخدم لازم ٣ لـ ٣٢ حرف إنجليزي صغير أو أرقام أو . _ - من غير مسافات.');
    if (db.users.some(u => u.username.toLowerCase() === username)) return err('اسم المستخدم ده موجود قبل كده.');
    const user = { username, shop: String(f.get('shop')).trim(), reward: String(f.get('reward')).trim(),
      plan: PLAN_BY_ID[String(f.get('plan'))] ? String(f.get('plan')) : 'starter',
      stampsNeeded: Math.min(12, Math.max(2, Number(f.get('stamps')) || 5)), active: true, createdBy: 'owner',
      design: { ...defaultDesign(), type: String(f.get('type') || 'محل عادي') } };
    normalizeAccount(user);
    await setUserPassword(user, String(f.get('password')));
    db.users.push(user); logEvent(db, username, 'owner-create', 'المالك عمل حساب المحل'); save(db);
    render(); showActivation(db, db.users.find(u => u.username === username), String(f.get('password')));
    toast('اتعمل حساب ' + user.shop);
  });
  $$('[data-owner-plan]').forEach(sel => sel.onchange = async () => {
    const u = db.users.find(x => x.username === sel.dataset.ownerPlan); if (!u) return;
    u.plan = PLAN_BY_ID[sel.value] ? sel.value : 'starter';
    normalizeAccount(u);
    logEvent(db, u.username, 'owner-plan', 'تغيير باقة الحساب إلى ' + planOf(u).name);
    save(db); render();
    const fresh = load().users.find(x => x.username === u.username) || u;
    await showPlanUpdate(fresh);
    toast('باقة ' + u.shop + ' بقت ' + planOf(u).name + ' عندك. ابعتله لينك تحديث الباقة اللي طلعلك عشان توصله.');
  });
  $$('[data-owner-planlink]').forEach(b => b.onclick = async () => {
    const u = db.users.find(x => x.username === b.dataset.ownerPlanlink); if (!u) return;
    await showPlanUpdate(u);
  });
  $$('[data-owner-cashier]').forEach(b => b.onclick = async () => {
    const u = db.users.find(x => x.username === b.dataset.ownerCashier); if (!u) return;
    normalizeAccount(u);
    const v = await formModal('كاشير جديد لمحل ' + u.shop, [
      { name: 'name', label: 'اسم الكاشير لمحل ' + u.shop, value: 'كاشير ' + ((u.cashiers || []).length + 1), required: true, maxlength: 40 },
    ], 'اعمل كود التفعيل');
    if (!v) return;
    const name = v.name;
    const act = await makeCashierActivation(u, name.trim() || 'كاشير', db);
    u.cashiers = u.cashiers || [];
    u.cashiers.push({ id: act.cashierId, name: act.name, status: 'pending',
      createdAt: Date.now(), exp: act.exp, usedAt: 0, tokenHash: '' });
    logEvent(db, u.username, 'cashier', 'المالك أصدر كود تفعيل كاشير ' + act.name);
    save(db);
    const msg = cashierMessage(u, act);
    const box = $('#owner-cashier-created');
    box.innerHTML = `<div class="demo-box owner-created">
      <strong>كاشير «${esc(act.name)}» لمحل ${esc(u.shop)} جاهز ✓</strong>
      <p>ابعت الرسالة دي للكاشير في رسالة خاصة. الكود مرة واحدة وينتهي بعد ٤٨ ساعة، ويتفتح على جهاز المحل اللي حسابه متفعل عليه.</p>
      <label>لينك التفعيل<input readonly dir="ltr" style="text-align:left" value="${esc(act.link)}" onclick="this.select()"></label>
      <p>كود التفعيل: <strong dir="ltr" style="font-size:22px;letter-spacing:4px">${esc(act.code)}</strong></p>
      <div class="row wrap"><button class="btn small" id="owner-cashier-copy" type="button">انسخ الرسالة كاملة</button>
      <a class="btn small ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">ابعت واتساب</a></div></div>`;
    $('#owner-cashier-copy').onclick = async () => {
      try { await navigator.clipboard.writeText(msg); toast('اتنسخت رسالة الكاشير.'); }
      catch { toast('النسخ اترفض، انسخ اللينك والكود يدويًا.'); }
    };
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $$('[data-owner-toggle]').forEach(b => b.onclick = () => {
    const u = db.users.find(x => x.username === b.dataset.ownerToggle); if (!u) return;
    u.active = !u.active;
    if (!u.active && session() === u.username) clearSession();
    logEvent(db, u.username, 'owner-toggle', u.active ? 'تشغيل الحساب' : 'إيقاف الحساب'); save(db); render();
    toast(u.active ? 'اتشغّل حساب ' + u.shop : 'اتوقف حساب ' + u.shop);
  });
  $$('[data-owner-del]').forEach(b => b.onclick = () => {
    const u = db.users.find(x => x.username === b.dataset.ownerDel); if (!u) return;
    openModal(`<h3>${icon('trash')} حذف حساب ${esc(u.shop)}؟</h3>
      <p class="muted" style="line-height:1.9">هيتمسح الحساب وعملاؤه من الجهاز ده نهائيًا. متأكد؟</p>
      <div class="row wrap" style="margin-top:16px"><button class="btn" id="owner-del-yes">أيوه، احذف</button>
      <button class="btn ghost" id="owner-del-no">لأ، خليه</button></div>`);
    $('#owner-del-no').onclick = closeModal;
    $('#owner-del-yes').onclick = () => {
      db.users = db.users.filter(x => x.username !== u.username);
      db.customers = db.customers.filter(c => c.owner !== u.username);
      if (session() === u.username) clearSession();
      logEvent(db, u.username, 'owner-delete', 'حذف الحساب'); save(db); closeModal(); render(); toast('اتحذف حساب ' + u.shop);
    };
  });
  const resetPass = async (username, withLink) => {
    const u = db.users.find(x => x.username === username); if (!u) return;
    const pw = genPassword();
    await setUserPassword(u, pw); u.active = true;
    logEvent(db, u.username, 'owner-password', 'المالك غيّر كلمة المرور'); save(db); render();
    showActivation(db, db.users.find(x => x.username === username), pw);
    toast(withLink ? 'اتعمل لينك تفعيل جديد بباسورد جديد لـ ' + u.shop : 'اتغيّر باسورد ' + u.shop);
  };
  $$('[data-owner-link]').forEach(b => b.onclick = () => resetPass(b.dataset.ownerLink, true));
  $('#owner-site-form')?.addEventListener('submit', e => {
    e.preventDefault(); const f = new FormData(e.target);
    const num = String(f.get('whatsapp') || '').trim();
    if (num && waNumber(num).length < 11) { err('رقم الواتساب مش كامل. اكتبه زي 01xxxxxxxxx.'); return; }
    saveSiteConfig({ whatsapp: num, prices: {
      starter: Math.max(0, Number(f.get('starter')) || 0),
      growth: Math.max(0, Number(f.get('growth')) || 0),
      pro: Math.max(0, Number(f.get('pro')) || 0) } });
    render(); toast('اتحفظت الباقات ورقم الواتساب على الجهاز ده.');
  });
  $('#owner-change-key')?.addEventListener('submit', async e => {
    e.preventDefault(); const f = new FormData(e.target);
    await setOwnerKey(String(f.get('next'))); e.target.reset(); toast('اتغيّر مفتاح المالك.');
  });
  $('#owner-lock')?.addEventListener('click', () => {
    sessionStorage.removeItem(OWNER_SESSION); render(); toast('اتقفلت لوحة المالك.');
  });
}
function activateView(payloadStr, db) {
  let payload = null;
  try { payload = b64urlDecode(payloadStr); } catch { payload = null; }
  if (!payload || !payload.username || !payload.passwordHash) {
    return `${authTop()}<section class="owner-wrap"><div class="panel owner-panel">
      <h3>لينك التفعيل مش سليم</h3><p class="sub">اطلب لينك تفعيل جديد من إدارة Loly Card.</p>
      <a class="btn" href="#/login">روح لتسجيل الدخول</a></div></section>`;
  }
  payload.username = String(payload.username).trim().toLowerCase();
  const existing = db.users.find(u => u.username.toLowerCase() === payload.username);
  const iat = Number(payload.iat) || 0;
  if (existing && iat && existing.planIssuedAt && iat < existing.planIssuedAt) {
    return `${authTop()}<section class="owner-wrap"><div class="panel owner-panel center">
      ${logoMark('brand-mark')}<h3 style="margin-top:14px">اللينك ده قديم</h3>
      <p class="sub">لينك التفعيل ده أقدم من آخر تحديث لباقة ${esc(existing.shop)}، فما غيّرناش حاجة عشان باقتك وباسوردك الحاليين ما يرجعوش لورا. باقتك الحالية ${planOf(existing).name}. لو محتاج تحديث، اطلب لينك تحديث باقة جديد من إدارة Loly Card.</p>
      <p>${planBadge(existing)}</p>
      <a class="btn full" href="#/login" style="margin-top:16px">روح لتسجيل الدخول ←</a></div></section>`;
  }
  const isUpdate = !!existing;
  const user = isUpdate
    ? { ...existing,
        plan: PLAN_BY_ID[payload.plan] ? payload.plan : existing.plan,
        salt: payload.salt, passwordHash: payload.passwordHash,
        planIssuedAt: Math.max(existing.planIssuedAt || 0, iat) }
    : { username: payload.username, shop: payload.shop || payload.username,
        plan: PLAN_BY_ID[payload.plan] ? payload.plan : 'starter',
        reward: payload.reward || 'هدية', stampsNeeded: payload.stampsNeeded || 5,
        design: { ...defaultDesign(), ...(payload.design || {}) },
        programs: Array.isArray(payload.programs) ? payload.programs : undefined,
        activeProgramId: payload.activeProgramId,
        branches: Array.isArray(payload.branches) ? payload.branches : undefined,
        salt: payload.salt, passwordHash: payload.passwordHash, active: true, createdBy: 'owner',
        planIssuedAt: iat };
  normalizeAccount(user);
  if (existing) Object.assign(existing, user); else db.users.push(user);
  logEvent(db, user.username, isUpdate ? 'activate-update' : 'activate',
    isUpdate ? 'تحديث الحساب والباقة من لينك تفعيل جديد' : 'تفعيل الحساب من لينك المالك'); save(db);
  if (user.active !== false) setSession(user.username, true);
  return `${authTop()}<section class="owner-wrap"><div class="panel owner-panel center">
    ${logoMark('brand-mark')}<h3 style="margin-top:14px">${isUpdate ? 'اتحدّث حساب' : 'اتفعّل حساب'} ${esc(user.shop)} ✓</h3>
    <p class="sub">${isUpdate
      ? 'باقتك بقت ' + planOf(user).name + ' (' + planLimitsText(user) + ')، وعملاؤك وأختامهم وتصميمك زي ما هما مفيش حاجة اتمسحت. الباسورد اللي في رسالة التفعيل هو اللي هتدخل بيه بعد كده.'
      : 'دخلناك على حسابك على طول. بعد كده هتدخل باليوزر والباسورد عادي من نفس المتصفح ده.'}</p>
    <p>اليوزر: <code dir="ltr">${esc(user.username)}</code> · ${planBadge(user)}</p>
    ${user.active === false ? '<p class="error">حسابك موقوف حاليًا من الإدارة، كلّم إدارة Loly Card.</p>' : ''}
    <a class="btn full" href="#/${user.active === false ? 'login' : 'dashboard'}" style="margin-top:16px">${user.active === false ? 'روح لتسجيل الدخول ←' : 'ادخل لوحة التحكم ←'}</a></div></section>`;
}
/* فتح لينك تحديث الباقة على جهاز العميل: بيغيّر الباقة وحدودها بس،
   من غير ما يلمس الباسورد أو العملاء أو الأختام أو التصميم. */
async function planUpdateView(payloadStr, db) {
  let payload = null;
  try { payload = b64urlDecode(payloadStr); } catch { payload = null; }
  const shell = inner => `${authTop()}<section class="owner-wrap"><div class="panel owner-panel center">${inner}</div></section>`;
  if (!payload || payload.kind !== 'plan' || !payload.username || !PLAN_BY_ID[payload.plan]) {
    return shell(`<h3>لينك تحديث الباقة مش سليم</h3><p class="sub">اطلب لينك تحديث باقة جديد من إدارة Loly Card.</p>
      <a class="btn full" href="#/login" style="margin-top:16px">روح لتسجيل الدخول ←</a>`);
  }
  const username = String(payload.username).trim().toLowerCase();
  const existing = db.users.find(u => u.username.toLowerCase() === username);
  if (!existing) {
    return shell(`<h3>الحساب لسه مش متفعل على المتصفح ده</h3>
      <p class="sub">لينك تحديث الباقة بيحدّث حساب متفعل أصلًا على نفس المتصفح. فعّل حسابك الأول بلينك التفعيل اللي جالك من إدارة Loly Card على المتصفح ده، وبعدين افتح لينك تحديث الباقة تاني.</p>
      <a class="btn full" href="#/login" style="margin-top:16px">روح لتسجيل الدخول والتفعيل ←</a>`);
  }
  const iat = Number(payload.iat) || 0;
  const proofOk = !!existing.passwordHash && payload.proof === await planProof(existing, payload.plan, iat);
  if (!proofOk) {
    return shell(`<h3>لينك تحديث الباقة مش سليم</h3>
      <p class="sub">اللينك ده مش مطابق لحساب ${esc(existing.shop)} على الجهاز ده، فما غيّرناش حاجة. اطلب لينك تحديث باقة جديد من إدارة Loly Card، ومتفتحش لينكات باقة من حد غير الإدارة.</p>
      <p>${planBadge(existing)}</p>
      <a class="btn full" href="#/login" style="margin-top:16px">روح لتسجيل الدخول ←</a>`);
  }
  if (existing.planIssuedAt && iat < existing.planIssuedAt && payload.plan !== existing.plan) {
    return shell(`${logoMark('brand-mark')}<h3 style="margin-top:14px">اللينك ده قديم</h3>
      <p class="sub">في تحديث باقة أحدث اتطبق على حساب ${esc(existing.shop)} قبل كده، فما رجعناش باقتك لورا. باقتك الحالية ${planOf(existing).name} (${planLimitsText(existing)}).</p>
      <p>${planBadge(existing)}</p>
      <a class="btn full" href="#/login" style="margin-top:16px">روح لتسجيل الدخول ←</a>`);
  }
  existing.plan = payload.plan;
  existing.planIssuedAt = Math.max(existing.planIssuedAt || 0, iat);
  normalizeAccount(existing);
  logEvent(db, existing.username, 'plan-update', 'تحديث الباقة إلى ' + planOf(existing).name + ' من لينك المالك');
  save(db);
  if (existing.active !== false && (!session() || session() === existing.username)) setSession(existing.username, true);
  const mine = db.customers.filter(c => c.owner === existing.username).length;
  const loggedIn = session() === existing.username;
  return shell(`${logoMark('brand-mark')}<h3 style="margin-top:14px">باقتك بقت ${planOf(existing).name} ✓</h3>
    <p>${planBadge(existing)}</p>
    <p class="sub">${planLimitsText(existing)}. عملاؤك (${mine}) وأختامهم وتصميمك وباسوردك زي ما هما، مفيش حاجة اتمسحت.</p>
    ${existing.active === false ? '<p class="error">حسابك موقوف حاليًا من الإدارة، كلّم إدارة Loly Card.</p>' : ''}
    <a class="btn full" href="#/${loggedIn ? 'dashboard' : 'login'}" style="margin-top:16px">${loggedIn ? 'ادخل لوحة التحكم ←' : 'سجّل دخول ←'}</a>`);
}

/* ---------- router ---------- */
function initReveal() {
  const els = $$('.reveal');
  if (!els.length) return;
  if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: .12 });
  els.forEach(el => io.observe(el));
}
function render() {
  if (window.__lolyStopScan) { try { window.__lolyStopScan(); } catch {} window.__lolyStopScan = null; }
  const route = (location.hash || '#/').replace('#', '') || '/';
  const db = load(); const user = currentUser(db);
  activeUsername = user ? user.username : '';
  const standalone = route === '/login' || route === '/owner' || route === '/scanner' || route.startsWith('/activate/') || route.startsWith('/plan/') || route.startsWith('/join/') || route.startsWith('/cashier/');
  document.body.classList.toggle('auth-page', standalone);
  if (standalone) { $('#topbar').innerHTML = ''; $('#site-footer').innerHTML = ''; }
  else renderChrome(user);
  const app = $('#app');
  closeModal();

  if (route === '/register') { location.hash = '#/login'; toast('مفيش تسجيل عام. الحساب بيطلع من إدارة Loly Card.'); return; }

  if (route === '/owner') {
    app.innerHTML = ownerView(db); bindOwner(db); bindShowPass(); return;
  }

  if (route.startsWith('/activate/')) {
    app.innerHTML = activateView(route.slice('/activate/'.length), db); return;
  }

  if (route.startsWith('/plan/')) {
    const payload = route.slice('/plan/'.length);
    app.innerHTML = `${authTop()}<section class="owner-wrap"><div class="panel owner-panel center"><p class="sub">بنحدّث باقتك…</p></div></section>`;
    planUpdateView(payload, db).then(html => {
      if (((location.hash || '#/').replace('#', '') || '/') === route) app.innerHTML = html;
    });
    return;
  }

  if (route.startsWith('/join/')) {
    const payload = route.slice('/join/'.length);
    app.innerHTML = joinView(payload); bindJoin(payload); return;
  }

  if (route.startsWith('/cashier/')) {
    const payload = route.slice('/cashier/'.length);
    boundCashier(db).then(bound => {
      if (((location.hash || '#/').replace('#', '') || '/') !== route) return;
      if (bound) { location.hash = '#/scanner'; render(); return; }
      app.innerHTML = cashierGateView(db, payload);
      bindCashierGate(db, payload);
    });
    app.innerHTML = `<section class="cashier-page"><div class="cashier-shell"><div class="cashier-card center"><p class="sub">بنفتح صفحة الكاشير…</p></div></div></section>`;
    return;
  }

  if (route === '/scanner') {
    boundCashier(db).then(bound => {
      if (((location.hash || '#/').replace('#', '') || '/') !== route) return;
      const shopUser = bound ? bound.user : user;
      if (!shopUser) {
        app.innerHTML = `<section class="cashier-page"><div class="cashier-shell"><div class="cashier-card">
          <h2>صفحة الكاشير محتاجة تفعيل</h2>
          <p class="sub">الجهاز ده لسه مش متفعل كاشير. اطلب لينك وكود تفعيل من إدارة Loly Card أو صاحب المحل، وافتح اللينك على جهاز المحل وادخل الكود مرة واحدة بس وبعدها الجهاز هيفتكرك.</p>
        </div><p class="cashier-foot">Loly Card · صفحة الكاشير</p></div></section>`;
        return;
      }
      cashierMode = false;
      app.innerHTML = cashierShell(shopUser,
        bound ? ('أهلًا ' + bound.rec.name + ' · مسح وتزويد بس') : 'صفحة الكاشير — مسح وتزويد بس');
      scanBody(db, shopUser, $('#dash-body'), true, false);
    });
    app.innerHTML = `<section class="cashier-page"><div class="cashier-shell"><div class="cashier-card center"><p class="sub">بنفتح صفحة الكاشير…</p></div></div></section>`;
    return;
  }

  if (route === '/login') {
    if (user) { location.hash = '#/dashboard'; return; }
    app.innerHTML = loginView(); paintQR('auth-qr', 'K-DEMO1'); bindShowPass();
    $('#login-form').addEventListener('submit', async e => {
      e.preventDefault();
      const lockUntil = Number(localStorage.getItem('loly-login-lock') || 0);
      const er0 = $('#login-error');
      if (Date.now() < lockUntil) { er0.textContent = 'محاولات كتير غلط. استنى ' + Math.ceil((lockUntil-Date.now())/1000) + ' ثانية وحاول تاني.'; er0.hidden=false; return; }
      const btn=$('#login-submit'); btn.disabled=true; btn.textContent='بنفتح حساب محلك…';
      const f = new FormData(e.target);
      const u = db.users.find(x => x.username.toLowerCase() === String(f.get('username')).trim().toLowerCase());
      if (!u) {
        const er = $('#login-error');
        er.textContent = 'الحساب ده لسه مش متفعل على المتصفح ده، فاليوزر والباسورد لوحدهم مش هيدخّلوك. الصق لينك التفعيل اللي جالك من الإدارة في الخانة اللي تحت، أو افتح اللينك نفسه على المتصفح ده.';
        er.hidden = false; btn.disabled=false; btn.textContent='دخول لوحة التحكم ←';
        $('#activate-paste-form input')?.focus(); return; }
      const ok = await verifyPassword(u, String(f.get('password')));
      if (!ok) { const tries=Number(localStorage.getItem('loly-login-tries')||0)+1; localStorage.setItem('loly-login-tries',tries);
        if(tries>=5){localStorage.setItem('loly-login-lock',Date.now()+60000);localStorage.setItem('loly-login-tries',0);}
        const er = $('#login-error'); er.textContent = 'الباسورد غلط. راجعه زي ما وصلك من الإدارة بالظبط، من غير مسافات زيادة.'; er.hidden = false;
        btn.disabled=false; btn.textContent='دخول لوحة التحكم ←'; return; }
      if (u.active === false) {
        const er = $('#login-error'); er.textContent = 'الحساب ده موقوف من إدارة Loly Card. كلّم الإدارة.'; er.hidden = false;
        btn.disabled=false; btn.textContent='دخول لوحة التحكم ←'; return; }
      if (u.password !== undefined) { await setUserPassword(u, String(f.get('password'))); }
      localStorage.removeItem('loly-login-tries'); localStorage.removeItem('loly-login-lock');
      setSession(u.username, f.get('remember')==='on'); logEvent(db,u.username,'login','تسجيل دخول'); save(db); dashTab = 'overview'; location.hash = '#/dashboard';
      toast('أهلًا بيك في ' + u.shop);
    });
    $('#activate-paste-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const raw = String(new FormData(e.target).get('link') || '').trim();
      const planMatch = raw.match(/#\/plan\/([A-Za-z0-9_-]+)/);
      if (planMatch) { location.hash = '#/plan/' + planMatch[1]; return; }
      let payload = null;
      try { payload = b64urlDecode(raw); } catch { payload = null; }
      if (!payload || !payload.username || !payload.passwordHash) {
        const er = $('#activate-paste-error');
        er.textContent = 'اللينك ده مش سليم. انسخ لينك التفعيل أو تحديث الباقة كامل زي ما وصلك والصقه هنا.';
        er.hidden = false; return; }
      const m = raw.match(/#\/activate\/([A-Za-z0-9_-]+)/);
      location.hash = '#/activate/' + (m ? m[1] : raw);
    });
    return;
  }

  if (route === '/designer') {
    app.innerHTML = designerPage(user);
    const state = user
      ? { shop: user.shop, reward: user.reward, stampsNeeded: user.stampsNeeded, cardType: cardTypeOf(activeProgram(user)),
          pointsPerVisit: activeProgram(user).pointsPerVisit, pointsNeeded: activeProgram(user).pointsNeeded,
          discountPercent: activeProgram(user).discountPercent, discountApplies: activeProgram(user).discountApplies,
          discountExpiryDays: activeProgram(user).discountExpiryDays, discountMaxUses: activeProgram(user).discountMaxUses||0, subVisits: activeProgram(user).subVisits, subDays: activeProgram(user).subDays, carServices: activeProgram(user).carServices||6, carWarrantyDays: activeProgram(user).carWarrantyDays||365, carRemindDays: activeProgram(user).carRemindDays ?? 30, carReward: activeProgram(user).carReward || '', design: { ...user.design } }
      : { shop: 'محلّك هنا', reward: 'الخامس هدية', stampsNeeded: 5, cardType: 'stamps', design: defaultDesign() };
    $('#designer-slot').innerHTML = designerHTML(state, 'pub');
    bindDesigner(state, 'pub');
    $('#pub-actions').innerHTML = user
      ? `<button class="btn full" id="pub-save">${icon('save')} حفظ التصميم على حسابي</button>`
      : `<a class="btn full" href="#/login">عندك حساب؟ ادخل واصدره لعملائك</a>`;
    const saveBtn = $('#pub-save');
    if (saveBtn) saveBtn.onclick = () => {
      user.shop = state.shop.trim() || user.shop;
      const program = activeProgram(user);
      program.reward = state.reward.trim() || program.reward;
      program.stampsNeeded = state.stampsNeeded; program.cardType = state.cardType || cardTypeOf(program);
      program.stampsPerVisit = state.stampsPerVisit||1; program.pointsPerVisit = state.pointsPerVisit; program.pointsNeeded = state.pointsNeeded;
      program.discountPercent = state.discountPercent; program.discountApplies = String(state.discountApplies||'على كل الطلبات').slice(0,64); program.discountExpiryDays = state.discountExpiryDays||0; program.discountMaxUses = Math.max(0, Math.round(Number(state.discountMaxUses)||0)); program.subVisits = state.subVisits; program.subDays = state.subDays; program.carServices = state.carServices||6; program.carWarrantyDays = state.carWarrantyDays||365; program.carRemindDays = state.carRemindDays ?? 30; program.carReward = String(state.carReward||'').trim().slice(0,64);
      program.design = { ...state.design };
      syncLegacyProgram(user);
      save(db); toast('اتحفظ التصميم على حسابك');
    };
    return;
  }

  if (route === '/dashboard') {
    if (!user) { location.hash = '#/login'; return; }
    cashierMode = cashierLocked(user);
    app.innerHTML = dashboardView(user, db);
    const logoutBtn = $('#logout');
    if (logoutBtn) logoutBtn.onclick = () => { clearSession(); location.hash = '#/'; toast('اتسجل خروجك، نشوفك قريب'); };
    const enterCashier = $('#enter-cashier');
    if (enterCashier) enterCashier.onclick = () => {
      if (!user.settings?.cashierPinHash) {
        dashTab = 'settings'; render();
        toast('حط PIN الكاشير الأول من إعدادات البزنس، وبعدين فعّل وضع الكاشير.');
        return;
      }
      sessionStorage.setItem(CASHIER_LOCK, user.username);
      logEvent(db, user.username, 'cashier', 'تفعيل وضع الكاشير'); save(db);
      render(); toast('وضع الكاشير شغال: مسح وختم بس. الخروج بالـ PIN.');
    };
    const exitCashier = $('#exit-cashier');
    if (exitCashier) exitCashier.onclick = () => {
      openModal(`<h3>${icon('lock')} الخروج من وضع الكاشير</h3>
        <p class="muted" style="line-height:1.9">اكتب PIN الكاشير عشان ترجع للوحة التحكم الكاملة.</p>
        <form id="cashier-exit-form">
          <label>PIN الكاشير<input name="pin" type="password" inputmode="numeric" autocomplete="off" required placeholder="••••"></label>
          <p class="error" id="cashier-exit-error" hidden></p>
          <button class="btn full" type="submit" style="margin-top:16px">اخرج للوحة التحكم</button>
        </form>`);
      $('#cashier-exit-form').addEventListener('submit', async e => {
        e.preventDefault();
        const pin = String(new FormData(e.target).get('pin') || '');
        const lockUntil = Number(sessionStorage.getItem('loly-cashier-lock-until') || 0);
        const er = $('#cashier-exit-error');
        if (Date.now() < lockUntil) { er.textContent = 'محاولات كتير غلط. استنى ' + Math.ceil((lockUntil - Date.now()) / 1000) + ' ثانية.'; er.hidden = false; return; }
        if (!(await verifyCashierPin(user, pin))) {
          const tries = Number(sessionStorage.getItem('loly-cashier-tries') || 0) + 1;
          sessionStorage.setItem('loly-cashier-tries', tries);
          if (tries >= 5) { sessionStorage.setItem('loly-cashier-lock-until', Date.now() + 60000); sessionStorage.setItem('loly-cashier-tries', 0); }
          er.textContent = 'الـ PIN غلط.'; er.hidden = false; return;
        }
        sessionStorage.removeItem(CASHIER_LOCK);
        sessionStorage.removeItem('loly-cashier-tries');
        logEvent(db, user.username, 'cashier', 'الخروج من وضع الكاشير'); save(db);
        closeModal(); render(); toast('رجعت للوحة التحكم الكاملة.');
      });
    };
    $$('[data-tab]').forEach(b => b.onclick = () => { dashTab = b.dataset.tab; render(); });
    renderDashBody(db, user);
    return;
  }

  app.innerHTML = homeView(user);
  bindHome(); initReveal();
  if (route === '/features' || route === '/pricing') setTimeout(() => document.getElementById(route.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 60);
  else window.scrollTo({ top: 0 });
}

window.addEventListener('hashchange', render);
window.addEventListener('unhandledrejection', e => {
  try { toast('حصل خطأ: ' + ((e.reason && e.reason.message) || e.reason || 'غير معروف')); } catch {}
});
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
