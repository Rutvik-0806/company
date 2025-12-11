import { Schema, model, Document } from 'mongoose'

export type Sender = 'user' | 'admin' | 'ai'

export interface Message {
  sender: Sender
  content: string
  timestamp: Date
  viaAI?: boolean
}

export interface ChatSessionDocument extends Document {
  sessionId: string
  userAgent?: string
  ip?: string
  aiEnabled: boolean
  messages: Message[]
  createdAt: Date
  updatedAt: Date
}

const MessageSchema = new Schema<Message>(
  {
    sender: { type: String, required: true },
    content: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    viaAI: { type: Boolean, default: false },
  },
  { _id: false },
)

const ChatSessionSchema = new Schema<ChatSessionDocument>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    userAgent: String,
    ip: String,
    aiEnabled: { type: Boolean, default: true },
    messages: [MessageSchema],
  },
  { timestamps: true },
)

export const ChatSession = model<ChatSessionDocument>(
  'ChatSession',
  ChatSessionSchema,
)

