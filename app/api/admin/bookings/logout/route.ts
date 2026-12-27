import { NextRequest } from "next/server"
import { ADMIN_COOKIE, checkOrigin, cookieOptions, json } from "@/lib/server/booking-http"
import { revokeOwnerSession } from "@/lib/server/booking-database.cjs"

export async function POST(request: NextRequest) {
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  await revokeOwnerSession(request.cookies.get(ADMIN_COOKIE)?.value)
  const response = json({ success: true })
  response.cookies.set(ADMIN_COOKIE, "", { ...cookieOptions(request), maxAge: 0 })
  return response
}
