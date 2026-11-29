// 所有時間以香港時間（UTC+8）顯示和設定
const HK = 'Asia/Hong_Kong'

const displayFormat = new Intl.DateTimeFormat('zh-HK', {
  timeZone: HK,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

function partsOf(format: Intl.DateTimeFormat, date: Date): Record<string, string> {
  return Object.fromEntries(format.formatToParts(date).map((part) => [part.type, part.value]))
}

const partsFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: HK,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** 例如「2026年12月5日 下午4:00」 */
export function formatHK(iso: string): string {
  const p = partsOf(displayFormat, new Date(iso))
  return `${p.year}年${p.month}月${p.day}日 ${p.dayPeriod}${p.hour}:${p.minute}`
}

/** 例如「2026年12月5日」 */
export function formatDateHK(iso: string): string {
  const p = partsOf(displayFormat, new Date(iso))
  return `${p.year}年${p.month}月${p.day}日`
}

/** 把 <input type="datetime-local"> 的值（視為香港時間）轉為 ISO 時間 */
export function hkInputToISO(value: string): string {
  return new Date(`${value}:00+08:00`).toISOString()
}

/** 把 ISO 時間轉為 <input type="datetime-local"> 用的香港時間 */
export function isoToHKInput(iso: string): string {
  const p = partsOf(partsFormat, new Date(iso))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/** 現在起計一日後（整點），作為「指定時間」的預設值 */
export function defaultReleaseInput(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000)
  return isoToHKInput(d.toISOString()).slice(0, 14) + '00'
}

export function isReleased(releaseAt: string | null): boolean {
  return releaseAt === null || new Date(releaseAt).getTime() <= Date.now()
}
