import { NextRequest } from "next/server"
import { checkOrigin, isOwner, json } from "@/lib/server/booking-http"
import { takeLimit } from "@/lib/server/booking-database.cjs"
import { health } from "@/lib/server/booking-email-store.cjs"
import { mailConfigured, sendTestEmail } from "@/lib/server/booking-emails.cjs"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

export async function GET(request: NextRequest) {
  if (!await isOwner(request)) return json({ error: "Owner sign-in required." }, 401)
  try { return json({ configured: mailConfigured(), ...await health() }) }
  catch { return json({ error: "Email delivery status could not be loaded." }, 503) }
}

export async function POST(request: NextRequest) {
  if (!await isOwner(request)) return json({ error: "Owner sign-in required." }, 401)
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  try {
    if (!await takeLimit("owner:test-email", 3, 3600000)) return json({ error: "Three test emails have already been requested this hour. Check your inbox and spam folder." }, 429)
    if (!mailConfigured()) return json({ error: "The server needs its SMTP settings in .env.local. Restart the portfolio after adding them." }, 503)
    await sendTestEmail()
    return json({ message: "The mail provider accepted the test email for your configured sender address. Check its inbox and spam folder." })
  } catch (error) {
    const code = (error as { code?: string })?.code
    return json({ error: code === "EAUTH" ? "The mail provider rejected the SMTP login. Check the app password in .env.local and restart the portfolio." : "The test email could not be sent. Check the laptop's connection and SMTP settings, then retry." }, 503)
  }
}
