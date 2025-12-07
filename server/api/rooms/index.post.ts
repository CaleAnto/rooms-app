import { defineEventHandler, readBody, createError } from 'h3'
import { getUserFromEvent } from '../../utils/serverUtils'
import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
    
  const user = getUserFromEvent(event)

  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  if (user.role !== 'manager') {
    throw createError({ statusCode: 403, statusMessage: 'Only manager can create rooms' })
  }

  const { name, capacity } = await readBody(event)

  if (!name || !capacity) {
    throw createError({ statusCode: 400, statusMessage: 'Missing data' })
  }

  const room = await prisma.room.create({
    data: { name, capacity }
  })

  return room
})
