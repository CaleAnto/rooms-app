// server/api/rooms/index.post.ts
import { defineEventHandler, readBody, createError } from 'h3'
import { getUserFromEvent, requireRole } from '../../utils/serverUtils'
import { supabase } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
    console.log('Authenticated user:', user)

  // Только manager может создавать комнаты
  requireRole(user, 'manager')

  const { name, capacity } = await readBody(event)
  if (!name || capacity === undefined) throw createError({ statusCode: 400, statusMessage: 'Missing data' })
  if (capacity <= 0) throw createError({ statusCode: 400, statusMessage: 'Capacity must be > 0' })

  const { data: room, error } = await supabase
    .from('rooms')       
    .insert({ 
      name, 
      capacity 
    })
    .select('*')       
    .single()

  if (error) throw createError({ statusCode: 500, statusMessage: error.message })

  return room
})
