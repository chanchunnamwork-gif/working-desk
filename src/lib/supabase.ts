import { createClient } from '@supabase/supabase-js'

// 這兩個是 Supabase 的「公開」設定（不是密鑰），在 GitHub 的 Actions variables 設定
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase =
  url && anonKey ? createClient(url, anonKey, { auth: { flowType: 'pkce' } }) : null
