import { useState, type FormEvent } from 'react'
import * as api from './api.ts'
import { useAction } from './useAction.ts'
import { getPreviewToken } from '../student/api.ts'
import PageHeader from '../components/PageHeader.tsx'
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  MonitorSmartphone,
  Pencil,
  Plus,
  Save,
  Shuffle,
  Trash2,
} from 'lucide-react'
import type { ClassRow, TopicRow } from '../types.ts'

interface Props {
  classes: ClassRow[]
  topics: TopicRow[]
  reload: () => Promise<void>
}

type Run = (action: () => Promise<void>) => Promise<boolean>

const PASSWORD_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789'

function randomPassword(length = 8): string {
  const values = new Uint32Array(length)
  crypto.getRandomValues(values)
  return Array.from(values, (n) => PASSWORD_CHARS[n % PASSWORD_CHARS.length]).join('')
}

function moved(ids: string[], index: number, delta: number): string[] | null {
  const target = index + delta
  if (target < 0 || target >= ids.length) return null
  const next = [...ids]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

export default function ClassesPanel({ classes, topics, reload }: Props) {
  const { busy, error, run } = useAction(reload)
  const [newName, setNewName] = useState('')

  function addClass(e: FormEvent) {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    void run(async () => {
      await api.createClass(name, classes.length)
      setNewName('')
    })
  }

  function moveClass(index: number, delta: number) {
    const ids = moved(classes.map((c) => c.id), index, delta)
    if (ids) void run(() => api.reorder('classes', ids))
  }

  return (
    <section aria-label="班別與課題">
      <PageHeader
        eyebrow="Classes & Topics"
        title="班別與課題"
        subtitle="學生首頁只會列出已設定密碼而且未隱藏的班別。"
      />
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}

      {classes.length === 0 && <p className="placeholder">未有班別，請在下面新增第一個班別。</p>}

      {classes.map((cls, index) => (
        <ClassCard
          key={cls.id}
          cls={cls}
          topics={topics.filter((t) => t.class_id === cls.id)}
          isFirst={index === 0}
          isLast={index === classes.length - 1}
          busy={busy}
          run={run}
          onMove={(delta) => moveClass(index, delta)}
        />
      ))}

      <form className="card" onSubmit={addClass}>
        <label className="field">
          <span>新增班別</span>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="例如：中一歷史"
            maxLength={50}
          />
        </label>
        <button type="submit" className="button" disabled={busy || !newName.trim()}>
          <Plus className="icon" aria-hidden="true" />
          新增班別
        </button>
      </form>
    </section>
  )
}

interface CardProps {
  cls: ClassRow
  topics: TopicRow[]
  isFirst: boolean
  isLast: boolean
  busy: boolean
  run: Run
  onMove: (delta: number) => void
}

function ClassCard({ cls, topics, isFirst, isLast, busy, run, onMove }: CardProps) {
  const [pwOpen, setPwOpen] = useState(false)
  const [pw, setPw] = useState('')
  const [pwError, setPwError] = useState<string | null>(null)
  const [shownPw, setShownPw] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [newTopic, setNewTopic] = useState('')
  const [previewError, setPreviewError] = useState<string | null>(null)

  // 以學生身份預覽：在新分頁打開學生看到的班別頁面
  async function preview() {
    setPreviewError(null)
    const win = window.open('', '_blank')
    const r = await getPreviewToken(cls.id)
    if (!r.ok) {
      win?.close()
      setPreviewError(r.message)
      return
    }
    const url = `${window.location.origin}${import.meta.env.BASE_URL}class/${cls.id}#preview=${encodeURIComponent(r.token)}`
    if (win) win.location.href = url
    else window.location.assign(url)
  }

  function rename() {
    const name = window.prompt('新的班別名稱', cls.name)?.trim()
    if (name && name !== cls.name) void run(() => api.updateClass(cls.id, { name }))
  }

  function toggleVisible() {
    void run(() => api.updateClass(cls.id, { is_visible: !cls.is_visible }))
  }

  function remove() {
    const ok = window.confirm(
      `刪除班別「${cls.name}」？\n\n這個班別的課題會一併刪除。檔案本身會保留，但不再放在這個班別。`,
    )
    if (ok) void run(() => api.deleteClass(cls.id))
  }

  function savePassword(e: FormEvent) {
    e.preventDefault()
    const value = pw.trim()
    if (value.length < 6) {
      setPwError('密碼最少要 6 個字')
      return
    }
    setPwError(null)
    void run(async () => {
      await api.setClassPassword(cls.id, value)
      setShownPw(value)
      setCopied(false)
      setPw('')
      setPwOpen(false)
    })
  }

  async function copyPassword() {
    if (!shownPw) return
    try {
      await navigator.clipboard.writeText(shownPw)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  function addTopic(e: FormEvent) {
    e.preventDefault()
    const name = newTopic.trim()
    if (!name) return
    void run(async () => {
      await api.createTopic(cls.id, name, topics.length)
      setNewTopic('')
    })
  }

  function renameTopic(topic: TopicRow) {
    const name = window.prompt('新的課題名稱', topic.name)?.trim()
    if (name && name !== topic.name) void run(() => api.renameTopic(topic.id, name))
  }

  function removeTopic(topic: TopicRow) {
    const ok = window.confirm(
      `刪除課題「${topic.name}」？\n\n放在這個課題的檔案會從「${cls.name}」移除，檔案本身會保留。`,
    )
    if (ok) void run(() => api.deleteTopic(topic.id))
  }

  function moveTopic(index: number, delta: number) {
    const ids = moved(topics.map((t) => t.id), index, delta)
    if (ids) void run(() => api.reorder('topics', ids))
  }

  return (
    <article className="card class-card">
      <div className="card-head">
        <h2>
          <span className="class-icon" aria-hidden="true">
            <BookOpen className="icon" />
          </span>
          {cls.name}
        </h2>
        <div className="badges">
          {!cls.is_visible && <span className="badge warn">已隱藏</span>}
          <span className={cls.has_password ? 'badge ok' : 'badge warn'}>
            {cls.has_password ? '已設定密碼' : '未設定密碼'}
          </span>
        </div>
      </div>

      <div className="actions">
        <button type="button" className="button small secondary" disabled={busy} onClick={rename}>
          <Pencil className="icon" aria-hidden="true" />
          改名
        </button>
        <button
          type="button"
          className="button small secondary"
          disabled={busy}
          onClick={() => {
            setPwOpen(!pwOpen)
            setPwError(null)
          }}
        >
          <KeyRound className="icon" aria-hidden="true" />
          {cls.has_password ? '重設密碼' : '設定密碼'}
        </button>
        <button type="button" className="button small secondary" disabled={busy} onClick={toggleVisible}>
          {cls.is_visible ? <EyeOff className="icon" aria-hidden="true" /> : <Eye className="icon" aria-hidden="true" />}
          {cls.is_visible ? '隱藏班別' : '顯示班別'}
        </button>
        <button
          type="button"
          className="button small secondary"
          disabled={busy || isFirst}
          onClick={() => onMove(-1)}
          aria-label={`把「${cls.name}」上移`}
        >
          <ArrowUp className="icon" aria-hidden="true" />
          上移
        </button>
        <button
          type="button"
          className="button small secondary"
          disabled={busy || isLast}
          onClick={() => onMove(1)}
          aria-label={`把「${cls.name}」下移`}
        >
          <ArrowDown className="icon" aria-hidden="true" />
          下移
        </button>
        <button type="button" className="button small secondary" onClick={preview}>
          <MonitorSmartphone className="icon" aria-hidden="true" />
          以學生身份預覽
        </button>
        <button type="button" className="button small danger" disabled={busy} onClick={remove}>
          <Trash2 className="icon" aria-hidden="true" />
          刪除
        </button>
      </div>

      {previewError && (
        <p className="error small" role="alert">
          {previewError}
        </p>
      )}

      {pwOpen && (
        <form className="subcard" onSubmit={savePassword}>
          <label className="field">
            <span>{cls.has_password ? '新密碼' : '班別密碼'}（最少 6 個字）</span>
            <input
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={64}
            />
          </label>
          {cls.has_password && (
            <p className="muted small">重設後，所有已記住舊密碼的學生裝置都要重新輸入。</p>
          )}
          {pwError && <p className="error small">{pwError}</p>}
          <div className="actions">
            <button type="button" className="button small secondary" onClick={() => setPw(randomPassword())}>
              <Shuffle className="icon" aria-hidden="true" />
              隨機產生
            </button>
            <button type="submit" className="button small" disabled={busy}>
              <Save className="icon" aria-hidden="true" />
              儲存密碼
            </button>
            <button type="button" className="button small secondary" onClick={() => setPwOpen(false)}>
              取消
            </button>
          </div>
        </form>
      )}

      {shownPw && (
        <div className="subcard success" role="status">
          <p>
            「{cls.name}」的新密碼：<strong className="password">{shownPw}</strong>
          </p>
          <p className="small">密碼只會顯示這一次，請記下或告訴學生。忘記了可以直接重設。</p>
          <div className="actions">
            <button type="button" className="button small secondary" onClick={copyPassword}>
              <Copy className="icon" aria-hidden="true" />
              {copied ? '已複製' : '複製密碼'}
            </button>
            <button type="button" className="button small secondary" onClick={() => setShownPw(null)}>
              我已記下
            </button>
          </div>
        </div>
      )}

      <div className="topics">
        <h3>課題</h3>
        {topics.length === 0 ? (
          <p className="muted small">未有課題。</p>
        ) : (
          <ol className="topic-list">
            {topics.map((topic, index) => (
              <li key={topic.id}>
                <span className="topic-name">{topic.name}</span>
                <span className="actions">
                  <button type="button" className="button tiny secondary" disabled={busy} onClick={() => renameTopic(topic)}>
                    <Pencil className="icon" aria-hidden="true" />
                    改名
                  </button>
                  <button
                    type="button"
                    className="button tiny secondary"
                    disabled={busy || index === 0}
                    onClick={() => moveTopic(index, -1)}
                    aria-label={`把課題「${topic.name}」上移`}
                  >
                    <ArrowUp className="icon" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="button tiny secondary"
                    disabled={busy || index === topics.length - 1}
                    onClick={() => moveTopic(index, 1)}
                    aria-label={`把課題「${topic.name}」下移`}
                  >
                    <ArrowDown className="icon" aria-hidden="true" />
                  </button>
                  <button type="button" className="button tiny danger" disabled={busy} onClick={() => removeTopic(topic)}>
                    <Trash2 className="icon" aria-hidden="true" />
                    刪除
                  </button>
                </span>
              </li>
            ))}
          </ol>
        )}
        <form className="inline-form" onSubmit={addTopic}>
          <input
            value={newTopic}
            onChange={(e) => setNewTopic(e.target.value)}
            placeholder="新增課題，例如：古代文明"
            aria-label={`為「${cls.name}」新增課題`}
            maxLength={80}
          />
          <button type="submit" className="button small" disabled={busy || !newTopic.trim()}>
            <Plus className="icon" aria-hidden="true" />
            新增課題
          </button>
        </form>
      </div>
    </article>
  )
}
