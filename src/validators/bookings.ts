import { z } from 'zod'

const quantity = z.int().positive().max(2_147_483_647)
export const bookSchema = z.object({ tickets: quantity })
export const addSeatsSchema = z.object({ seats: quantity })
