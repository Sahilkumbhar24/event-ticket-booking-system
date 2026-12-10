import request from 'supertest'
import type { Role } from '@prisma/client'
import { app } from '../src/app'
import { prisma } from '../src/db'
import { signToken } from '../src/services/token'

const events = '/api/events'
const api = request(app)
const day = 86_400_000
const today = Date.now()
const date = (offset: number) => new Date(today + offset * day).toISOString()
const jazz = {
  eventCode: 'JAZZ', name: 'Midnight Jazz Quartet', venue: 'Blue Hall',
  category: 'Concert', dateTime: date(10), ticketPrice: 2500, seatsAvailable: 40,
}
const dance = {
  ...jazz, eventCode: 'DANCE', name: 'Spring Ballet', category: 'Dance',
  dateTime: date(20), ticketPrice: 5000,
}
const talk = {
  ...jazz, eventCode: 'TALK', name: 'City Stories', venue: 'Town Hall',
  category: 'Lecture', dateTime: date(30), ticketPrice: 7500,
}
const past = { ...jazz, eventCode: 'PAST', dateTime: date(-10) }

async function bearer(role: Role) {
  const user = await prisma.user.create({
    data: { role, email: role.toLowerCase() + '@example.test', passwordHash: 'fixture' },
  })
  return 'Bearer ' + signToken({ userId: user.id, role })
}

let admin: string
let user: string

beforeEach(async () => {
  await prisma.booking.deleteMany()
  await prisma.event.deleteMany()
  await prisma.user.deleteMany()
  admin = await bearer('ADMIN')
  user = await bearer('USER')
})

afterAll(() => prisma.$disconnect())

describe('POST /api/events', () => {
  it('creates and persists an event for an admin', async () => {
    const { body } = await api.post(events).set('Authorization', admin).send(jazz).expect(201)
    expect(body).toMatchObject({ ...jazz, id: expect.any(Number) })
    expect(await prisma.event.findUnique({ where: { id: body.id } })).toMatchObject({
      ...jazz, dateTime: new Date(jazz.dateTime),
    })
  })

  it('rejects a regular user with 403', async () => {
    await api.post(events).set('Authorization', user).send(jazz).expect(403)
    expect(await prisma.event.count()).toBe(0)
  })

  it('rejects an unauthenticated request with 401', async () => {
    await api.post(events).send(jazz).expect(401)
    expect(await prisma.event.count()).toBe(0)
  })

  it('returns 409 and identifies the conflicting event code', async () => {
    const original = await prisma.event.create({ data: jazz })
    const { body } = await api.post(events).set('Authorization', admin)
      .send({ ...dance, eventCode: jazz.eventCode }).expect(409)
    expect(body.error).toEqual(expect.stringMatching(/code|JAZZ/i))
    expect(body.error).toEqual(expect.stringMatching(/already|duplicate|unique|exist|taken|in use|conflict/i))
    expect(await prisma.event.findMany()).toEqual([original])
  })
})

describe('event listing and search', () => {
  beforeEach(async () => {
    await prisma.event.createMany({ data: [past, jazz, dance, talk] })
  })

  it('GET /api/events returns every upcoming event and excludes past events', async () => {
    const { body } = await api.get(events).set('Authorization', user).expect(200)
    expect(body.map((event: { eventCode: string }) => event.eventCode).sort())
      .toEqual(['DANCE', 'JAZZ', 'TALK'])
  })

  const cases: [string, Record<string, string | number>, string[]][] = [
    ['partial case-insensitive name', { name: 'GhT jAz' }, ['JAZZ']],
    ['venue', { venue: 'Blue Hall' }, ['DANCE', 'JAZZ']],
    ['category', { category: 'Lecture' }, ['TALK']],
    ['start date', { startDate: date(15) }, ['DANCE', 'TALK']],
    ['end date', { endDate: date(25) }, ['DANCE', 'JAZZ']],
    ['date range', { startDate: date(15), endDate: date(25) }, ['DANCE']],
    ['minimum price', { minPrice: 5000 }, ['DANCE', 'TALK']],
    ['maximum price', { maxPrice: 5000 }, ['DANCE', 'JAZZ']],
    ['price range', { minPrice: 3000, maxPrice: 6000 }, ['DANCE']],
    ['combined filters', { venue: 'Blue Hall', category: 'Dance' }, ['DANCE']],
    ['no matches', { venue: 'Missing Hall' }, []],
  ]

  it.each(cases)('GET /api/events/search filters by %s', async (_label, query, expected) => {
    const { body } = await api.get(events + '/search').set('Authorization', user).query(query).expect(200)
    expect(body.map((event: { eventCode: string }) => event.eventCode).sort()).toEqual(expected)
  })
})

describe('PUT /api/events/:id', () => {
  it('updates event details for an admin and preserves its ID', async () => {
    const original = await prisma.event.create({ data: jazz })
    const update = { ...dance, seatsAvailable: 65, venue: 'Grand Theatre' }
    const { body } = await api.put(events + '/' + original.id).set('Authorization', admin)
      .send(update).expect(200)
    expect(body).toMatchObject({ ...update, id: original.id })
    expect(await prisma.event.findUnique({ where: { id: original.id } })).toMatchObject({
      ...update, dateTime: new Date(update.dateTime),
    })
  })

  it('returns 409 when another event owns the requested code', async () => {
    const original = await prisma.event.create({ data: jazz })
    const other = await prisma.event.create({ data: dance })
    await api.put(events + '/' + original.id).set('Authorization', admin)
      .send({ ...jazz, eventCode: other.eventCode, name: 'Renamed' }).expect(409)
    expect(await prisma.event.findMany({ orderBy: { id: 'asc' } })).toEqual([original, other])
  })

  it('rejects a regular user and preserves the event', async () => {
    const original = await prisma.event.create({ data: jazz })
    await api.put(events + '/' + original.id).set('Authorization', user).send(dance).expect(403)
    expect(await prisma.event.findMany()).toEqual([original])
  })
})

describe('DELETE /api/events/:id', () => {
  it('allows an admin to remove the selected event', async () => {
    const original = await prisma.event.create({ data: jazz })
    const other = await prisma.event.create({ data: talk })
    const response = await api.delete(events + '/' + original.id).set('Authorization', admin)
    expect([200, 204]).toContain(response.status)
    expect(await prisma.event.findMany()).toEqual([other])
  })

  it('rejects a regular user and preserves the event', async () => {
    const original = await prisma.event.create({ data: jazz })
    await api.delete(events + '/' + original.id).set('Authorization', user).expect(403)
    expect(await prisma.event.findMany()).toEqual([original])
  })
})
