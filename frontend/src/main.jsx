import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Auth from './Auth'
import Events from './Events'
import Bookings from './Bookings'
import Dialog from './Dialog'
import { identity } from './api'
import './style.css'

function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem('box-office.jwt'))
  const [page, setPage] = useState(() => location.hash.slice(1))
  const [modal, setModal] = useState(null)
  const [message, setMessage] = useState('')
  const [revision, setRevision] = useState(0)
  const [now, setNow] = useState(Date.now)
  const user = identity(token)
  function logout(expired = false) {
    sessionStorage.removeItem('box-office.jwt')
    setToken(null)
    setModal(null)
    setMessage(expired ? 'Your session expired. Please log in again.' : '')
    location.hash = 'login'
  }
  useEffect(() => {
    const change = () => { setPage(location.hash.slice(1)); setModal(null) }
    const expire = () => logout(true)
    window.addEventListener('hashchange', change)
    window.addEventListener('session-expired', expire)
    return () => { window.removeEventListener('hashchange', change); window.removeEventListener('session-expired', expire) }
  }, [])
  useEffect(() => {
    if (!token) return
    const claims = identity(token)
    if (!claims) { logout(true); return }
    const expiry = setTimeout(() => logout(true), claims.exp * 1000 - Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => { clearInterval(timer); clearTimeout(expiry) }
  }, [token])
  if (!user) return <Auth key={page} register={page === 'register'} message={message} onLogin={jwt => {
    if (!identity(jwt)) throw new Error('Invalid session received')
    sessionStorage.setItem('box-office.jwt', jwt)
    setToken(jwt); setMessage(''); location.hash = 'events'
  }} />
  const admin = user.role === 'ADMIN'
  const view = page === 'admin' && admin ? 'admin' : page === 'bookings' ? 'bookings' : 'events'
  function done(msg) {
    setModal(null); setMessage(msg); setRevision(n => n + 1)
  }
  const props = { token, revision, now, open: (action, item) => setModal({ action, item }) }
  return <><header><div className="shell navbar"><a href="#events" className="brand">Box Office<span>.</span></a>
    <nav aria-label="Main navigation">{[['events','Events'],['bookings','My bookings'],...(admin ? [['admin','Admin']] : [])].map(([key,label]) =>
      <a key={key} href={'#' + key} aria-current={view === key ? 'page' : undefined}>{label}</a>)}</nav>
    <button className="signout" onClick={() => logout()}>Sign out</button></div></header>
    <main className="shell content">{message && <p role="status" className="notice">{message}</p>}
      {view === 'bookings' ? <Bookings {...props} /> : <Events done={done} key={view} {...props} admin={view === 'admin'} />}</main>
    {modal && <Dialog {...modal} token={token} now={now} close={() => setModal(null)} done={done} />}</>
}

createRoot(document.getElementById('root')).render(<App />)
