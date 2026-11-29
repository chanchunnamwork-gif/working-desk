// =====================================================================
// 全站設定：改這裏，網站、瀏覽器標題、「加入主畫面」的名稱和顏色會一起更新
// 顏色細節在 src/styles/theme.css
// =====================================================================
export const SITE = {
  /** 平台名稱：頁首、瀏覽器分頁標題、主畫面圖示名稱 */
  name: '教學平台',
  /** 頁首名稱下方的英文副名稱（留空則不顯示） */
  englishName: 'Teaching Hub',
  /** 學校名稱（留空則不顯示） */
  schoolName: '',
  /** 學校英文名稱（留空則不顯示） */
  schoolNameEn: '',
  /** 校徽圖片：放在 public/ 資料夾，填檔名，例如 'school-crest.png'（留空則不顯示） */
  schoolLogo: '',
  /** 平台標誌圖片：放在 public/ 資料夾（留空則用預設的書本圖示） */
  logo: '',
  /** 主色：瀏覽器頂部顏色、主畫面啟動畫面 */
  themeColor: '#1d625d',
  /** 主畫面啟動畫面背景色 */
  backgroundColor: '#f3f8f7',
} as const

/** 教師區工作選單；之後加新功能（例如待辦事項、日曆），在這裏加一項 */
export const ADMIN_NAV = [
  { path: '', label: '總覽', icon: 'overview' },
  { path: 'files', label: '檔案', icon: 'files' },
  { path: 'classes', label: '班別與課題', icon: 'classes' },
] as const

export type AdminNavIcon = (typeof ADMIN_NAV)[number]['icon']
