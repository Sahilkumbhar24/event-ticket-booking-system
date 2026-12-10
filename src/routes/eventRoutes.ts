import { Router } from 'express'
import * as events from '../controllers/eventController'
import { authenticate, requireAdmin } from '../middlewares/auth'

export const eventRoutes = Router()
eventRoutes.use(authenticate)
eventRoutes.get('/', events.list)
eventRoutes.get('/search', events.search)
eventRoutes.post('/', requireAdmin, events.create)
eventRoutes.put('/:id', requireAdmin, events.update)
eventRoutes.delete('/:id', requireAdmin, events.remove)
