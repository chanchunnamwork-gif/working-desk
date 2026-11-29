import { dayNumberHK } from './greeting.ts'

// 每日一句（每天輪換）；想加句子，在這裏加一項
export const QUOTES: { text: string; source: string }[] = [
  { text: '學而不思則罔，思而不學則殆。', source: '《論語・為政》' },
  { text: '知之者不如好之者，好之者不如樂之者。', source: '《論語・雍也》' },
  { text: '三人行，必有我師焉。', source: '《論語・述而》' },
  { text: '不積跬步，無以至千里；不積小流，無以成江海。', source: '荀子《勸學》' },
  { text: '業精於勤，荒於嬉；行成於思，毀於隨。', source: '韓愈《進學解》' },
  { text: '路漫漫其修遠兮，吾將上下而求索。', source: '屈原《離騷》' },
  { text: '玉不琢，不成器；人不學，不知道。', source: '《禮記・學記》' },
  { text: '博學之，審問之，慎思之，明辨之，篤行之。', source: '《禮記・中庸》' },
]

export function quoteOfTheDay(date = new Date()) {
  return QUOTES[dayNumberHK(date) % QUOTES.length]
}
