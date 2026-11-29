// =====================================================================
// 學生區的伺服器程式（Supabase Edge Function，名稱：student）
// 核對班別密碼、發出「記住密碼」通行證、列出檔案、發出有時限的下載連結
// 部署時整個檔案貼到 Supabase 的 Edge Functions 編輯器
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'

// ---------- 設定（可按需要調整） ----------
export const CONFIG = {
  rememberDays: 30, // 輸入正確密碼後，同一部機多少日內不用再輸入
  maxFailures: 5, // 同一部機連續輸錯多少次後暫停
  lockMinutes: 5, // 暫停多少分鐘
  networkMaxFailures: 30, // 同一網絡（例如學校 Wi-Fi）在暫停時間內輸錯多少次後，整個網絡暫停
  linkMinutes: 60, // 下載連結有效多少分鐘
  previewMinutes: 60, // 老師「以學生身份預覽」有效多少分鐘
  allowedOrigins: [
    'https://chanchunnamwork-gif.github.io',
    'http://localhost:5173',
    'http://localhost:4173',
  ],
}

// ---------- 與資料庫溝通所需的最少功能 ----------
type DbResult<T> = { data: T | null; error: { message: string } | null }

export interface Db {
  rpc(fn: string, args?: Record<string, unknown>): PromiseLike<DbResult<unknown>>
  storage: {
    from(bucket: string): {
      createSignedUrl(
        path: string,
        expiresIn: number,
        options?: { download?: string | boolean },
      ): Promise<DbResult<{ signedUrl: string }>>
    }
  }
  auth: {
    getUser(jwt: string): Promise<{ data: { user: { id: string } | null }; error: unknown }>
  }
}

export interface Deps {
  db: Db
  secret: string // 用來簽發通行證的密鑰（由 service role key 衍生）
  now?: () => number // 毫秒；測試時可替換
}

interface TokenPayload {
  cls: string // 班別 id
  ver: number // 班別密碼版本；老師改密碼後舊通行證失效
  iat: number
  exp: number
  prv?: boolean // 老師預覽
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DEVICE = /^[A-Za-z0-9-]{8,64}$/
const enc = new TextEncoder()

// ---------- 小工具 ----------
function b64url(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64urlDecode(text: string): Uint8Array {
  let s = text.replace(/-/g, '+').replace(/_/g, '/')
  while (s.length % 4) s += '='
  const bin = atob(s)
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

async function deriveKey(secret: string, label: string): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const derived = new Uint8Array(await crypto.subtle.sign('HMAC', base, enc.encode(label)))
  return crypto.subtle.importKey('raw', derived, { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ])
}

async function hmacHex(key: CryptoKey, text: string): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text))))
}

export async function signToken(key: CryptoKey, payload: TokenPayload): Promise<string> {
  const header = b64url(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })))
  const body = b64url(enc.encode(JSON.stringify(payload)))
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(`${header}.${body}`)))
  return `${header}.${body}.${b64url(sig)}`
}

export async function verifyToken(
  key: CryptoKey,
  token: unknown,
  nowSeconds: number,
): Promise<TokenPayload | null> {
  if (typeof token !== 'string' || token.length > 2000) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      b64urlDecode(parts[2]),
      enc.encode(`${parts[0]}.${parts[1]}`),
    )
    if (!ok) return null
    const header = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0])))
    if (header.alg !== 'HS256') return null
    const p = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])))
    if (typeof p.cls !== 'string' || !UUID.test(p.cls)) return null
    if (!Number.isInteger(p.ver) || !Number.isInteger(p.exp)) return null
    if (p.exp <= nowSeconds) return null
    return p as TokenPayload
  } catch {
    return null
  }
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? 'unknown'
}

function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
  if (origin && CONFIG.allowedOrigins.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
  }
  return headers
}

function reply(body: unknown, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

function fail(error: string, message: string, extra: Record<string, unknown> = {}) {
  return { ok: false, error, message, ...extra }
}

async function rpc<T>(db: Db, fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args)
  if (error) throw new Error(`${fn}: ${error.message}`)
  return data as T
}

const EXPIRED = fail('expired', '密碼已更改或已過期，請重新輸入密碼')

// ---------- 主程式 ----------
export function createHandler(deps: Deps) {
  const now = deps.now ?? (() => Date.now())
  const tokenKey = deriveKey(deps.secret, 'student-token-v1')
  const hashKey = deriveKey(deps.secret, 'source-hash-v1')

  async function issueToken(cls: string, ver: number, seconds: number, prv = false) {
    const iat = Math.floor(now() / 1000)
    const payload: TokenPayload = { cls, ver, iat, exp: iat + seconds }
    if (prv) payload.prv = true
    return { token: await signToken(await tokenKey, payload), expires_at: new Date(payload.exp * 1000).toISOString() }
  }

  async function readToken(token: unknown) {
    return verifyToken(await tokenKey, token, Math.floor(now() / 1000))
  }

  // 首頁：可進入的班別
  async function classes() {
    return { ok: true, classes: await rpc(deps.db, 'student_classes') }
  }

  // 輸入班別密碼
  async function login(req: Request, body: Record<string, unknown>) {
    const classId = body.classId
    const password = body.password
    if (typeof classId !== 'string' || !UUID.test(classId)) return fail('no_class', '找不到這個班別')
    if (typeof password !== 'string' || password.length > 200) return fail('wrong_password', '密碼不正確')
    const device = typeof body.deviceId === 'string' && DEVICE.test(body.deviceId) ? body.deviceId : null
    const ip = clientIp(req)
    const key = await hashKey
    // 「同一部機」以裝置識別碼計算（轉換 Wi-Fi／流動數據也不會重新計算）；沒有識別碼才用 IP
    const source = device ? `device|${device}` : `ip|${ip}`
    const result = await rpc<Record<string, unknown>>(deps.db, 'student_login', {
      p_class_id: classId,
      p_password: password,
      p_source_hash: await hmacHex(key, source),
      p_ip_hash: await hmacHex(key, ip),
      p_max_failures: CONFIG.maxFailures,
      p_lock_minutes: CONFIG.lockMinutes,
      p_ip_max_failures: CONFIG.networkMaxFailures,
    })
    switch (result.status) {
      case 'ok': {
        const issued = await issueToken(
          result.class_id as string,
          result.password_version as number,
          CONFIG.rememberDays * 86400,
        )
        return { ok: true, ...issued, class: { id: result.class_id, name: result.name } }
      }
      case 'wrong':
        return fail('wrong_password', '密碼不正確', { remaining: result.remaining })
      case 'locked': {
        const seconds = Number(result.retry_after_seconds) || CONFIG.lockMinutes * 60
        return fail('locked', `輸錯太多次，請 ${Math.ceil(seconds / 60)} 分鐘後再試`, {
          retry_after_seconds: seconds,
        })
      }
      default:
        return fail('no_class', '找不到這個班別')
    }
  }

  // 班別頁面：課題和檔案
  async function view(body: Record<string, unknown>) {
    const t = await readToken(body.token)
    if (!t) return EXPIRED
    const result = await rpc<Record<string, unknown>>(deps.db, 'student_class_view', {
      p_class_id: t.cls,
      p_password_version: t.ver,
    })
    if (result.status !== 'ok') return EXPIRED
    return {
      ok: true,
      preview: Boolean(t.prv),
      class: result.class,
      topics: result.topics,
      materials: result.materials,
    }
  }

  // 查看或下載：發出有時限的連結
  async function link(body: Record<string, unknown>) {
    const t = await readToken(body.token)
    if (!t) return EXPIRED
    const materialId = body.materialId
    if (typeof materialId !== 'string' || !UUID.test(materialId)) return fail('not_found', '找不到這個檔案')
    const result = await rpc<Record<string, unknown>>(deps.db, 'student_material_file', {
      p_class_id: t.cls,
      p_password_version: t.ver,
      p_material_id: materialId,
    })
    if (result.status === 'expired') return EXPIRED
    if (result.status === 'not_released') return fail('not_released', '這個檔案未到公開時間')
    if (result.status !== 'ok') return fail('not_found', '找不到這個檔案')
    const options = body.download === true ? { download: result.file_name as string } : undefined
    const { data, error } = await deps.db.storage
      .from('materials')
      .createSignedUrl(result.storage_path as string, CONFIG.linkMinutes * 60, options)
    if (error || !data) throw new Error(`createSignedUrl: ${error?.message}`)
    return { ok: true, url: data.signedUrl, expires_in: CONFIG.linkMinutes * 60 }
  }

  // 老師以學生身份預覽：確認是管理員，發出短時限通行證
  async function preview(req: Request, body: Record<string, unknown>) {
    const notAdmin = fail('not_admin', '只有老師可以預覽，請先登入教師區')
    const auth = req.headers.get('authorization') ?? ''
    const jwt = auth.startsWith('Bearer ') ? auth.slice(7) : ''
    if (!jwt || !jwt.startsWith('eyJ')) return notAdmin
    const { data, error } = await deps.db.auth.getUser(jwt)
    if (error || !data.user) return notAdmin
    if (!(await rpc<boolean>(deps.db, 'is_admin_user', { p_user_id: data.user.id }))) return notAdmin
    const classId = body.classId
    if (typeof classId !== 'string' || !UUID.test(classId)) return fail('no_class', '找不到這個班別')
    const ver = await rpc<number | null>(deps.db, 'class_password_version', { p_class_id: classId })
    if (ver === null || ver === undefined) {
      return fail('class_unavailable', '這個班別已隱藏或未設定密碼，學生看不到')
    }
    return { ok: true, ...(await issueToken(classId, ver, CONFIG.previewMinutes * 60, true)) }
  }

  return async function handle(req: Request): Promise<Response> {
    const cors = corsHeaders(req.headers.get('origin'))
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (req.method !== 'POST') return reply(fail('bad_request', '請求格式不正確'), 405, cors)

    let body: Record<string, unknown>
    try {
      const parsed = await req.json()
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
      body = parsed as Record<string, unknown>
    } catch {
      return reply(fail('bad_request', '請求格式不正確'), 400, cors)
    }

    try {
      switch (body.action) {
        case 'classes':
          return reply(await classes(), 200, cors)
        case 'login':
          return reply(await login(req, body), 200, cors)
        case 'view':
          return reply(await view(body), 200, cors)
        case 'link':
          return reply(await link(body), 200, cors)
        case 'preview':
          return reply(await preview(req, body), 200, cors)
        default:
          return reply(fail('bad_request', '請求格式不正確'), 400, cors)
      }
    } catch (e) {
      console.error(e)
      return reply(fail('server_error', '伺服器出錯，請稍後再試'), 500, cors)
    }
  }
}

// ---------- 在 Supabase 上啟動 ----------
function serviceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS')
  if (keys) {
    const parsed = JSON.parse(keys) as Record<string, string>
    const value = parsed.default ?? Object.values(parsed)[0]
    if (value) return value
  }
  throw new Error('找不到 service role key')
}

if (!(globalThis as { __STUDENT_FN_TEST__?: boolean }).__STUDENT_FN_TEST__) {
  const key = serviceKey()
  const db = createClient(Deno.env.get('SUPABASE_URL')!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  Deno.serve(createHandler({ db: db as unknown as Db, secret: key }))
}
