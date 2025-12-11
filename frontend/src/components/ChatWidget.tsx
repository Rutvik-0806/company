import { useEffect, useMemo, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'

type Sender = 'user' | 'admin' | 'ai'

type ChatMessage = {
  id?: string
  sender: Sender
  content: string
  timestamp: string
  viaAI?: boolean
}

const backendUrl =
  import.meta.env.VITE_BACKEND_URL || window.location.origin || 'http://localhost:4000'

const formatTime = (timestamp: string) =>
  new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

const getSessionId = () => {
  const stored = localStorage.getItem('chat_session_id')
  if (stored) return stored
  const id = crypto.randomUUID()
  localStorage.setItem('chat_session_id', id)
  return id
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [connected, setConnected] = useState(false)
  const [aiThinking, setAiThinking] = useState(false)
  const sessionId = useMemo(getSessionId, [])
  const socketRef = useRef<Socket | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const socket = io(backendUrl, {
      transports: ['websocket'],
      autoConnect: false,
      auth: {
        sessionId,
        role: 'user',
      },
    })

    socket.on('connect', () => setConnected(true))
    socket.on('disconnect', () => setConnected(false))

    socket.on('session_history', (history: ChatMessage[]) => {
      setMessages(history)
    })

    socket.on('message', (message: ChatMessage) => {
      setMessages((prev) => {
        const exists = prev.some(
          (m) =>
            m.content === message.content &&
            m.sender === message.sender &&
            m.timestamp === message.timestamp,
        )
        return exists ? prev : [...prev, message]
      })
      setAiThinking(false)
    })

    socket.on('ai_typing', () => setAiThinking(true))
    socket.on('ai_done', () => setAiThinking(false))

    socket.connect()
    socketRef.current = socket

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [sessionId])

  useEffect(() => {
    if (!listRef.current) return
    listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages, aiThinking])

  const sendMessage = () => {
    const content = input.trim()
    if (!content || !socketRef.current) return

    socketRef.current.emit('user_message', { content })
    setInput('')
  }

  const toggleOpen = () => {
    setOpen((prev) => !prev)
  }

  return (
    <>
      <button
        onClick={toggleOpen}
        className="fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg transition hover:scale-105 hover:bg-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-300"
        aria-label="Open chat"
      >
        💬
      </button>

      {open && (
        <div className="fixed bottom-24 right-6 w-full max-w-md rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
          <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-indigo-500">
                pop support
              </p>
              <h3 className="text-lg font-semibold text-slate-800">
                Customer Chatbot
              </h3>
              <p className="text-xs text-slate-500">
                Session: <span className="font-mono">{sessionId.slice(-8)}</span>
              </p>
            </div>
            <span
              className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${
                connected
                  ? 'bg-green-50 text-green-700 ring-1 ring-green-100'
                  : 'bg-amber-50 text-amber-700 ring-1 ring-amber-100'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-current" />
              {connected ? 'Online' : 'Reconnecting'}
            </span>
          </header>

          <div
            ref={listRef}
            className="flex max-h-[420px] min-h-[260px] flex-col gap-3 overflow-y-auto bg-slate-50 px-4 py-3"
          >
            {messages.length === 0 && (
              <div className="rounded-lg bg-white px-3 py-2 text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">
                Ask anything about your order or account. An agent or AI helper
                will respond here.
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={`${msg.timestamp}-${idx}`}
                className={`flex ${
                  msg.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {(() => {
                  const bubbleStyles =
                    msg.sender === 'user'
                      ? 'bg-indigo-600 text-white ring-indigo-500'
                      : msg.sender === 'ai'
                        ? 'bg-white text-slate-800 ring-indigo-100'
                        : 'bg-white text-slate-800 ring-slate-200'
                  const textColor =
                    msg.sender === 'user' ? 'text-white' : 'text-slate-800'
                  return (
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm shadow-sm ring-1 ${bubbleStyles}`}
                    >
                      <div className="flex items-center gap-2 text-xs text-slate-300">
                        <span
                          className={`font-semibold ${
                            msg.sender === 'user'
                              ? 'text-white/90'
                              : 'text-slate-700'
                          }`}
                        >
                          {msg.sender === 'user'
                            ? 'You'
                            : msg.sender === 'admin'
                              ? 'Support'
                              : 'AI'}
                        </span>
                        <span
                          className={`text-[10px] ${
                            msg.sender === 'user'
                              ? 'text-white/80'
                              : 'text-slate-500'
                          }`}
                        >
                          {formatTime(msg.timestamp)}
                        </span>
                        {msg.viaAI && (
                          <span
                            className={`rounded-full px-2 py-[2px] text-[10px] uppercase tracking-wide ${
                              msg.sender === 'user'
                                ? 'bg-white/20 text-white'
                                : 'bg-indigo-50 text-indigo-700'
                            }`}
                          >
                            AI
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-1 whitespace-pre-wrap leading-relaxed ${textColor}`}
                      >
                        {msg.content}
                      </p>
                    </div>
                  )
                })()}
              </div>
            ))}

            {aiThinking && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
                AI is thinking...
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 bg-white px-4 py-3">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message"
                className="h-12 flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 shadow-inner transition focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendMessage()
                  }
                }}
              />
              <button
                onClick={sendMessage}
                className="inline-flex h-12 items-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-md transition hover:bg-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-slate-300"
                disabled={!input.trim()}
              >
                Send
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              You may see AI-generated responses labeled as AI.
            </p>
          </div>
        </div>
      )}
    </>
  )
}

