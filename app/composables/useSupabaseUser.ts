import { ref } from 'vue'
import { useSupabaseClient } from './useSupabaseClient'

const currentUser = ref<any>(null)

export const useSupabaseUser = () => {
  const supabase = useSupabaseClient()

  // Логин
  const login = async (email: string, password: string) => {
    const { data: sessionData, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error

    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError || !userData.user) throw userError || new Error('User not found')

    const role = userData.user.user_metadata.role || 'employee'

    currentUser.value = { ...sessionData.session, role }
    localStorage.setItem('supabase_session', JSON.stringify(currentUser.value))

    return currentUser.value
  }

  // Регистрация
  const register = async (email: string, password: string, role: 'employee' | 'manager') => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { role } },
    })
    if (error) throw error
    return data
  }

  // Получение текущего пользователя
  const getUser = () => {
    if (!currentUser.value) {
      const saved = localStorage.getItem('supabase_session')
      if (saved) currentUser.value = JSON.parse(saved)
    }
    return currentUser.value
  }

  // **Logout**
  const logout = async () => {
    await supabase.auth.signOut()
    currentUser.value = null
    localStorage.removeItem('supabase_session')
  }

  return { login, register, getUser, logout }
}
