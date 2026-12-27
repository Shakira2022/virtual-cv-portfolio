import { NextRequest } from "next/server"
import { z } from "zod"
import { projects } from "@/lib/portfolio-projects"
import { getRuntime, listBookings, pendingCount, setRuntime } from "@/lib/server/booking-database.cjs"
import { checkOrigin, isOwner, json, publicBookings, readBody, type StoredBooking } from "@/lib/server/booking-http"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export async function GET(request: NextRequest) {
  if (!await isOwner(request)) return json({ error: "Owner sign-in required." }, 401)
  try {
    const [bookings, count, running] = await Promise.all([listBookings(null), pendingCount(), getRuntime()])
    return json({ bookings: await publicBookings(bookings as StoredBooking[], running), pendingCount: count, running, projects: projects.map(project => ({ id: project.shortTitle, title: project.title })), serverNow: new Date().toISOString() })
  }
  catch { return json({ error: "Bookings could not be loaded." }, 503) }
}

export async function PATCH(request: NextRequest) {
  if (!await isOwner(request)) return json({ error: "Owner sign-in required." }, 401)
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  try {
    const input = z.object({ projectId: z.string().nullable(), appUrl: z.string().max(500) }).strict().parse(await readBody(request))
    if (input.projectId && !projects.some(project => project.shortTitle === input.projectId)) return json({ error: "Choose a project from the list." }, 400)
    const url = new URL(input.appUrl)
    const local = process.env.NODE_ENV !== "production" && url.protocol === "http:" && ["127.0.0.1", "localhost"].includes(url.hostname)
    if ((!local && url.protocol !== "https:") || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return json({ error: "Enter the HTTPS ngrok origin, without a path, query, or password." }, 400)
    return json({ running: await setRuntime(input.projectId, url.origin) })
  } catch { return json({ error: "The running project could not be saved. Check the ngrok address." }, 400) }
}
