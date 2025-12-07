import { createClient, SupabaseClient } from '@supabase/supabase-js'

declare global {
  // @ts-ignore
  var supabase: SupabaseClient | undefined
}

const supabaseUrl = process.env.SUPABASE_URL as string
const supabaseKey = process.env.SUPABASE_SERVICE_KEY as string

export const supabase =
  global.supabase ||
  createClient(supabaseUrl, supabaseKey)

if (process.env.NODE_ENV !== 'production') {
  global.supabase = supabase
}

export default supabase
