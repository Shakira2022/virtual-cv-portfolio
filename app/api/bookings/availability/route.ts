import { NextRequest } from "next/server"
import { busyWindows, findBooking } from "@/lib/server/booking-database.cjs"
import { ownerHashForToken } from "@/lib/server/guest-store.cjs"
import { availableSlots, parseDay, DURATION_MINUTES } from "@/lib/server/booking-schedule.cjs"
import { json, visitorToken } from "@/lib/server/booking-http"
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date") || ""
  let start: number
  try { start = parseDay(date) } catch (error) { return json({ error: error instanceof Error ? error.message : "Choose a valid date." }, 400) }
  try {
    const excludedId = request.nextUrl.searchParams.get("excludeBooking") || ""
    if (excludedId) {
      const booking = /^[a-f0-9-]{36}$/.test(excludedId) ? await findBooking(excludedId) : null
      const hash = await ownerHashForToken(visitorToken(request))
      if (!hash || !booking || booking.visitor_hash !== hash) return json({ error: "Session not found." }, 404)
    }
    const windows = await busyWindows(new Date(start).toISOString(), new Date(start + 25 * 3600000).toISOString(), excludedId)
    return json({ date, slots: availableSlots(start, windows), durationMinutes: DURATION_MINUTES })
  } catch { return json({ error: "Available times could not be loaded. Please try again." }, 503) }
}
