import { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { ADMIN_JWT_SECRET } from '../config/env'

export interface AdminRequest extends Request {
  adminUser?: string
}

export const requireAdmin = (
  req: AdminRequest,
  res: Response,
  next: NextFunction,
) => {
  const auth = req.headers.authorization
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const token = auth.slice('Bearer '.length)

  try {
    const payload = jwt.verify(token, ADMIN_JWT_SECRET) as { user: string }
    req.adminUser = payload.user
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' })
  }
}

