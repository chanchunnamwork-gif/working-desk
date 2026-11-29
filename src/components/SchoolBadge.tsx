import { SITE } from '../config/site.ts'

/** 學校校徽和名稱（在 src/config/site.ts 設定；未設定則不顯示） */
export default function SchoolBadge() {
  if (!SITE.schoolName && !SITE.schoolLogo) return null
  return (
    <span className="school-badge">
      {SITE.schoolLogo && <img src={`${import.meta.env.BASE_URL}${SITE.schoolLogo}`} alt="" />}
      <span className="names">
        {SITE.schoolName && <span className="zh">{SITE.schoolName}</span>}
        {SITE.schoolNameEn && <span className="en">{SITE.schoolNameEn}</span>}
      </span>
    </span>
  )
}
