import { NextRequest } from "next/server"
import { z } from "zod"
import { findBooking, markOwnerNoteRead } from "@/lib/server/booking-database.cjs"
import { ownerHashForToken } from "@/lib/server/guest-store.cjs"
import { checkOrigin, json, publicBooking, readBody, visitorToken, type StoredBooking } from "@/lib/server/booking-http"

export const runtime = "nodejs"
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  try {
    const hash = await ownerHashForToken(visitorToken(request)), { id } = await context.params
    const booking = hash && /^[a-f0-9-]{36}$/.test(id) ? await findBooking(id) : null
    if (!booking || booking.visitor_hash !== hash) return json({ error: "Session not found." }, 404)
    const { version } = z.object({ version: z.number().int().positive() }).strict().parse(await readBody(request))
    const row = await markOwnerNoteRead(id, hash!, version) as StoredBooking | undefined
    return row ? json({ booking: await publicBooking(row) }) : json({ error: "This reply has changed. Read the latest message before marking it as read." }, 409)
  } catch { return json({ error: "The reply could not be marked as read. Please try again." }, 400) }
}
