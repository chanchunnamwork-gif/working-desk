import { useState } from 'react'
import { Link } from 'react-router'
import {
  BookMarked,
  Hourglass,
  ExternalLink,
  FileText,
  Link2,
  TriangleAlert,
  Upload,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import GreetingHero from '../components/GreetingHero.tsx'
import { timeGreeting } from '../lib/greeting.ts'
import { formatHK, isReleased } from '../lib/time.ts'
import type { ClassRow, MaterialRow, TopicRow } from '../types.ts'

interface Props {
  name: string | null
  classes: ClassRow[]
  topics: TopicRow[]
  materials: MaterialRow[]
}

function Stat({ icon: Icon, label, value, note }: { icon: LucideIcon; label: string; value: number; note?: string }) {
  return (
    <div className="stat">
      <span className="stat-label">
        <Icon className="icon" aria-hidden="true" />
        {label}
      </span>
      <span className="stat-value">{value}</span>
      {note && <span className="stat-note">{note}</span>}
    </div>
  )
}

/** 教師區總覽：問候、統計、即將公開、快捷操作 */
export default function Overview({ name, classes, topics, materials }: Props) {
  const [copied, setCopied] = useState(false)
  const studentUrl = `${window.location.origin}${import.meta.env.BASE_URL}`
  const classNames = new Map(classes.map((c) => [c.id, c.name]))

  const hiddenClasses = classes.filter((c) => !c.is_visible).length
  const noPassword = classes.filter((c) => c.is_visible && !c.has_password)
  const hiddenFiles = materials.filter((m) => !m.is_visible).length
  const upcoming = materials
    .filter((m) => m.is_visible && m.release_at && !isReleased(m.release_at))
    .sort((a, b) => (a.release_at as string).localeCompare(b.release_at as string))

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(studentUrl)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <>
      <GreetingHero
        title={`${timeGreeting()}，${name ?? '老師'}`}
        subtitle="感謝你為學生預備的每一份筆記和答案。"
      />

      {noPassword.length > 0 && (
        <div className="notice" role="status">
          <TriangleAlert className="icon" aria-hidden="true" />
          <p>
            以下班別未設定密碼，學生在首頁看不到：{noPassword.map((c) => c.name).join('、')}。{' '}
            <Link to="/admin/classes">前往設定</Link>
          </p>
        </div>
      )}

      <div className="stat-grid">
        <Stat icon={Users} label="班別" value={classes.length} note={hiddenClasses ? `${hiddenClasses} 個已隱藏` : '全部顯示中'} />
        <Stat icon={BookMarked} label="課題" value={topics.length} />
        <Stat icon={FileText} label="檔案" value={materials.length} note={hiddenFiles ? `${hiddenFiles} 個已隱藏` : undefined} />
        <Stat icon={Hourglass} label="即將公開" value={upcoming.length} />
      </div>

      <div className="overview-grid">
        <section className="card" aria-labelledby="upcoming-title">
          <h2 className="section-title" id="upcoming-title">
            <Hourglass className="icon" aria-hidden="true" />
            即將公開
          </h2>
          {upcoming.length === 0 ? (
            <p className="muted">沒有等待公開的檔案。</p>
          ) : (
            <ul className="upcoming-list">
              {upcoming.slice(0, 8).map((m) => (
                <li key={m.id}>
                  <strong>{m.title}</strong>
                  <span className="small muted">
                    {m.material_placements.map((p) => classNames.get(p.class_id) ?? '?').join('、') || '未放到任何班別'}
                  </span>
                  <span className="release-note">
                    <Hourglass className="icon" aria-hidden="true" />
                    {formatHK(m.release_at as string)} 公開
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="quick-title">
          <h2 className="section-title" id="quick-title">
            <Zap className="icon" aria-hidden="true" />
            快捷操作
          </h2>
          <div className="quick-actions">
            <Link className="button" to="/admin/files">
              <Upload className="icon" aria-hidden="true" />
              上載檔案
            </Link>
            <Link className="button secondary" to="/admin/classes">
              <Users className="icon" aria-hidden="true" />
              管理班別與課題
            </Link>
            <a className="button secondary" href={studentUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="icon" aria-hidden="true" />
              打開學生區
            </a>
            <button type="button" className="button secondary" onClick={copyLink}>
              <Link2 className="icon" aria-hidden="true" />
              {copied ? '已複製學生區連結' : '複製學生區連結（傳給學生）'}
            </button>
          </div>
        </section>
      </div>
    </>
  )
}
