import { useMemo, useState } from 'react'
import * as api from './api.ts'
import { useAction } from './useAction.ts'
import { MaterialEditor, PlacementPicker, ReleasePicker, TypeSelect } from './MaterialFields.tsx'
import { validatePlacements } from './validate.ts'
import PageHeader from '../components/PageHeader.tsx'
import {
  CloudUpload,
  Eye,
  EyeOff,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderOpen,
  Paperclip,
  Pencil,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react'
import { errorMessage } from '../lib/errors.ts'
import { MAX_FILE_BYTES, formatSize, titleFromFileName } from '../lib/files.ts'
import { formatDateHK, formatHK, hkInputToISO, isReleased } from '../lib/time.ts'
import {
  TYPE_LABEL,
  type ClassRow,
  type MaterialRow,
  type MaterialType,
  type Placement,
  type TopicRow,
} from '../types.ts'

interface Props {
  classes: ClassRow[]
  topics: TopicRow[]
  materials: MaterialRow[]
  reload: () => Promise<void>
  onGoToClasses: () => void
}

interface Pending {
  key: string
  file: File
  title: string
  type: MaterialType
  status: 'waiting' | 'uploading' | 'done' | 'error'
  error?: string
}

const STATUS_LABEL: Record<Pending['status'], string> = {
  waiting: '等待上載',
  uploading: '上載中…',
  done: '✓ 已上載',
  error: '上載失敗',
}

function TypeIcon({ type }: { type: MaterialType }) {
  const Icon = type === 'answer' ? FileCheck2 : type === 'note' ? FileText : Paperclip
  return (
    <span className={`file-icon type-${type}`} aria-hidden="true">
      <Icon className="icon" />
    </span>
  )
}

function guessType(fileName: string): MaterialType {
  return /答案|解答|answer|\bans\b/i.test(fileName) ? 'answer' : 'note'
}

export default function FilesPanel({ classes, topics, materials, reload, onGoToClasses }: Props) {
  const { busy, error, setError, run } = useAction(reload)

  // 上載
  const [pending, setPending] = useState<Pending[]>([])
  const [placements, setPlacements] = useState<Placement[]>([])
  const [release, setRelease] = useState<string | null>(null)
  const [uploadVisible, setUploadVisible] = useState(true)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  // 篩選和編輯
  const [classFilter, setClassFilter] = useState('')
  const [topicFilter, setTopicFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState<MaterialType | ''>('')
  const [editingId, setEditingId] = useState<string | null>(null)

  const classNames = useMemo(() => new Map(classes.map((c) => [c.id, c.name])), [classes])
  const topicNames = useMemo(() => new Map(topics.map((t) => [t.id, t.name])), [topics])

  function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return
    const tooBig: string[] = []
    const added: Pending[] = []
    for (const file of Array.from(list)) {
      if (file.size > MAX_FILE_BYTES) {
        tooBig.push(file.name)
        continue
      }
      added.push({
        key: crypto.randomUUID(),
        file,
        title: titleFromFileName(file.name),
        type: guessType(file.name),
        status: 'waiting',
      })
    }
    setPending((prev) => [...prev.filter((p) => p.status !== 'done'), ...added])
    setUploadError(tooBig.length ? `以下檔案超過 50 MB，未能加入：${tooBig.join('、')}` : null)
  }

  function updatePending(key: string, changes: Partial<Pending>) {
    setPending((prev) => prev.map((p) => (p.key === key ? { ...p, ...changes } : p)))
  }

  async function uploadAll() {
    const todo = pending.filter((p) => p.status !== 'done')
    if (todo.length === 0) return
    const placementError = validatePlacements(placements)
    if (placementError) {
      setUploadError(placementError)
      return
    }
    if (todo.some((p) => !p.title.trim())) {
      setUploadError('每個檔案都要有標題')
      return
    }
    setUploadError(null)
    setUploading(true)
    const releaseAt = release ? hkInputToISO(release) : null
    for (const item of todo) {
      updatePending(item.key, { status: 'uploading', error: undefined })
      try {
        await api.uploadMaterial(item.file, {
          title: item.title.trim(),
          type: item.type,
          releaseAt,
          isVisible: uploadVisible,
          placements,
        })
        updatePending(item.key, { status: 'done' })
      } catch (e) {
        updatePending(item.key, { status: 'error', error: errorMessage(e) })
      }
    }
    setUploading(false)
    await reload().catch(() => undefined)
  }

  async function view(material: MaterialRow) {
    // 先開新分頁，避免 iPad／iPhone 擋住彈出視窗
    const win = window.open('', '_blank')
    try {
      const url = await api.viewUrl(material)
      if (win) {
        win.opener = null
        win.location.href = url
      } else {
        window.location.assign(url)
      }
    } catch (e) {
      win?.close()
      setError(errorMessage(e))
    }
  }

  function replaceFile(material: MaterialRow, file: File | undefined) {
    if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      setError(`「${file.name}」超過 50 MB，未能上載`)
      return
    }
    const ok = window.confirm(`用「${file.name}」取代「${material.title}」的檔案？\n\n其他設定（班別、課題、公開時間）保持不變。`)
    if (ok) void run(() => api.replaceMaterialFile(material, file))
  }

  function remove(material: MaterialRow) {
    const ok = window.confirm(`刪除「${material.title}」？\n\n檔案會從所有班別移除，刪除後不能復原。`)
    if (ok) void run(() => api.deleteMaterial(material))
  }

  const filterTopics = topics.filter((t) => t.class_id === classFilter)
  const shown = materials.filter(
    (m) =>
      (!typeFilter || m.type === typeFilter) &&
      (!classFilter ||
        m.material_placements.some(
          (p) => p.class_id === classFilter && (!topicFilter || p.topic_id === topicFilter),
        )),
  )
  const waitingCount = pending.filter((p) => p.status !== 'done').length
  const doneCount = pending.length - waitingCount

  return (
    <section aria-label="檔案">
      <PageHeader eyebrow="Materials" title="檔案" subtitle="上載、修改和整理筆記及答案。" />
      <div className="card">
        <h2 className="section-title">
          <Upload className="icon" aria-hidden="true" />
          上載檔案
        </h2>
        <div
          className={dragOver ? 'dropzone over' : 'dropzone'}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            addFiles(e.dataTransfer.files)
          }}
        >
          <span className="drop-icon" aria-hidden="true">
            <CloudUpload className="icon" />
          </span>
          <label className="button">
            <FilePlus2 className="icon" aria-hidden="true" />
            選擇檔案
            <input
              type="file"
              multiple
              className="visually-hidden"
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
          <p className="muted small">
            可一次選多個檔案，每個最大 50 MB。iPad 和手機可從「檔案」app 或相簿選取；電腦可把檔案拖放到這裏。
          </p>
        </div>

        {pending.length > 0 && (
          <>
            <ul className="pending-list">
              {pending.map((p) => (
                <li key={p.key} className={`pending ${p.status}`}>
                  <div className="pending-file muted small">
                    {p.file.name} · {formatSize(p.file.size)} ·{' '}
                    <span className={p.status === 'error' ? 'error' : ''}>{STATUS_LABEL[p.status]}</span>
                    {p.error && <span className="error">：{p.error}</span>}
                  </div>
                  {p.status !== 'done' && (
                    <div className="pending-fields">
                      <input
                        value={p.title}
                        onChange={(e) => updatePending(p.key, { title: e.target.value })}
                        aria-label={`「${p.file.name}」的標題`}
                        disabled={uploading}
                        maxLength={200}
                      />
                      <TypeSelect
                        value={p.type}
                        onChange={(type) => updatePending(p.key, { type })}
                        label={`「${p.file.name}」的類型`}
                      />
                      <button
                        type="button"
                        className="button tiny secondary"
                        disabled={uploading}
                        onClick={() => setPending((prev) => prev.filter((x) => x.key !== p.key))}
                        aria-label={`移除「${p.file.name}」`}
                      >
                        移除
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>

            {waitingCount > 0 && (
              <>
                <PlacementPicker
                  classes={classes}
                  topics={topics}
                  value={placements}
                  onChange={setPlacements}
                  onGoToClasses={onGoToClasses}
                />
                <ReleasePicker value={release} onChange={setRelease} />
                <label className="check">
                  <input
                    type="checkbox"
                    checked={!uploadVisible}
                    onChange={(e) => setUploadVisible(!e.target.checked)}
                  />
                  先隱藏（學生暫時看不到）
                </label>
              </>
            )}

            {uploadError && (
              <p className="error small" role="alert">
                {uploadError}
              </p>
            )}

            <div className="actions">
              {waitingCount > 0 && (
                <button type="button" className="button" disabled={uploading} onClick={uploadAll}>
                  <Upload className="icon" aria-hidden="true" />
                  {uploading ? '上載中…' : `上載 ${waitingCount} 個檔案`}
                </button>
              )}
              {doneCount > 0 && !uploading && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setPending((prev) => prev.filter((p) => p.status !== 'done'))}
                >
                  完成，清除已上載的項目
                </button>
              )}
            </div>
          </>
        )}
        {uploadError && pending.length === 0 && (
          <p className="error small" role="alert">
            {uploadError}
          </p>
        )}
      </div>

      <div className="card">
        <div className="card-head">
          <h2 className="section-title" style={{ margin: 0 }}>
            <FolderOpen className="icon" aria-hidden="true" />
            所有檔案
          </h2>
          <span className="badge info">{materials.length} 個</span>
        </div>
        <div className="filters">
          <select
            value={classFilter}
            aria-label="按班別篩選"
            onChange={(e) => {
              setClassFilter(e.target.value)
              setTopicFilter('')
            }}
          >
            <option value="">全部班別</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {classFilter && (
            <select value={topicFilter} aria-label="按課題篩選" onChange={(e) => setTopicFilter(e.target.value)}>
              <option value="">全部課題</option>
              {filterTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
          <select
            value={typeFilter}
            aria-label="按類型篩選"
            onChange={(e) => setTypeFilter(e.target.value as MaterialType | '')}
          >
            <option value="">全部類型</option>
            {(Object.keys(TYPE_LABEL) as MaterialType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}

        {shown.length === 0 ? (
          <p className="muted">{materials.length === 0 ? '未有檔案。' : '沒有符合篩選條件的檔案。'}</p>
        ) : (
          <ul className="material-list">
            {shown.map((m) => (
              <li key={m.id} className="material">
                {editingId === m.id ? (
                  <MaterialEditor
                    material={m}
                    classes={classes}
                    topics={topics}
                    busy={busy}
                    onCancel={() => setEditingId(null)}
                    onGoToClasses={onGoToClasses}
                    onSave={(settings) => {
                      void run(() => api.updateMaterial(m.id, settings)).then((ok) => {
                        if (ok) setEditingId(null)
                      })
                    }}
                  />
                ) : (
                  <>
                    <div className="material-head">
                    <TypeIcon type={m.type} />
                    <div className="card-head">
                      <h3>{m.title}</h3>
                      <div className="badges">
                        <span className={`badge type-${m.type}`}>{TYPE_LABEL[m.type]}</span>
                        {!m.is_visible && <span className="badge warn">已隱藏</span>}
                        {m.release_at && !isReleased(m.release_at) && (
                          <span className="badge info">將於 {formatHK(m.release_at)} 公開</span>
                        )}
                      </div>
                    </div>
                    </div>
                    <p className="small">
                      {m.material_placements.length > 0
                        ? m.material_placements
                            .map((p) => `${classNames.get(p.class_id) ?? '?'} › ${topicNames.get(p.topic_id) ?? '?'}`)
                            .join('；')
                        : '未放到任何班別'}
                    </p>
                    <p className="muted small">
                      {m.file_name} · {formatSize(m.size_bytes)} · 上載於 {formatDateHK(m.created_at)}
                    </p>
                    <div className="actions">
                      <button type="button" className="button small secondary" onClick={() => view(m)}>
                        <Eye className="icon" aria-hidden="true" />
                        查看
                      </button>
                      <button
                        type="button"
                        className="button small secondary"
                        disabled={busy}
                        onClick={() => setEditingId(m.id)}
                      >
                        <Pencil className="icon" aria-hidden="true" />
                        編輯
                      </button>
                      <label className={busy ? 'button small secondary disabled' : 'button small secondary'}>
                        <RefreshCw className="icon" aria-hidden="true" />
                        替換檔案
                        <input
                          type="file"
                          className="visually-hidden"
                          disabled={busy}
                          onChange={(e) => {
                            replaceFile(m, e.target.files?.[0])
                            e.target.value = ''
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="button small secondary"
                        disabled={busy}
                        onClick={() => void run(() => api.setMaterialVisible(m.id, !m.is_visible))}
                      >
                        {m.is_visible ? <EyeOff className="icon" aria-hidden="true" /> : <Eye className="icon" aria-hidden="true" />}
                        {m.is_visible ? '隱藏' : '取消隱藏'}
                      </button>
                      <button type="button" className="button small danger" disabled={busy} onClick={() => remove(m)}>
                        <Trash2 className="icon" aria-hidden="true" />
                        刪除
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
