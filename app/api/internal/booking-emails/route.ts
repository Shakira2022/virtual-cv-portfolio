import { timingSafeEqual } from "node:crypto"
import { NextRequest } from "next/server"
import { runWorkerTick } from "@/lib/server/booking-emails.cjs"
import { json } from "@/lib/server/booking-http"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  const actual = Buffer.from(request.headers.get("authorization") || "")
  const expected = Buffer.from(`Bearer ${secret || ""}`)
  if (!secret || actual.length !== expected.length || !timingSafeEqual(actual, expected)) return json({ error: "Unauthorized" }, 401)
  try {
    const result = await runWorkerTick("scheduler", { maxMessages: 1 })
    return json(result, result.configured && !result.failed ? 200 : 503)
  } catch { return json({ error: "Reminder delivery will need another attempt." }, 503) }
}
