import '@fontsource-variable/schibsted-grotesk'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { CreatePoll } from './pages/CreatePoll'
import { NotFound } from './pages/NotFound'
import { PollPage } from './pages/PollPage'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <header className="topbar">
        <Link to="/" className="brand">
          <svg viewBox="0 0 20 16" aria-hidden="true">
            <path d="M2 2h16M2 8h11M2 14h6" />
          </svg>
          AskIt
        </Link>
        <Link to="/" className="topbar-link">
          Nova enquete
        </Link>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<CreatePoll />} />
          <Route path="/enquete/:id" element={<PollPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </BrowserRouter>
  </StrictMode>,
)
