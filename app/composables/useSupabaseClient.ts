// composables/useSupabaseClient.ts
import { createClient } from '@supabase/supabase-js'
import { useRuntimeConfig } from '#app'

export const useSupabaseClient = () => {
  const config = useRuntimeConfig()
  const url = config.public.supabaseUrl
  const key = config.public.supabaseAnonKey

  if (!url || !key) throw new Error('Supabase URL or Key missing in runtime config')

  return createClient(url, key)
}


