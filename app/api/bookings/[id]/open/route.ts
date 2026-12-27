import { NextRequest, NextResponse } from "next/server"
import { resolveAccess } from "@/lib/server/booking-database.cjs"
import { cookieOptions, json, TEST_COOKIE, visitorToken } from "@/lib/server/booking-http"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const access = await resolveAccess(visitorToken(request), id)
    if (!access && request.nextUrl.searchParams.get("from") === "email") {
      const destination = new URL("/portfolio?panel=sessions", process.env.BOOKING_PUBLIC_URL || process.env.BOOKING_APP_URL || request.url)
      const response = NextResponse.redirect(destination, 303)
      response.headers.set("Cache-Control", "private, no-store")
      return response
    }
    if (!access) return json({ error: "This session is not available yet. Return to My test sessions for its current status." }, 403)
    const response = NextResponse.redirect(access.runtime.app_url, 303)
    response.headers.set("Cache-Control", "private, no-store")
    response.headers.set("Referrer-Policy", "no-referrer")
    response.cookies.set(TEST_COOKIE, id, { ...cookieOptions(request), maxAge: Math.max(1, Math.ceil((Date.parse(access.booking.ends_at) - Date.now()) / 1000)) })
    return response
  } catch { return json({ error: "The application could not be opened. Please try again." }, 503) }
}
