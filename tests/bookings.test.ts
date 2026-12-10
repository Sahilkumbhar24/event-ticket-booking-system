import request from 'supertest'
import type { Event, Role } from '@prisma/client'
import { app } from '../src/app'
import { prisma } from '../src/db'
import { signToken } from '../src/services/token'

const api = request(app)
const day = 86_400_000

async function actor(email: string, role: Role = 'USER') {
  const { id } = await prisma.user.create({ data: { email, role, passwordHash: 'fixture' } })
  return { id, auth: 'Bearer ' + signToken({ userId: id, role }) }
}

let owner: Awaited<ReturnType<typeof actor>>
let other: typeof owner
let admin: typeof owner
let event: Event

beforeEach(async () => {
  await prisma.booking.deleteMany()
  await prisma.event.deleteMany()
  await prisma.user.deleteMany()
  owner = await actor('owner@example.test')
  other = await actor('other@example.test')
  admin = await actor('admin@example.test', 'ADMIN')
  event = await prisma.event.create({ data: {
    eventCode: 'LIVE', name: 'Live Quartet', venue: 'Town Hall', category: 'Concert',
    dateTime: new Date(Date.now() + day), seatsAvailable: 4, ticketPrice: 2575,
  } })
})

afterAll(() => prisma.$disconnect())

const eventPath = () => '/api/events/' + event.id
const cancelPath = (id: number) => '/api/bookings/' + id + '/cancel'

async function seats() {
  return (await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable
}

async function seedBooking(userId = owner.id, status: 'CONFIRMED' | 'CANCELLED' = 'CONFIRMED') {
  const tickets = 2
  if (status === 'CONFIRMED') {
    await prisma.event.update({ where: { id: event.id }, data: { seatsAvailable: { decrement: tickets } } })
  }
  return prisma.booking.create({ data: {
    userId, eventId: event.id, tickets, totalPrice: BigInt(tickets * event.ticketPrice), status,
  } })
}

describe('POST /api/events/:id/book', () => {
  it('reserves tickets and persists the owner, event, quantity, time, status and price snapshot', async () => {
    const before = Date.now()
    await api.post(eventPath() + '/book').set('Authorization', owner.auth).send({ tickets: 3 }).expect(201)
    const after = Date.now()
    expect(await seats()).toBe(1)
    await prisma.event.update({ where: { id: event.id }, data: { ticketPrice: 4000 } })
    const rows = await prisma.booking.findMany()
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      userId: owner.id, eventId: event.id, tickets: 3, totalPrice: 7725n, status: 'CONFIRMED',
    })
    // SQLite defaults may store timestamps at whole-second precision.
    expect(rows[0].bookedAt.getTime()).toBeGreaterThanOrEqual(Math.floor(before / 1000) * 1000)
    expect(rows[0].bookedAt.getTime()).toBeLessThanOrEqual(after)
  })

  it.each([0, -1, 1.5, 5, '2', null, undefined])('rejects tickets=%p without changing inventory', async tickets => {
    await api.post(eventPath() + '/book').set('Authorization', owner.auth).send({ tickets }).expect(400)
    expect(await seats()).toBe(4)
    expect(await prisma.booking.count()).toBe(0)
  })

  it('rejects a past event and preserves inventory', async () => {
    await prisma.event.update({ where: { id: event.id }, data: { dateTime: new Date(Date.now() - day) } })
    await api.post(eventPath() + '/book').set('Authorization', owner.auth).send({ tickets: 1 }).expect(400)
    expect(await seats()).toBe(4)
    expect(await prisma.booking.count()).toBe(0)
  })

  it('allows exactly one of two customers to reserve the last seat', async () => {
    await prisma.event.update({ where: { id: event.id }, data: { seatsAvailable: 1 } })
    const responses = await Promise.all([owner, other].map(user =>
      api.post(eventPath() + '/book').set('Authorization', user.auth).send({ tickets: 1 })
    ))
    expect(responses.map(response => response.status).sort()).toEqual([201, 400])
    expect(await seats()).toBe(0)
    const winner = responses[0].status === 201 ? owner : other
    expect(await prisma.booking.findMany()).toEqual([
      expect.objectContaining({ userId: winner.id, eventId: event.id, tickets: 1, status: 'CONFIRMED' }),
    ])
  })
})

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats to the existing inventory for an admin', async () => {
    await api.post(eventPath() + '/add-seats').set('Authorization', admin.auth).send({ seats: 50 }).expect(200)
    expect(await seats()).toBe(54)
  })

  it('rejects a regular user', async () => {
    await api.post(eventPath() + '/add-seats').set('Authorization', other.auth).send({ seats: 50 }).expect(403)
    expect(await seats()).toBe(4)
  })

  it.each([0, -2, 1.5, '50', null, undefined])('rejects seats=%p without changing inventory', async value => {
    await api.post(eventPath() + '/add-seats').set('Authorization', admin.auth).send({ seats: value }).expect(400)
    expect(await seats()).toBe(4)
  })
})

describe('GET /api/bookings/me', () => {
  it('includes confirmed and cancelled bookings with event details and excludes other users', async () => {
    const confirmed = await seedBooking()
    const cancelled = await seedBooking(owner.id, 'CANCELLED')
    await seedBooking(other.id)
    const { body } = await api.get('/api/bookings/me').set('Authorization', owner.auth).expect(200)
    expect(body).toHaveLength(2)
    for (const booking of [confirmed, cancelled]) {
      expect(body).toContainEqual(expect.objectContaining({
        id: booking.id, status: booking.status, tickets: booking.tickets,
        event: expect.objectContaining({ id: event.id, name: event.name, venue: event.venue }),
      }))
    }
  })

  it('returns an empty array for a user without bookings', async () => {
    await seedBooking(other.id)
    await api.get('/api/bookings/me').set('Authorization', owner.auth).expect(200, [])
  })
})

describe('POST /api/bookings/:id/cancel', () => {
  it('returns the tickets exactly once and retains the cancelled booking', async () => {
    const booking = await seedBooking()
    const path = cancelPath(booking.id)
    await api.post(path).set('Authorization', owner.auth).expect(200)
    expect(await seats()).toBe(4)
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).toEqual({
      ...booking, status: 'CANCELLED',
    })
    await api.post(path).set('Authorization', owner.auth).expect(400)
    expect(await seats()).toBe(4)
  })

  it('rejects a booking already marked cancelled', async () => {
    const booking = await seedBooking(owner.id, 'CANCELLED')
    await api.post(cancelPath(booking.id)).set('Authorization', owner.auth).expect(400)
    expect(await seats()).toBe(4)
    expect(await prisma.booking.findMany()).toEqual([booking])
  })

  it('rejects a different user and preserves the reservation', async () => {
    const booking = await seedBooking()
    await api.post(cancelPath(booking.id)).set('Authorization', other.auth).expect(403)
    expect(await seats()).toBe(2)
    expect(await prisma.booking.findMany()).toEqual([booking])
  })

  it('rejects cancellation once the event has started', async () => {
    const booking = await seedBooking()
    await prisma.event.update({ where: { id: event.id }, data: { dateTime: new Date() } })
    await api.post(cancelPath(booking.id)).set('Authorization', owner.auth).expect(400)
    expect(await seats()).toBe(2)
    expect(await prisma.booking.findMany()).toEqual([booking])
  })
})

describe('booking authentication', () => {
  it.each(['book', 'add-seats', 'history', 'cancel'])('requires authentication for %s', async action => {
    const booking = await seedBooking()
    const requests = {
      book: () => api.post(eventPath() + '/book').send({ tickets: 1 }),
      'add-seats': () => api.post(eventPath() + '/add-seats').send({ seats: 10 }),
      history: () => api.get('/api/bookings/me'),
      cancel: () => api.post(cancelPath(booking.id)),
    }
    await requests[action as keyof typeof requests]().expect(401)
    expect(await seats()).toBe(2)
    expect(await prisma.booking.findMany()).toEqual([booking])
  })
})

describe('booking invariants across requests', () => {
  it('restores inventory exactly once for simultaneous cancellation requests', async () => {
    const booking = await seedBooking()
    const responses = await Promise.all([1, 2].map(() =>
      api.post(cancelPath(booking.id)).set('Authorization', owner.auth)
    ))
    expect(responses.map(response => response.status).sort()).toEqual([200, 400])
    expect(await seats()).toBe(4)
  })

  it('preserves live inventory when editing details and rejects a stale seat edit', async () => {
    await seedBooking()
    const { id, seatsAvailable, ...details } = event
    await api.put(eventPath()).set('Authorization', admin.auth).send({ ...details, name: 'Renamed' }).expect(200)
    expect(await seats()).toBe(2)
    await api.put(eventPath()).set('Authorization', admin.auth)
      .send({ ...details, seatsAvailable: 5, expectedSeatsAvailable: seatsAvailable }).expect(409)
    expect(await seats()).toBe(2)
  })

  it('leaves room to return confirmed tickets after an admin edit', async () => {
    const booking = await seedBooking()
    await api.put(eventPath()).set('Authorization', admin.auth)
      .send({ ...event, seatsAvailable: 2_147_483_647 }).expect(400)
    await api.post(cancelPath(booking.id)).set('Authorization', owner.auth).expect(200)
    expect(await seats()).toBe(4)
  })

  it('preserves a price snapshot above the safe JSON integer range in booking history', async () => {
    const tickets = 2_147_483_647
    await prisma.event.update({ where: { id: event.id }, data: { ticketPrice: tickets, seatsAvailable: tickets } })
    await api.post(eventPath() + '/book').set('Authorization', owner.auth).send({ tickets }).expect(201)
    await prisma.event.update({ where: { id: event.id }, data: { ticketPrice: 1 } })
    const { body } = await api.get('/api/bookings/me').set('Authorization', owner.auth).expect(200)
    expect(body[0].totalPrice).toBe((BigInt(tickets) ** 2n).toString())
  })
})
