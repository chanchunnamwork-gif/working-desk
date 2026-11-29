import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getClasses, type StudentClass } from '../student/api.ts'
import { rememberedClassIds } from '../student/remember.ts'

type State =
  | { status: 'loading' }
  | { status: 'ok'; classes: StudentClass[] }
  | { status: 'error'; message: string }

// 學生首頁：列出班別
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
      <h1>教學平台</h1>
      <p className="muted">請選擇你的班別。</p>

      {state.status === 'loading' ? (
        <p className="muted">載入中…</p>
      ) : state.status === 'error' ? (
        <div className="notice" role="alert">
          <p>{state.message}</p>
          <button type="button" className="button small" onClick={retry}>
            再試一次
          </button>
        </div>
      ) : state.classes.length === 0 ? (
        <p className="placeholder">暫時未有班別。</p>
      ) : (
        <ul className="class-list">
          {state.classes.map((c) => (
            <li key={c.id}>
              <Link className="class-link" to={`/class/${c.id}`} state={{ name: c.name }}>
                <span className="class-name">{c.name}</span>
                {remembered.has(c.id) && <span className="badge ok">已記住密碼</span>}
                <span className="chevron" aria-hidden="true">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
