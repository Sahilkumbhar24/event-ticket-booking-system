import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

export const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)
  if (error instanceof ZodError) {
    res.status(400).json({ error: 'Invalid request', issues: error.issues.map(issue => ({
      field: issue.path.join('.'), message: issue.message,
    })) })
    return
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message })
    return
  }
  if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
    res.status(error.status).json({ error: error.status === 413 ? 'Request body too large' : 'Invalid JSON' })
    return
  }
  res.status(500).json({ error: 'Internal server error' })
}
