import { NextRequest } from "next/server"
import { signOutGuest } from "@/lib/server/guest-store.cjs"
import { checkOrigin, cookieOptions, json, TEST_COOKIE, VISITOR_COOKIE, visitorToken } from "@/lib/server/booking-http"
export async function POST(request: NextRequest) {
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  await signOutGuest(visitorToken(request))
  const response = json({ success: true })
  for (const cookie of [VISITOR_COOKIE, TEST_COOKIE]) response.cookies.set(cookie, "", { ...cookieOptions(request), maxAge: 0 })
  return response
}
