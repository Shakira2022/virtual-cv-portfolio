import { NextRequest } from "next/server"
import { z } from "zod"
import { guestInfo, protectExistingGuest, readGuest } from "@/lib/server/guest-store.cjs"
import { hashPassword } from "@/lib/server/guest-passwords.cjs"
import { checkOrigin, json, readBody, visitorToken } from "@/lib/server/booking-http"
import { guestLimit, guestPasswordSchema } from "@/lib/server/guest-http"
export const runtime = "nodejs"
export async function POST(request: NextRequest) {
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  try {
    const { password, confirmPassword } = z.object({ password: guestPasswordSchema, confirmPassword: z.string().max(128) }).strict().parse(await readBody(request))
    if (password !== confirmPassword) return json({ error: "The passwords do not match." }, 400)
    const token = visitorToken(request), guest = await readGuest(token)
    if (!guest || guest.password_hash) return json({ error: "Choose your remembered guest first." }, 401)
    if (!await guestLimit(request, "protect", 10, 3600000)) return json({ error: "Too many attempts. Please try again later." }, 429)
    return json({ guest: await guestInfo(await protectExistingGuest(token, await hashPassword(password))) })
  } catch (error) { return json({ error: error instanceof Error && error.message.includes("guest_name_taken") ? "That name is already protected. Change your guest name before setting a password." : "Use a password of 10–128 characters. Passwords are created when you have a test booking." }, 400) }
}
