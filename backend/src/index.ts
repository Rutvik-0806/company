import http from 'http'
import path from 'path'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { Server } from 'socket.io'
import { randomUUID } from 'crypto'
import jwt from 'jsonwebtoken'
import {
  CLIENT_ORIGIN,
  PORT,
  AI_ENABLED_DEFAULT,
  ADMIN_JWT_SECRET,
} from './config/env'
import { connectToDatabase } from './db/connection'
import { ChatSession, type ChatSessionDocument } from './models/ChatSession'
import { createAdminRouter } from './routes/admin'
import { generateAIResponse, isAIAvailable } from './services/openai'

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST'],
    credentials: true,
  },
})

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  }),
)
app.use(express.json())
app.use(cookieParser())

app.get('/health', (_req, res) => res.json({ status: 'ok' }))

app.use('/api/admin', createAdminRouter(io))

app.use(
  '/admin',
  express.static(path.join(process.cwd(), 'public'), {
    index: 'admin.html',
  }),
)

io.on('connection', (socket) => {
  const { role, sessionId: rawSessionId, token } = (socket.handshake
    .auth || {}) as {
    role?: string
    sessionId?: string
    token?: string
  }

  const ip = socket.handshake.address
  const userAgent = socket.handshake.headers['user-agent']

  if (role === 'admin') {
    if (!token) {
      socket.emit('unauthorized')
      return socket.disconnect(true)
    }

    try {
      const payload = jwt.verify(token, ADMIN_JWT_SECRET) as { user: string }
      socket.data.adminUser = payload.user
    } catch {
      socket.emit('unauthorized')
      return socket.disconnect(true)
    }

    // Admin sockets join their own room for notifications.
    socket.join('admins')
    socket.data.role = 'admin'
    socket.data.token = token
    socket.emit('admin_ready')

    socket.on(
      'admin_message',
      async ({ sessionId, content }: { sessionId?: string; content?: string }) => {
        if (!sessionId || !content) return

        const chat = await ChatSession.findOne({ sessionId })
        if (!chat) return

        const message = {
          sender: 'admin' as const,
          content,
          timestamp: new Date(),
        }

        chat.messages.push(message)
        await chat.save()

        io.to(`session:${sessionId}`).emit('message', {
          ...message,
          sessionId,
          timestamp: message.timestamp.toISOString(),
        })
        io.to('admins').emit('chat_updated', { sessionId })
      },
    )

    socket.on('subscribe_session', (sessionId: string) => {
      if (!sessionId) return
      socket.join(`session:${sessionId}`)
    })

    return
  }

  // Default to user socket
  const sessionId = typeof rawSessionId === 'string' ? rawSessionId : randomUUID()

  const ensureChat = async (): Promise<ChatSessionDocument> => {
    const existing = await ChatSession.findOne({ sessionId })
    if (existing) return existing

    const created = await ChatSession.create({
      sessionId,
      userAgent: userAgent || undefined,
      ip: ip || undefined,
      aiEnabled: AI_ENABLED_DEFAULT,
      messages: [],
    } as any)

    return created as unknown as ChatSessionDocument
  }

  const joinUserSession = async () => {
    const chat = await ensureChat()
    socket.join(`session:${sessionId}`)
    socket.emit(
      'session_history',
      chat.messages.map((m) => ({
        sender: m.sender,
        content: m.content,
        viaAI: m.viaAI,
        timestamp: m.timestamp.toISOString(),
      })),
    )
  }

  joinUserSession().catch((err) =>
    console.error('Failed to join user session', err),
  )

  socket.on('user_message', async ({ content }: { content?: string }) => {
    if (!content?.trim()) return
    const chat = await ensureChat()
    const message = {
      sender: 'user' as const,
      content: content.trim(),
      timestamp: new Date(),
    }

    chat.messages.push(message)
    await chat.save()

    io.to(`session:${sessionId}`).emit('message', {
      ...message,
      sessionId,
      timestamp: message.timestamp.toISOString(),
    })
    io.to('admins').emit('chat_updated', { sessionId })

    if (chat.aiEnabled && isAIAvailable) {
      io.to(`session:${sessionId}`).emit('ai_typing')
      try {
        const reply = await generateAIResponse(content.trim())
        const aiMessage = {
          sender: 'ai' as const,
          content: reply,
          viaAI: true,
          timestamp: new Date(),
        }
        chat.messages.push(aiMessage)
        await chat.save()

        io.to(`session:${sessionId}`).emit('message', {
          ...aiMessage,
          sessionId,
          timestamp: aiMessage.timestamp.toISOString(),
        })
      } catch (error) {
        console.error('AI response failed', error)
      } finally {
        io.to(`session:${sessionId}`).emit('ai_done')
      }
    }
  })
})

const start = async () => {
  await connectToDatabase()
  server.listen(PORT, () => {
    console.log(`API running on http://localhost:${PORT}`)
  })
}

start().catch((err) => {
  console.error('Failed to start server', err)
  process.exit(1)
})

