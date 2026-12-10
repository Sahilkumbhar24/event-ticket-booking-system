import type { Request, Response } from 'express'
import type { Booking } from '@prisma/client'
import * as bookings from '../services/bookingService'
import { bookSchema, addSeatsSchema } from '../validators/bookings'
import { idSchema } from '../validators/events'

function serialize(booking: Booking) {
  return { ...booking, totalPrice: booking.totalPrice.toString() }
}

export async function book(req: Request, res: Response) {
  const { tickets } = bookSchema.parse(req.body)
  const booking = await bookings.book(idSchema.parse(req.params.id), res.locals.identity.userId, tickets)
  res.status(201).json(serialize(booking))
}

export async function addSeats(req: Request, res: Response) {
  const { seats } = addSeatsSchema.parse(req.body)
  res.json(await bookings.addSeats(idSchema.parse(req.params.id), seats))
}

export async function history(_req: Request, res: Response) {
  const rows = await bookings.history(res.locals.identity.userId)
  res.json(rows.map(serialize))
}

export async function cancel(req: Request, res: Response) {
  const booking = await bookings.cancel(idSchema.parse(req.params.id), res.locals.identity.userId)
  res.json(serialize(booking))
}
