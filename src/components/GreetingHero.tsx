import type { ReactNode } from 'react'
import { SITE } from '../config/site.ts'
import { fullDateHK } from '../lib/greeting.ts'
import { quoteOfTheDay } from '../lib/quotes.ts'
import BrandMark from './BrandMark.tsx'
import SchoolBadge from './SchoolBadge.tsx'

interface Props {
  title: ReactNode
  subtitle?: ReactNode
  children?: ReactNode
}

/** 問候卡：日期、問候、每日一句；大螢幕右邊顯示平台標誌 */
export default function GreetingHero({ title, subtitle, children }: Props) {
  const quote = quoteOfTheDay()
  return (
    <section className="hero" aria-label="問候">
      <div>
        <span className="eyebrow">
          <span className="nowrap">{fullDateHK()}</span>
          {SITE.englishName && (
            <>
              {' · '}
              <span className="nowrap">{SITE.englishName}</span>
            </>
          )}
        </span>
        <h1>{title}</h1>
        {subtitle && <p className="hero-subtitle">{subtitle}</p>}
        <blockquote className="quote">
          <p>「{quote.text}」</p>
          <footer>— {quote.source}</footer>
        </blockquote>
        {children}
      </div>
      <div className="hero-aside" aria-hidden="true">
        <BrandMark large />
        <SchoolBadge />
      </div>
    </section>
  )
}
