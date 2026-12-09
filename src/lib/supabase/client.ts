import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(
  url && anonKey && !anonKey.startsWith('replace-'),
)

export const supabase = createClient(
  url || 'http://127.0.0.1:54321',
  anonKey || 'missing-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
)

export const itemImagesBucket = 'item-images'

export function publicImageUrl(path: string | null): string | null {
  if (!path) return null
  if (path.startsWith('/') || /^https?:\/\//.test(path)) return path
  return supabase.storage.from(itemImagesBucket).getPublicUrl(path).data.publicUrl
}