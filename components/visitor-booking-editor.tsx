"use client"

import { useState, type FormEvent } from "react"
import { BookingEmailFields } from "@/components/booking-email-fields"
import { Check } from "lucide-react"
import { johannesburgInput, portfolioPath, type SavedBooking } from "@/lib/bookings"
import { BookingTimeFields, useBookingTimes } from "@/components/booking-time-fields"

export function VisitorBookingEditor({ booking, onSaved, onClose, onSavingChange }: { booking: SavedBooking; onSaved: (booking: SavedBooking) => void; onClose: () => void; onSavingChange: (saving: boolean) => void }) {
  const initial = johannesburgInput(booking.startsAt || booking.requestedStart)
  const [date, setDate] = useState(initial.date), [time, setTime] = useState(initial.time), [interests, setInterests] = useState(booking.interests)
  const [email, setEmail] = useState(booking.email || ""), [reminderMinutes, setReminderMinutes] = useState<30 | 60>(booking.reminderMinutes || 60)
  const [busy, setBusy] = useState(false), [error, setError] = useState("")
  const [revision] = useState(booking.updatedAt)
  const availability = useBookingTimes(date, time, setTime, busy, booking.id)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy || availability.loading || availability.error || !availability.slots.some(slot => slot.time === time && slot.available)) return
    setBusy(true); onSavingChange(true); setError("")
    try {
      const response = await fetch(portfolioPath(`/api/bookings/${booking.id}`), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date, time, interests, email, reminderMinutes, updatedAt: revision }) })
      const result = await response.json()
      if (!response.ok) { if (response.status === 409) availability.reload(); throw new Error(result.error || "Your booking could not be changed.") }
      onSaved(result.booking)
    } catch (error) { setError(error instanceof Error ? error.message : "Your booking could not be changed. Please try again.") }
    finally { setBusy(false); onSavingChange(false) }
  }
  return <form className="visitor-booking-editor" onSubmit={submit} aria-busy={busy}>
    <h4>Change your booking</h4><p>Choose a new time or update what you want to test. Saving sends the request back to Muhle for confirmation and releases the previous time.</p>
    <fieldset disabled={busy}><BookingTimeFields date={date} time={time} onDateChange={setDate} onTimeChange={setTime} availability={availability} disabled={busy} />
      <label>What would you like to test?<textarea required minLength={10} maxLength={2000} rows={4} value={interests} onChange={event => setInterests(event.target.value)} /></label>
      <BookingEmailFields email={email} reminderMinutes={reminderMinutes} onEmailChange={setEmail} onReminderChange={setReminderMinutes} disabled={busy} />
      <div className="visitor-edit-actions"><button type="submit" className="button" disabled={busy || availability.loading || Boolean(availability.error) || !availability.slots.some(slot => slot.time === time && slot.available)}><Check size={16} />{busy ? "Saving changes…" : "Save changes"}</button><button type="button" className="text-button" onClick={onClose} disabled={busy}>Keep current booking</button></div>
    </fieldset>{error && <p className="form-error" role="alert">{error}</p>}
  </form>
}
