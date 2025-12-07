import { getQuery, readBody, createError, defineEventHandler } from 'h3'
import { getUserFromEvent, requireRole } from '../../utils/serverUtils'
import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id
  const method = event.method
  const user = getUserFromEvent(event)

  if (!user || !user.sub) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  if (!id || typeof id !== 'string') {
    throw createError({ statusCode: 400, statusMessage: 'Room id is required' })
  }

  // GET
  if (method === 'GET') {
    const room = await prisma.room.findUnique({
      where: { id },
      include: {
        bookings:
          user.role === 'employee'
            ? { where: { userId: user.sub }, orderBy: { startTime: 'asc' } }
            : { orderBy: { startTime: 'asc' } },
      },
    })
    if (!room) throw createError({ statusCode: 404, statusMessage: 'Room not found' })
    return room
  }

  // PATCH / DELETE — manager
  requireRole(user, 'manager')

  if (method === 'DELETE') {
    const exists = await prisma.room.findUnique({ where: { id } })
    if (!exists) throw createError({ statusCode: 404, statusMessage: 'Room not found' })
    await prisma.room.delete({ where: { id } })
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
    return await prisma.room.update({
      where: { id },
      data: {
        ...(body.name && { name: body.name }),
        ...(body.capacity !== undefined && { capacity: body.capacity }),
      },
    })
  }

  throw createError({ statusCode: 405, statusMessage: 'Method Not Allowed' })
})
