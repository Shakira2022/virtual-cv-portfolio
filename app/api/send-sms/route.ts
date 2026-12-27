import { NextResponse } from "next/server"

// The portfolio uses saved booking requests. The legacy, unused SMS sender is disabled.
export async function POST() {
  return NextResponse.json({ error: "SMS messaging is unavailable. Please use the test-session request form." }, { status: 410 })
}
