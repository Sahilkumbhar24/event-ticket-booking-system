import jwt from 'jsonwebtoken'
import type { Role } from '@prisma/client'
import { HttpError } from '../middlewares/errors'

const secret = process.env.JWT_SECRET
if (!secret) throw new Error('Set JWT_SECRET before starting the backend')
const signingKey: string = secret

export interface Identity { userId: number; role: Role }

export function signToken(identity: Identity) {
  return jwt.sign(identity, signingKey, {
    algorithm: 'HS256', subject: String(identity.userId), expiresIn: '1h',
  })
}

export function verifyToken(token: string): Identity {
  try {
    const claims = jwt.verify(token, signingKey, { algorithms: ['HS256'] })
    if (typeof claims !== 'string' && Number.isSafeInteger(claims.userId) && claims.userId > 0 &&
        claims.sub === String(claims.userId) && typeof claims.exp === 'number' &&
        (claims.role === 'USER' || claims.role === 'ADMIN')) {
      return { userId: claims.userId, role: claims.role }
    }
  } catch (error) {
    if (!(error instanceof jwt.JsonWebTokenError)) throw error
  }
  throw new HttpError(401, 'Invalid or expired token')
}
