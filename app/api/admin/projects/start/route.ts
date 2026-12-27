import { NextRequest } from "next/server"
import { z } from "zod"
import { checkOrigin, isOwner, json, readBody } from "@/lib/server/booking-http"
import { setRuntime } from "@/lib/server/booking-database.cjs"
import { startProject } from "@/lib/server/local-project-launcher.cjs"
import { runWorkerTick } from "@/lib/server/booking-emails.cjs"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Job = { state: "starting" | "ready" | "failed"; message: string; projectId: string; appUrl?: string }
const shared = globalThis as typeof globalThis & { __portfolioProjectStartJobs?: Map<string, Job> }
const jobs = shared.__portfolioProjectStartJobs ||= new Map<string, Job>()

export async function GET(request: NextRequest) {
  if (!await isOwner(request)) return json({ error: "Owner sign-in required." }, 401)
  return json({ jobs: [...jobs.values()] })
}

export async function POST(request: NextRequest) {
  if (!await isOwner(request)) return json({ error: "Owner sign-in required." }, 401)
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  if (process.env.VERCEL) return json({ error: "Start local projects from the portfolio running on your laptop." }, 409)
  let projectId: "Accom" | "LIVE" | "RVAS"
  try { projectId = z.object({ projectId: z.enum(["Accom", "LIVE", "RVAS"]) }).strict().parse(await readBody(request)).projectId }
  catch { return json({ error: "Choose Accom, LIVE or RVAS." }, 400) }
  const existing = jobs.get(projectId)
  if (existing?.state === "starting") return json({ job: existing }, 202)
  const job: Job = { projectId, state: "starting", message: "Starting the local project and its services…" }
  jobs.set(projectId, job)
  void (async () => {
    try {
      const started = await startProject(projectId)
      await setRuntime(projectId, started.appUrl)
      job.state = "ready"; job.appUrl = started.appUrl
      job.message = projectId + " is running. Its booked sessions can now open through the shared address."
      void runWorkerTick("local").catch(() => undefined)
    } catch (error) {
      job.state = "failed"
      job.message = error instanceof Error ? error.message : "The project could not start."
    }
  })()
  return json({ job }, 202)
}
