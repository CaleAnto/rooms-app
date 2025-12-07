// server/api/bookings/index.post.ts
import { defineEventHandler, readBody, createError } from 'h3'
import { supabase } from '../../utils/supabase'
import { getUserFromEvent, requireAnyRole } from '../../utils/serverUtils'

export default defineEventHandler(async (event) => {
  // 1️⃣ Получаем пользователя из JWT
  const user = await getUserFromEvent(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  console.log('Authenticated user:', user)

  // 2️⃣ Проверка роли (employee или manager)
  requireAnyRole(user, ['employee', 'manager'])

  // 3️⃣ Получаем данные запроса
  const { roomId, startTime, endTime } = await readBody(event)
  if (!roomId || !startTime || !endTime) {
    throw createError({ statusCode: 400, statusMessage: 'roomId, startTime and endTime are required' })
  }

  // 4️⃣ Преобразуем строки в даты
  const start = new Date(startTime)
  const end = new Date(endTime)
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid date format' })
  }
  if (end <= start) {
    throw createError({ statusCode: 400, statusMessage: 'endTime must be after startTime' })
  }

  // 5️⃣ Проверка на длительность <= 2 часов
  const diffHours = (end.getTime() - start.getTime()) / 1000 / 60 / 60
  if (diffHours > 2) {
    throw createError({ statusCode: 400, statusMessage: 'Booking cannot exceed 2 hours' })
  }

  // 6️⃣ Проверка пересечений
  const { data: conflicts, error: conflictError } = await supabase
    .from('bookings')
    .select('id')
    .eq('roomId', roomId)
    .lt('startTime', end.toISOString())
    .gt('endTime', start.toISOString())

  if (conflictError) throw createError({ statusCode: 500, statusMessage: conflictError.message })
  if (conflicts && conflicts.length > 0) {
    throw createError({ statusCode: 400, statusMessage: 'Room already booked for this time' })
  }

  // 7️⃣ Создание бронирования
  const userId = user.id || user.sub
  if (!userId) throw createError({ statusCode: 500, statusMessage: 'User ID not found in JWT' })

  const { data: booking, error: createErrorSupabase } = await supabase
    .from('bookings')
    .insert({
      roomId,
      userId,
      startTime: start.toISOString(),
      endTime: end.toISOString()
    })
    .select()
    .single()

  if (createErrorSupabase) throw createError({ statusCode: 500, statusMessage: createErrorSupabase.message })

  return booking
})
