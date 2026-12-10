import React, { useState } from 'react'
import { api } from './api'

export default function Auth({ register, onLogin, message }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const body = Object.fromEntries(new FormData(e.currentTarget))
      const session = await api('/auth/' + (register ? 'register' : 'login'), { method: 'POST', body })
      onLogin(session.token)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <main className="auth"><div className="auth-cover"><div className="brand">Box Office<span>.</span></div>
    <h1>Event tickets</h1></div><form className="auth-form" onSubmit={submit}>
    <h2>{register ? 'Create an account' : 'Welcome back'}</h2>
    {message && <p role="status">{message}</p>}
    <label>Email address<input type="email" name="email" autoComplete="email" required /></label>
    <label>Password<input type="password" name="password" minLength={register ? 8 : 1}
      autoComplete={register ? 'new-password' : 'current-password'} required /></label>
    {error && <p className="error" role="alert">{error}</p>}
    <button disabled={busy}>{busy ? 'Please wait…' : register ? 'Register' : 'Log in'}</button>
    <a href={register ? '#login' : '#register'}>{register ? 'Already registered? Log in' : 'Create an account'}</a>
  </form></main>
}
