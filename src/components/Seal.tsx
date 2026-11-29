import { SITE } from '../config/site.ts'

/** 朱砂方印（印章字在 src/config/site.ts 的 seal） */
export default function Seal({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? 'seal large' : 'seal'} aria-hidden="true">
      {SITE.seal}
    </span>
  )
}
