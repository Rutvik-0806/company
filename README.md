# Real-time Support Chat (Customer Widget + Admin Dashboard)

Two-app setup:
- `frontend/`: React + Tailwind chat widget for customers.
- `backend/`: Node/Express + Socket.IO + MongoDB API with admin dashboard and optional OpenAI replies.

## Features
- Floating chat widget with real-time messaging, timestamps, and session persistence.
- AI responses (optional) with typing indicator and AI label.
- Admin login (env-configured), chat list/history, manual replies in real time.
- Toggle AI per chat, see session IDs, basic device/IP capture.

## Prerequisites
- Node.js 18+ and npm.
- MongoDB running locally or remote connection string.
- OpenAI API key (only if you want AI replies).

## Backend setup (`backend/`)
1) Install deps:
```bash
cd backend
npm install
```
2) Create `.env` in `backend/`:
```bash
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/support-chat
ADMIN_USER=admin
ADMIN_PASS=changeme
ADMIN_JWT_SECRET=replace-with-strong-secret
OPENAI_API_KEY=YOUR_KEY_HERE   # required for AI replies
AI_ENABLED_DEFAULT=true        # set false to disable AI globally by default
```
> Keep your real API keys out of source control. Never commit them.

3) Run the API (dev with live reload):
```bash
npm run dev
```
Build for production then run:
```bash
npm run build
npm start
```
4) Admin dashboard: `http://localhost:4000/admin` (uses the credentials above).

## Frontend setup (`frontend/`)
1) Install deps:
```bash
cd frontend
npm install
```
2) Create `.env` in `frontend/`:
```bash
VITE_BACKEND_URL=http://localhost:4000
```
3) Start the dev server:
```bash
npm run dev
```
Then open the shown localhost URL (defaults to 5173).

## How it works
- Each visitor gets a `sessionId` stored in `localStorage`; messages are persisted in MongoDB.
- Socket.IO handles `user_message` (customer) and `admin_message` (dashboard) events.
- If a chat has AI enabled and `OPENAI_API_KEY` is set, the server emits `ai_typing`, calls OpenAI, and broadcasts the AI reply with an AI label.
- Admin endpoints (JWT protected):
  - `POST /api/admin/login` -> `{ token }`
  - `GET /api/admin/chats`
  - `GET /api/admin/chats/:sessionId`
  - `POST /api/admin/chats/:sessionId/toggle-ai` `{ enabled: boolean }`
  - `POST /api/admin/chats/:sessionId/message` `{ content }`
- Admin dashboard uses Socket.IO for live updates and REST for listing/history.

## Quick start (all in one view)
```bash
# Backend
cd backend
npm install
# create backend/.env with the variables above
npm run dev

# Frontend (new shell)
cd frontend
npm install
echo "VITE_BACKEND_URL=http://localhost:4000" > .env
npm run dev
```

Open the frontend, start chatting, and log into `/admin` with the creds you set to reply in real time.

