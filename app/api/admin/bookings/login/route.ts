import { NextRequest } from "next/server"
import { z } from "zod"
import { takeLimit, visitorHash } from "@/lib/server/booking-database.cjs"
import { ADMIN_COOKIE, checkOrigin, cookieOptions, json, ownerConfigured, ownerSession, passwordMatches, readBody } from "@/lib/server/booking-http"

export const runtime = "nodejs"
export async function POST(request: NextRequest) {
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  if (!ownerConfigured()) return json({ error: "Owner access has not been configured. Run npm run bookings:setup on the laptop." }, 503)
  try {
    const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local"
    if (!await takeLimit(`login:${visitorHash(address)}`, 10, 15 * 60000)) return json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, 429)
    const { password } = z.object({ password: z.string().max(200) }).strict().parse(await readBody(request))
    if (!passwordMatches(password)) return json({ error: "The owner password is incorrect." }, 401)
    const response = json({ success: true })
    response.cookies.set(ADMIN_COOKIE, await ownerSession(), { ...cookieOptions(request), maxAge: 4 * 3600 })
    return response
  } catch { return json({ error: "Sign-in could not be completed. Please try again." }, 400) }
}
