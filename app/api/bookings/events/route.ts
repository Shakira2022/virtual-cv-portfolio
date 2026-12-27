import { NextRequest } from "next/server"
import { checkOrigin, isOwner, json, visitorToken } from "@/lib/server/booking-http"
import { ownerHashForToken } from "@/lib/server/guest-store.cjs"
import { usesPostgres } from "@/lib/server/storage-config.cjs"
import { subscribe } from "@/lib/server/booking-live.cjs"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

type Change = { kind: "booking" | "runtime"; ownerHash?: string }
export async function GET(request: NextRequest) {
  const began = Date.now()
  const origin = request.headers.get("origin")
  if (request.headers.get("sec-fetch-site") === "cross-site" || origin && !checkOrigin(request)) return json({ error: "Open live updates from the portfolio." }, 403)
  try {
    if (!usesPostgres()) return json({ error: "Live updates require PostgreSQL." }, 503)
    const owner = await isOwner(request), token = visitorToken(request)
    const hash = owner ? null : await ownerHashForToken(token)
    if (!owner && !hash) return json({ error: "Choose a guest name or sign in first." }, 401)
    const encoder = new TextEncoder()
    let end: () => void = () => {}
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        let closed = false, release: (() => void) | undefined, heartbeat: ReturnType<typeof setInterval> | undefined
        let lifetime: ReturnType<typeof setTimeout> | undefined, checking = false
        const send = (event: string) => { if (!closed) { try { controller.enqueue(encoder.encode(`event: ${event}\ndata: {}\n\n`)) } catch { end() } } }
        end = () => {
          if (closed) return
          closed = true; if (heartbeat) clearInterval(heartbeat); if (lifetime) clearTimeout(lifetime)
          request.signal.removeEventListener("abort", end); release?.(); try { controller.close() } catch {}
        }
        const valid = async () => owner ? await isOwner(request) : await ownerHashForToken(token) === hash
        const check = async () => {
          if (closed || checking) return
          checking = true
          try {
            if (!await valid()) { send("session-ended"); end(); return }
            if (!closed) controller.enqueue(encoder.encode(": connected\n\n"))
          } catch { end() }
          finally { checking = false }
        }
        request.signal.addEventListener("abort", end, { once: true })
        controller.enqueue(encoder.encode("retry: 2000\n\n"))
        lifetime = setTimeout(end, Math.max(1000, 50000 - (Date.now() - began)))
        void (async () => {
          try {
            release = await subscribe((change: Change) => {
              if (change.kind === "runtime" || owner || change.ownerHash === hash) send("bookings")
              if (change.kind === "booking") send("availability")
            }, end)
            if (closed || request.signal.aborted) { release(); end(); return }
            if (!await valid()) { send("session-ended"); end(); return }
            if (closed) return
            send("ready")
            heartbeat = setInterval(() => void check(), 10000)
          } catch { end() }
        })()
        if (request.signal.aborted) end()
      },
      cancel() { end() },
    })
    return new Response(stream, { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "private, no-store, no-transform", "Vary": "Cookie", "X-Accel-Buffering": "no", "X-Content-Type-Options": "nosniff" } })
  } catch { return json({ error: "Live updates are reconnecting." }, 503) }
}
