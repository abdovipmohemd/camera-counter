"use strict";
/* ============================================================
   Gardy Man — Service Worker
   - هيكل التطبيق (الصفحة + المانيفست + الأيقونات) بيتخزن من
     أول زيارة.
   - الصفحة نفسها network-first: التحديثات توصل على طول وانت
     أونلاين، ولو النت قطع بتتفتح من الكاش.
   - مكتبة تشغيل الموديل وملف الموديل cache-first: بعد أول
     تحميل ناجح، الجرد بيشتغل من غير نت خالص.
   - الكاشات مرقّمة بالإصدار، والقديم بيتمسح عند التفعيل.
   - التحديث الجديد بيستنى موافقة المستخدم (رسالة SKIP_WAITING)
     عشان ما يقطعش جرد شغال.
   ارفع رقم VERSION مع أي تعديل مهم في الملفات دي.
   ============================================================ */
const VERSION = "v3";
const SHELL_CACHE = "gardy-man-shell-" + VERSION;
const RUNTIME_CACHE = "gardy-man-runtime-" + VERSION;
const MODEL_CACHE = "gardy-man-model-" + VERSION;
const KNOWN_CACHES = [SHELL_CACHE, RUNTIME_CACHE, MODEL_CACHE];

const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-maskable.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    // كل ملف لوحده: فشل ملف واحد ما يوقعش التثبيت كله
    await Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => null)));
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.indexOf("gardy-man-") === 0 && KNOWN_CACHES.indexOf(key) === -1)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (data.type === "WARM_RUNTIME" && Array.isArray(data.urls)) {
    // الصفحة بتطلب تدفئة كاش المكتبة بعد أول زيارة، عشان
    // الشغل من غير نت يبقى جاهز قبل أول جرد لو أمكن.
    event.waitUntil((async () => {
      const cache = await caches.open(RUNTIME_CACHE);
      await Promise.all(data.urls.map((url) => cache.add(url).catch(() => null)));
    })());
  }
});

/* حفظ رد في الكاش بأمان: الردود اللي عدّت على تحويل (زي ملف
   الموديل من Hugging Face) بعض المتصفحات بترفض تحفظها زي ما
   هي، فبنعيد بناء الرد من محتواه لو الحفظ المباشر فشل. */
async function putInCache(cacheName, request, response) {
  if (!response || (response.status !== 200 && response.type !== "opaque")) return;
  const cache = await caches.open(cacheName);
  try {
    await cache.put(request, response.clone());
  } catch (e) {
    try {
      const blob = await response.clone().blob();
      const headers = new Headers();
      const type = response.headers.get("content-type");
      if (type) headers.set("content-type", type);
      headers.set("content-length", String(blob.size));
      await cache.put(request, new Response(blob, { status: 200, headers }));
    } catch (err) { /* الكاش اختياري، الرد الأصلي وصل خلاص */ }
  }
}

function isModelRequest(url) {
  return /\.onnx($|\?)/.test(url.pathname + url.search)
    || url.hostname === "huggingface.co"
    || /(^|\.)hf\.co$/.test(url.hostname);
}
function isRuntimeRequest(url) {
  return url.hostname === "cdn.jsdelivr.net"
    || url.hostname === "fonts.googleapis.com"
    || url.hostname === "fonts.gstatic.com";
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // التنقّل (فتح الصفحة): الشبكة الأول عشان التحديثات توصل،
  // والكاش بديل لما النت يقطع.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        event.waitUntil(putInCache(SHELL_CACHE,
          new Request(new URL("./index.html", self.registration.scope).href), fresh));
        return fresh;
      } catch (e) {
        const cached = await caches.match("./index.html", { ignoreSearch: true })
          || await caches.match("./", { ignoreSearch: true });
        if (cached) return cached;
        throw e;
      }
    })());
    return;
  }

  // طلبات جزئية (Range) بتعدّي للشبكة زي ما هي
  if (request.headers.has("range")) return;

  // الموديل والمكتبة: الكاش الأول، والشبكة بتملأ الكاش أول مرة
  if (isModelRequest(url) || isRuntimeRequest(url)) {
    const cacheName = isModelRequest(url) ? MODEL_CACHE : RUNTIME_CACHE;
    event.respondWith((async () => {
      const cached = await caches.match(request, { ignoreSearch: false });
      if (cached) return cached;
      const fresh = await fetch(request);
      event.waitUntil(putInCache(cacheName, request, fresh));
      return fresh;
    })());
    return;
  }

  // باقي ملفات نفس الموقع: الكاش يرد بسرعة ويتحدّث في الخلفية
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cached = await caches.match(request, { ignoreSearch: true });
      const network = fetch(request).then((fresh) => {
        event.waitUntil(putInCache(SHELL_CACHE, request, fresh));
        return fresh;
      }).catch(() => null);
      return cached || network.then((fresh) => {
        if (fresh) return fresh;
        throw new Error("offline");
      });
    })());
  }
});
