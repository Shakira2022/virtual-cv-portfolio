import { NextRequest } from "next/server"
import { z } from "zod"
import { canonicalName, findLoginGuest, guestInfo, signInGuest, signOutGuest } from "@/lib/server/guest-store.cjs"
import { verifyPassword } from "@/lib/server/guest-passwords.cjs"
import { takeLimit, visitorHash } from "@/lib/server/booking-database.cjs"
import { checkOrigin, cookieOptions, json, newVisitorToken, readBody, TEST_COOKIE, VISITOR_COOKIE, visitorToken } from "@/lib/server/booking-http"
import { guestLimit, guestNameSchema } from "@/lib/server/guest-http"
export const runtime = "nodejs"
export async function POST(request: NextRequest) {
  if (!checkOrigin(request)) return json({ error: "Please sign in from the portfolio." }, 403)
  try {
    const { name, password } = z.object({ name: guestNameSchema, password: z.string().min(1).max(128) }).strict().parse(await readBody(request))
    if (!await guestLimit(request, "login", 20, 15 * 60000) || !await takeLimit(`guest:name:${visitorHash(canonicalName(name))}`, 10, 15 * 60000)) return json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, 429)
    const profile = await findLoginGuest(name)
    const valid = await verifyPassword(password, profile?.password_hash)
    if (!profile || !valid) return json({ error: "The guest name or password is incorrect." }, 401)
    const token = newVisitorToken(), guest = await signInGuest(profile.id, token)
    await signOutGuest(visitorToken(request))
    const response = json({ guest: await guestInfo(guest) })
    response.cookies.set(VISITOR_COOKIE, token, { ...cookieOptions(request), maxAge: 365 * 86400 })
    response.cookies.set(TEST_COOKIE, "", { ...cookieOptions(request), maxAge: 0 })
    return response
  } catch { return json({ error: "Sign-in could not be completed. Check your guest name and password." }, 400) }
}
