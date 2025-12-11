import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { Server } from 'socket.io'
import { ADMIN_JWT_SECRET, ADMIN_PASS, ADMIN_USER } from '../config/env'
import { requireAdmin } from '../middleware/adminAuth'
import { ChatSession } from '../models/ChatSession'

export const createAdminRouter = (io: Server) => {
  const router = Router()

  router.post('/login', async (req, res) => {
    const { username, password } = req.body as {
      username?: string
      password?: string
    }

    if (username !== ADMIN_USER || password !== ADMIN_PASS) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const token = jwt.sign({ user: username }, ADMIN_JWT_SECRET, {
      expiresIn: '12h',
    })
    return res.json({ token })
  })

  router.get('/chats', requireAdmin, async (_req, res) => {
    const chats = await ChatSession.find({}, 'sessionId updatedAt aiEnabled')
      .sort({ updatedAt: -1 })
      .lean()
      .exec()
    return res.json(chats)
  })

  router.get('/chats/:sessionId', requireAdmin, async (req, res) => {
    const chat = await ChatSession.findOne(
      { sessionId: req.params.sessionId ?? '' } as any,
      'sessionId messages aiEnabled updatedAt',
    ).lean()

    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' })
    }

    return res.json(chat)
  })

  router.post('/chats/:sessionId/toggle-ai', requireAdmin, async (req, res) => {
    const { enabled } = req.body as { enabled?: boolean }
    const chat = await ChatSession.findOneAndUpdate(
      { sessionId: req.params.sessionId ?? '' } as any,
      { aiEnabled: Boolean(enabled) },
      { new: true },
    ).lean()

    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' })
    }

    return res.json({ sessionId: chat.sessionId, aiEnabled: chat.aiEnabled })
  })

  router.post('/chats/:sessionId/message', requireAdmin, async (req, res) => {
    const { content } = req.body as { content?: string }
    if (!content) return res.status(400).json({ error: 'Content required' })

    const chat = await ChatSession.findOne({
      sessionId: req.params.sessionId ?? '',
    } as any)
    if (!chat) return res.status(404).json({ error: 'Chat not found' })

    const message = {
      sender: 'admin' as const,
      content,
      timestamp: new Date(),
    }

    chat.messages.push(message)
    await chat.save()

    io.to(`session:${chat.sessionId}`).emit('message', {
      ...message,
      sessionId: chat.sessionId,
      timestamp: message.timestamp.toISOString(),
    })
    io.to('admins').emit('chat_updated', { sessionId: chat.sessionId })

    return res.json({ ok: true })
  })

  return router
}

