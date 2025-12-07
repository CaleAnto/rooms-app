import { defineEventHandler } from 'h3'
import { getUserFromEvent } from '../../utils/serverUtils'
import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const user = getUserFromEvent(event)

  const rooms = await prisma.room.findMany({
    include: {
      bookings:
        user?.role === 'employee'
          ? { where: { userId: user.sub } }
          : true
    }
  })

  return rooms
})
