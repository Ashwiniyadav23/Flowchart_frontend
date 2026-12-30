import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { api } from './api'
import Admin from './Admin'
import Student from './Student'
import './styles.css'

function App() {
  const [role, setRole] = useState(sessionStorage.role)
  const [name, setName] = useState(sessionStorage.name)
  const [error, setError] = useState('')
  const [loginRole, setLoginRole] = useState('student')
  const [registering, setRegistering] = useState(false)
  async function authenticate(e) {
    e.preventDefault()
    setError('')
    try {
      const u = await api(registering ? '/auth/register' : '/auth/login', 'POST', Object.fromEntries(new FormData(e.target)))
      sessionStorage.token = u.token; sessionStorage.role = u.role; sessionStorage.name = u.name
      setRole(u.role); setName(u.name)
    } catch (x) { setError(x.message) }
  }
  if (!role) return <main className="auth-page">
    <section className="auth-card">
      <div className="brand-mark">F</div>
      <p className="eyebrow">Flowchart Assessment</p>
      <h1>{registering ? 'Create your account' : 'Welcome back'}</h1>
      <p className="muted">{registering ? 'Register as a student to access assessments.' : 'Sign in to continue to your workspace.'}</p>
      <div className="role-switch" aria-label="Account type">
        <button type="button" className={loginRole === 'student' ? 'active' : ''} onClick={() => { setLoginRole('student'); setRegistering(false); setError('') }}>Student</button>
        <button type="button" className={loginRole === 'admin' ? 'active' : ''} onClick={() => { setLoginRole('admin'); setRegistering(false); setError('') }}>Admin</button>
      </div>
      <form onSubmit={authenticate}>
        {registering && <label>Your name<input name="name" type="text" placeholder="Full name" autoComplete="name" required /></label>}
        <label>Email address<input name="email" type="email" placeholder={loginRole === 'admin' ? 'admin@flowchart.com' : 'student@flowchart.com'} required /></label>
        <label>Password<input name="password" type="password" minLength={registering ? 8 : undefined} placeholder={registering ? 'At least 8 characters' : 'Enter your password'} autoComplete={registering ? 'new-password' : 'current-password'} required /></label>
        <button className="primary full">{registering ? 'Create student account' : 'Sign in'}</button>
        <p className="error">{error}</p>
      </form>
      {loginRole === 'student' && <p className="auth-toggle">
        {registering ? 'Already registered?' : 'New student?'}{' '}
        <button type="button" className="link-button" onClick={() => { setRegistering(value => !value); setError('') }}>
          {registering ? 'Sign in' : 'Create an account first'}
        </button>
      </p>}
    </section>
  </main>
  return <main className="app-shell">
    <header className="topbar">
      <div><div className="brand-mark small">F</div><strong>Flowchart Assessment</strong></div>
      <div className="profile"><span>{name}</span><button className="secondary" onClick={() => { sessionStorage.clear(); setRole(); setName() }}>Sign out</button></div>
    </header>
    <div className="workspace">
      {role === 'admin' ? <Admin /> : <Student />}
    </div>
  </main>
}
createRoot(document.getElementById('root')).render(<App />)
