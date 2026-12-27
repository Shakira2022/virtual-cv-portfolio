"use client"

import { useEffect, useState } from "react"
import { Bell, BellOff } from "lucide-react"
import { portfolioPath } from "@/lib/bookings"

export function OwnerAlertSettings() {
  const [enabled, setEnabled] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState("")
  useEffect(() => { if ("serviceWorker" in navigator) void navigator.serviceWorker.getRegistration(portfolioPath()).then(registration => registration?.pushManager.getSubscription()).then(subscription => setEnabled(Boolean(subscription))).catch(() => undefined) }, [])
  const enable = async () => {
    setBusy(true); setMessage("")
    try {
      if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("This browser cannot receive push alerts. Your request count will still update while the owner view is open.")
      if (await Notification.requestPermission() !== "granted") throw new Error("Allow notifications for this website in your browser settings to receive new-request alerts.")
      const configResponse = await fetch(portfolioPath("/api/admin/bookings/notifications"), { cache: "no-store" })
      const config = await configResponse.json()
      if (!configResponse.ok || !config.configured) throw new Error(config.error || "Owner alerts need to be configured on the laptop first.")
      const registration = await navigator.serviceWorker.register(portfolioPath("/owner-alerts-sw.js"), { scope: portfolioPath() })
      await navigator.serviceWorker.ready
      const base64 = config.publicKey.replace(/-/g, "+").replace(/_/g, "/")
      const key = Uint8Array.from(atob(base64 + "=".repeat((4 - base64.length % 4) % 4)), character => character.charCodeAt(0))
      const subscription = await registration.pushManager.getSubscription() || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
      const response = await fetch(portfolioPath("/api/admin/bookings/notifications"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(subscription.toJSON()) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Alerts could not be enabled.")
      setEnabled(true); setMessage("New test requests will send a browser notification to this device. Tap an alert to review and confirm the request.")
    } catch (error) { setMessage(error instanceof Error ? error.message : "Alerts could not be enabled.") }
    finally { setBusy(false) }
  }
  const disable = async () => {
    setBusy(true); setMessage("")
    try {
      const registration = await navigator.serviceWorker.getRegistration(portfolioPath()), subscription = await registration?.pushManager.getSubscription()
      if (subscription) {
        const response = await fetch(portfolioPath("/api/admin/bookings/notifications"), { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: subscription.endpoint }) })
        if (!response.ok) throw new Error("Alerts could not be disabled. Please sign in again and retry.")
        await subscription.unsubscribe()
      }
      setEnabled(false); setMessage("Push alerts are disabled on this device. Requests remain in your owner view.")
    } catch (error) { setMessage(error instanceof Error ? error.message : "Alerts could not be disabled.") }
    finally { setBusy(false) }
  }
  return <div className="owner-alert-settings"><div><h3>{enabled ? "Alerts enabled on this device" : "Get notified about new requests"}</h3><p>Enable browser alerts, then allow notifications when prompted. The pending count also updates here and in the website tab.</p>{message && <p className="owner-alert-message" role="status">{message}</p>}</div><button type="button" className="text-button" disabled={busy} onClick={() => void (enabled ? disable() : enable())}>{enabled ? <BellOff size={17} /> : <Bell size={17} />}{busy ? "Updating alerts…" : enabled ? "Disable alerts on this device" : "Enable alerts on this device"}</button></div>
}
