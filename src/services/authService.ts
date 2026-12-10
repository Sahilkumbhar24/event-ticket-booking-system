import bcrypt from 'bcryptjs'
import { Prisma, type User } from '@prisma/client'
import { prisma } from '../db'
import { HttpError } from '../middlewares/errors'
import type { Credentials } from '../validators/auth'
import { signToken } from './token'

function session({ id, email, role }: User) {
  return { user: { id, email, role }, token: signToken({ userId: id, role }) }
}

export async function register({ email, password }: Credentials) {
  const passwordHash = await bcrypt.hash(password, 12)
  try {
    return session(await prisma.user.create({ data: { email, passwordHash } }))
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new HttpError(409, 'Email is already registered')
    }
    throw error
  }
}

export async function login({ email, password }: Credentials) {
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Invalid email or password')
  }
  return session(user)
}
