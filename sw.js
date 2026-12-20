// 更新快取版本號，確保瀏覽器會自動切換至最新版檔案
const CACHE = "moonlight-v2.1.0-complete";

// 核心靜態資源清單（IMG_9402.jpeg 需放在同層資料夾）
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./IMG_9402.jpeg"
];

// 安裝階段：逐一嘗試快取核心檔案並立即接管
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) =>
        Promise.allSettled(
          ASSETS.map((url) =>
            cache.add(url).catch((err) => console.warn("SW skipped:", url, err))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

// 啟用階段：清理舊版快取並立即控制所有開啟的頁面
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

// 攔截請求：修復先前誤放入 activate 的問題，並排除跨網域 Firebase 連線以確保零延遲
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // 跨網域請求（Firebase Auth / Realtime DB / Firestore / 字體）直接放行，不經快取干擾
  if (url.origin !== self.location.origin) return;

  // HTML 導覽頁面：快速網路競速（超過 1.2 秒先回傳快取達成秒開，同時背景更新最新版）
  if (req.mode === "navigate") {
    const networkFetch = fetch(req).then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put("./index.html", copy));
      }
      return response;
    });

    const fastCacheFallback = new Promise((resolve, reject) => {
      setTimeout(() => {
        caches.match("./index.html").then((hit) => {
          if (hit) resolve(hit);
          else reject(new Error("No cached HTML"));
        });
      }, 1200);
    });

    event.respondWith(
      Promise.race([networkFetch, fastCacheFallback]).catch(() => caches.match("./index.html"))
    );
    event.waitUntil(networkFetch.catch(() => {}));
    return;
  }

  // 同源靜態檔案（桌面圖標、manifest.json）：快取優先並於背景自動更新
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchAndUpdate = fetch(req)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || fetchAndUpdate;
    })
  );
});
