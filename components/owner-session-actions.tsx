"use client"

import { useState, type FormEvent } from "react"
import { Check, Pencil, X } from "lucide-react"
import { johannesburgInput, portfolioPath, type SavedBooking } from "@/lib/bookings"
import { useOwnerBookings } from "@/components/owner-bookings-provider"

export function OwnerSessionActions({ booking }: { booking: SavedBooking }) {
  const { refresh } = useOwnerBookings()
  const initial = johannesburgInput(booking.startsAt || booking.requestedStart)
  const [date, setDate] = useState(initial.date), [time, setTime] = useState(initial.time), [minutes, setMinutes] = useState(booking.startsAt && booking.endsAt ? Math.round((Date.parse(booking.endsAt) - Date.parse(booking.startsAt)) / 60000) : 60), [note, setNote] = useState(booking.ownerNote)
  const [editing, setEditing] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(""), [cancel, setCancel] = useState(false)
  const update = async (status: "confirmed" | "cancelled") => {
    setBusy(true); setError("")
    try {
      const start = new Date(`${date}T${time}:00+02:00`)
      if (status === "confirmed" && !Number.isFinite(start.getTime())) throw new Error("Choose a valid date and time.")
      const response = await fetch(portfolioPath(`/api/admin/bookings/${booking.id}`), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, startsAt: status === "confirmed" ? start.toISOString() : booking.startsAt, endsAt: status === "confirmed" ? new Date(start.getTime() + minutes * 60000).toISOString() : booking.endsAt, ownerNote: note }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "The session could not be updated.")
      await refresh(); setEditing(false); setCancel(false)
    } catch (error) { setError(error instanceof Error ? error.message : "The session could not be updated.") }
    finally { setBusy(false) }
  }
  const submit = (event: FormEvent) => { event.preventDefault(); void update("confirmed") }
  if (["cancelled", "ended"].includes(booking.access)) return <p className="muted">{booking.access === "ended" ? "Session ended" : "Cancelled"}</p>
  return <div className="owner-inline-actions">
    {editing ? <form onSubmit={submit}><label>Confirmed date<input required type="date" value={date} onChange={event => setDate(event.target.value)} /></label><label>Time (SAST)<input required type="time" min="09:00" max="18:00" value={time} onChange={event => setTime(event.target.value)} /></label><label>Duration in minutes<input required type="number" min={5} max={180} step={5} value={minutes} onChange={event => setMinutes(Number(event.target.value))} /></label><label>Message to visitor<textarea rows={3} maxLength={1000} value={note} onChange={event => setNote(event.target.value)} placeholder="Optional instructions for the test." /></label><button type="submit" className="button" disabled={busy}><Check size={16} />{busy ? "Saving…" : "Confirm time"}</button><button type="button" className="text-button" onClick={() => setEditing(false)} disabled={busy}>Keep current details</button></form> : <button type="button" className="button booking-edit" onClick={() => setEditing(true)}><Pencil size={16} aria-hidden="true" />{booking.status === "pending" ? "Confirm session" : "Change confirmed time"}</button>}
    {cancel ? <div className="cancel-session"><p>Cancel this request?</p><button type="button" className="text-button" disabled={busy} onClick={() => void update("cancelled")}>Confirm cancellation</button><button type="button" className="text-button" onClick={() => setCancel(false)} disabled={busy}>Keep session</button></div> : <button type="button" className="text-button cancel-request" onClick={() => setCancel(true)}><X size={16} aria-hidden="true" />Cancel request</button>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>
}
