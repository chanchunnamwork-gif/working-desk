// 問候語、完整日期、學年（全部以香港時間計算）
const HK = 'Asia/Hong_Kong'

const parts = new Intl.DateTimeFormat('zh-HK', {
  timeZone: HK,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  weekday: 'long',
  hour: 'numeric',
  hourCycle: 'h23',
})

function partsOf(date: Date): Record<string, string> {
  return Object.fromEntries(parts.formatToParts(date).map((p) => [p.type, p.value]))
}

/** 早上好／下午好／晚上好 */
export function timeGreeting(date = new Date()): string {
  const hour = Number(partsOf(date).hour)
  if (hour >= 5 && hour < 12) return '早上好'
  if (hour >= 12 && hour < 18) return '下午好'
  return '晚上好'
}

/** 例如「2026年11月29日 星期日」 */
export function fullDateHK(date = new Date()): string {
  const p = partsOf(date)
  return `${p.year}年${p.month}月${p.day}日 ${p.weekday}`
}

const lunarParts = new Intl.DateTimeFormat('zh-HK-u-ca-chinese', {
  timeZone: HK,
  year: 'numeric',
  month: 'long',
  day: 'numeric',
})

const LUNAR_DAY = ['初', '十', '廿', '三']
const DIGIT = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']

function lunarDayName(day: number): string {
  if (day === 10) return '初十'
  if (day === 20) return '二十'
  if (day === 30) return '三十'
  return `${LUNAR_DAY[Math.floor(day / 10)]}${DIGIT[day % 10]}`
}

/** 農曆干支日期，例如「丙午年十月廿一」；瀏覽器不支援時回傳空字串 */
export function lunarDateHK(date = new Date()): string {
  try {
    const p = Object.fromEntries(lunarParts.formatToParts(date).map((x) => [x.type, x.value]))
    const day = Number(p.day)
    if (!p.yearName || !p.month || !day) return ''
    // 不同瀏覽器的干支可能已帶「年」字，先去掉再加，避免「丙午年年」
    const year = p.yearName.replace(/年$/, '')
    const month = p.month.endsWith('月') ? p.month : `${p.month}月`
    return `${year}年${month}${lunarDayName(day)}`
  } catch {
    return ''
  }
}

/** 香港學年（9 月開始），例如「2026-27」 */
export function academicYear(date = new Date()): string {
  const p = partsOf(date)
  const year = Number(p.year)
  const start = Number(p.month) >= 9 ? year : year - 1
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`
}

/** 香港日期的日數（用於每日一句） */
export function dayNumberHK(date = new Date()): number {
  const p = partsOf(date)
  return Math.floor(Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day)) / 86_400_000)
}
