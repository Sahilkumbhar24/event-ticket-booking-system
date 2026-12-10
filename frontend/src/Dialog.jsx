import React, { useEffect, useRef, useState } from 'react'
import { api, money } from './api'

const titles = { book: 'Book tickets', cancel: 'Cancel booking', edit: 'Edit event', create: 'Create event', seats: 'Add seats', delete: 'Delete event' }
function EventFields({ event }) {
  const time = event && new Date(event.dateTime)
  const local = time && new Date(time.getTime() - time.getTimezoneOffset() * 60000).toISOString().slice(0,23)
  return <div className="form-grid">{[
    ['eventCode','Event code','text',event?.eventCode], ['name','Event name','text',event?.name],
    ['venue','Venue','text',event?.venue], ['category','Category','text',event?.category],
    ['dateTime','Starts (local time)','datetime-local',local,'0.001'],
    ['price','Ticket price ($)','number',event && event.ticketPrice / 100,'.01'],
    ['seatsAvailable','Seats available','number',event?.seatsAvailable,'1'],
  ].map(([name,label,type,value,step]) => <label key={name}>{label}<input required name={name} type={type}
    defaultValue={value} step={step} min={type === 'number' ? 0 : undefined} /></label>)}</div>
}

export default function Dialog({ action, item, token, close, done, now }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [count, setCount] = useState('1')
  useEffect(() => { ref.current.showModal() }, [])
  const editing = action === 'edit' || action === 'create'
  const booking = action === 'book'
  const started = booking && now >= Date.parse(item.dateTime)
  async function submit(e) {
    e.preventDefault()
    if (busy || (booking && (Date.now() >= Date.parse(item.dateTime) || item.seatsAvailable === 0))) return
    const data = Object.fromEntries(new FormData(e.currentTarget))
    const base = '/events/' + item?.id
    let path, method = 'POST', body
    if (editing) {
      path = item ? base : '/events'
      method = item ? 'PUT' : 'POST'
      const { price, seatsAvailable, ...fields } = data
      body = { ...fields, dateTime: new Date(fields.dateTime).toISOString(),
        ...(item && Number(seatsAvailable) === item.seatsAvailable ? {} : {
          seatsAvailable: Number(seatsAvailable), expectedSeatsAvailable: item?.seatsAvailable,
        }), ticketPrice: Math.round(Number(price) * 100) }
    } else if (booking) {
      path = base + '/book'
      body = { tickets: Number(count) }
    } else if (action === 'seats') {
      path = base + '/add-seats'
      body = { seats: Number(count) }
    } else if (action === 'cancel') path = '/bookings/' + item.id + '/cancel'
    else { path = base; method = 'DELETE' }
    setBusy(true)
    setError('')
    try {
      await api(path, { token, method, body })
      done({ book: 'Booking confirmed.', cancel: 'Booking cancelled.', seats: 'Seats added.',
        delete: 'Event deleted.', edit: 'Event updated.', create: 'Event created.' }[action])
    } catch (err) { setError(err.message); setBusy(false) }
  }
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={e => { e.preventDefault(); if (!busy) close() }}>
    <h2 id="dialog-title">{titles[action]}</h2>
    {item && !editing && <p>{item.name || item.event?.name}</p>}
    <form onSubmit={submit}>{editing && <EventFields event={item} />}
      {(booking || action === 'seats') && <label>{booking ? 'Tickets' : 'Seats to add'}<input required type="number"
        step="1" min="1" max={booking ? item.seatsAvailable : 2147483647} value={count} onChange={e => setCount(e.target.value)} /></label>}
      {booking && Number.isSafeInteger(Number(count)) && Number(count) > 0 && <p>Total <strong>{money(BigInt(item.ticketPrice) * BigInt(Number(count)))}</strong></p>}
      {action === 'cancel' && <p>Cancelling returns your tickets to the available seats.</p>}
      {action === 'delete' && <p>Remove this event from the calendar?</p>}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions"><button type="button" className="secondary" disabled={busy} onClick={close}>Back</button>
        <button disabled={busy || started || (booking && item.seatsAvailable === 0)}>{booking && item.seatsAvailable === 0 && !started ? 'Sold Out' : started ? 'Event Started' : busy ? 'Saving…' : titles[action]}</button></div>
    </form></dialog>
}
