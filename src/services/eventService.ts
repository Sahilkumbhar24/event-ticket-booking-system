import { Prisma } from '@prisma/client'
import { prisma } from '../db'
import { HttpError } from '../middlewares/errors'
import type { EventInput, EventSearch } from '../validators/events'

async function writeEvent<T>(operation: Promise<T>) {
  try {
    return await operation
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      switch (error.code) {
        case 'P2002': throw new HttpError(409, 'Event code is already in use')
        case 'P2025': throw new HttpError(404, 'Event not found')
        case 'P2003': throw new HttpError(409, 'An event with bookings cannot be deleted')
      }
    }
    throw error
  }
}

export function create(data: EventInput) {
  return writeEvent(prisma.event.create({ data }))
}

export function update(id: number, data: EventInput) {
  return writeEvent(prisma.event.update({ where: { id }, data }))
}

export function remove(id: number) {
  return writeEvent(prisma.event.delete({ where: { id } }))
}

export async function upcoming(filters: EventSearch = {}) {
  const events = await prisma.event.findMany({
    where: {
      dateTime: { gt: new Date(), gte: filters.startDate, lte: filters.endDate },
      ticketPrice: { gte: filters.minPrice, lte: filters.maxPrice },
      venue: filters.venue, category: filters.category,
    },
    orderBy: [{ dateTime: 'asc' }, { id: 'asc' }],
  })
  const name = filters.name?.toLowerCase()
  return name ? events.filter(event => event.name.toLowerCase().includes(name)) : events
}
