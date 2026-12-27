import { NextRequest } from "next/server"
import { cancelBooking } from "@/lib/server/booking-database.cjs"
import { ownerHashForToken } from "@/lib/server/guest-store.cjs"
import { checkOrigin, json, publicBooking, visitorToken, type StoredBooking } from "@/lib/server/booking-http"

export const runtime = "nodejs"
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  const token = visitorToken(request), { id } = await context.params
  if (!token || !/^[a-f0-9-]{36}$/.test(id)) return json({ error: "Session not found." }, 404)
  try {
    const hash = await ownerHashForToken(token)
    if (!hash) return json({ error: "Session not found." }, 404)
    const row = await cancelBooking(id, hash) as StoredBooking | undefined
    return row ? json({ booking: await publicBooking(row) }) : json({ error: "Session not found or already cancelled." }, 404)
  } catch { return json({ error: "The session could not be cancelled. Please try again." }, 503) }
}
