import { SITE } from '../config/site.ts'
import Seal from './Seal.tsx'

/** 平台標誌：朱砂方印 + 平台名稱 */
export default function BrandMark({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? 'brand large' : 'brand'}>
      <Seal large={large} />
      <span className="brand-name">{SITE.name}</span>
    </span>
  )
}
