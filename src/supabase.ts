import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabaseConfigured = Boolean(url && key)
export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing')

/** True when PostgREST says the table does not exist yet (schema not applied). */
export function isMissingSchema(err: { code?: string } | null): boolean {
  return !!err && (err.code === 'PGRST205' || err.code === '42P01' || err.code === 'PGRST202')
}

export const won = (n: number) => n.toLocaleString('ko-KR') + '원'
