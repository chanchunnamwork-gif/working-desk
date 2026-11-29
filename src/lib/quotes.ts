import { dayNumberHK } from './greeting.ts'

// 每日一句（每天輪換）；想加句子，在這裏加一項
export const QUOTES: { text: string; source: string }[] = [
  { text: '以銅為鏡，可以正衣冠；以古為鏡，可以知興替。', source: '《舊唐書・魏徵傳》' },
  { text: '前事之不忘，後事之師。', source: '《戰國策・趙策一》' },
  { text: '究天人之際，通古今之變，成一家之言。', source: '司馬遷《報任安書》' },
  { text: '鑒前世之興衰，考當今之得失。', source: '司馬光《進資治通鑑表》' },
  { text: '溫故而知新，可以為師矣。', source: '《論語・為政》' },
  { text: '讀史使人明智。', source: '培根《論讀書》' },
  { text: '學而不思則罔，思而不學則殆。', source: '《論語・為政》' },
  { text: '不積跬步，無以至千里；不積小流，無以成江海。', source: '荀子《勸學》' },
  { text: '路漫漫其修遠兮，吾將上下而求索。', source: '屈原《離騷》' },
]

export function quoteOfTheDay(date = new Date()) {
  return QUOTES[dayNumberHK(date) % QUOTES.length]
}
