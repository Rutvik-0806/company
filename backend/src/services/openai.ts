import OpenAI from 'openai'
import { OPENAI_API_KEY } from '../config/env'

const client = OPENAI_API_KEY
  ? new OpenAI({
      apiKey: OPENAI_API_KEY,
    })
  : null

export const isAIAvailable = !!client

export const generateAIResponse = async (prompt: string) => {
  if (!client) {
    throw new Error('OpenAI API key is not configured')
  }

  const completion = await client.responses.create({
    model: 'gpt-4.1-mini',
    input: `You are a concise customer support agent. Reply briefly and helpfully.\nUser: ${prompt}`,
  })

  const text =
    completion.output_text ||
    (Array.isArray(completion.output) &&
      (completion.output as any[])[0]?.content?.[0]?.text?.value) ||
    'Thanks for reaching out! How else can I help?'

  return text.trim()
}

