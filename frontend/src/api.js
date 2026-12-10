import { useEffect, useState } from 'react'

export function identity(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    if (payload.exp * 1000 > Date.now() && ['USER','ADMIN'].includes(payload.role)) return payload
  } catch {}
  return null
}

export async function api(path, { token, method = 'GET', body, signal } = {}) {
  const response = await fetch('/api' + path, {
    method, signal, headers: {
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(body && { 'Content-Type': 'application/json' }),
    }, body: body && JSON.stringify(body),
  })
  if (response.status === 204) return null
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    if (token && response.status === 401) window.dispatchEvent(new Event('session-expired'))
    const details = data.issues?.map(issue => [issue.field, issue.message].filter(Boolean).join(': ')).join('. ')
    throw new Error(details || data.error || 'Request failed (' + response.status + ')')
  }
  return data
}

export function useList(path, token, revision, refreshMs = 0) {
  const [result, setResult] = useState({})
  useEffect(() => {
    const controller = new AbortController()
    let pending = false
    async function refresh() {
      if (pending || controller.signal.aborted) return
      pending = true
      await api(path, { token, signal: controller.signal }).then(items => {
      if (!controller.signal.aborted) setResult({ path, revision, items })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ path, revision, error: error.message })
    })
      pending = false
    }
    refresh()
    const timer = refreshMs ? setInterval(refresh, refreshMs) : undefined
    window.addEventListener('focus', refresh)
    return () => {
      controller.abort()
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [path, token, revision, refreshMs])
  return result.path === path && result.revision === revision ? result : {}
}

export const date = value => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
export function money(value) {
  const cents = BigInt(value)
  return '$' + (cents / 100n).toLocaleString() + '.' + String(cents % 100n).padStart(2, '0')
}
