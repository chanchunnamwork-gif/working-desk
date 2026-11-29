import { BookOpenCheck } from 'lucide-react'
import { SITE } from '../config/site.ts'

/** 平台標誌：圖示 + 名稱 + 英文副名稱 */
export default function BrandMark({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? 'brand large' : 'brand'}>
      <span className="brand-mark" aria-hidden="true">
        {SITE.logo ? (
          <img src={`${import.meta.env.BASE_URL}${SITE.logo}`} alt="" />
        ) : (
          <BookOpenCheck className="icon" aria-hidden="true" />
        )}
      </span>
      <span className="brand-text">
        <span className="brand-name">{SITE.name}</span>
        {SITE.englishName && <span className="brand-sub">{SITE.englishName}</span>}
      </span>
    </span>
  )
}
