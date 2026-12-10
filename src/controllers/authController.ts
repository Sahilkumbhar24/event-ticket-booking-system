import type { Request, Response } from 'express'
import * as authService from '../services/authService'
import { loginSchema, registerSchema } from '../validators/auth'

export async function register(req: Request, res: Response) {
  res.status(201).json(await authService.register(registerSchema.parse(req.body)))
}

export async function login(req: Request, res: Response) {
  res.json(await authService.login(loginSchema.parse(req.body)))
}
