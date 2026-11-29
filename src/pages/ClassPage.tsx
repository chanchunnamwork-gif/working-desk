import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import {
  getClasses,
  getLink,
  login,
  viewClass,
  type StudentClass,
  type StudentMaterial,
  type StudentTopic,
} from '../student/api.ts'
import { deviceId, forget, getRemembered, remember } from '../student/remember.ts'
import MaterialItem from '../student/MaterialItem.tsx'
import PageHeader from '../components/PageHeader.tsx'
import { academicYear } from '../lib/greeting.ts'
import { BookMarked, ChevronLeft, CircleAlert, Eye, Info, LockKeyhole, LogIn } from 'lucide-react'

interface ClassData {
  class: StudentClass
  topics: StudentTopic[]
  materials: StudentMaterial[]
}

type Phase =
  | { kind: 'loading' }
  | { kind: 'password'; notice?: string }
  | { kind: 'ready'; data: ClassData; token: string }
  | { kind: 'error'; message: string }

const MAX_TIMER_MS = 24 * 60 * 60 * 1000

/** 老師預覽時，通行證放在網址的 #preview=… */
function readPreviewToken(): string | null {
  const match = /(?:^#|&)preview=([^&]+)/.exec(window.location.hash)
  return match ? decodeURIComponent(match[1]) : null
}

// 網址改變班別時，整個頁面重新開始
export default function ClassRoute() {
  const { classId = '' } = useParams()
  return <ClassPage key={classId} classId={classId} />
}

function ClassPage({ classId }: { classId: string }) {
  const navigate = useNavigate()
  const location = useLocation()
  // 從首頁或「切換班別」過來時，已帶着班別名稱，不用等載入
  const [passedName] = useState<string | null>(() => {
    const state = location.state as { name?: unknown } | null
    return typeof state?.name === 'string' ? state.name : null
  })
  const [previewToken] = useState(readPreviewToken)
  const [initialToken] = useState(() => previewToken ?? getRemembered(classId)?.token ?? null)
  const [phase, setPhase] = useState<Phase>(() =>
    initialToken ? { kind: 'loading' } : { kind: 'password' },
  )
  const [classes, setClasses] = useState<StudentClass[] | null>(null)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [linkError, setLinkError] = useState<string | null>(null)
  const lastLoaded = useRef(0)
  const isPreview = previewToken !== null

  const expired = useCallback(
    (message: string) => {
      if (!isPreview) forget(classId)
      setPhase({
        kind: 'password',
        notice: isPreview ? '預覽已過期，請回到教師區重新按「以學生身份預覽」。' : message,
      })
    },
    [classId, isPreview],
  )

  // 預覽通行證不留在網址列
  useEffect(() => {
    if (previewToken) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    }
  }, [previewToken])

  // 班別列表：用於顯示班別名稱和「切換班別」
  useEffect(() => {
    let cancelled = false
    getClasses().then((r) => {
      if (!cancelled && r.ok) setClasses(r.classes)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // 有記住的通行證：直接載入班別內容
  useEffect(() => {
    if (!initialToken) return
    let cancelled = false
    viewClass(initialToken).then((r) => {
      if (cancelled) return
      lastLoaded.current = Date.now()
      if (r.ok) setPhase({ kind: 'ready', data: r, token: initialToken })
      else if (r.error === 'expired') expired(r.message)
      else setPhase({ kind: 'error', message: r.message })
    })
    return () => {
      cancelled = true
    }
  }, [initialToken, expired])

  // 已打開頁面時：答案到了公開時間自動出現；回到這個分頁時更新內容
  useEffect(() => {
    if (phase.kind !== 'ready') return
    const { token, data } = phase
    let cancelled = false
    const refresh = () => {
      viewClass(token).then((r) => {
        if (cancelled) return
        lastLoaded.current = Date.now()
        if (r.ok) setPhase({ kind: 'ready', data: r, token })
        else if (r.error === 'expired') expired(r.message)
      })
    }
    const now = Date.now()
    const upcoming = data.materials
      .filter((m) => !m.released && m.release_at)
      .map((m) => new Date(m.release_at as string).getTime())
      .filter((t) => t > now)
    const timer =
      upcoming.length > 0
        ? window.setTimeout(refresh, Math.min(Math.min(...upcoming) - now + 1500, MAX_TIMER_MS))
        : undefined
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastLoaded.current > 30_000) refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      if (timer !== undefined) window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [phase, expired])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const value = password.trim()
    if (!value) {
      setFormError('請輸入密碼')
      return
    }
    setBusy(true)
    setFormError(null)
    const r = await login(classId, value, deviceId())
    if (!r.ok) {
      setBusy(false)
      if (r.error === 'wrong_password') {
        const left = r.remaining ?? 99
        setFormError(
          left === 0
            ? '密碼不正確。輸錯次數太多，請稍後再試。'
            : left <= 2
              ? `密碼不正確（再錯 ${left} 次就要等一會才可再試）`
              : '密碼不正確',
        )
      } else {
        setFormError(r.message)
      }
      return
    }
    remember(classId, { token: r.token, expiresAt: r.expires_at, name: r.class.name })
    const v = await viewClass(r.token)
    lastLoaded.current = Date.now()
    setBusy(false)
    if (v.ok) {
      setPassword('')
      setPhase({ kind: 'ready', data: v, token: r.token })
    } else {
      setFormError(v.message)
    }
  }

  async function open(material: StudentMaterial, download: boolean) {
    if (phase.kind !== 'ready') return
    setLinkError(null)
    // 查看：先開新分頁，避免 iPad／iPhone 擋住彈出視窗
    const win = download ? null : window.open('', '_blank')
    const r = await getLink(phase.token, material.id, download)
    if (!r.ok) {
      win?.close()
      if (r.error === 'expired') expired(r.message)
      else setLinkError(r.message)
      return
    }
    if (win) {
      win.opener = null
      win.location.href = r.url
    } else {
      window.location.href = r.url
    }
  }

  function signOutHere() {
    forget(classId)
    setPhase({ kind: 'password' })
  }

  const className =
    phase.kind === 'ready'
      ? phase.data.class.name
      : (classes?.find((c) => c.id === classId)?.name ??
        passedName ??
        getRemembered(classId)?.name ??
        null)
  const classMissing = classes !== null && !classes.some((c) => c.id === classId) && phase.kind === 'password'
  const otherClasses = (classes ?? []).filter((c) => c.id !== classId)

  return (
    <main className="page">
      <div className="class-header">
        <Link to="/" className="back">
          <ChevronLeft className="icon" aria-hidden="true" />
          所有班別
        </Link>
        {phase.kind === 'ready' && otherClasses.length > 0 && (
          <select
            className="switch-class"
            aria-label="切換班別"
            value=""
            onChange={(e) => {
              const target = otherClasses.find((c) => c.id === e.target.value)
              if (target) navigate(`/class/${target.id}`, { state: { name: target.name } })
            }}
          >
            <option value="">切換班別…</option>
            {otherClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <PageHeader eyebrow={`Academic Year ${academicYear()}`} title={className ?? '班別'} />

      {isPreview && phase.kind === 'ready' && (
        <div className="notice info">
          <Eye className="icon" aria-hidden="true" />
          <p>老師預覽：以下是學生看到的內容。</p>
        </div>
      )}

      {phase.kind === 'loading' && <p className="muted">載入中…</p>}

      {phase.kind === 'error' && (
        <div className="notice" role="alert">
          <CircleAlert className="icon" aria-hidden="true" />
          <div className="notice-body">
            <p>{phase.message}</p>
            <button type="button" className="button small" onClick={() => window.location.reload()}>
              再試一次
            </button>
          </div>
        </div>
      )}

      {phase.kind === 'password' &&
        (classMissing ? (
          <div className="notice" role="alert">
            <CircleAlert className="icon" aria-hidden="true" />
            <div className="notice-body">
              <p>找不到這個班別。</p>
              <Link to="/" className="button small">
                返回班別列表
              </Link>
            </div>
          </div>
        ) : (
          <form className="card password-card password-form" onSubmit={submit}>
            <span className="lock-icon" aria-hidden="true">
              <LockKeyhole className="icon" />
            </span>
            {phase.notice && (
              <div className="notice info small">
                <Info className="icon" aria-hidden="true" />
                <p>{phase.notice}</p>
              </div>
            )}
            <label className="field">
              <span>請輸入班別密碼</span>
              <div className="password-row">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={100}
                  autoFocus
                />
                <button
                  type="button"
                  className="button small secondary"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-pressed={showPassword}
                >
                  {showPassword ? '隱藏' : '顯示'}
                </button>
              </div>
            </label>
            {formError && (
              <p className="error" role="alert">
                {formError}
              </p>
            )}
            <button type="submit" className="button" disabled={busy}>
              <LogIn className="icon" aria-hidden="true" />
              {busy ? '請稍候…' : '進入'}
            </button>
            <p className="muted small">同一部機輸入正確密碼後，30 日內不用再輸入。</p>
          </form>
        ))}

      {phase.kind === 'ready' && (
        <>
          {linkError && (
            <div className="notice" role="alert">
              <CircleAlert className="icon" aria-hidden="true" />
              <p>{linkError}</p>
            </div>
          )}
          <ClassContent data={phase.data} busy={busy} onOpen={open} />
          {!isPreview && (
            <p className="sign-out-here">
              <button type="button" className="link-button small" onClick={signOutHere}>
                在這部機登出這個班別
              </button>
            </p>
          )}
        </>
      )}
    </main>
  )
}

function ClassContent({
  data,
  busy,
  onOpen,
}: {
  data: ClassData
  busy: boolean
  onOpen: (m: StudentMaterial, download: boolean) => void
}) {
  const sections = data.topics
    .map((topic) => ({ topic, items: data.materials.filter((m) => m.topic_id === topic.id) }))
    .filter((s) => s.items.length > 0)

  if (sections.length === 0) return <p className="placeholder">老師暫時未上載檔案。</p>

  return (
    <>
      {sections.map(({ topic, items }) => (
        <section key={topic.id} className="card topic-section" aria-labelledby={`topic-${topic.id}`}>
          <h2 id={`topic-${topic.id}`}>
            <BookMarked className="icon" aria-hidden="true" />
            {topic.name}
          </h2>
          <ul className="file-list">
            {items.map((m) => (
              <MaterialItem key={m.id} material={m} busy={busy} onOpen={onOpen} />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
