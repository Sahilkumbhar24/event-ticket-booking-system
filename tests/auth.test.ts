import request from 'supertest'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { app } from '../src/app'
import { prisma } from '../src/db'

const account = { email: 'attendee@example.test', password: 'correct-horse-42' }

async function seedAccount() {
  return prisma.user.create({
    data: { email: account.email, passwordHash: await bcrypt.hash(account.password, 4) },
  })
}

function expectSession(body: Record<string, unknown>, userId: number) {
  expect(typeof body.token).toBe('string')
  const claims = jwt.verify(body.token as string, process.env.JWT_SECRET!, { algorithms: ['HS256'] })
  expect(claims.sub).toBe(String(userId))
  expect(JSON.stringify(body)).not.toContain('"passwordHash"')
  expect(JSON.stringify(body)).not.toContain(account.password)
}

beforeEach(async () => {
  await prisma.booking.deleteMany()
  await prisma.user.deleteMany()
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('POST /api/auth/register', () => {
  it('creates a USER and returns 201 with a signed JWT and no password hash', async () => {
    const { body } = await request(app).post('/api/auth/register').send(account).expect(201)
    const user = await prisma.user.findUniqueOrThrow({ where: { email: account.email } })
    expect(user.role).toBe('USER')
    expect(user.passwordHash).not.toBe(account.password)
    expectSession(body, user.id)
  })

  it('returns 409 for an existing email and preserves the original account', async () => {
    const original = await seedAccount()
    await request(app).post('/api/auth/register')
      .send({ ...account, password: 'another-password' }).expect(409)
    expect(await prisma.user.findMany()).toEqual([original])
  })

  it.each([
    ['missing email', { password: account.password }],
    ['malformed email', { ...account, email: 'invalid' }],
    ['missing password', { email: account.email }],
    ['empty password', { ...account, password: '' }],
    ['non-string password', { ...account, password: 12345678 }],
    ['empty body', {}],
  ])('returns 400 for %s and creates no account', async (_label, payload) => {
    await request(app).post('/api/auth/register').send(payload).expect(400)
    expect(await prisma.user.count()).toBe(0)
  })
})

describe('POST /api/auth/login', () => {
  it('returns 200 and a signed JWT for valid credentials', async () => {
    const user = await seedAccount()
    const { body } = await request(app).post('/api/auth/login').send(account).expect(200)
    expectSession(body, user.id)
  })

  it('returns 401 and no token for a wrong password', async () => {
    await seedAccount()
    const { body } = await request(app).post('/api/auth/login')
      .send({ ...account, password: 'wrong-password' }).expect(401)
    expect(body).not.toHaveProperty('token')
  })

  it('returns 401 and no token for an unknown email', async () => {
    const { body } = await request(app).post('/api/auth/login').send(account).expect(401)
    expect(body).not.toHaveProperty('token')
  })
})
