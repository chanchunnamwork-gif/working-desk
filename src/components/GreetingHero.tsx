import type { ReactNode } from 'react'
import { SITE } from '../config/site.ts'
import { fullDateHK, lunarDateHK } from '../lib/greeting.ts'
import { quoteOfTheDay } from '../lib/quotes.ts'
import Seal from './Seal.tsx'

interface Props {
  title: ReactNode
  subtitle?: ReactNode
  children?: ReactNode
}

/** 問候卡：日期（連農曆）、問候、每日一句；大螢幕右邊有直書題字和印章 */
export default function GreetingHero({ title, subtitle, children }: Props) {
  const quote = quoteOfTheDay()
  const lunar = lunarDateHK()
  return (
    <section className="hero" aria-label="問候">
      <div>
        <span className="eyebrow">
          <span className="nowrap">{fullDateHK()}</span>
          {lunar && (
            <>
              {'　'}
              <span className="nowrap">農曆{lunar}</span>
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
        {SITE.tagline && <span className="tagline">{SITE.tagline}</span>}
        <Seal large />
      </div>
    </section>
  )
}
