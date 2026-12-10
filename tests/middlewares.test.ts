import express from 'express'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { authenticate, requireAdmin } from '../src/middlewares/auth'
import { handleError } from '../src/middlewares/errors'
import { signToken } from '../src/services/token'

const app = express()
app.get('/admin', authenticate, requireAdmin, (_req, res) => res.json(res.locals.identity))
app.use(handleError)

test('missing bearer token returns 401', async () => {
  await request(app).get('/admin').expect(401)
})

test('invalid signature returns 401', async () => {
  const token = jwt.sign({ userId: 1, role: 'ADMIN' }, 'different-test-key')
  await request(app).get('/admin').set('Authorization', 'Bearer ' + token).expect(401)
})

test('authenticated user receives 403', async () => {
  const token = signToken({ userId: 1, role: 'USER' })
  await request(app).get('/admin').set('Authorization', 'Bearer ' + token).expect(403)
})

test('authenticated administrator reaches the protected handler', async () => {
  const identity = { userId: 2, role: 'ADMIN' } as const
  await request(app).get('/admin').set('Authorization', 'Bearer ' + signToken(identity))
    .expect(200, identity)
})
