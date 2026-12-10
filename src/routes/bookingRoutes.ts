import { Router } from 'express'
import { authenticate } from '../middlewares/auth'
import { history, cancel } from '../controllers/bookingController'

export const bookingRoutes = Router()
bookingRoutes.use(authenticate)
bookingRoutes.get('/me', history)
bookingRoutes.post('/:id/cancel', cancel)
