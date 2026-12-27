import { after } from "next/server"
import { deliverOwnerAlerts } from "./owner-alerts.cjs"
import { deliverBookingEmails } from "./booking-emails.cjs"

export function scheduleBookingAlerts(bookingId?: string) {
  after(async () => {
    const results = await Promise.allSettled([deliverOwnerAlerts(), deliverBookingEmails({ bookingId, maxMessages: 1 })])
    if (results.some(result => result.status === "rejected")) console.error("A booking notification remains queued for retry.")
  })
}
