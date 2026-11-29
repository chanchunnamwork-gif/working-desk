import { createClient } from '@supabase/supabase-js'

// 這兩個是 Supabase 的「公開」設定（不是密鑰），在 GitHub 的 Actions variables 設定
const rawUrl = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// 只取網址的主要部分，例如 https://xxxx.supabase.co
// （就算誤填成 https://xxxx.supabase.co/rest/v1/ 也不受影響）
function projectOrigin(value: string | undefined): string | null {
  if (!value) return null
  try {
    return new URL(value.trim()).origin
  } catch {
    return null
  }
}

const url = projectOrigin(rawUrl)

export const supabase =
  url && anonKey ? createClient(url, anonKey.trim(), { auth: { flowType: 'pkce' } }) : null
