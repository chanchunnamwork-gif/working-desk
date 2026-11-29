// 教師區與 Supabase 之間的所有資料操作
import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase.ts'
import { safeExtension } from '../lib/files.ts'
import type { ClassRow, MaterialRow, MaterialSettings, TopicRow } from '../types.ts'

const BUCKET = 'materials'
const CLASS_COLUMNS = 'id, name, has_password, password_version, is_visible, sort_order'

function db() {
  if (!supabase) throw new Error('網站未連接 Supabase')
  return supabase
}

function friendly(error: { message: string }): Error {
  const msg = error.message
  if (/row-level security|permission denied|沒有權限/i.test(msg)) {
    return new Error('沒有權限，請重新登入')
  }
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) {
    return new Error('網絡連線出錯，請稍後再試')
  }
  return new Error(msg)
}

function must<T>(res: { data: T | null; error: PostgrestError | null }): T {
  if (res.error) throw friendly(res.error)
  return res.data as T
}

function done(res: { error: PostgrestError | null }): void {
  if (res.error) throw friendly(res.error)
}

// ---------- 班別 ----------

export async function listClasses(): Promise<ClassRow[]> {
  return must(
    await db().from('classes').select(CLASS_COLUMNS).order('sort_order').order('created_at'),
  )
}

export async function createClass(name: string, sortOrder: number): Promise<void> {
  done(await db().from('classes').insert({ name, sort_order: sortOrder }))
}

export async function updateClass(
  id: string,
  changes: Partial<Pick<ClassRow, 'name' | 'is_visible'>>,
): Promise<void> {
  done(await db().from('classes').update(changes).eq('id', id))
}

export async function deleteClass(id: string): Promise<void> {
  done(await db().from('classes').delete().eq('id', id))
}

export async function setClassPassword(id: string, password: string): Promise<void> {
  done(await db().rpc('set_class_password', { p_class_id: id, p_password: password }))
}

/** 按新的次序重新編排（ids 為排好次序的 id） */
export async function reorder(table: 'classes' | 'topics', ids: string[]): Promise<void> {
  const results = await Promise.all(
    ids.map((id, index) => db().from(table).update({ sort_order: index }).eq('id', id)),
  )
  results.forEach(done)
}

// ---------- 課題 ----------

export async function listTopics(): Promise<TopicRow[]> {
  return must(
    await db()
      .from('topics')
      .select('id, class_id, name, sort_order')
      .order('sort_order')
      .order('created_at'),
  )
}

export async function createTopic(classId: string, name: string, sortOrder: number): Promise<void> {
  done(await db().from('topics').insert({ class_id: classId, name, sort_order: sortOrder }))
}

export async function renameTopic(id: string, name: string): Promise<void> {
  done(await db().from('topics').update({ name }).eq('id', id))
}

export async function deleteTopic(id: string): Promise<void> {
  done(await db().from('topics').delete().eq('id', id))
}

// ---------- 檔案 ----------

export async function listMaterials(): Promise<MaterialRow[]> {
  return must(
    await db()
      .from('materials')
      .select('*, material_placements(class_id, topic_id)')
      .order('created_at', { ascending: false }),
  )
}

async function uploadToStorage(materialId: string, file: File): Promise<string> {
  const path = `${materialId}/${Date.now()}${safeExtension(file.name)}`
  const { error } = await db()
    .storage.from(BUCKET)
    .upload(path, file, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    })
  if (error) throw friendly(error)
  return path
}

async function removeFromStorage(path: string): Promise<void> {
  const { error } = await db().storage.from(BUCKET).remove([path])
  if (error) throw friendly(error)
}

async function savePlacements(materialId: string, settings: MaterialSettings): Promise<void> {
  done(await db().from('material_placements').delete().eq('material_id', materialId))
  if (settings.placements.length > 0) {
    done(
      await db()
        .from('material_placements')
        .insert(settings.placements.map((p) => ({ material_id: materialId, ...p }))),
    )
  }
}

export async function uploadMaterial(file: File, settings: MaterialSettings): Promise<void> {
  const id = crypto.randomUUID()
  const path = await uploadToStorage(id, file)
  const insert = await db().from('materials').insert({
    id,
    title: settings.title,
    type: settings.type,
    storage_path: path,
    file_name: file.name,
    mime_type: file.type || null,
    size_bytes: file.size,
    release_at: settings.releaseAt,
    is_visible: settings.isVisible,
  })
  if (insert.error) {
    await removeFromStorage(path).catch(() => undefined)
    throw friendly(insert.error)
  }
  await savePlacements(id, settings)
}

export async function updateMaterial(id: string, settings: MaterialSettings): Promise<void> {
  done(
    await db()
      .from('materials')
      .update({
        title: settings.title,
        type: settings.type,
        release_at: settings.releaseAt,
        is_visible: settings.isVisible,
      })
      .eq('id', id),
  )
  await savePlacements(id, settings)
}

export async function setMaterialVisible(id: string, isVisible: boolean): Promise<void> {
  done(await db().from('materials').update({ is_visible: isVisible }).eq('id', id))
}

export async function replaceMaterialFile(material: MaterialRow, file: File): Promise<void> {
  const path = await uploadToStorage(material.id, file)
  const update = await db()
    .from('materials')
    .update({
      storage_path: path,
      file_name: file.name,
      mime_type: file.type || null,
      size_bytes: file.size,
    })
    .eq('id', material.id)
  if (update.error) {
    await removeFromStorage(path).catch(() => undefined)
    throw friendly(update.error)
  }
  await removeFromStorage(material.storage_path).catch(() => undefined)
}

export async function deleteMaterial(material: MaterialRow): Promise<void> {
  done(await db().from('materials').delete().eq('id', material.id))
  await removeFromStorage(material.storage_path).catch(() => undefined)
}

/** 老師查看檔案用的短時限連結（5 分鐘） */
export async function viewUrl(material: MaterialRow): Promise<string> {
  const { data, error } = await db()
    .storage.from(BUCKET)
    .createSignedUrl(material.storage_path, 300)
  if (error || !data) throw friendly(error ?? { message: '未能打開檔案' })
  return data.signedUrl
}
