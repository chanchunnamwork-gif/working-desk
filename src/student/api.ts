// 學生區與伺服器程式（Edge Function「student」）之間的溝通
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase.ts'
import type { MaterialType } from '../types.ts'

export interface StudentClass {
  id: string
  name: string
}

export interface StudentTopic {
  id: string
  name: string
}

export interface StudentMaterial {
  id: string
  topic_id: string
  title: string
  type: MaterialType
  created_at: string
  release_at: string | null
  released: boolean
  file_name: string | null
  mime_type: string | null
  size_bytes: number | null
}

export interface Failure {
  ok: false
  error: string
  message: string
  remaining?: number
  retry_after_seconds?: number
}

type Result<T> = ({ ok: true } & T) | Failure

async function call<T>(body: Record<string, unknown>): Promise<Result<T>> {
  if (!supabase) return { ok: false, error: 'not_configured', message: '網站未連接伺服器' }
  try {
    const { data, error } = await supabase.functions.invoke('student', { body })
    if (error) {
      if (error instanceof FunctionsHttpError) {
        try {
          const detail = await error.context.json()
          if (detail?.message) return { ok: false, error: detail.error ?? 'server_error', message: detail.message }
        } catch {
          // 讀不到伺服器的訊息，用下面的通用訊息
        }
      }
      return { ok: false, error: 'network', message: '未能連接伺服器，請檢查網絡後再試' }
    }
    return data as Result<T>
  } catch {
    return { ok: false, error: 'network', message: '未能連接伺服器，請檢查網絡後再試' }
  }
}

export function getClasses() {
  return call<{ classes: StudentClass[] }>({ action: 'classes' })
}

export function login(classId: string, password: string, deviceId: string) {
  return call<{ token: string; expires_at: string; class: StudentClass }>({
    action: 'login',
    classId,
    password,
    deviceId,
  })
}

export function viewClass(token: string) {
  return call<{
    preview: boolean
    class: StudentClass
    topics: StudentTopic[]
    materials: StudentMaterial[]
  }>({ action: 'view', token })
}

export function getLink(token: string, materialId: string, download: boolean) {
  return call<{ url: string }>({ action: 'link', token, materialId, download })
}

/** 老師用：取得以學生身份預覽的短時限通行證（需要已登入教師區） */
export function getPreviewToken(classId: string) {
  return call<{ token: string; expires_at: string }>({ action: 'preview', classId })
}
