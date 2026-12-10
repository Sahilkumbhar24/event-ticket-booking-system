import type { RequestHandler } from 'express'
import { HttpError } from './errors'
import { verifyToken } from '../services/token'

export const authenticate: RequestHandler = (req, res, next) => {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get('authorization') ?? '')
  if (!match) throw new HttpError(401, 'Bearer token required')
  res.locals.identity = verifyToken(match[1])
  next()
}

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (!res.locals.identity) throw new HttpError(401, 'Authentication required')
  if (res.locals.identity.role !== 'ADMIN') throw new HttpError(403, 'Administrator access required')
  next()
}
