"use client"
import { useState, type FormEvent } from "react"
import { portfolioPath } from "@/lib/bookings"
import { useGuest } from "@/components/guest-provider"
export function ProtectGuestSessions() {
  const { guest, refresh } = useGuest()
  const [password, setPassword] = useState(""), [confirmation, setConfirmation] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("")
  if (!guest || guest.hasPassword || !guest.hasBookings) return null
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("")
    try {
      const response = await fetch(portfolioPath("/api/guest/password"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password, confirmPassword: confirmation }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "The password could not be saved.")
      setPassword(""); setConfirmation(""); await refresh()
    } catch (error) { setError(error instanceof Error ? error.message : "The password could not be saved.") }
    finally { setBusy(false) }
  }
  return <form className="protect-guest-sessions" onSubmit={submit}><h3>Keep access to your saved sessions</h3><p>These requests are remembered in this browser. Set a password for {guest.name} to return to them on another device.</p><label>Create guest password<input required type="password" autoComplete="new-password" minLength={10} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} /></label><label>Confirm guest password<input required type="password" autoComplete="new-password" minLength={10} maxLength={128} value={confirmation} onChange={event => setConfirmation(event.target.value)} /></label>{error && <p className="form-error" role="alert">{error}</p>}<button type="submit" className="button" disabled={busy}>{busy ? "Saving…" : "Protect my sessions"}</button></form>
}
