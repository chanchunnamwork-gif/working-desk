import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase.ts'
import AdminShell from '../admin/AdminShell.tsx'
import Seal from '../components/Seal.tsx'
import { SITE } from '../config/site.ts'
import { CircleAlert, LogIn } from 'lucide-react'

type CheckResult = { userId: string; result: 'admin' | 'error' }

// 教師區：Google 登入，並由資料庫確認是否在白名單內
export default function AdminPage() {
  const [ready, setReady] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const [check, setCheck] = useState<CheckResult | null>(null)
  const [deniedEmail, setDeniedEmail] = useState<string | null>(null)

  // 讀取登入狀態，並在登入／登出時更新
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // 登入後，問資料庫這個帳戶是否管理員；不是就顯示「沒有權限」並自動登出
  useEffect(() => {
    if (!supabase || !session) return
    let cancelled = false
    const userId = session.user.id
    supabase.rpc('is_admin').then(async ({ data, error }) => {
      if (cancelled) return
      if (error) {
        setCheck({ userId, result: 'error' })
      } else if (data === true) {
        setDeniedEmail(null)
        setCheck({ userId, result: 'admin' })
      } else {
        setDeniedEmail(session.user.email ?? '這個帳戶')
        await supabase!.auth.signOut()
      }
    })
    return () => {
      cancelled = true
    }
  }, [session])

  async function signIn() {
    if (!supabase) return
    setDeniedEmail(null)
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}admin` },
    })
  }

  async function signOut() {
    await supabase?.auth.signOut()
  }

  if (!supabase) {
    return (
      <main className="login-page">
        <div className="card login-card">
          <Seal large />
          <h1>教師區</h1>
          <p className="tagline-inline">{SITE.name}</p>
          <p className="notice">網站未連接 Supabase：請在 GitHub 設定 VITE_SUPABASE_URL 和 VITE_SUPABASE_ANON_KEY。</p>
        </div>
      </main>
    )
  }

  const status = !ready
    ? 'loading'
    : !session
      ? 'signed-out'
      : check?.userId === session.user.id
        ? check.result
        : 'checking'

  if (status === 'admin' && session) {
    const meta = session.user.user_metadata as { full_name?: unknown; name?: unknown } | undefined
    const name = typeof meta?.full_name === 'string' ? meta.full_name : typeof meta?.name === 'string' ? meta.name : null
    return <AdminShell email={session.user.email ?? ''} name={name} onSignOut={signOut} />
  }

  return (
    <main className="login-page">
      <div className="card login-card">
        <Seal large />
        <h1>教師區</h1>
        <p className="tagline-inline">{SITE.name}</p>

        {status === 'loading' || status === 'checking' ? (
          <p className="muted">檢查登入狀態中…</p>
        ) : status === 'error' ? (
          <>
            <div className="notice" role="alert">
              <CircleAlert className="icon" aria-hidden="true" />
              <p>暫時未能確認權限，請稍後再試。</p>
            </div>
            <button type="button" className="button secondary" onClick={signOut}>登出</button>
          </>
        ) : (
          <>
            {deniedEmail && (
              <div className="notice" role="alert">
                <CircleAlert className="icon" aria-hidden="true" />
                <p>沒有權限：{deniedEmail} 不能進入教師區，已自動登出。</p>
              </div>
            )}
            <p className="muted">只限老師使用。</p>
            <button type="button" className="button" onClick={signIn}>
              <LogIn className="icon" aria-hidden="true" />
              用 Google 登入
            </button>
          </>
        )}
      </div>
    </main>
  )
}
