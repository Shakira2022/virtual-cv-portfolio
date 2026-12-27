import { scheduleBookingAlerts } from "@/lib/server/booking-notifications"
import { NextRequest } from "next/server"
import { z } from "zod"
import { projects } from "@/lib/portfolio-projects"
import { requestedStart } from "@/lib/server/booking-schedule.cjs"
import { createBooking, listBookings, takeLimit, visitorHash } from "@/lib/server/booking-database.cjs"
import { ownerHashForToken, readGuest } from "@/lib/server/guest-store.cjs"
import { hashPassword } from "@/lib/server/guest-passwords.cjs"
import { checkOrigin, json, publicBooking, publicBookings, readBody, visitorToken, type StoredBooking } from "@/lib/server/booking-http"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const requestSchema = z.object({ projectId: z.string().max(80), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), interests: z.string().trim().min(10).max(2000), email: z.string().trim().email().max(254), reminderMinutes: z.union([z.literal(30), z.literal(60)]).default(60), password: z.string().min(10).max(128).optional(), confirmPassword: z.string().max(128).optional() }).strict()

export async function GET(request: NextRequest) {
  try {
    const hash = await ownerHashForToken(visitorToken(request))
    const bookings = hash ? await publicBookings(await listBookings(hash) as StoredBooking[]) : []
    return json({ bookings, serverNow: new Date().toISOString() })
  } catch { return json({ error: "Sessions could not be loaded. Please try again." }, 503) }
}

export async function POST(request: NextRequest) {
  if (!checkOrigin(request)) return json({ error: "Please submit this request from the portfolio." }, 403)
  let input: z.infer<typeof requestSchema>
  try { input = requestSchema.parse(await readBody(request)) } catch { return json({ error: "Enter a valid reminder email, choose an available time, describe what you want to test, and use at least 10 characters for a new password." }, 400) }
  if (!projects.some(project => project.shortTitle === input.projectId && project.bookable)) return json({ error: "Test bookings are currently available for LIVE and Accom only." }, 400)
  let requested: string
  try { requested = requestedStart(input.date, input.time) } catch (error) { return json({ error: error instanceof Error ? error.message : "Choose an available date and time." }, 400) }
  try {
    const token = visitorToken(request), guest = await readGuest(token)
    if (!guest) return json({ error: "Choose a guest name before booking." }, 401)
    if (!guest.password_hash && (!input.password || input.password !== input.confirmPassword)) return json({ error: "Create and confirm a password to keep your test sessions private." }, 400)
    if (guest.password_hash && !guest.session_authenticated) return json({ error: "Sign in with your guest password before booking." }, 401)
    const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local"
    if (!await takeLimit(`request:${visitorHash(address)}`, 20, 3600000)) return json({ error: "Too many requests. Please try again later." }, 429)
    const passwordHash = !guest.password_hash ? await hashPassword(input.password!) : undefined
    const booking = await createBooking({ guest_token: token, password_hash: passwordHash, visitor_hash: guest.owner_hash, project_id: input.projectId, name: guest.name, interests: input.interests, email: input.email, reminder_minutes: input.reminderMinutes, requested_start: requested }) as StoredBooking
    scheduleBookingAlerts(booking.id)
    return json({ booking: await publicBooking(booking) }, 201)
  } catch (error) {
    const message = error instanceof Error ? error.message : ""
    if (message.includes("session_overlap")) return json({ error: "That time is no longer available. Choose another time." }, 409)
    if (message.includes("guest_name_taken")) return json({ error: "That guest name is already protected. Sign in with its password or choose a different name." }, 409)
    if (message.includes("request_limit")) return json({ error: "You can request up to five sessions a day. Your saved requests are in My test sessions." }, 429)
    if (message.includes("UNIQUE constraint")) return json({ error: "You already requested this project at that time. Open My test sessions to see it." }, 409)
    return json({ error: "The request could not be saved. Please try again." }, 503)
  }
}
