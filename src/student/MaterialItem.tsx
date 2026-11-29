import { formatSize } from '../lib/files.ts'
import { formatDateHK, formatHK } from '../lib/time.ts'
import { TYPE_LABEL } from '../types.ts'
import type { StudentMaterial } from './api.ts'
import { canView } from './viewable.ts'

interface Props {
  material: StudentMaterial
  busy: boolean
  onOpen: (material: StudentMaterial, download: boolean) => void
}

export default function MaterialItem({ material: m, busy, onOpen }: Props) {
  const badge = <span className={`badge type-${m.type}`}>{TYPE_LABEL[m.type]}</span>

  if (!m.released) {
    return (
      <li className="file locked" aria-disabled="true">
        <div className="file-main">
          {badge}
          <span className="file-title">{m.title}</span>
        </div>
        <p className="small">
          {TYPE_LABEL[m.type]}將於 {m.release_at ? formatHK(m.release_at) : '稍後'} 公開
        </p>
      </li>
    )
  }

  const viewable = canView(m)
  const size = formatSize(m.size_bytes)
  return (
    <li className="file">
      <div className="file-main">
        {badge}
        <span className="file-title">{m.title}</span>
      </div>
      <p className="muted small">
        上載於 {formatDateHK(m.created_at)}
        {size && ` · ${size}`}
      </p>
      <div className="actions">
        {viewable && (
          <button type="button" className="button small" disabled={busy} onClick={() => onOpen(m, false)}>
            查看
          </button>
        )}
        <button
          type="button"
          className={viewable ? 'button small secondary' : 'button small'}
          disabled={busy}
          onClick={() => onOpen(m, true)}
        >
          下載
        </button>
      </div>
    </li>
  )
}
