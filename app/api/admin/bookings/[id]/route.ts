import { scheduleBookingAlerts } from "@/lib/server/booking-notifications"
import { NextRequest } from "next/server"
import { z } from "zod"
import { findBooking, updateBooking } from "@/lib/server/booking-database.cjs"
import { checkOrigin, isOwner, json, publicBooking, readBody, type StoredBooking } from "@/lib/server/booking-http"
import { johannesburgInput } from "@/lib/bookings"

export const runtime = "nodejs"
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!await isOwner(request)) return json({ error: "Owner sign-in required." }, 401)
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  try {
    const { id } = await context.params
    if (!/^[a-f0-9-]{36}$/.test(id) || !await findBooking(id)) return json({ error: "Session not found." }, 404)
    const input = z.object({ status: z.enum(["confirmed", "cancelled"]), startsAt: z.string().datetime().nullable(), endsAt: z.string().datetime().nullable(), ownerNote: z.string().trim().max(1000) }).strict().parse(await readBody(request))
    if (input.status === "confirmed") {
      const start = Date.parse(input.startsAt || ""), end = Date.parse(input.endsAt || "")
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= Date.now() || start < Date.now() - 15 * 60000 || start > Date.now() + 120 * 86400000 || end - start < 5 * 60000 || end - start > 3 * 3600000) return json({ error: "Choose a current or future session lasting between 5 minutes and 3 hours." }, 400)
      const time = johannesburgInput(new Date(start).toISOString()).time
      if (time < "09:00" || time > "18:00") return json({ error: "Choose a start time between 09:00 and 18:00 SAST." }, 400)
    }
    const row = await updateBooking(id, { status: input.status, starts_at: input.startsAt, ends_at: input.endsAt, owner_note: input.ownerNote }) as StoredBooking
    scheduleBookingAlerts(row.id)
    return json({ booking: await publicBooking(row) })
  } catch (error) {
    if (error instanceof Error && error.message.includes("session_overlap")) return json({ error: "That time overlaps another requested or confirmed session. Choose a different window or resolve that request first." }, 409)
    return json({ error: "The session could not be updated. Check the date and time." }, 400)
  }
}
