# 教學平台（第一版）

學生用班別密碼查看和下載筆記及答案；老師用 Google 帳戶登入教師區上載檔案。

- 網站：https://chanchunnamwork-gif.github.io/working-desk/
- 教師區：https://chanchunnamwork-gif.github.io/working-desk/admin
- 每次推送到 `main`，GitHub Actions 會自動建立並發佈網站（`.github/workflows/deploy.yml`）

完整的中文使用說明（新增班別、上載檔案、改密碼、更新網站）會在開發第 10 步補上。

## 開發進度

- [x] 第 1 步：解釋架構、列出帳戶
- [x] 第 2 步：建立項目骨架
- [x] 第 3 步：建立 Supabase 項目（設定指令：`supabase/migrations/20261129120000_init.sql`）
- [x] 第 4 步：設定 Google 登入
- [x] 第 5 步：完成教師區（設定指令：`supabase/migrations/20261129130000_class_passwords.sql`）
- [x] 第 6 步：Edge Functions（設定指令：`supabase/migrations/20261129140000_student_functions.sql`；伺服器程式：`supabase/functions/student/index.ts`）
- [ ] 第 7 步：完成學生區（包括「加入主畫面」和老師預覽）
- [ ] 第 8 步：部署網站（GitHub Pages；自動部署已設定）
- [ ] 第 9 步：驗收測試
- [ ] 第 10 步：使用說明

## 本機開發（給 Claude Code / 開發者）

```bash
npm install
npm run dev
```
