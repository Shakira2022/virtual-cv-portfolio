import type React from "react"
import "./globals.css"
import { OwnerBookingsProvider } from "@/components/owner-bookings-provider"
import { GuestProvider } from "@/components/guest-provider"

export const metadata = {
  title: "Muhle Mabunda | Software Developer",
  description:
    "Muhle Mabunda's software development portfolio, focused on backend systems, APIs, distributed applications, and practical AI.",
  generator: "Next.js",
}

export const viewport = { themeColor: "#101214" }

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body><OwnerBookingsProvider><GuestProvider>{children}</GuestProvider></OwnerBookingsProvider></body>
    </html>
  )
}
