# Moonlight 個人行事曆

使用 HTML、CSS、JavaScript ES Modules、Firebase Authentication 與 Cloud Firestore，適合部署到 GitHub Pages。

## 功能
- Email / Password 註冊、登入、登出
- 每日待辦：新增、編輯、刪除、完成狀態
- 課表：依日期安排課程、時間、地點、學習進度
- 行程：新增、編輯、刪除、地點與備註
- 月曆：標示待辦、課程、行程並查看單日事項
- 個人暱稱、頭像、偏好與主題
- JSON 資料匯出、iCalendar (.ics) 行程匯入
- PWA 安裝檔與僅快取靜態外殼的 Service Worker

## 重要：先完成 Firebase Console 設定

1. 確認 Firebase 專案為 `sylvia-1123`。
2. 在 Authentication 啟用 Email/Password。
3. 確認已建立 Cloud Firestore 的 `(default)` 資料庫。
4. Firestore > Rules，貼上本專案 `firestore.rules` 並按 Publish。
5. Authentication > Settings > Authorized domains，確認 GitHub Pages 的實際網域已加入（例如 `YOUR-USERNAME.github.io`）。
6. 若 GitHub Pages 網站使用自訂網域，也要加入該網域。
7. 將本資料夾所有檔案放在 GitHub Pages 發布來源的根目錄，或確保整個資料夾路徑一致。

## Firestore 資料結構

```text
users/{uid}                         個人資料
users/{uid}/tasks/{taskId}          待辦
users/{uid}/classes/{classId}       課程
users/{uid}/appointments/{eventId}  行程
```

Rules 以 `request.auth.uid == userId` 隔離使用者。請勿改成允許所有人讀寫的測試規則。

## 頭像說明
目前支援選取圖片後轉成 Data URL 存在使用者個人文件中，建議圖片小於 2 MB。若未來希望使用大量或高解析度頭像，應啟用 Firebase Storage 並改為 Storage URL。

## GitHub Pages
- Repository > Settings > Pages
- 選擇正確的 branch 與資料夾（通常是 `main` / root）
- 等待 GitHub Pages 部署完成
- 使用 HTTPS 網址開啟；Firebase Auth 與 PWA 需要安全來源

## 安全提醒
- Firebase Web API key 是前端識別設定，不是管理員密碼；仍建議在 Google Cloud API Credentials 限制 HTTP referrer 與可用 API。
- 絕不可將 Service Account 私鑰、Admin SDK 憑證或其他伺服器秘密放入前端或公開 GitHub。
- 本專案不包含管理員權限或伺服器端程式。
- Firestore Rules 是真正的資料存取邊界；前端隱藏按鈕不構成安全保護。
- 先用兩個測試帳號驗證彼此不能讀寫對方資料，再放入真實私人行程。

## 目前版本注意事項
- 這是完整的第一版重建底稿，尚未在你的 Firebase 專案與實際 GitHub Pages 網域上完成端到端測試。
- 課表以日期為單位儲存，便於保留過去、現在、未來的課程紀錄。
- `.ics` 匯入支援一般 DTSTART、SUMMARY、LOCATION、DESCRIPTION；複雜重複規則、時區及多行折疊欄位需要進一步擴充。
- PWA Service Worker 只快取靜態網站外殼，不快取登入或 Firestore 私人資料。
