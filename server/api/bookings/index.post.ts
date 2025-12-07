import { readBody, createError, defineEventHandler } from 'h3'
import { getUserFromEvent } from '../../utils/serverUtils'
import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  // 1. Аутентификация
  const user = getUserFromEvent(event)
  if (!user || !user.sub) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
  }

  // 2. Body валидация
  const { roomId, startTime, endTime } = await readBody(event)

  if (!roomId || !startTime || !endTime) {
    throw createError({
      statusCode: 400,
      statusMessage: 'roomId, startTime and endTime are required',
    })
  }

  const start = new Date(startTime)
  const end = new Date(endTime)

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid date format' })
  }

  if (end <= start) {
    throw createError({
      statusCode: 400,
      statusMessage: 'endTime must be after startTime',
    })
  }

  //Валидация - не больше 2 часов
  const diffHours = (end.getTime() - start.getTime()) / 1000 / 60 / 60
  if (diffHours > 2) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Booking cannot exceed 2 hours',
    })
  }

  //Проверка пересечений
  const conflict = await prisma.booking.findFirst({
    where: {
      roomId,
      AND: [
        { startTime: { lt: end } },
        { endTime: { gt: start } },
      ],
    },
  })

  if (conflict) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Room already booked for this time',
    })
  }

  //Создание бронирования
  return await prisma.booking.create({
    data: {
      roomId,
      userId: user.sub,
      startTime: start,
      endTime: end,
    },
  })
})
