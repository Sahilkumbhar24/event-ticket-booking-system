import { prisma } from '../db'
import { HttpError } from '../middlewares/errors'

export function book(eventId: number, userId: number, tickets: number) {
  return prisma.$transaction(async tx => {
    const now = new Date()
    const reserved = await tx.event.updateMany({
      where: { id: eventId, dateTime: { gt: now }, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } },
    })
    const event = await tx.event.findUnique({ where: { id: eventId } })
    if (!event) throw new HttpError(404, 'Event not found')
    if (!reserved.count) {
      throw new HttpError(400, event.dateTime <= now ? 'Event has already started' : 'Insufficient seats available')
    }
    return tx.booking.create({ data: {
      userId, eventId, tickets, totalPrice: BigInt(event.ticketPrice) * BigInt(tickets), bookedAt: now,
    } })
  })
}

export function addSeats(id: number, seats: number) {
  return prisma.$transaction(async tx => {
    const event = await tx.event.findUnique({ where: { id } })
    if (!event) throw new HttpError(404, 'Event not found')
    const reserved = await tx.booking.aggregate({
      where: { eventId: id, status: 'CONFIRMED' }, _sum: { tickets: true },
    })
    if (event.seatsAvailable + (reserved._sum.tickets ?? 0) + seats > 2_147_483_647) {
      throw new HttpError(400, 'Seat capacity exceeds the supported limit')
    }
    return tx.event.update({ where: { id }, data: { seatsAvailable: { increment: seats } } })
  })
}

export function history(userId: number) {
  return prisma.booking.findMany({
    where: { userId }, include: { event: true }, orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
  })
}

export function cancel(id: number, userId: number) {
  return prisma.$transaction(async tx => {
    const changed = await tx.booking.updateMany({
      where: { id, userId, status: 'CONFIRMED', event: { dateTime: { gt: new Date() } } },
      data: { status: 'CANCELLED' },
    })
    const booking = await tx.booking.findUnique({ where: { id } })
    if (!booking) throw new HttpError(404, 'Booking not found')
    if (booking.userId !== userId) throw new HttpError(403, 'Only the booking owner can cancel')
    if (!changed.count) {
      throw new HttpError(400, booking.status === 'CANCELLED' ? 'Booking already cancelled' : 'Event has already started')
    }
    await tx.event.update({ where: { id: booking.eventId }, data: { seatsAvailable: { increment: booking.tickets } } })
    return booking
  })
}
