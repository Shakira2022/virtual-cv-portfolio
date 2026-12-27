"use client"

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowRight, X } from "lucide-react"
import { portfolioPath, type SavedBooking } from "@/lib/bookings"
import { syncBookingClock, useBookingChanges, useSessionBoundaries } from "@/components/booking-live"

export type OwnerBookingData = { bookings: SavedBooking[]; pendingCount: number; running: { project_id: string | null; app_url: string }; projects: { id: string; title: string }[]; serverNow?: string }
const OwnerContext = createContext<{ data: OwnerBookingData | null; checked: boolean; refresh: () => Promise<OwnerBookingData | null> } | null>(null)

export function OwnerBookingsProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<OwnerBookingData | null>(null), [checked, setChecked] = useState(false)
  const [notice, setNotice] = useState("")
  const previous = useRef<Set<string> | null>(null), owner = useRef(false)
  const refreshSequence = useRef(0)
  const refresh = useCallback(async () => {
    const sequence = ++refreshSequence.current
    const response = await fetch(portfolioPath("/api/admin/bookings"), { cache: "no-store" })
    if (sequence !== refreshSequence.current) return null
    if (response.status === 401) { owner.current = false; previous.current = null; setNotice(""); setData(null); setChecked(true); return null }
    if (!response.ok) { setChecked(true); throw new Error("The owner request list could not be refreshed.") }
    const result = await response.json() as OwnerBookingData
    if (sequence !== refreshSequence.current) return null
    if (result.serverNow) syncBookingClock(result.serverNow)
    const added = previous.current ? result.bookings.filter(booking => !previous.current!.has(`${booking.id}:${booking.updatedAt}`) && booking.status === "pending") : []
    if (added.length) setNotice(added.length === 1 ? `${added[0].name} requested a test of ${added[0].projectId}.` : `${added.length} new test requests are waiting for confirmation.`)
    previous.current = new Set(result.bookings.map(booking => `${booking.id}:${booking.updatedAt}`)); owner.current = true; setData(result); setChecked(true)
    return result
  }, [])
  useBookingChanges(() => { if (owner.current) void refresh().catch(() => undefined) })
  useSessionBoundaries(data?.bookings || [], () => { if (owner.current) void refresh().catch(() => undefined) })
  useEffect(() => {
    const update = () => { void refresh().catch(() => undefined) }
    update()
    window.addEventListener("focus", update); window.addEventListener("portfolio:owner-auth-changed", update)
    return () => { window.removeEventListener("focus", update); window.removeEventListener("portfolio:owner-auth-changed", update) }
  }, [refresh])
  useEffect(() => {
    const title = "Muhle Mabunda | Software Developer"
    document.title = data?.pendingCount ? `(${data.pendingCount} pending) ${title}` : title
    return () => { document.title = title }
  }, [data?.pendingCount])
  return <OwnerContext.Provider value={{ data, checked, refresh }}>{children}{data && notice && <aside className="owner-request-notice" aria-live="polite"><button type="button" className="icon-button" aria-label="Dismiss request notification" onClick={() => setNotice("")}><X size={17} /></button><p className="eyebrow">New test request</p><p>{notice}</p><a className="text-button" href={portfolioPath("?panel=sessions&owner=1")}>Review and confirm<ArrowRight size={16} /></a></aside>}</OwnerContext.Provider>
}
export function useOwnerBookings() { const value = useContext(OwnerContext); if (!value) throw new Error("OwnerBookingsProvider is missing."); return value }
export function OwnerSessionsLabel() { const { data } = useOwnerBookings(); return <>{data ? "Test requests" : "My test sessions"}{data && data.pendingCount > 0 && <span className="pending-request-count" aria-label={`${data.pendingCount} waiting for confirmation`}>{data.pendingCount}</span>}</> }
