import { z } from 'zod'

const email = z.string().trim().email().toLowerCase()
const password = z.string().min(1).refine(value => Buffer.byteLength(value) <= 72, {
  message: 'Password must fit within 72 UTF-8 bytes',
})

export const loginSchema = z.object({ email, password })
export const registerSchema = loginSchema.extend({ password: password.min(8) })
export type Credentials = z.infer<typeof loginSchema>
