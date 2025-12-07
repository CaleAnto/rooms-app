import { defineEventHandler, createError } from 'h3'
import { getUserFromEvent } from '../../utils/serverUtils'
import { supabase } from '../../utils/supabase'



export default defineEventHandler(async (event) => {
  const user = getUserFromEvent(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const { data: rooms, error: roomsError } = await supabase
    .from('rooms')
    .select('*')

  if (roomsError) throw createError({ statusCode: 500, statusMessage: roomsError.message })

  const { data: bookings, error: bookingsError } = await supabase
    .from('bookings')
    .select('*')
    .order('startTime', { ascending: true })

  if (bookingsError) throw createError({ statusCode: 500, statusMessage: bookingsError.message })

  const roomsWithBookings = rooms.map(room => {
    let roomBookings = bookings.filter(b => b.room_id === room.id)
    if (user.role === 'employee') {
      roomBookings = roomBookings.filter(b => b.user_id === user.sub)
    }
    return { ...room, bookings: roomBookings }
  })

  return roomsWithBookings
})
