// 在這部機記住班別通行證（30 日），以及這部機的識別碼
// 瀏覽器不允許儲存時（例如私密瀏覽），一切照常運作，只是不會記住
const TOKENS_KEY = 'wd.tokens.v1'
const DEVICE_KEY = 'wd.device.v1'

export interface Remembered {
  token: string
  expiresAt: string
  name: string
}

let fallbackDevice: string | null = null

function readAll(): Record<string, Remembered> {
  try {
    const raw = localStorage.getItem(TOKENS_KEY)
    const parsed = raw ? (JSON.parse(raw) as Record<string, Remembered>) : {}
    const now = Date.now()
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([, r]) => r && typeof r.token === 'string' && new Date(r.expiresAt).getTime() > now,
      ),
    )
  } catch {
    return {}
  }
}

function writeAll(all: Record<string, Remembered>) {
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(all))
  } catch {
    // 不能儲存就算了
  }
}

export function getRemembered(classId: string): Remembered | null {
  return readAll()[classId] ?? null
}

export function rememberedClassIds(): Set<string> {
  return new Set(Object.keys(readAll()))
}

export function remember(classId: string, value: Remembered) {
  writeAll({ ...readAll(), [classId]: value })
}

export function forget(classId: string) {
  const all = readAll()
  delete all[classId]
  writeAll(all)
}

export function deviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY)
    if (!id || !/^[A-Za-z0-9-]{8,64}$/.test(id)) {
      id = crypto.randomUUID()
      localStorage.setItem(DEVICE_KEY, id)
    }
    return id
  } catch {
    fallbackDevice ??= crypto.randomUUID()
    return fallbackDevice
  }
}
