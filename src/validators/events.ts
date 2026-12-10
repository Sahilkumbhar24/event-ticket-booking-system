import { z } from 'zod'

const text = z.string().trim().min(1)
const amount = z.int().min(0).max(2_147_483_647)
const timestamp = z.iso.datetime({ offset: true }).transform(value => new Date(value))
const priceQuery = z.string().regex(/^\d+$/).transform(Number).pipe(amount)
const dateBound = (end: boolean) => z.union([
  timestamp,
  z.iso.date().transform(value => new Date(value + (end ? 'T23:59:59.999Z' : 'T00:00:00Z'))),
])

export const idSchema = priceQuery.pipe(z.number().positive())
export const eventSchema = z.object({
  eventCode: text, name: text, venue: text, category: text,
  dateTime: timestamp, ticketPrice: amount, seatsAvailable: amount,
})

export const updateSchema = eventSchema.extend({
  seatsAvailable: amount.optional(),
  expectedSeatsAvailable: amount.optional(),
})

export const searchSchema = z.object({
  name: text.optional(), venue: text.optional(), category: text.optional(),
  startDate: dateBound(false).optional(), endDate: dateBound(true).optional(),
  minPrice: priceQuery.optional(), maxPrice: priceQuery.optional(),
}).refine(q => !q.startDate || !q.endDate || q.startDate <= q.endDate, 'Invalid date range')
  .refine(q => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, 'Invalid price range')

export type EventInput = z.infer<typeof eventSchema>
export type EventSearch = z.infer<typeof searchSchema>
