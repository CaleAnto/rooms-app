import { getQuery, readBody, createError, defineEventHandler } from 'h3'
import { getUserFromEvent, requireRole } from '../../utils/serverUtils'
import { supabase } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id
  const method = event.method

  const user = await getUserFromEvent(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  if (!id || typeof id !== 'string') throw createError({ statusCode: 400, statusMessage: 'Room id is required' })

  // GET
  if (method === 'GET') {
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', id)
      .single()

    if (roomError) throw createError({ statusCode: 404, statusMessage: 'Room not found' })

    let { data: bookings, error: bookingsError } = await supabase
      .from('bookings')
      .select('*')
      .eq('roomId', id)
      .order('startTime', { ascending: true })

    if (bookingsError) throw createError({ statusCode: 500, statusMessage: bookingsError.message })

    const role = user.role === 'employee' || user.role === 'manager' ? user.role : user.user_metadata?.role
    if (role === 'employee') {
      bookings = bookings.filter(b => b.userId === user.id)
    }

    return { ...room, bookings }
  }

  // PATCH / DELETE - возможны только для manager
  requireRole(user, 'manager')

  if (method === 'DELETE') {

    const { data: exists, error: existsError } = await supabase
      .from('rooms')
      .select('id')
      .eq('id', id)
      .single()

    if (existsError) throw createError({ statusCode: 404, statusMessage: 'Room not found' })

    const { error: deleteError } = await supabase
      .from('rooms')
      .delete()
      .eq('id', id)

    if (deleteError) throw createError({ statusCode: 500, statusMessage: deleteError.message })

    return { message: 'Room deleted' }
  }

  if (method === 'PATCH') {
    const body = await readBody(event)
    if (!body.name && body.capacity === undefined) {
      throw createError({ statusCode: 400, statusMessage: 'At least one field is required' })
    }
    if (body.capacity !== undefined && body.capacity <= 0) {
      throw createError({ statusCode: 400, statusMessage: 'Capacity must be > 0' })
    }

    const updateData: any = {}
    if (body.name) updateData.name = body.name
    if (body.capacity !== undefined) updateData.capacity = body.capacity

    const { data: updatedRoom, error: updateError } = await supabase
      .from('rooms')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (updateError) throw createError({ statusCode: 500, statusMessage: updateError.message })
    return updatedRoom
  }

  throw createError({ statusCode: 405, statusMessage: 'Method Not Allowed' })
})
