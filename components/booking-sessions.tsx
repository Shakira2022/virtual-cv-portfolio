"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowUpRight, CalendarDays, Pencil, X } from "lucide-react"
import { portfolioPath, sessionDate, type SavedBooking } from "@/lib/bookings"
import { useOwnerBookings } from "@/components/owner-bookings-provider"
import { OwnerAlertSettings } from "@/components/owner-alert-settings"
import { LocalProjectLaunch } from "@/components/local-project-launch"
import { OwnerSessionActions } from "@/components/owner-session-actions"
import { useGuest } from "@/components/guest-provider"
import { ProtectGuestSessions } from "@/components/protect-guest-sessions"
import { VisitorBookingEditor } from "@/components/visitor-booking-editor"
import { BookingOwnerMessage } from "@/components/booking-owner-message"
import { syncBookingClock, useBookingChanges, useSessionBoundaries } from "@/components/booking-live"

const accessText = {
  pending: "Waiting for confirmation",
  scheduled: "Confirmed · link opens at the session time",
  "waiting-for-app": "Session time has arrived · waiting for the project to start",
  available: "Your project is ready to open",
  ended: "Session ended",
  cancelled: "Session cancelled",
}
type SessionCategory = "upcoming" | "concluded"
const isConcluded = (booking: SavedBooking) => booking.access === "ended" || booking.access === "cancelled"

function BookingAccessLink({ booking }: { booking: SavedBooking }) {
  const [origin, setOrigin] = useState("")
  useEffect(() => setOrigin(window.location.origin), [])
  const path = portfolioPath(`/api/bookings/${booking.id}/open`)
  return <div className="session-open-access">
    <a className="button" href={path}>Open {booking.projectId}<ArrowUpRight size={17} /></a>
    <p>Session link: <a href={path}>{origin ? origin + path : path}</a></p>
    <p>To return here, use your browser’s Back button or open /portfolio.</p>
  </div>
}

export function BookingSessions({ onBack, onSavingChange }: { onBack: () => void; onSavingChange: (saving: boolean) => void }) {
  const { guest } = useGuest()
  const { data: ownerData, checked: ownerChecked } = useOwnerBookings()
  const isOwner = Boolean(ownerData)
  const [bookings, setBookings] = useState<SavedBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [cancelling, setCancelling] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [category, setCategory] = useState<SessionCategory | null>(null)
  const [editing, setEditing] = useState<string | null>(null), [changed, setChanged] = useState<string | null>(null)
  const loadSequence = useRef(0)
  const replaceBooking = (booking: SavedBooking) => { loadSequence.current++; setBookings(current => current.map(row => row.id === booking.id ? booking : row)) }
  const load = useCallback(async (signal?: AbortSignal) => {
    const sequence = ++loadSequence.current
    try {
      const response = await fetch(portfolioPath("/api/bookings"), { cache: "no-store", signal })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Sessions could not be loaded.")
      if (signal?.aborted || sequence !== loadSequence.current) return
      syncBookingClock(result.serverNow); setBookings(result.bookings); setError("")
    } catch (error) { if (!signal?.aborted && sequence === loadSequence.current && !(error instanceof Error && error.name === "AbortError")) setError(error instanceof Error ? error.message : "Sessions could not be loaded.") }
    finally { if (!signal?.aborted && sequence === loadSequence.current) setLoading(false) }
  }, [])
  useBookingChanges(() => { if (!isOwner) void load() })
  useSessionBoundaries(bookings, () => { if (!isOwner) void load() })
  useEffect(() => {
    if (isOwner) { setLoading(false); return }
    const controller = new AbortController()
    setBookings([]); setLoading(true)
    void load(controller.signal)
    const refresh = () => { if (document.visibilityState === "visible") void load(controller.signal) }
    window.addEventListener("focus", refresh)
    return () => { controller.abort(); window.removeEventListener("focus", refresh) }
  }, [load, guest?.id, guest?.signedIn, isOwner])
  useEffect(() => {
    if (isOwner || !bookings.some(booking => booking.access === "waiting-for-app")) return
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void load() }, 10000)
    return () => window.clearInterval(timer)
  }, [bookings, isOwner, load])
  useEffect(() => setCategory(null), [guest?.id, guest?.signedIn, isOwner])
  const cancel = async (id: string) => {
    setBusy(true); setError("")
    try {
      const response = await fetch(portfolioPath(`/api/bookings/${id}/cancel`), { method: "POST" })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "The request could not be cancelled.")
      setCancelling(null); await load()
    } catch (error) { setError(error instanceof Error ? error.message : "The request could not be cancelled.") }
    finally { setBusy(false) }
  }
  const displayBookings = ownerData?.bookings || bookings
  const upcomingBookings = displayBookings.filter(booking => !isConcluded(booking))
  const concludedBookings = displayBookings.filter(isConcluded)
  const activeCategory = category ?? (upcomingBookings.length ? "upcoming" : "concluded")
  const visibleBookings = activeCategory === "upcoming" ? upcomingBookings : concludedBookings
  return <div className={`sessions-sheet${ownerData ? " is-owner" : ""}`}>
    <header className="sessions-topbar"><button type="button" className="text-button" onClick={onBack}><ArrowLeft size={17} />All projects</button></header>
    <div className="sessions-body">
    <div className="sessions-heading"><div><p className="eyebrow">{ownerData ? `Owner view · ${ownerData.pendingCount} waiting for confirmation` : "Come back when it’s time"}</p><h2>{ownerData ? "Test requests" : "My test sessions"}</h2><p>{ownerData ? "Every visitor’s request appears here. Review what they want to test, confirm a time, and leave instructions. Visitors see your updates in their own saved session." : "Only your guest account’s requests appear here. Use your guest name and password to return on another browser or device."}</p></div></div>
    {!ownerData && <ProtectGuestSessions />}
    {ownerData && <><OwnerAlertSettings /><LocalProjectLaunch /><div className="owner-running-summary"><p>{ownerData.running.project_id ? `${ownerData.running.project_id} is marked as running.` : "App access is paused until you start a project and mark it running."}</p><a className="text-button" href={portfolioPath("/admin/bookings")}>Manage the running app<ArrowUpRight size={16} /></a></div></>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {!loading && ownerChecked && displayBookings.length > 0 && <nav className="sessions-categories" data-active={activeCategory} aria-label="Test session categories">
      <button type="button" aria-pressed={activeCategory === "upcoming"} aria-controls="session-bookings-panel" disabled={busy || saving} onClick={() => { setEditing(null); setCancelling(null); setCategory("upcoming") }}>Upcoming <span>{upcomingBookings.length}</span></button>
      <button type="button" aria-pressed={activeCategory === "concluded"} aria-controls="session-bookings-panel" disabled={busy || saving} onClick={() => { setEditing(null); setCancelling(null); setCategory("concluded") }}>Concluded <span>{concludedBookings.length}</span></button>
    </nav>}
    {loading || !ownerChecked ? <p role="status">Loading your sessions…</p> : displayBookings.length === 0 ? <div className="sessions-empty"><CalendarDays size={30} /><h3>{ownerData ? "No test requests yet." : "No sessions saved in this browser yet."}</h3><p>{ownerData ? "New visitor requests will appear here automatically." : "Choose a project and request a time from its walkthrough."}</p>{!ownerData && <button type="button" className="button" onClick={onBack}>Choose a project</button>}</div> : visibleBookings.length === 0 ? <div id="session-bookings-panel" className="sessions-empty sessions-category-empty"><CalendarDays size={28} /><h3>{activeCategory === "upcoming" ? "No upcoming sessions." : "No concluded sessions yet."}</h3><p>{activeCategory === "upcoming" ? "Your active and future requests will appear here." : "Completed and cancelled requests will appear here."}</p></div> : <div className="session-list session-tab-panel" id="session-bookings-panel" key={activeCategory}>{visibleBookings.map(booking => <article className="session-row" key={booking.id}>
      <div><p className={`session-access access-${booking.access}`}>{accessText[booking.access]}</p><h3>{booking.projectTitle}</h3><p>{booking.name} · Request {booking.id.slice(0, 8)}</p><dl><div><dt>Requested</dt><dd>{sessionDate(booking.requestedStart)} SAST</dd></div>{booking.startsAt && booking.endsAt && <div><dt>Confirmed session</dt><dd>{sessionDate(booking.startsAt)} – {new Intl.DateTimeFormat("en-ZA", { timeStyle: "short", timeZone: "Africa/Johannesburg" }).format(new Date(booking.endsAt))} SAST</dd></div>}<div><dt>What you want to test</dt><dd>{booking.interests}</dd></div></dl>{booking.email ? <p className="session-email-reminder"><strong>Email reminders</strong><span>{booking.email}</span><span>{["ended", "cancelled"].includes(booking.access) ? "No further reminders for this session." : `A reminder ${booking.reminderMinutes} minutes before the confirmed time, then an email with the project link at the start.`}</span></p> : !["ended", "cancelled"].includes(booking.access) && <p className="session-email-reminder">No reminder email saved. Use Change booking to add one.</p>}<BookingOwnerMessage booking={booking} owner={Boolean(ownerData)} onRead={replaceBooking} />{changed === booking.id && <p className="booking-change-notice" role="status">Your changes are saved. Waiting for Muhle to confirm the updated request.</p>}{!ownerData && editing === booking.id && <VisitorBookingEditor booking={booking} onSavingChange={value => { setSaving(value); onSavingChange(value) }} onClose={() => setEditing(null)} onSaved={updated => { replaceBooking(updated); setEditing(null); setChanged(booking.id) }} />}</div>
      <div className="session-actions session-actions-bottom">{ownerData ? <OwnerSessionActions key={`${booking.id}:${booking.status}:${booking.startsAt}:${booking.endsAt}:${booking.ownerNoteVersion}`} booking={booking} /> : <>{guest?.signedIn && ["pending", "scheduled"].includes(booking.access) && editing !== booking.id && cancelling !== booking.id && <button type="button" className="button booking-edit" disabled={busy} onClick={() => { setCancelling(null); setChanged(null); setEditing(booking.id) }}><Pencil size={16} aria-hidden="true" />Change booking</button>}{booking.access === "available" && <BookingAccessLink booking={booking} />}{!["ended", "cancelled"].includes(booking.access) && editing !== booking.id && (cancelling === booking.id ? <div className="cancel-session"><p>Cancel this request?</p><button type="button" className="text-button" disabled={busy} onClick={() => void cancel(booking.id)}>{busy ? "Cancelling…" : "Confirm cancellation"}</button><button type="button" className="text-button" disabled={busy} onClick={() => setCancelling(null)}>Keep session</button></div> : <button type="button" className="text-button cancel-request" disabled={busy} onClick={() => setCancelling(booking.id)}><X size={16} aria-hidden="true" />Cancel request</button>)}</>}</div>
    </article>)}</div>}
    </div>
  </div>
}
