import 'dotenv/config'
import express from 'express'
import path from 'node:path'
import fs from 'node:fs'
import { handleError } from './middlewares/errors'
import { authRoutes } from './routes/authRoutes'

import { bookingRoutes } from './routes/bookingRoutes'
import { eventRoutes } from './routes/eventRoutes'

export const app = express()
app.use(express.json())
app.use('/api/auth', authRoutes)
app.use('/api/events', eventRoutes)
app.use('/api/bookings', bookingRoutes)

const dist = path.resolve(__dirname, '../frontend/dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist))
  app.get(/^\/(?!api(\/|$)).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')))
}
app.use(handleError)
