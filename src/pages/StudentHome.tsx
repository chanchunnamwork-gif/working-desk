import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BookOpen, ChevronRight, CircleAlert, LayoutGrid } from 'lucide-react'
import GreetingHero from '../components/GreetingHero.tsx'
import { SITE } from '../config/site.ts'
import { timeGreeting } from '../lib/greeting.ts'
import { getClasses, type StudentClass } from '../student/api.ts'
import { rememberedClassIds } from '../student/remember.ts'

type State =
  | { status: 'loading' }
  | { status: 'ok'; classes: StudentClass[] }
  | { status: 'error'; message: string }

// 學生首頁：問候卡 + 班別
export default function StudentHome() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [remembered] = useState(() => rememberedClassIds())

  useEffect(() => {
    let cancelled = false
    getClasses().then((r) => {
      if (cancelled) return
      setState(r.ok ? { status: 'ok', classes: r.classes } : { status: 'error', message: r.message })
    })
    return () => {
      cancelled = true
    }
  }, [attempt])

  function retry() {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  return (
    <main className="page">
      <GreetingHero title={`${timeGreeting()}！`} subtitle={`歡迎來到${SITE.name}，請選擇你的班別。`} />

      <h2 className="section-title">
        <LayoutGrid className="icon" aria-hidden="true" />
        班別
      </h2>

      {state.status === 'loading' ? (
        <p className="muted">載入中…</p>
      ) : state.status === 'error' ? (
        <div className="notice" role="alert">
          <CircleAlert className="icon" aria-hidden="true" />
          <div className="notice-body">
            <p>{state.message}</p>
            <button type="button" className="button small" onClick={retry}>
              再試一次
            </button>
          </div>
        </div>
      ) : state.classes.length === 0 ? (
        <p className="placeholder">暫時未有班別。</p>
      ) : (
        <ul className="class-list">
          {state.classes.map((c) => (
            <li key={c.id}>
              <Link className="class-link" to={`/class/${c.id}`} state={{ name: c.name }}>
                <span className="class-icon" aria-hidden="true">
                  <BookOpen className="icon" />
                </span>
                <span className="class-link-text">
                  <span className="class-name">{c.name}</span>
                  {remembered.has(c.id) && (
                    <span>
                      <span className="badge ok">已記住密碼</span>
                    </span>
                  )}
                </span>
                <ChevronRight className="icon chevron" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
