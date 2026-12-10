import React, { useEffect, useState } from 'react'
import Dialog from './Dialog'
import { date, money, useList } from './api'

export function Results({ result, empty, children }) {
  if (result.error) return <p role="alert" className="error">{result.error}</p>
  if (!result.items) return <p role="status">Loading…</p>
  if (!result.items.length) return <p className="empty">{empty}</p>
  return children(result.items)
}

const fields = [
  ['name','Event name','search'], ['venue','Venue','search'], ['category','Category','search'],
  ['startDate','From (UTC)','date'], ['endDate','Through (UTC)','date'],
  ['minPrice','Min price ($)','number'], ['maxPrice','Max price ($)','number'],
]

export default function Events({ token, revision, admin, open, now, done }) {
  const [selected, setSelected] = useState(null)
  const [filters, setFilters] = useState({})
  const [query, setQuery] = useState('')
  useEffect(() => {
    const params = new URLSearchParams()
    for (const [key,value] of Object.entries(filters)) {
      if (value.trim()) params.set(key, key.endsWith('Price') ? String(Math.round(Number(value) * 100)) : value.trim())
    }
    const timeout = setTimeout(() => setQuery(params.toString()), 250)
    return () => clearTimeout(timeout)
  }, [filters])
  const path = admin ? '/events/manage' : query ? '/events/search?' + query : '/events'
  const result = useList(path, token, revision, 5000)
  const liveEvent = result.items?.find(item => item.id === selected)
  return <>
    <div className="heading"><h1>{admin ? 'Manage events' : 'Upcoming events'}</h1>
      {admin && <button onClick={() => open('create')}>+ New event</button>}</div>
    {!admin && <section aria-label="Search events" className="filters">{fields.map(([key,label,type]) =>
      <label key={key}>{label}<input type={type} value={filters[key] || ''} min={type === 'number' ? 0 : undefined}
        step={type === 'number' ? '.01' : undefined}
        onChange={e => setFilters({ ...filters, [key]: e.target.value })} /></label>)}
      <button className="secondary" onClick={() => setFilters({})}>Clear filters</button></section>}
    <Results result={result} empty={admin ? 'No events yet. Create the first event above.' : 'No upcoming events match your search.'}>
      {items => <div className="cards">{items.map(event => {
        const disabledLabel = Date.parse(event.dateTime) <= now ? 'Event Started' : event.seatsAvailable === 0 ? 'Sold Out' : ''
        return <article key={event.id} className="ticket"><div className="strip"><span>{event.category}</span><span>{event.eventCode}</span></div>
          <div className="ticket-body"><h2>{event.name}</h2><p>{event.venue}</p><p>{date(event.dateTime)}</p>
          <div className="ticket-foot"><div><strong>{money(event.ticketPrice)}</strong><small>{event.seatsAvailable} seats available</small></div>
          {!admin && <button disabled={!!disabledLabel} onClick={() => { if (Date.now() < Date.parse(event.dateTime)) setSelected(event.id) }}>{disabledLabel || 'Book'}</button>}</div>
          {admin && <div className="actions"><button onClick={() => open('edit', event)}>Edit</button>
            <button onClick={() => open('seats', event)}>Add seats</button>
            <button className="secondary" onClick={() => open('delete', event)}>Delete</button></div>}</div></article>
      })}</div>}</Results>
    {liveEvent && <Dialog action="book" item={liveEvent} token={token} now={now}
      close={() => setSelected(null)} done={msg => { setSelected(null); done(msg) }} />}
  </>
}
