import React from 'react'
import { date, money, useList } from './api'
import { Results } from './Events'

export default function Bookings({ token, revision, open, now }) {
  const result = useList('/bookings/me', token, revision)
  return <><div className="heading"><h1>My bookings</h1></div>
    <Results result={result} empty="Your bookings will appear here after you reserve tickets.">
    {items => <div className="booking-list">{items.map(item => <article className="reservation" key={item.id}>
      <div><small className="status">{item.status}</small><h2>{item.event.name}</h2>
        <p>{item.event.venue} · {date(item.event.dateTime)}</p><p>Booked {date(item.bookedAt)}</p></div>
      <div><strong>{money(item.totalPrice)} total</strong><small>{item.tickets} ticket{item.tickets === 1 ? '' : 's'}</small>
      {item.status === 'CONFIRMED' && Date.parse(item.event.dateTime) > now &&
        <button className="secondary" onClick={() => open('cancel', item)}>Cancel</button>}</div>
    </article>)}</div>}</Results></>
}
