"use client"

import { useState } from "react"
import { Check, MessageSquare } from "lucide-react"
import { portfolioPath, sessionDate, type SavedBooking } from "@/lib/bookings"

export function BookingOwnerMessage({ booking, owner, onRead }: { booking: SavedBooking; owner: boolean; onRead: (booking: SavedBooking) => void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("")
  const markRead = async () => {
    setBusy(true); setError("")
    try {
      const response = await fetch(portfolioPath(`/api/bookings/${booking.id}/read`), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ version: booking.ownerNoteVersion }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "The reply could not be marked as read.")
      onRead(result.booking)
    } catch (error) { setError(error instanceof Error ? error.message : "The reply could not be marked as read.") }
    finally { setBusy(false) }
  }
  if (!booking.ownerNote) return null
  return <aside className={`booking-owner-message${booking.ownerNoteRead ? " is-read" : " is-unread"}`} aria-label="Message from Muhle">
    <div className="owner-message-heading"><h4><MessageSquare size={18} />{owner ? "Your message to the visitor" : "Message from Muhle"}</h4><span>{booking.ownerNoteRead ? owner ? "Read by visitor" : "Read" : owner ? "Not read yet" : "Unread"}</span></div>
    <p className="owner-message-body" aria-live="polite">{booking.ownerNote}</p>
    <div className="owner-message-footer">{booking.ownerNoteUpdatedAt && <time dateTime={booking.ownerNoteUpdatedAt}>{sessionDate(booking.ownerNoteUpdatedAt)} SAST</time>}{!owner && (!booking.ownerNoteRead ? <button type="button" className="text-button" disabled={busy} onClick={() => void markRead()}><Check size={16} />{busy ? "Marking as read…" : "Mark as read"}</button> : <span><Check size={16} />Marked as read</span>)}</div>
    {error && <p className="form-error" role="alert">{error}</p>}
  </aside>
}
