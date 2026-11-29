import { useCallback, useEffect, useState } from 'react'
import * as api from './api.ts'
import { errorMessage } from '../lib/errors.ts'
import type { ClassRow, MaterialRow, TopicRow } from '../types.ts'
import ClassesPanel from './ClassesPanel.tsx'
import FilesPanel from './FilesPanel.tsx'

type Tab = 'files' | 'classes'

type LoadResult =
  | { ok: true; classes: ClassRow[]; topics: TopicRow[]; materials: MaterialRow[] }
  | { ok: false; error: string }

async function loadAll(): Promise<LoadResult> {
  try {
    const [classes, topics, materials] = await Promise.all([
      api.listClasses(),
      api.listTopics(),
      api.listMaterials(),
    ])
    return { ok: true, classes, topics, materials }
  } catch (e) {
    return { ok: false, error: errorMessage(e) }
  }
}

interface Props {
  email: string
  onSignOut: () => void
}

export default function AdminDashboard({ email, onSignOut }: Props) {
  const [tab, setTab] = useState<Tab>('files')
  const [classes, setClasses] = useState<ClassRow[]>([])
  const [topics, setTopics] = useState<TopicRow[]>([])
  const [materials, setMaterials] = useState<MaterialRow[]>([])
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const apply = useCallback((result: LoadResult) => {
    if (result.ok) {
      setClasses(result.classes)
      setTopics(result.topics)
      setMaterials(result.materials)
      setLoadError(null)
    } else {
      setLoadError(result.error)
    }
    setLoaded(true)
  }, [])

  const reload = useCallback(async () => {
    apply(await loadAll())
  }, [apply])

  // 第一次打開時載入資料
  useEffect(() => {
    let cancelled = false
    loadAll().then((result) => {
      if (!cancelled) apply(result)
    })
    return () => {
      cancelled = true
    }
  }, [apply])

  return (
    <main className="page wide">
      <header className="admin-header">
        <h1>教師區</h1>
        <div className="admin-user">
          <span className="muted small">{email}</span>
          <button type="button" className="button small secondary" onClick={onSignOut}>
            登出
          </button>
        </div>
      </header>

      <nav className="tabs" aria-label="教師區分頁">
        <button
          type="button"
          className={tab === 'files' ? 'tab active' : 'tab'}
          aria-pressed={tab === 'files'}
          onClick={() => setTab('files')}
        >
          檔案
        </button>
        <button
          type="button"
          className={tab === 'classes' ? 'tab active' : 'tab'}
          aria-pressed={tab === 'classes'}
          onClick={() => setTab('classes')}
        >
          班別與課題
        </button>
      </nav>

      {loadError && (
        <p className="notice" role="alert">
          未能載入資料：{loadError}
        </p>
      )}

      {!loaded ? (
        <p className="muted">載入中…</p>
      ) : tab === 'files' ? (
        <FilesPanel
          classes={classes}
          topics={topics}
          materials={materials}
          reload={reload}
          onGoToClasses={() => setTab('classes')}
        />
      ) : (
        <ClassesPanel classes={classes} topics={topics} reload={reload} />
      )}
    </main>
  )
}
