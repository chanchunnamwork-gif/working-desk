import { useId, useState, type FormEvent } from 'react'
import { defaultReleaseInput, hkInputToISO, isoToHKInput } from '../lib/time.ts'
import { validatePlacements } from './validate.ts'
import {
  TYPE_LABEL,
  type ClassRow,
  type MaterialRow,
  type MaterialSettings,
  type MaterialType,
  type Placement,
  type TopicRow,
} from '../types.ts'

export function TypeSelect({
  value,
  onChange,
  label,
}: {
  value: MaterialType
  onChange: (value: MaterialType) => void
  label: string
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as MaterialType)} aria-label={label}>
      {(Object.keys(TYPE_LABEL) as MaterialType[]).map((t) => (
        <option key={t} value={t}>
          {TYPE_LABEL[t]}
        </option>
      ))}
    </select>
  )
}

interface PlacementProps {
  classes: ClassRow[]
  topics: TopicRow[]
  value: Placement[]
  onChange: (value: Placement[]) => void
  onGoToClasses: () => void
}

/** 選擇檔案放到哪些班別，每個班別各自選課題 */
export function PlacementPicker({ classes, topics, value, onChange, onGoToClasses }: PlacementProps) {
  if (classes.length === 0) {
    return (
      <div className="notice small">
        未有班別。請先新增班別和課題。{' '}
        <button type="button" className="link-button" onClick={onGoToClasses}>
          前往「班別與課題」
        </button>
      </div>
    )
  }

  return (
    <fieldset className="field">
      <legend>放到哪些班別和課題</legend>
      {classes.map((cls) => {
        const current = value.find((p) => p.class_id === cls.id)
        const classTopics = topics.filter((t) => t.class_id === cls.id)
        return (
          <div key={cls.id} className="placement-row">
            <label className="check">
              <input
                type="checkbox"
                checked={Boolean(current)}
                onChange={(e) =>
                  onChange(
                    e.target.checked
                      ? [...value, { class_id: cls.id, topic_id: classTopics[0]?.id ?? '' }]
                      : value.filter((p) => p.class_id !== cls.id),
                  )
                }
              />
              {cls.name}
              {!cls.is_visible && <span className="muted small">（已隱藏）</span>}
            </label>
            {current &&
              (classTopics.length > 0 ? (
                <select
                  value={current.topic_id}
                  aria-label={`「${cls.name}」的課題`}
                  onChange={(e) =>
                    onChange(
                      value.map((p) =>
                        p.class_id === cls.id ? { ...p, topic_id: e.target.value } : p,
                      ),
                    )
                  }
                >
                  {classTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="error small">
                  這個班別未有課題。{' '}
                  <button type="button" className="link-button" onClick={onGoToClasses}>
                    新增課題
                  </button>
                </span>
              ))}
          </div>
        )
      })}
    </fieldset>
  )
}

/** 公開時間：立即，或指定香港時間 */
export function ReleasePicker({
  value,
  onChange,
}: {
  value: string | null
  onChange: (value: string | null) => void
}) {
  const name = useId()
  return (
    <fieldset className="field">
      <legend>公開時間（香港時間）</legend>
      <label className="check">
        <input type="radio" name={name} checked={value === null} onChange={() => onChange(null)} />
        立即公開
      </label>
      <label className="check">
        <input
          type="radio"
          name={name}
          checked={value !== null}
          onChange={() => onChange(defaultReleaseInput())}
        />
        指定日期和時間
      </label>
      {value !== null && (
        <input
          type="datetime-local"
          value={value}
          aria-label="公開日期和時間"
          onChange={(e) => onChange(e.target.value || defaultReleaseInput())}
        />
      )}
    </fieldset>
  )
}

interface EditorProps {
  material: MaterialRow
  classes: ClassRow[]
  topics: TopicRow[]
  busy: boolean
  onSave: (settings: MaterialSettings) => void
  onCancel: () => void
  onGoToClasses: () => void
}

/** 修改一個檔案的設定 */
export function MaterialEditor({
  material,
  classes,
  topics,
  busy,
  onSave,
  onCancel,
  onGoToClasses,
}: EditorProps) {
  const [title, setTitle] = useState(material.title)
  const [type, setType] = useState<MaterialType>(material.type)
  const [placements, setPlacements] = useState<Placement[]>(material.material_placements)
  const [release, setRelease] = useState<string | null>(
    material.release_at ? isoToHKInput(material.release_at) : null,
  )
  const [isVisible, setIsVisible] = useState(material.is_visible)
  const [error, setError] = useState<string | null>(null)

  function submit(e: FormEvent) {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) {
      setError('請填寫標題')
      return
    }
    const placementError = validatePlacements(placements)
    if (placementError) {
      setError(placementError)
      return
    }
    setError(null)
    onSave({
      title: trimmed,
      type,
      releaseAt: release ? hkInputToISO(release) : null,
      isVisible,
      placements,
    })
  }

  return (
    <form onSubmit={submit} className="editor">
      <label className="field">
        <span>標題</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
      </label>
      <label className="field">
        <span>類型</span>
        <TypeSelect value={type} onChange={setType} label="類型" />
      </label>
      <PlacementPicker
        classes={classes}
        topics={topics}
        value={placements}
        onChange={setPlacements}
        onGoToClasses={onGoToClasses}
      />
      <ReleasePicker value={release} onChange={setRelease} />
      <label className="check">
        <input type="checkbox" checked={!isVisible} onChange={(e) => setIsVisible(!e.target.checked)} />
        隱藏這個檔案（學生看不到）
      </label>
      {error && <p className="error small">{error}</p>}
      <div className="actions">
        <button type="submit" className="button small" disabled={busy}>
          儲存
        </button>
        <button type="button" className="button small secondary" onClick={onCancel}>
          取消
        </button>
      </div>
    </form>
  )
}
