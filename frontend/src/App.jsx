import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { supabase } from './supabase'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Quiz from './pages/Quiz'
import Results from './pages/Results'
import Learn from './pages/Learn'
import Auth from './pages/Auth'
import Stats from './pages/Stats'
import { currentTheme, applyTheme } from './lib/theme'

export default function App() {
  const [theme, setTheme] = useState(currentTheme)
  const [quizData, setQuizData] = useState(null)
  const [results, setResults] = useState(null)
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return } // env missing: guest-only mode
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setAuthReady(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setAuthReady(true)
    })
    return () => subscription.unsubscribe()
  }, [])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    setTheme(next)
  }

  if (!authReady) return null

  return (
    <BrowserRouter>
      <Navbar theme={theme} toggleTheme={toggleTheme} user={user} />
      <Routes>
        <Route path="/" element={<Home setQuizData={setQuizData} />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/quiz" element={<Quiz quizData={quizData} setResults={setResults} user={user} />} />
        <Route path="/results" element={<Results results={results} />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/stats" element={<Stats user={user} />} />
      </Routes>
    </BrowserRouter>
  )
}