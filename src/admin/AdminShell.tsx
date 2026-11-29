import { useCallback, useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router'
import { ChevronRight, FolderOpen, LayoutDashboard, LogOut, Users, type LucideIcon } from 'lucide-react'
import * as api from './api.ts'
import { errorMessage } from '../lib/errors.ts'
import { academicYear } from '../lib/greeting.ts'
import { ADMIN_NAV, SITE, type AdminNavIcon } from '../config/site.ts'
import type { ClassRow, MaterialRow, TopicRow } from '../types.ts'
import BrandMark from '../components/BrandMark.tsx'
import FontSizeToggle from '../components/FontSizeToggle.tsx'
import SchoolBadge from '../components/SchoolBadge.tsx'
import Overview from './Overview.tsx'
import ClassesPanel from './ClassesPanel.tsx'
import FilesPanel from './FilesPanel.tsx'

// 工作選單的圖示；新增選單項目時在這裏加對應圖示
const NAV_ICONS: Record<AdminNavIcon, LucideIcon> = {
  overview: LayoutDashboard,
  files: FolderOpen,
  classes: Users,
}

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

function navPath(path: string) {
  return path ? `/admin/${path}` : '/admin'
}

function NavLinks() {
  return (
    <>
      {ADMIN_NAV.map((item) => {
        const Icon = NAV_ICONS[item.icon]
        return (
          <NavLink
            key={item.path}
            to={navPath(item.path)}
            end={!item.path}
            className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}
          >
            <Icon className="icon" aria-hidden="true" />
            {item.label}
          </NavLink>
        )
      })}
    </>
  )
}

interface Props {
  email: string
  name: string | null
  onSignOut: () => void
}

/** 教師區版面：左邊工作選單（手機為頂部選單）＋頂部列＋內容 */
export default function AdminShell({ email, name, onSignOut }: Props) {
  const location = useLocation()
  const navigate = useNavigate()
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

  const current =
    ADMIN_NAV.find((n) => n.path && location.pathname.startsWith(`/admin/${n.path}`)) ?? ADMIN_NAV[0]
  const goToClasses = () => navigate('/admin/classes')

  return (
    <div className="admin-shell">
      <aside className="sidebar" aria-label="工作選單">
        <BrandMark />
        <div className="sidebar-context">
          <span className="label">{academicYear()} 學年 · 教師區</span>
          <strong title={email}>{name ?? email}</strong>
        </div>
        <span className="sidebar-label">工作選單</span>
        <nav aria-label="工作選單">
          <NavLinks />
        </nav>
        <div className="sidebar-footer">
          <span>{SITE.schoolName || SITE.name}</span>
          <span>Ver {__APP_VERSION__}</span>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <span className="topbar-brand">
            <BrandMark />
          </span>
          <nav className="breadcrumb" aria-label="目前位置">
            <span>教師區</span>
            <ChevronRight className="icon" aria-hidden="true" />
            <strong>{current.label}</strong>
          </nav>
          <div className="topbar-tools">
            <FontSizeToggle />
            <SchoolBadge />
            <span className="topbar-user" title={email}>
              {name ?? email}
            </span>
            <button type="button" className="icon-button" onClick={onSignOut} aria-label="登出" title="登出">
              <LogOut className="icon" aria-hidden="true" />
            </button>
          </div>
        </header>

        <nav className="mobile-nav" aria-label="工作選單（手機）">
          <NavLinks />
        </nav>

        <main className="admin-content">
          {loadError && (
            <p className="notice" role="alert">
              未能載入資料：{loadError}
            </p>
          )}

          {!loaded ? (
            <p className="muted">載入中…</p>
          ) : (
            <Routes>
              <Route
                index
                element={<Overview name={name} classes={classes} topics={topics} materials={materials} />}
              />
              <Route
                path="files"
                element={
                  <FilesPanel
                    classes={classes}
                    topics={topics}
                    materials={materials}
                    reload={reload}
                    onGoToClasses={goToClasses}
                  />
                }
              />
              <Route path="classes" element={<ClassesPanel classes={classes} topics={topics} reload={reload} />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          )}
        </main>
      </div>
    </div>
  )
}
