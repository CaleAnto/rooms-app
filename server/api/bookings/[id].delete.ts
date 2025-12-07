import { defineEventHandler, createError } from 'h3'
import { getUserFromEvent } from '../../utils/serverUtils'
import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Booking id is required' })

  const user = getUserFromEvent(event)
  if (!user || !user.sub) throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })

  const booking = await prisma.booking.findUnique({ where: { id } })
  if (!booking) throw createError({ statusCode: 404, statusMessage: 'Booking not found' })

  if (user.role === 'employee') {
    if (booking.userId !== user.sub || new Date(booking.startTime) <= new Date()) {
      throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
    }
  } else if (user.role === 'manager') {} else {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  await prisma.booking.delete({ where: { id } })
  return { message: 'Booking deleted' }
})
