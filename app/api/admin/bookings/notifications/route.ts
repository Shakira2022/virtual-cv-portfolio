import { NextRequest } from "next/server"
import { z } from "zod"
import { listPushDevices, removePushDevice, savePushDevice } from "@/lib/server/booking-database.cjs"
import { configured, validPushEndpoint } from "@/lib/server/owner-alerts.cjs"
import { checkOrigin, isOwner, json, readBody } from "@/lib/server/booking-http"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const subscriptionSchema = z.object({ endpoint: z.string().url().max(4096), expirationTime: z.number().nullable().optional(), keys: z.object({ p256dh: z.string().min(80).max(200).regex(/^[A-Za-z0-9_\-=]+$/), auth: z.string().min(16).max(200).regex(/^[A-Za-z0-9_\-=]+$/) }).strict() }).strict()

export async function GET(request: NextRequest) {
  if (!await isOwner(request)) return json({ error: "Owner sign-in required." }, 401)
  return json({ configured: configured(), publicKey: process.env.BOOKING_PUSH_PUBLIC_KEY || "", deviceCount: (await listPushDevices()).length })
}
export async function POST(request: NextRequest) {
  if (!await isOwner(request)) return json({ error: "Owner sign-in required." }, 401)
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  if (!configured()) return json({ error: "Run npm run bookings:setup and restart the portfolio to configure owner alerts." }, 503)
  try {
    const subscription = subscriptionSchema.parse(await readBody(request))
    if (!validPushEndpoint(subscription.endpoint)) return json({ error: "This browser's push service is not supported." }, 400)
    await savePushDevice(subscription)
    return json({ success: true })
  } catch (error) { return json({ error: error instanceof Error && error.message.includes("device_limit") ? "Five owner devices are already registered. Disable alerts on an old device first." : "This device could not be registered for alerts." }, 400) }
}
export async function DELETE(request: NextRequest) {
  if (!await isOwner(request)) return json({ error: "Owner sign-in required." }, 401)
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  try { const { endpoint } = z.object({ endpoint: z.string().max(4096) }).strict().parse(await readBody(request)); await removePushDevice(endpoint); return json({ success: true }) }
  catch { return json({ error: "Alerts could not be disabled. Please try again." }, 400) }
}
