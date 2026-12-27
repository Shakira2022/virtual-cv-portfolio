import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { projects } from "@/lib/portfolio-projects"
import type { SavedBooking } from "@/lib/bookings"
import { accessState, getRuntime, saveOwnerSession } from "./booking-database.cjs"
import { isOwnerToken } from "./owner-session.cjs"

export const VISITOR_COOKIE = "portfolio_visitor"
export const ADMIN_COOKIE = "portfolio_owner"
export const TEST_COOKIE = "portfolio_test_session"

export type StoredBooking = {
  id: string; visitor_hash: string; project_id: string; name: string; interests: string
  email: string; reminder_minutes: 30 | 60
  requested_start: string; created_at: string; updated_at: string; status: "pending" | "confirmed" | "cancelled"
  starts_at: string | null; ends_at: string | null; owner_note: string
  owner_note_version: number; owner_note_read_version: number; owner_note_updated_at: string | null
}

type RunningApp = { project_id: string | null; app_url: string }
function serializeBooking(row: StoredBooking, running: RunningApp): SavedBooking {
  return { id: row.id, projectId: row.project_id, projectTitle: projects.find(project => project.shortTitle === row.project_id)?.title || row.project_id, name: row.name, email: row.email || "", reminderMinutes: row.reminder_minutes || 60, interests: row.interests, requestedStart: row.requested_start, createdAt: row.created_at, updatedAt: row.updated_at, status: row.status, startsAt: row.starts_at, endsAt: row.ends_at, ownerNote: row.owner_note, ownerNoteVersion: row.owner_note_version, ownerNoteRead: row.owner_note_version > 0 && row.owner_note_read_version === row.owner_note_version, ownerNoteUpdatedAt: row.owner_note_updated_at, access: accessState(row, running) }
}
export async function publicBooking(row: StoredBooking): Promise<SavedBooking> { return serializeBooking(row, await getRuntime() as RunningApp) }
export async function publicBookings(rows: StoredBooking[], running?: RunningApp): Promise<SavedBooking[]> { const current = running || await getRuntime() as RunningApp; return rows.map(row => serializeBooking(row, current)) }

export function json(body: unknown, status = 200) { return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", "Vary": "Cookie", "X-Content-Type-Options": "nosniff" } }) }
export function visitorToken(request: NextRequest) { const value = request.cookies.get(VISITOR_COOKIE)?.value; return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null }
export const newVisitorToken = () => randomBytes(32).toString("base64url")
export function cookieOptions(request: NextRequest) { return { httpOnly: true, sameSite: "lax" as const, secure: request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto")?.split(",")[0].trim() === "https", path: "/" } }

export function checkOrigin(request: NextRequest) {
  const origin = request.headers.get("origin")
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host")
  if (!origin || request.headers.get("sec-fetch-site") === "cross-site") return false
  try { const scheme = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() || request.nextUrl.protocol.replace(":", ""); return ["http", "https"].includes(scheme) && new URL(origin).origin === new URL(`${scheme}://${host}`).origin } catch { return false }
}

export async function readBody(request: NextRequest): Promise<unknown> {
  if (!request.headers.get("content-type")?.startsWith("application/json") || Number(request.headers.get("content-length") || 0) > 8192) throw new Error("invalid_body")
  const text = await request.text()
  if (Buffer.byteLength(text) > 8192) throw new Error("invalid_body")
  return JSON.parse(text)
}

function sign(value: string) { return createHmac("sha256", process.env.BOOKING_ADMIN_SESSION_SECRET || "").update(value).digest("base64url") }
export function ownerConfigured() { return (process.env.BOOKING_ADMIN_PASSWORD?.length || 0) >= 16 && (process.env.BOOKING_ADMIN_SESSION_SECRET?.length || 0) >= 32 }
export function passwordMatches(value: string) {
  if (!ownerConfigured()) return false
  const hash = (text: string) => createHmac("sha256", process.env.BOOKING_ADMIN_SESSION_SECRET!).update(text).digest()
  return timingSafeEqual(hash(value), hash(process.env.BOOKING_ADMIN_PASSWORD!))
}
export async function ownerSession() { const expiry = Date.now() + 4 * 60 * 60 * 1000; const value = `${expiry}.${randomBytes(18).toString("base64url")}`; const token = `${value}.${sign(value)}`; await saveOwnerSession(token, expiry); return token }
export async function isOwner(request: NextRequest) {
  return isOwnerToken(request.cookies.get(ADMIN_COOKIE)?.value || "")
}
