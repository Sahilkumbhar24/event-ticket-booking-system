import 'dotenv/config'
import express from 'express'
import { handleError } from './middlewares/errors'
import { authRoutes } from './routes/authRoutes'

import { eventRoutes } from './routes/eventRoutes'

export const app = express()
app.use(express.json())
app.use('/api/auth', authRoutes)
app.use('/api/events', eventRoutes)
app.use(handleError)
