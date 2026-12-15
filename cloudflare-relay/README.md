# Cloudflare WebSocket Relay（手機純網頁部署指南）

本資料夾為記分板遙控與 OBS 同步專用的 Cloudflare Workers + Durable Objects 中繼站（走標準 TLS 443 埠 `wss://`）。

## 部署步驟（手機瀏覽器即可完成）

1. 先將包含 `cloudflare-relay/` 的專案推到你的 **GitHub**。
2. 打開 [Cloudflare Dashboard](https://dash.cloudflare.com/) → 左側選單 **Workers & Pages** → **Create** → 選擇 **Import a repository**（連接 GitHub）。
3. 選擇此專案的 GitHub Repo，填寫建置設定：
   - **Root directory（根目錄）**：`cloudflare-relay`
   - **Build command（建置指令）**：留空
   - **Deploy command（部署指令）**：`npx wrangler deploy`
4. 點選 **Save and Deploy**，等待約 1 分鐘完成部署。
5. 複製 Cloudflare 顯示的網址（例如 `https://baseball-scoreboard-relay.你的名稱.workers.dev`）。
6. 打開 **Vercel 後台** → 你的專案 → **Settings** → **Environment Variables**，新增：
   - **Name**: `VITE_WS_RELAY_URL`
   - **Value**: 剛才複製的 Cloudflare Worker 網址
7. 到 Vercel 的 **Deployments** 重新觸發一次 **Redeploy** 即生效。
