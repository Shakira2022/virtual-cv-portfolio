"use client"

import { useState, type FormEvent } from "react"
import { ArrowLeft, ArrowRight, CalendarDays, Check } from "lucide-react"
import type { Project } from "@/lib/portfolio-projects"
import { johannesburgInput, portfolioPath, sessionDate, type SavedBooking } from "@/lib/bookings"
import { BookingEmailFields } from "@/components/booking-email-fields"
import { useGuest } from "@/components/guest-provider"
import { BookingTimeFields, useBookingTimes } from "@/components/booking-time-fields"

export function BookingPanel({ project, onBack, onSessions, onSavingChange }: { project: Project; onBack: () => void; onSessions: () => void; onSavingChange: (saving: boolean) => void }) {
  const { guest, refresh: refreshGuest, openWelcome } = useGuest()
  const today = johannesburgInput(new Date().toISOString()).date
  const [date, setDate] = useState(today), [time, setTime] = useState("")
  const [interests, setInterests] = useState(""), [password, setPassword] = useState(""), [confirmPassword, setConfirmPassword] = useState("")
  const [email, setEmail] = useState(""), [reminderMinutes, setReminderMinutes] = useState<30 | 60>(60)
  const [saving, setSaving] = useState(false), [error, setError] = useState("")
  const [saved, setSaved] = useState<SavedBooking | null>(null)
  const availability = useBookingTimes(date, time, setTime, Boolean(saved) || saving)
  const canSave = !availability.loading && !availability.error && availability.slots.some(slot => slot.time === time && slot.available)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    setError("")
    if (!guest) { openWelcome(); return }
    if (!canSave) { setError("Choose an available start time between 09:00 and 18:00 SAST."); return }
    if (!guest.hasPassword && password !== confirmPassword) { setError("The passwords do not match."); return }
    setSaving(true); onSavingChange(true)
    try {
      const response = await fetch(portfolioPath("/api/bookings"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId: project.shortTitle, date, time, interests, email, reminderMinutes, ...(!guest.hasPassword ? { password, confirmPassword } : {}) }) })
      const result = await response.json()
      if (!response.ok) { if (response.status === 409) availability.reload(); throw new Error(result.error || "Your request could not be saved.") }
      setSaved(result.booking); setPassword(""); setConfirmPassword(""); await refreshGuest()
    } catch (error) { setError(error instanceof Error ? error.message : "Your request could not be saved. Please try again.") }
    finally { setSaving(false); onSavingChange(false) }
  }
  return <div className="booking-panel">
    <button type="button" className="text-button back-link" onClick={onBack}><ArrowLeft size={17} />Back to the walkthrough</button>
    <p className="muted">Try {project.shortTitle}</p><h2>Book a test session</h2>
    {saved ? <div className="booking-saved" role="status"><Check size={25} /><h3>Your request is saved</h3><p>{sessionDate(saved.requestedStart)} · Johannesburg (SAST)</p><p>I’ll review and confirm the time here. Your request is private to your guest account. Return with your guest name and password to see the confirmation and open the app when it’s ready.</p><p className="booking-reminder-note">Reminder email: {saved.email}. A request receipt is queued for this address. We will also email your confirmation, a reminder {saved.reminderMinutes} minutes before the session, and your project link at the start.</p><button type="button" className="button" onClick={onSessions}><CalendarDays size={17} />My test sessions</button></div> : <>
      <p>Choose an available one-hour window and tell me what you’d like to try. Requested and confirmed times are unavailable to other guests. Their names and booking details stay private.</p>
      {project.releaseStatus === "development" && <p className="booking-development">{project.shortTitle} is in development. Most features work and are available to explore in a scheduled session.</p>}
      {!guest || guest.hasPassword && !guest.signedIn ? <button type="button" className="button guest-booking-entry" onClick={() => openWelcome(Boolean(guest?.hasPassword))}>{guest?.hasPassword ? "Sign in to your guest sessions" : "Choose your guest name"}</button> : <form onSubmit={submit}>
        <div className="booking-guest-name"><label>Guest name<input readOnly name="username" autoComplete="username" value={guest.name} /></label><button type="button" className="text-button" onClick={() => openWelcome()}>Guest details</button></div>
        <BookingTimeFields date={date} time={time} onDateChange={setDate} onTimeChange={setTime} availability={availability} disabled={saving} />
        <label>What would you like to test?<textarea required name="interests" rows={4} minLength={10} maxLength={2000} placeholder="For example: applications, the response maps, or the assistant." value={interests} onChange={event => setInterests(event.target.value)} /></label>
        <BookingEmailFields email={email} reminderMinutes={reminderMinutes} onEmailChange={setEmail} onReminderChange={setReminderMinutes} disabled={saving} />
        {!guest.hasPassword && <fieldset className="guest-password-fields"><legend>Keep your sessions private</legend><p>Create a password for <strong>{guest.name}</strong>. Use this name and password when you return on another browser or device.</p><label>Create guest password<input required type="password" name="new-password" autoComplete="new-password" minLength={10} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} /></label><label>Confirm guest password<input required type="password" name="confirm-password" autoComplete="new-password" minLength={10} maxLength={128} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} /></label><p className="password-hint">At least 10 characters. Your password is saved only when the booking succeeds.</p></fieldset>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="button" disabled={saving || !canSave}>{saving ? "Saving request…" : "Request a session"}<ArrowRight size={17} /></button>
      </form>}
      <p className="booking-browser-note">Times use Johannesburg (UTC+2). Your selected time is held while I review the request. A live app link appears after confirmation, during the session, when the correct project is running.</p>
    </>}
  </div>
}
