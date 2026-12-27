import { NextRequest } from "next/server"
import { z } from "zod"
import { projects } from "@/lib/portfolio-projects"
import { pauseRuntimeIf } from "@/lib/server/booking-database.cjs"
import { checkOrigin, isOwner, json, readBody } from "@/lib/server/booking-http"
import { stopProject } from "@/lib/server/local-project-launcher.cjs"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  if (!await isOwner(request)) return json({ error: "Owner sign-in required." }, 401)
  if (!checkOrigin(request)) return json({ error: "Request origin is not allowed." }, 403)
  if (process.env.VERCEL) return json({ error: "Stop projects from the portfolio running on your laptop." }, 409)
  let projectId: string
  try { projectId = z.object({ projectId: z.string().min(1).max(100) }).strict().parse(await readBody(request)).projectId }
  catch { return json({ error: "Choose a running project." }, 400) }
  if (!projects.some(project => project.shortTitle === projectId)) return json({ error: "Choose a project from the portfolio." }, 400)
  try {
    const result = await stopProject(projectId, () => pauseRuntimeIf(projectId))
    return json({ stopped: result.stopped, message: result.stopped
      ? `${projectId} stopped. The portfolio and ngrok are still running.`
      : `${projectId} is no longer shared. The local process could not be verified safely; close its terminal if it is still running.` })
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not stop the project. Check whether public access is paused." }, 503)
  }
}
