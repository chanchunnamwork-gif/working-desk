import { Clock, Download, Eye, FileCheck2, Paperclip, ScrollText } from 'lucide-react'
import { formatSize } from '../lib/files.ts'
import { formatDateHK, formatHK } from '../lib/time.ts'
import { TYPE_LABEL, type MaterialType } from '../types.ts'
import type { StudentMaterial } from './api.ts'
import { canView } from './viewable.ts'

interface Props {
  material: StudentMaterial
  busy: boolean
  onOpen: (material: StudentMaterial, download: boolean) => void
}

function TypeIcon({ type }: { type: MaterialType }) {
  const Icon = type === 'answer' ? FileCheck2 : type === 'note' ? ScrollText : Paperclip
  return (
    <span className={`file-icon type-${type}`} aria-hidden="true">
      <Icon className="icon" />
    </span>
  )
}

export default function MaterialItem({ material: m, busy, onOpen }: Props) {
  const badge = <span className={`badge type-${m.type}`}>{TYPE_LABEL[m.type]}</span>

  if (!m.released) {
    return (
      <li className="file locked" aria-disabled="true">
        <TypeIcon type={m.type} />
        <div className="file-main">
          <span className="file-title">{m.title}</span>
          {badge}
        </div>
        <p className="release-note">
          <Clock className="icon" aria-hidden="true" />
          {TYPE_LABEL[m.type]}將於 {m.release_at ? formatHK(m.release_at) : '稍後'} 公開
        </p>
      </li>
    )
  }

  const viewable = canView(m)
  const size = formatSize(m.size_bytes)
  return (
    <li className="file">
      <TypeIcon type={m.type} />
      <div className="file-main">
        <span className="file-title">{m.title}</span>
        {badge}
      </div>
      <p className="muted small">
        上載於 {formatDateHK(m.created_at)}
        {size && ` · ${size}`}
      </p>
      <div className="actions">
        {viewable && (
          <button type="button" className="button small" disabled={busy} onClick={() => onOpen(m, false)}>
            <Eye className="icon" aria-hidden="true" />
            查看
          </button>
        )}
        <button
          type="button"
          className={viewable ? 'button small secondary' : 'button small'}
          disabled={busy}
          onClick={() => onOpen(m, true)}
        >
          <Download className="icon" aria-hidden="true" />
          下載
        </button>
      </div>
    </li>
  )
}
