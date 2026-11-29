# 教學平台（第一版）

學生用班別密碼查看和下載筆記及答案；老師用 Google 帳戶登入教師區上載檔案。

| | 網址 |
|---|---|
| 學生區 | https://chanchunnamwork-gif.github.io/working-desk/ |
| 教師區 | https://chanchunnamwork-gif.github.io/working-desk/admin |

---

## 一、給學生的說明（可以直接轉發）

1. 用手機、iPad 或電腦打開 https://chanchunnamwork-gif.github.io/working-desk/
2. 按你的班別，輸入老師給你的班別密碼，按「進入」。
3. 按課題找到檔案：
   - 「查看」：直接在瀏覽器打開（PDF 和圖片）
   - 「下載」：把檔案存到手機或電腦（Word、PowerPoint 等只可下載）
4. 灰色的答案表示未到公開時間，上面寫明幾時公開；時間一到會自動出現。
5. 同一部機輸入正確密碼後，30 日內不用再輸入。老師改了密碼，就要輸入新密碼。
6. 連續輸錯 5 次密碼，要等 5 分鐘才可再試。

頁首右上角三個大小不同的「字」可以把字體調大或調細，會記住在這部機。

**加入主畫面（像 app 一樣打開）**

- iPhone／iPad：用 Safari 打開網站 → 按「分享」按鈕 → 「加入主畫面」→「加入」
- Android：用 Chrome 打開網站 → 按右上角「⋮」→「加到主畫面」

---

## 二、老師使用說明

### 登入教師區

打開 https://chanchunnamwork-gif.github.io/working-desk/admin ，按「用 Google 登入」。
只有白名單內的 Google 帳戶可以進入；其他帳戶會顯示「沒有權限」並自動登出。

### 新增班別和課題

1. 教師區上方按「班別與課題」。
2. 在最底的「新增班別」輸入名稱（例如「中一歷史」），按「新增班別」。
3. 在班別下面的「新增課題」輸入名稱，按「新增課題」。
4. 用「↑ 上移」「↓ 下移」調整次序；學生看到的次序和這裏一樣。

> 學生首頁只會列出**已設定密碼**而且**未隱藏**的班別。

### 設定或更改班別密碼

1. 在班別按「設定密碼」（已有密碼的會顯示「重設密碼」）。
2. 自己輸入（最少 6 個字），或按「隨機產生」。
3. 按「儲存密碼」。新密碼**只會顯示這一次**，可按「複製密碼」，再告訴學生。
4. 忘記了密碼：直接重設一個新的。

> 重設密碼後，所有已記住舊密碼的學生裝置都要輸入新密碼。

### 上載檔案

1. 教師區上方按「檔案」，再按「選擇檔案」。可以一次選多個檔案：
   - iPad／手機：可從「檔案」app 或相簿選取
   - 電腦：也可以把檔案拖放到虛線框內
2. 每個檔案可修改**標題**（預設為檔名）和**類型**（筆記／答案／其他）。檔名有「答案」兩個字的會自動選「答案」。
3. 勾選要放到的**班別**，每個班別各自選**課題**。同一份檔案可以同時放到幾個班別。
4. **公開時間**：「立即公開」，或「指定日期和時間」（香港時間）。
5. 按「上載」。每個檔案最大 50 MB。

### 修改、替換、隱藏、刪除檔案

在「所有檔案」列表中，每個檔案都有：

- **查看**：打開檔案看看
- **編輯**：改標題、類型、班別和課題、公開時間，或隱藏
- **替換檔案**：換上新版本，其他設定不變
- **隱藏／取消隱藏**：隱藏後學生看不到
- **刪除**：會先問你確認，刪除後不能復原

可以用上方的選單按班別、課題、類型篩選。

### 以學生身份預覽

在「班別與課題」按班別的「以學生身份預覽」，會在新分頁打開學生看到的頁面（1 小時內有效，不會記住在這部機）。

### 學年結束

在班別按「隱藏班別」，學生就看不到，資料仍然保留。需要時可以「顯示班別」。

---

## 三、更新網站

### 改網站的畫面或功能

1. 請 Claude Code 修改程式，並推送到 GitHub 的 `main` 分支。
2. GitHub 會自動建立和發佈網站，大約 1–2 分鐘。
3. 可在 GitHub repo 的「Actions」分頁看到進度：綠色 ✓ 代表完成，紅色 ✗ 代表出錯（截圖給 Claude Code）。

### 改伺服器程式（`supabase/functions/student/index.ts`）

伺服器程式不會自動更新，改了之後要手動部署：

1. 在 GitHub 打開這個檔案，按右上角「複製」圖示（Copy raw file）。
2. Supabase → Edge Functions → `student` →「Code」分頁 → 刪除舊程式 → 貼上 →「Deploy」。
3. 確認「Verify JWT」仍然**關閉**。

### 改資料庫

資料庫設定指令放在 `supabase/migrations/`，按檔名次序在 Supabase 的 SQL Editor 執行（每個檔案都可以安全地重複執行）：

1. `20261129120000_init.sql`：資料表、安全規則、私人檔案櫃
2. `20261129130000_class_passwords.sql`：班別密碼
3. `20261129140000_student_functions.sql`：學生區用的資料庫函數

---

## 四、調整設定

### 平台名稱、印章、題字（`src/config/site.ts`）

| 設定 | 現時 | 用途 |
|---|---|---|
| `name` | 教學平台 | 平台名稱（頁首、瀏覽器分頁標題、主畫面圖示名稱） |
| `seal` | 史 | 頁首朱砂印章上的字 |
| `tagline` | 以史為鑑 | 問候卡旁的直書題字（電腦和 iPad 橫放時顯示；留空則不顯示） |
| `themeColor`、`backgroundColor` | 黛藍、宣紙色 | 瀏覽器頂部顏色、主畫面啟動畫面顏色 |

> 瀏覽器分頁圖示和主畫面圖示（`public/favicon.svg`、`public/icons/`、`public/apple-touch-icon.png`）是預先畫好的「史」字印章；改了 `seal` 後，請 Claude Code 重新產生這些圖示。

### 視覺風格「史冊」（`src/styles/theme.css`）

- **配色**：宣紙底、墨色字；**黛藍**（按鈕、選單）；**朱砂**（印章、標題直條、小標題）；**松綠**（答案）；**赭黃**（提示）
- **字體**：標題用思源宋體（書卷感），內文用思源黑體（易讀）
- **裝飾**：問候卡的水墨山水和回紋、宣紙紋理、農曆干支日期
- **深色模式**：跟隨裝置設定自動切換（夜讀配色）

所有顏色都在 `theme.css` 頂部，改一個數值即全站更新。

### 教師區工作選單（為之後加功能預備）

1. 在 `src/config/site.ts` 的 `ADMIN_NAV` 加一項，例如 `{ path: 'todo', label: '待辦事項', icon: 'todo' }`。
2. 在 `src/admin/AdminShell.tsx` 的 `NAV_ICONS` 為它選一個圖示（[lucide.dev/icons](https://lucide.dev/icons)），並在 `<Routes>` 加一條 `<Route path="todo" element={…} />`。

### 每日一句

在 `src/lib/quotes.ts` 加減句子，每天自動輪換（教師區總覽和學生首頁都會顯示）。

### 版本號

`package.json` 的 `version`，會顯示在頁尾和側邊選單底部；每次較大的更新可以加一。


### 輸錯次數、暫停時間、記住日數、下載連結時間

在 `supabase/functions/student/index.ts` 頂部的 `CONFIG`：

| 設定 | 現時 | 意思 |
|---|---|---|
| `rememberDays` | 30 | 輸入正確密碼後，多少日內不用再輸入 |
| `maxFailures` | 5 | 同一部機連續輸錯多少次後暫停 |
| `lockMinutes` | 5 | 暫停多少分鐘 |
| `networkMaxFailures` | 30 | 同一網絡（例如學校 Wi-Fi）在暫停時間內輸錯多少次後，整個網絡暫停 |
| `linkMinutes` | 60 | 下載連結有效多少分鐘 |
| `previewMinutes` | 60 | 老師預覽有效多少分鐘 |

改完要重新部署伺服器程式（見上面「改伺服器程式」）。

### 增加可進入教師區的 Google 帳戶

在 Supabase 的 SQL Editor 執行（把電郵換成要加入的帳戶，英文用小寫）：

```sql
insert into public.admins (email) values ('someone@gmail.com') on conflict do nothing;
```

移除：`delete from public.admins where email = 'someone@gmail.com';`

---

## 五、已知限制與注意事項

- **共用密碼可被轉傳**：任何知道班別密碼的人都可以看到該班的檔案。平台只放筆記和答案，不放成績或學生個人資料。
- **免費版會暫停**：Supabase 免費項目如一星期內沒有活動會自動暫停。本 repo 已設定每 3 日自動訪問一次（`.github/workflows/keep-alive.yml`）。
  - 如果仍然暫停了：到 Supabase 後台按「Resume project」即可，資料不會遺失。
  - GitHub 會在 repo 60 日沒有更新後停用排程；如 Actions 分頁顯示「保持 Supabase 運作」已停用，按「Enable workflow」重新啟用。
- **儲存空間**：免費版共 1 GB，每個檔案最大 50 MB。影片等大檔案請放 Google Drive 或 YouTube。
- **這個 repo 是公開的**（GitHub Pages 免費方案的要求）：任何人都看到程式碼，但看不到資料、檔案或密碼。**絕對不要**把任何密鑰、密碼寫進程式或提交到 GitHub；`.env` 已設定不會上載。
- **網址直接打開子頁面時**，GitHub Pages 會先回應 404 再由網站顯示正確內容，這是正常的，不影響使用。

---

## 六、帳戶與設定一覽

| 地方 | 設定 |
|---|---|
| GitHub | repo `working-desk`（公開）；Settings → Pages → Source：GitHub Actions；Settings → Secrets and variables → Actions → Variables：`VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`（Publishable key，不是 Secret key） |
| Supabase | 項目在新加坡；Authentication：Google 開啟、Email 關閉；URL Configuration：Site URL 和 Redirect URL 指向網站；Edge Function `student`（Verify JWT 關閉） |
| Google Cloud | 項目 `working-desk`；OAuth 用戶端（Web application），Redirect URI 為 Supabase 的 callback 網址 |

---

## 七、技術資料（給 Claude Code／開發者）

- 網頁：Vite + React + TypeScript，`src/`
  - `src/config/site.ts`：全站設定（名稱、印章字、題字、主色、工作選單）
  - `src/styles/`：視覺主題（`theme.css` 顏色）、共用元件、版面、學生區、教師區樣式
  - `src/components/`：共用元件（朱砂印章、平台標誌、字體大小切換、頁面標題、問候卡、學生區版面）
  - `src/pages/`：學生首頁、班別頁面、教師區登入
  - `src/admin/`：教師區（版面與工作選單、總覽、檔案、班別與課題）
  - `src/student/`：學生區與伺服器程式的溝通、記住通行證
  - 字體：思源宋體（標題）、思源黑體（內文），隨網站一起發佈，不連到第三方網站；圖示：lucide-react
- 伺服器程式：`supabase/functions/student/index.ts`（Deno，Supabase Edge Function）
- 資料庫：`supabase/migrations/`
- 部署：`.github/workflows/deploy.yml`（推送到 `main` 自動發佈到 GitHub Pages）

```bash
npm install
npm run dev     # 本機開發（需要 .env，參考 .env.example）
npm run build   # 建立網站
npm run lint    # 檢查程式
```

### 安全設計重點

- 學生密碼只在資料庫內以 bcrypt 核對，只存雜湊值；網站和學生都不能直接讀取任何資料表。
- 學生只經 Edge Function 取得資料；通行證（HS256，內含班別和密碼版本）30 日到期，老師改密碼即失效。
- 檔案櫃為私人；下載連結 1 小時有效，發出前檢查通行證、隱藏狀態和公開時間。
- 教師區權限在資料庫層面檢查（Row Level Security）：只有白名單內、以 Google 登入的帳戶可讀寫。

---

## 開發進度

- [x] 第 1 步：解釋架構、列出帳戶
- [x] 第 2 步：建立項目骨架
- [x] 第 3 步：建立 Supabase 項目
- [x] 第 4 步：設定 Google 登入
- [x] 第 5 步：完成教師區
- [x] 第 6 步：Edge Functions
- [x] 第 7 步：完成學生區（包括「加入主畫面」和老師預覽）
- [x] 第 8 步：部署網站（GitHub Pages；自動部署已設定）
- [x] 第 9 步：驗收測試
- [x] 第 10 步：使用說明

## 驗收紀錄（2026 年 11 月 29 日）

**功能**（老師在真實裝置上測試）

- [x] 老師在 iPad 上載一份 PDF，學生區即時出現
- [x] 學生在手機輸入正確密碼，能查看和下載檔案
- [x] 同一份檔案能同時放到兩個班別（以模擬資料在教師區測試；建議老師在真實資料再試一次）
- [x] 設了公開時間的答案，時間未到看不到內容也下載不了；時間一到自動出現
- [x] 學生在同一部機 30 日內不用再輸入密碼
- [x] 老師改密碼後，學生舊裝置要重新輸入
- [x] 能在 iPhone 和 iPad「加入主畫面」

**安全**（直接測試上線網站）

- [x] 不輸入密碼，無法看到檔案列表或下載任何檔案（直接讀取 6 個資料表、檔案櫃、公開檔案網址，全部被拒）
- [x] 在瀏覽器檢視原始碼，找不到任何班別密碼（亦沒有雜湊值、密鑰或老師電郵）
- [x] 直接呼叫 API，拿不到未公開答案或隱藏檔案的連結（偽造通行證全部被拒；伺服器專用函數不能直接呼叫）
- [x] 下載連結過期後失效（由 Supabase 簽發，1 小時後作廢）
- [x] 非白名單的 Google 帳戶進不了教師區，也不能寫入資料
- [x] 連續輸錯 5 次密碼會被暫停（上線測試曾發現換 IP 會重新計算，已修正並重新測試）
- [x] GitHub repo 內沒有任何密鑰（檢查了全部提交紀錄）
