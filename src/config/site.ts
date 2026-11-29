// =====================================================================
// 全站設定：改這裏，網站、瀏覽器標題、「加入主畫面」的名稱和顏色會一起更新
// 顏色細節在 src/styles/theme.css
// =====================================================================
export const SITE = {
  /** 平台名稱：頁首、瀏覽器分頁標題、主畫面圖示名稱 */
  name: '教學平台',
  /** 印章上的字（頁首標誌）；瀏覽器和主畫面圖示在 public/，改字後要重新產生 */
  seal: '史',
  /** 問候卡旁的直書題字（留空則不顯示） */
  tagline: '以史為鑑',
  /** 主色：瀏覽器頂部顏色、主畫面啟動畫面 */
  themeColor: '#2e3f5c',
  /** 主畫面啟動畫面背景色（宣紙色） */
  backgroundColor: '#f4eee2',
} as const

/** 教師區工作選單；之後加新功能（例如待辦事項、日曆），在這裏加一項 */
export const ADMIN_NAV = [
  { path: '', label: '總覽', icon: 'overview' },
  { path: 'files', label: '檔案', icon: 'files' },
  { path: 'classes', label: '班別與課題', icon: 'classes' },
] as const

export type AdminNavIcon = (typeof ADMIN_NAV)[number]['icon']
