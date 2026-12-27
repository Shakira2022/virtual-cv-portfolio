export type BookingStatus = "pending" | "confirmed" | "cancelled"
export type BookingAccess = "pending" | "scheduled" | "waiting-for-app" | "available" | "ended" | "cancelled"

export type SavedBooking = {
  id: string
  projectId: string
  projectTitle: string
  name: string
  email: string
  reminderMinutes: 30 | 60
  interests: string
  requestedStart: string
  createdAt: string
  status: BookingStatus
  startsAt: string | null
  endsAt: string | null
  ownerNote: string
  ownerNoteVersion: number
  ownerNoteRead: boolean
  ownerNoteUpdatedAt: string | null
  updatedAt: string
  access: BookingAccess
}

export const portfolioPath = (path = "") => `/portfolio${path}`
export const sessionDate = (value: string) => new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Johannesburg" }).format(new Date(value))

export function johannesburgInput(value: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(value))
  const get = (part: string) => parts.find(item => item.type === part)?.value
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` }
}
