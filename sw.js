// 更新快取版本號，確保瀏覽器會自動切換至最新版檔案
const CACHE = "moonlight-v2.1.3-fast-cloud";
// 獨立快取固定版本的 Firebase SDK 檔案，大幅縮短每次開啟時的雲端初始化時間
const SDK_CACHE = "moonlight-sdk-v10.14.1";

// 核心靜態資源清單（IMG_9402.jpeg 需放在同層資料夾）
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./IMG_9851.jpeg"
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
          keys
            .filter((key) => key !== CACHE && key !== SDK_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// 攔截請求：快取不可變的 Firebase SDK 靜態檔，並直接放行即時資料庫連線
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Firebase SDK（gstatic 固定版本）採用快取優先，避免每次開啟重新下載數百 KB
  if (url.origin === "https://www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) {
    event.respondWith(
      caches.open(SDK_CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((response) => {
            if (response && (response.status === 200 || response.type === "opaque")) {
              cache.put(req, response.clone());
            }
            return response;
          });
        })
      )
    );
    return;
  }

  // 其他跨網域請求（Firebase Auth / Realtime DB / Firestore / 字體）直接放行，不經快取干擾
  if (url.origin !== self.location.origin) return;

  // HTML 導覽頁面：極速網路競速（有快取且超過 150ms 先秒開快取，無快取則等待網路，同時背景更新最新版）
  if (req.mode === "navigate") {
    const networkFetch = fetch(req).then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put("./index.html", copy));
      }
      return response;
    });

    const fastCacheFallback = new Promise((resolve) => {
      setTimeout(() => {
        caches.match("./index.html").then((hit) => {
          if (hit) resolve(hit);
        });
      }, 150);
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
