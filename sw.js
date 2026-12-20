// 更新快取版本號，確保瀏覽器會自動套用最新版介面與圖標
const CACHE = "moonlight-v2.0.8-icon";

// 需要預先快取的核心檔案（請確保 IMG_9402.jpeg 位於同層資料夾）
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./IMG_9402.jpeg"
];

// 安裝階段：寫入核心檔案快取並立即啟用新版 Service Worker
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch((err) => console.warn("SW install cache error:", err))
  );
});

// 啟用階段：清除舊版快取並接管目前開啟的頁面
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// 攔截請求：同源 GET 請求採「網頁優先連網、靜態資源優先快取」策略
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  // HTML 頁面優先嘗試抓最新版，離線時自動退回快取
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // 其他靜態檔案（圖片、manifest 等）優先讀取快取，未命中再連網並補存
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      });
    })
  );
});
