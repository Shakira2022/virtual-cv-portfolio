"use client"

import { useEffect, useState, type FormEvent } from "react"
import { ArrowLeft, Check } from "lucide-react"
import { johannesburgInput, portfolioPath, sessionDate, type SavedBooking } from "@/lib/bookings"
import { LocalProjectLaunch } from "@/components/local-project-launch"
import { OwnerAlertSettings } from "@/components/owner-alert-settings"
import { AccountControl, useGuest } from "@/components/guest-provider"
import { useOwnerBookings } from "@/components/owner-bookings-provider"
import { BookingLiveStatus } from "@/components/booking-live"

function SessionEditor({ booking, onSave, busy }: { booking: SavedBooking; onSave: (id: string, values: object) => Promise<void>; busy: boolean }) {
  const initial = johannesburgInput(booking.startsAt || booking.requestedStart)
  const [date, setDate] = useState(initial.date), [time, setTime] = useState(initial.time)
  const [duration, setDuration] = useState(booking.startsAt && booking.endsAt ? Math.round((Date.parse(booking.endsAt) - Date.parse(booking.startsAt)) / 60000) : 60)
  const [note, setNote] = useState(booking.ownerNote)
  const save = (event: FormEvent) => {
    event.preventDefault()
    const start = new Date(`${date}T${time}:00+02:00`)
    if (Number.isFinite(start.getTime())) void onSave(booking.id, { status: "confirmed", startsAt: start.toISOString(), endsAt: new Date(start.getTime() + duration * 60000).toISOString(), ownerNote: note })
  }
  const ended = booking.endsAt && Date.parse(booking.endsAt) <= Date.now()
  return <article className="owner-session">
    <div className="owner-session-summary"><p className="eyebrow">{booking.status} · {booking.id.slice(0, 8)}</p><h3>{booking.projectTitle}</h3><p>{booking.name} requested {sessionDate(booking.requestedStart)} SAST</p><p className="requested-interests">{booking.interests}</p></div>
    {booking.status === "cancelled" || ended ? <p className="muted">{booking.status === "cancelled" ? "Cancelled" : "Session ended"}{booking.ownerNote ? ` · ${booking.ownerNote}` : ""}</p> : <form onSubmit={save}><div className="owner-time-fields"><label>Confirmed date<input required type="date" value={date} onChange={event => setDate(event.target.value)} /></label><label>Time (SAST)<input required type="time" min="09:00" max="18:00" value={time} onChange={event => setTime(event.target.value)} /></label><label>Minutes<input required type="number" min={5} max={180} step={5} value={duration} onChange={event => setDuration(Number(event.target.value))} /></label></div><label>Message to visitor<textarea rows={2} maxLength={1000} value={note} onChange={event => setNote(event.target.value)} placeholder="Optional instructions or a change of time." /></label><div className="owner-session-buttons"><button type="submit" className="button" disabled={busy}><Check size={16} />{booking.status === "confirmed" ? "Save session" : "Confirm session"}</button><button type="button" className="text-button" disabled={busy} onClick={() => void onSave(booking.id, { status: "cancelled", startsAt: booking.startsAt, endsAt: booking.endsAt, ownerNote: note })}>Cancel request</button></div></form>}
  </article>
}

export default function BookingAdmin() {
  const { data, checked, refresh } = useOwnerBookings()
  const { openOwner } = useGuest()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(""), [notice, setNotice] = useState("")
  const [projectId, setProjectId] = useState(""), [appUrl, setAppUrl] = useState("")
  const authenticated = Boolean(data), bookings = data?.bookings || [], projects = data?.projects || []
  const running = data?.running || { project_id: null, app_url: "" }
  useEffect(() => {
    if (data) { setProjectId(data.running.project_id || ""); setAppUrl(data.running.app_url) }
  }, [data?.running.project_id, data?.running.app_url])
  const mutate = async (path: string, method: string, values?: object) => {
    setBusy(true); setError(""); setNotice("")
    try {
      const response = await fetch(portfolioPath(path), { method, headers: { "Content-Type": "application/json" }, body: values ? JSON.stringify(values) : undefined })
      const result = await response.json()
      if (!response.ok) { if (response.status === 401) await refresh(); throw new Error(result.error || "The change could not be saved.") }
      await refresh(); return true
    } catch (error) { setError(error instanceof Error ? error.message : "The change could not be saved."); return false }
    finally { setBusy(false) }
  }
  const saveSession = async (id: string, values: object) => { if (await mutate(`/api/admin/bookings/${id}`, "PATCH", values)) setNotice("Session saved. The visitor can see the update in My test sessions.") }
  const saveRuntime = async (event: FormEvent) => { event.preventDefault(); if (await mutate("/api/admin/bookings", "PATCH", { projectId: projectId || null, appUrl })) setNotice(projectId ? `${projectId} is marked as running. Eligible sessions can now open it.` : "App access is paused.") }
  return <main className="booking-admin page-width"><a className="text-button" href={portfolioPath()}><ArrowLeft size={17} />Portfolio</a><div className="owner-heading"><div><p className="eyebrow">Owner workspace</p><h1>Test sessions</h1><p>Review requests, confirm a time, and mark the project currently running on the laptop.</p></div>{authenticated && <AccountControl />}</div>
    {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="owner-notice" role="status">{notice}</p>}
    {!checked ? <p role="status">Checking owner access...</p> : !authenticated ? <div className="owner-access-entry"><p>Use your owner account to manage test sessions.</p><button type="button" className="button" onClick={openOwner}>Open account</button></div> : <>
      <OwnerAlertSettings /><LocalProjectLaunch />
      <section className="running-project"><div><h2>What’s running now?</h2><p>The Start buttons above launch LIVE, RVAS or Accom and mark the selected app ready automatically. For another project you start yourself, choose it here and save the shared ngrok address. The portfolio remains available at /portfolio.</p><p className="running-status">{running.project_id ? `${running.project_id} marked as running` : "App access paused"}</p></div><form onSubmit={saveRuntime}><label>Running project<select aria-label="Running project" value={projectId} onChange={event => setProjectId(event.target.value)}><option value="">No project · pause app access</option>{projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}</select></label><label>Shared ngrok address<input required type="url" value={appUrl} onChange={event => setAppUrl(event.target.value)} placeholder="https://your-address.ngrok-free.dev" /></label><button type="submit" className="button" disabled={busy}>Update running project</button></form></section>
      <section className="owner-requests"><div className="owner-requests-heading"><h2>Requests ({bookings.length})</h2><BookingLiveStatus /></div><p>All times use Johannesburg (SAST). Confirmed sessions cannot overlap because the laptop serves one project at a time.</p>{bookings.length === 0 ? <p className="sessions-empty">No requests yet.</p> : bookings.map(booking => <SessionEditor key={`${booking.id}:${booking.status}:${booking.startsAt}:${booking.endsAt}:${booking.ownerNote}`} booking={booking} onSave={saveSession} busy={busy} />)}</section>
    </>}
  </main>
}
