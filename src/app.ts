import 'dotenv/config'
import express from 'express'
import { handleError } from './middlewares/errors'
import { authRoutes } from './routes/authRoutes'

import { bookingRoutes } from './routes/bookingRoutes'
import { eventRoutes } from './routes/eventRoutes'

export const app = express()
app.use(express.json())
app.use('/api/auth', authRoutes)
app.use('/api/events', eventRoutes)
app.use('/api/bookings', bookingRoutes)
app.use(handleError)
