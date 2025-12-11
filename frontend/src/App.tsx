import ChatWidget from './components/ChatWidget'

function App() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 text-slate-900">
      <header className="mx-auto max-w-5xl px-6 py-12">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-indigo-500">
              pop support
            </p>
            <h1 className="mt-2 text-4xl font-semibold tracking-tight">
              Customer Chatbot Interface
            </h1>
            <p className="mt-3 max-w-2xl text-lg text-slate-600">
              Real-time messaging with optional AI assistance. Open the widget
              in the bottom-right corner to start chatting.
            </p>
          </div>
          <div className="rounded-full bg-white px-4 py-2 shadow-sm ring-1 ring-slate-200">
            <span className="text-sm font-medium text-slate-700">
              Status: Live demo
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-xl font-semibold text-slate-800">How it works</h2>
            <ul className="mt-4 space-y-2 text-slate-600">
              <li>• Messages are delivered instantly via Socket.IO.</li>
              <li>• Each visitor gets a unique session ID stored locally.</li>
              <li>• Admins can view and reply in real time from the dashboard.</li>
              <li>• Optional AI replies are clearly labeled.</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-xl font-semibold text-slate-800">Tech stack</h2>
            <ul className="mt-4 space-y-2 text-slate-600">
              <li>• React + Vite + TypeScript</li>
              <li>• Tailwind CSS for styling</li>
              <li>• Socket.IO for real-time updates</li>
              <li>• Node, Express, MongoDB backend</li>
            </ul>
          </div>
        </div>
      </main>

      <ChatWidget />
    </div>
  )
}

export default App
