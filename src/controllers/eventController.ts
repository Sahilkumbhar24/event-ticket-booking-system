import type { Request, Response } from 'express'
import * as events from '../services/eventService'
import { eventSchema, idSchema, searchSchema, updateSchema } from '../validators/events'

export async function create(req: Request, res: Response) {
  const event = await events.create(eventSchema.parse(req.body))
  res.status(201).json(event)
}

export async function list(_req: Request, res: Response) {
  res.json(await events.upcoming())
}

export async function search(req: Request, res: Response) {
  res.json(await events.upcoming(searchSchema.parse(req.query)))
}

export async function update(req: Request, res: Response) {
  res.json(await events.update(idSchema.parse(req.params.id), updateSchema.parse(req.body)))
}

export async function remove(req: Request, res: Response) {
  await events.remove(idSchema.parse(req.params.id))
  res.status(204).end()
}

export async function manage(_req: Request, res: Response) {
  res.json(await events.listAll())
}
