// server/api/bookings/[id].delete.ts
import { defineEventHandler, createError } from 'h3'
import { getUserFromEvent } from '../../utils/serverUtils'
import { supabase } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Booking id is required' })

  const user = await getUserFromEvent(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const role =
    user.role === 'employee' || user.role === 'manager'
      ? user.role
      : user.user_metadata?.role

  if (!role) throw createError({ statusCode: 403, statusMessage: 'Forbidden' })

  const { data: booking, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') throw createError({ statusCode: 404, statusMessage: 'Booking not found' })
    throw createError({ statusCode: 500, statusMessage: error.message })
  }


  if (role === 'employee') {
    const now = new Date()
    if (booking.userId !== user.id && new Date(booking.startTime) <= now) {
      throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
    }
  } else if (role !== 'manager') {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  const { error: deleteError } = await supabase
    .from('bookings')
    .delete()
    .eq('id', id)

  if (deleteError) throw createError({ statusCode: 500, statusMessage: deleteError.message })

  return { message: 'Booking deleted' }
})
