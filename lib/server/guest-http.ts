import { z } from "zod"
import { NextRequest } from "next/server"
import { takeLimit, visitorHash } from "@/lib/server/booking-database.cjs"
export const guestNameSchema = z.string().transform(name => name.normalize("NFKC").trim().replace(/\s+/gu, " ")).pipe(z.string().min(2).max(50).regex(/^[\p{L}\p{M}\p{N} ._-]+$/u))
export const guestPasswordSchema = z.string().min(10).max(128)
export function guestLimit(request: NextRequest, action: string, maximum: number, duration: number) {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local"
  return takeLimit(`guest:${action}:${visitorHash(address)}`, maximum, duration)
}
