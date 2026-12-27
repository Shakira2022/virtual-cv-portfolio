"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import { portfolioPath, type SavedBooking } from "@/lib/bookings"

type Status = "connecting" | "live" | "offline"
let status: Status = "connecting"
let serverOffset = 0
export function syncBookingClock(value: string) { const time = Date.parse(value); if (Number.isFinite(time)) serverOffset = time - Date.now() }
const listeners = new Set<() => void>()
const setStatus = (value: Status) => { if (status !== value) { status = value; for (const listener of listeners) listener() } }
const publish = (kind: "bookings" | "availability") => window.dispatchEvent(new Event(`portfolio:${kind}-changed`))
export function useBookingLiveStatus() { return useSyncExternalStore(callback => { listeners.add(callback); return () => { listeners.delete(callback) } }, () => status, () => "connecting" as Status) }

export function BookingLiveConnection({ identity }: { identity: string }) {
  useEffect(() => {
    if (!identity) return
    let source: EventSource | null = null, expired = false
    const stop = () => { source?.close(); source = null }
    const connect = () => {
      stop()
      if (expired) return
      if (!navigator.onLine) { setStatus("offline"); return }
      setStatus("connecting")
      if (document.visibilityState !== "visible" || !window.EventSource) return
      const current = new EventSource(portfolioPath("/api/bookings/events")); source = current
      current.addEventListener("ready", () => { if (source === current) { setStatus("live"); publish("bookings"); publish("availability") } })
      current.addEventListener("bookings", () => { if (source === current) publish("bookings") })
      current.addEventListener("availability", () => { if (source === current) publish("availability") })
      current.addEventListener("session-ended", () => { if (source !== current) return; expired = true; stop(); setStatus("connecting"); window.dispatchEvent(new Event("portfolio:session-expired")); publish("bookings") })
      current.onerror = () => { if (source === current) setStatus(navigator.onLine ? "connecting" : "offline") }
    }
    const visibility = () => { if (document.visibilityState === "visible") connect(); else { stop(); setStatus("connecting") } }
    const offline = () => { stop(); setStatus("offline") }
    connect()
    window.addEventListener("online", connect); window.addEventListener("offline", offline); document.addEventListener("visibilitychange", visibility)
    // Keep automatic recovery when streaming is blocked by a proxy or an older browser.
    const fallback = window.setInterval(() => { if (status !== "live" && navigator.onLine && document.visibilityState === "visible") { publish("bookings"); publish("availability") } }, 15000)
    return () => { stop(); window.clearInterval(fallback); window.removeEventListener("online", connect); window.removeEventListener("offline", offline); document.removeEventListener("visibilitychange", visibility); setStatus("connecting") }
  }, [identity])
  return null
}

export function useBookingChanges(update: () => void, kind: "bookings" | "availability" = "bookings") {
  const callback = useRef(update); callback.current = update
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const changed = () => { if (timer) clearTimeout(timer); timer = setTimeout(() => callback.current(), 80) }
    window.addEventListener(`portfolio:${kind}-changed`, changed)
    return () => { window.removeEventListener(`portfolio:${kind}-changed`, changed); if (timer) clearTimeout(timer) }
  }, [kind])
}

export function useSessionBoundaries(bookings: SavedBooking[], update: () => void) {
  const callback = useRef(update); callback.current = update
  useEffect(() => {
    const now = Date.now() + serverOffset
    const next = Math.min(...bookings.filter(booking => booking.status === "confirmed").flatMap(booking => [booking.startsAt, booking.endsAt]).filter((value): value is string => Boolean(value)).map(Date.parse).filter(time => time > now))
    if (!Number.isFinite(next)) return
    const timer = window.setTimeout(() => callback.current(), Math.min(next - now + 100, 2147483647))
    return () => window.clearTimeout(timer)
  }, [bookings])
}

export function BookingLiveStatus() {
  const current = useBookingLiveStatus()
  return <span className={`booking-live-status is-${current}`} role="status"><span aria-hidden="true" />{current === "live" ? "Live updates" : current === "offline" ? "Waiting for connection" : "Connecting to live updates…"}</span>
}
