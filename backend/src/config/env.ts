import dotenv from 'dotenv'

dotenv.config()

export const PORT = process.env.PORT ? Number(process.env.PORT) : 5174
export const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/support-chat'
export const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5174'
export const OPENAI_API_KEY = process.env.OPENAI_API_KEY || ''
export const ADMIN_USER = process.env.ADMIN_USER || 'admin'
export const ADMIN_PASS = process.env.ADMIN_PASS || 'password123'
export const ADMIN_JWT_SECRET =
  process.env.ADMIN_JWT_SECRET || 'hello'
export const AI_ENABLED_DEFAULT =
  process.env.AI_ENABLED_DEFAULT?.toLowerCase() !== 'false'

