import { scheduleBookingAlerts } from "@/lib/server/booking-notifications"
import { NextRequest } from "next/server"
import { z } from "zod"
import { editVisitorBooking, takeLimit } from "@/lib/server/booking-database.cjs"
import { readGuest } from "@/lib/server/guest-store.cjs"
import { requestedStart } from "@/lib/server/booking-schedule.cjs"
import { checkOrigin, json, publicBooking, readBody, visitorToken, type StoredBooking } from "@/lib/server/booking-http"

export const runtime = "nodejs"
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  try {
    const guest = await readGuest(visitorToken(request)), { id } = await context.params
    if (!guest || !guest.password_hash || !guest.session_authenticated) return json({ error: "Sign in to your guest account before changing a booking." }, 401)
    if (!/^[a-f0-9-]{36}$/.test(id)) return json({ error: "Session not found." }, 404)
    const input = z.object({ date: z.string(), time: z.string(), interests: z.string().trim().min(10).max(2000), email: z.string().trim().email().max(254), reminderMinutes: z.union([z.literal(30), z.literal(60)]).default(60), updatedAt: z.string().datetime() }).strict().parse(await readBody(request))
    let start: string
    try { start = requestedStart(input.date, input.time) } catch (error) { return json({ error: error instanceof Error ? error.message : "Choose an available time." }, 400) }
    if (!await takeLimit(`edit:${guest.owner_hash}`, 30, 3600000)) return json({ error: "Too many changes. Please try again later." }, 429)
    const row = await editVisitorBooking(id, guest.owner_hash, { requested_start: start, interests: input.interests, email: input.email, reminder_minutes: input.reminderMinutes, updated_at: input.updatedAt }) as StoredBooking | null
    if (row) scheduleBookingAlerts(row.id)
    return row ? json({ booking: await publicBooking(row) }) : json({ error: "Session not found." }, 404)
  } catch (error) {
    const message = error instanceof Error ? error.message : ""
    if (message.includes("session_overlap")) return json({ error: "That time is no longer available. Choose another time." }, 409)
    if (message.includes("session_changed")) return json({ error: "This booking was updated while you were editing. Close the editor and check the latest details before trying again." }, 409)
    if (message.includes("session_not_editable")) return json({ error: "Only upcoming, active bookings can be changed." }, 409)
    return json({ error: "Your booking could not be changed. Check the details and try again." }, 400)
  }
}
