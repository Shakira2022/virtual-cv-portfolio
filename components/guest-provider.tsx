"use client"

import { createContext, useCallback, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import * as Dialog from "@radix-ui/react-dialog"
import { ShieldCheck, UserRound, X } from "lucide-react"
import { portfolioPath } from "@/lib/bookings"
import { portraitOutline } from "@/lib/portrait-outline"
import { useOwnerBookings } from "@/components/owner-bookings-provider"
import { BookingLiveConnection } from "@/components/booking-live"

type Guest = { id: string; name: string; hasPassword: boolean; signedIn: boolean; hasBookings: boolean }
type AccountRole = "guest" | "owner"
type GuestView = "name" | "login" | "profile"
const guestView = (guest: Guest | null): GuestView => guest?.hasPassword ? guest.signedIn ? "profile" : "login" : guest?.hasBookings ? "profile" : "name"
const GuestContext = createContext<{ guest: Guest | null; ready: boolean; refresh: () => Promise<void>; openWelcome: (login?: boolean) => void; openOwner: () => void } | null>(null)

export function GuestProvider({ children }: { children: ReactNode }) {
  const { data: owner, checked: ownerChecked, refresh: refreshOwner } = useOwnerBookings()
  const pathname = usePathname()
  const [guest, setGuest] = useState<Guest | null>(null), [ready, setReady] = useState(false), [sessionChecking, setSessionChecking] = useState(true)
  const [sessionOwner, setSessionOwner] = useState(false), [checkError, setCheckError] = useState("")
  const [manualOpen, setManualOpen] = useState(false), [ownerIntent, setOwnerIntent] = useState(false)
  const [role, setRole] = useState<AccountRole>("guest"), [view, setView] = useState<GuestView>("name")
  const [name, setName] = useState(""), [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false), [error, setError] = useState("")
  const refresh = useCallback(async () => {
    const startedAt = Date.now()
    setSessionChecking(true); setCheckError("")
    try {
      const response = await fetch(portfolioPath("/api/guest"), { cache: "no-store" })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Your guest details could not be loaded.")
      setGuest(result.guest); setSessionOwner(Boolean(result.owner)); setReady(true)
    } finally {
      const remaining = Math.max(0, 280 - (Date.now() - startedAt))
      if (remaining) await new Promise(resolve => window.setTimeout(resolve, remaining))
      setSessionChecking(false)
    }
  }, [])
  useEffect(() => {
    setOwnerIntent(new URLSearchParams(window.location.search).get("owner") === "1")
    void refresh().catch(error => setCheckError(error.message))
  }, [refresh])
  useEffect(() => {
    const expired = () => { void refresh().catch(error => setCheckError(error.message)) }
    window.addEventListener("portfolio:session-expired", expired)
    return () => window.removeEventListener("portfolio:session-expired", expired)
  }, [refresh])
  useEffect(() => { if (ownerChecked) setSessionOwner(Boolean(owner)) }, [ownerChecked, owner])
  useEffect(() => {
    if (ready && ownerIntent && ownerChecked && !sessionOwner && !owner) { setRole("owner"); setManualOpen(true); setError(""); setPassword("") }
  }, [ready, ownerIntent, ownerChecked, sessionOwner, owner])

  const ownerSignedIn = sessionOwner || Boolean(owner)
  const clearOwnerIntent = () => {
    setOwnerIntent(false)
    const destination = new URL(window.location.href)
    if (destination.searchParams.has("owner")) { destination.searchParams.delete("owner"); window.history.replaceState(window.history.state, "", destination) }
  }
  const openWelcome = (login = false) => {
    setRole("guest"); setView(login ? "login" : guestView(guest)); setName(guest?.name || "")
    setPassword(""); setError(""); setManualOpen(true); clearOwnerIntent()
  }
  const openOwner = () => { setRole("owner"); setPassword(""); setError(""); setManualOpen(true) }
  const selectRole = (next: AccountRole) => { if (busy || next === role) return; if (next === "owner") openOwner(); else openWelcome() }
  const closePopup = () => { setManualOpen(false); setPassword(""); setError(""); setRole("guest"); setView(guestView(guest)); clearOwnerIntent() }
  const showSessions = () => {
    if (pathname.includes("/admin/")) { window.location.assign(portfolioPath("?panel=sessions")); return }
    const destination = new URL(window.location.href)
    destination.searchParams.set("panel", "sessions"); destination.searchParams.delete("owner")
    window.history.replaceState(window.history.state, "", destination)
    window.dispatchEvent(new Event("portfolio:open-sessions"))
  }
  const leaveSessionsClosed = () => {
    const destination = new URL(window.location.href)
    if (destination.searchParams.get("panel") === "sessions") {
      destination.searchParams.delete("panel"); window.history.replaceState(window.history.state, "", destination)
    }
    window.dispatchEvent(new Event("portfolio:close-sessions"))
  }
  const bypass = ownerSignedIn || ownerIntent || pathname.includes("/admin/")
  const checking = !bypass && sessionChecking
  const sessionIssue = !bypass && !sessionChecking && Boolean(checkError)
  const required = ready && !bypass && !guest
  const open = required || manualOpen
  const canClose = Boolean(guest) || ownerSignedIn || role === "owner"
  const profile = role === "owner" ? ownerSignedIn : view === "profile" && Boolean(guest)
  const description = role === "owner"
    ? ownerSignedIn ? "Test requests, replies, and app access." : "Sign in to manage test requests and replies."
    : view === "profile" ? "Your test bookings and replies."
      : view === "login" ? "Sign in to return to your bookings and replies."
        : guest ? "Your name is remembered in this browser. You can update it before booking."
          : "Add a guest name so this browser can remember you. You only need a password when you book a test."

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setBusy(true); setError("")
    try {
      if (role === "owner") {
        const response = await fetch(portfolioPath("/api/admin/bookings/login"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || "Owner sign-in failed.")
        leaveSessionsClosed()
        setSessionOwner(true); await refreshOwner(); closePopup()
        return
      }
      const login = view === "login"
      const response = await fetch(portfolioPath(login ? "/api/guest/login" : "/api/guest"), { method: login ? "POST" : guest && !guest.hasPassword ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(login ? { name, password } : { name }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Please try again.")
      leaveSessionsClosed()
      setGuest(result.guest); setPassword(""); setManualOpen(false); setView("name")
    } catch (error) { setError(error instanceof Error ? error.message : "Please try again.") }
    finally { setBusy(false) }
  }
  const signOut = async () => {
    if (busy) return
    setBusy(true); setError("")
    try {
      const response = await fetch(portfolioPath(role === "owner" ? "/api/admin/bookings/logout" : "/api/guest/logout"), { method: "POST" })
      if (!response.ok) throw new Error("Sign-out could not be completed.")
      if (role === "owner") { await refreshOwner(); setSessionOwner(false); closePopup() }
      else { setGuest(null); setName(""); setPassword(""); setView("name"); setManualOpen(true) }
    } catch (error) { setError(error instanceof Error ? error.message : "Sign-out could not be completed.") }
    finally { setBusy(false) }
  }

  return <GuestContext.Provider value={{ guest, ready, refresh, openWelcome, openOwner }}>
    <BookingLiveConnection identity={ownerSignedIn ? "owner" : ready && guest ? `${guest.id}:${guest.signedIn}` : ""} />
    <div className="guest-app-stage" aria-busy={checking || sessionIssue}>
      {children}
      {(checking || sessionIssue) && <div className="session-check-overlay" role={checking ? "status" : "alert"} aria-live="polite" aria-busy={checking}>
        <div className="session-check-content">
          {checking && <svg className="session-check-mark" viewBox={"0 0 " + portraitOutline.width + " " + portraitOutline.height} aria-hidden="true" focusable="false">
            <path className="session-check-outline" d={portraitOutline.path} pathLength="100" />
            <path className="session-check-trace" d={portraitOutline.path} pathLength="100" />
          </svg>}
          {checking ? <p>Checking your session…</p> : <><p>{checkError}</p><button type="button" className="button" onClick={() => { void refresh().catch(error => setCheckError(error.message)) }}>Retry session check</button></>}
        </div>
      </div>}
    </div>
    <Dialog.Root open={open} onOpenChange={value => { if (value) setManualOpen(true); else if (canClose) closePopup() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="guest-overlay" />
        <Dialog.Content className="guest-welcome account-dialog" onEscapeKeyDown={event => { if (!canClose) event.preventDefault() }} onPointerDownOutside={event => { if (!canClose) event.preventDefault() }}>
          <div className="account-heading">
            <Dialog.Title>Your account</Dialog.Title>
            {canClose && <Dialog.Close className="icon-button" aria-label="Close account"><X size={18} /></Dialog.Close>}
          </div>
          <div className="account-roles" role="group" aria-label="Account type">
            {(["guest", "owner"] as const).map(item => <button key={item} type="button" aria-pressed={role === item} disabled={busy} onClick={() => selectRole(item)}>{item === "guest" ? "Guest" : "Owner"}</button>)}
          </div>
          <Dialog.Description className="account-description">{description}</Dialog.Description>
          <div className="account-body" key={role + ":" + (profile ? "profile" : view)}>
            {profile ? <>
              <div className="account-identity">
                {role === "owner" ? <ShieldCheck size={20} /> : <UserRound size={20} />}
                <div><strong>{role === "owner" ? "Muhle Mabunda" : guest?.name}</strong><span>{role === "owner" ? "Owner" : "Guest account"}</span></div>
              </div>
              <button type="button" className="button account-primary" disabled={busy} onClick={() => { closePopup(); showSessions() }}>View sessions</button>
              <div className="account-links">
                {role === "owner" && <a className="text-button" href={portfolioPath("/admin/bookings")}>Running app</a>}
                <button type="button" className="text-button" disabled={busy} onClick={() => void signOut()}>{busy ? "Signing out…" : "Sign out"}</button>
              </div>
            </> : <form onSubmit={submit} aria-busy={busy}>
              <fieldset className="account-fields" disabled={busy}>
                {role === "guest" && <div className="account-field"><label htmlFor="access-guest-name">Guest name</label><input id="access-guest-name" name="username" autoComplete="username" required minLength={2} maxLength={50} value={name} onChange={event => setName(event.target.value)} placeholder="Your name" /></div>}
                {(role === "owner" || view === "login") && <div className="account-field"><label htmlFor="access-password">Password</label><input id="access-password" aria-label={role === "owner" ? "Owner password" : "Guest password"} name="password" type="password" autoComplete="current-password" required maxLength={role === "owner" ? 200 : 128} value={password} onChange={event => setPassword(event.target.value)} /></div>}
              </fieldset>
              <button type="submit" className="button account-primary" disabled={busy}>{busy ? "Please wait…" : role === "owner" || view === "login" ? "Sign in" : guest ? "Save name" : "Continue"}</button>
              {role === "guest" && <div className="account-form-switch"><span>{view === "login" ? "Just browsing?" : "Already booked?"}</span><button type="button" disabled={busy} onClick={() => { setView(view === "login" ? "name" : "login"); setPassword(""); setError("") }}>{view === "login" ? "Continue as guest" : "Sign in"}</button></div>}
            </form>}
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </GuestContext.Provider>
}
export function useGuest() { const value = useContext(GuestContext); if (!value) throw new Error("GuestProvider is missing."); return value }
export function GuestControl() { const { guest, openWelcome } = useGuest(); return <button type="button" className="text-button guest-control" onClick={() => openWelcome()}><UserRound size={16} />{guest ? "Guest: " + guest.name : "Guest account"}</button> }
export function AccountControl() {
  const { guest, openWelcome, openOwner } = useGuest(), { data } = useOwnerBookings()
  return <button type="button" className="text-button account-control" onClick={() => data ? openOwner() : openWelcome()}>{data ? <ShieldCheck size={16} /> : <UserRound size={16} />}<span>{data ? "Owner account" : guest ? "Guest: " + guest.name : "Account"}</span></button>
}
