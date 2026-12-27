import { NextRequest } from "next/server"
import { z } from "zod"
import { createGuest, ensureLegacyGuest, guestInfo, renameGuest, signOutGuest } from "@/lib/server/guest-store.cjs"
import { checkOrigin, cookieOptions, isOwner, json, newVisitorToken, readBody, TEST_COOKIE, VISITOR_COOKIE, visitorToken } from "@/lib/server/booking-http"
import { guestLimit, guestNameSchema } from "@/lib/server/guest-http"
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export async function GET(request: NextRequest) {
  try { return json({ guest: await guestInfo(await ensureLegacyGuest(visitorToken(request))), owner: await isOwner(request) }) }
  catch { return json({ error: "Your guest details could not be loaded. Please try again." }, 503) }
}
export async function POST(request: NextRequest) {
  if (!checkOrigin(request)) return json({ error: "Please continue from the portfolio." }, 403)
  try {
    const { name } = z.object({ name: guestNameSchema }).strict().parse(await readBody(request))
    if (!await guestLimit(request, "create", 30, 3600000)) return json({ error: "Too many guest changes. Please try again later." }, 429)
    const token = newVisitorToken(), guest = await createGuest(name, token)
    await signOutGuest(visitorToken(request))
    const response = json({ guest: await guestInfo(guest) }, 201)
    response.cookies.set(VISITOR_COOKIE, token, { ...cookieOptions(request), maxAge: 365 * 86400 })
    response.cookies.set(TEST_COOKIE, "", { ...cookieOptions(request), maxAge: 0 })
    return response
  } catch { return json({ error: "Use a guest name with 2–50 letters, numbers, spaces, dots, hyphens, or underscores." }, 400) }
}
export async function PATCH(request: NextRequest) {
  if (!checkOrigin(request)) return json({ error: "Please continue from the portfolio." }, 403)
  try {
    const { name } = z.object({ name: guestNameSchema }).strict().parse(await readBody(request))
    if (!await guestLimit(request, "rename", 20, 3600000)) return json({ error: "Too many changes. Please try again later." }, 429)
    return json({ guest: await guestInfo(await renameGuest(visitorToken(request), name)) })
  } catch (error) { return json({ error: error instanceof Error && error.message.includes("guest_name_taken") ? "That guest name is already protected. Choose another name or sign in with its password." : "This guest name could not be changed. Choose a valid name before your first booking." }, 400) }
}
