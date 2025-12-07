import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { useRuntimeConfig } from '#app'

let supabaseClient: SupabaseClient | null = null

export const useSupabaseClient = () => {

  if (supabaseClient) {
    return supabaseClient
  }

  const config = useRuntimeConfig()
  const url = config.public.supabaseUrl
  const key = config.public.supabaseAnonKey

  if (!url || !key) {
    throw new Error('Supabase URL or Key missing in runtime config')
  }
  
  supabaseClient = createClient(url, key)
  
  return supabaseClient
}



