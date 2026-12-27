"use client"

import { useEffect, useState } from "react"
import { Square } from "lucide-react"
import { portfolioPath } from "@/lib/bookings"
import { useOwnerBookings } from "@/components/owner-bookings-provider"

const localProjects = ["LIVE", "RVAS", "Accom"] as const
type ProjectId = typeof localProjects[number]
type Job = { projectId: ProjectId; state: "starting" | "ready" | "failed"; message: string; appUrl?: string }

export function LocalProjectLaunch() {
  const { data, refresh } = useOwnerBookings()
  const [starting, setStarting] = useState<ProjectId | null>(null)
  const [stopping, setStopping] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  useEffect(() => {
    if (!starting) return
    let active = true
    const check = async () => {
      try {
        const response = await fetch(portfolioPath("/api/admin/projects/start"), { cache: "no-store" })
        if (!response.ok) throw new Error("Could not check project startup.")
        const result = await response.json() as { jobs: Job[] }
        const job = result.jobs.find(item => item.projectId === starting)
        if (!active || !job) return
        setMessage(job.message)
        if (job.state === "ready") { setStarting(null); await refresh() }
        if (job.state === "failed") { setError(job.message); setStarting(null) }
      } catch { if (active) { setError("Could not check startup. Please try again."); setStarting(null) } }
    }
    void check()
    const timer = window.setInterval(() => void check(), 2000)
    return () => { active = false; window.clearInterval(timer) }
  }, [starting, refresh])
  const start = async (projectId: ProjectId) => {
    setError(""); setMessage("Starting " + projectId + " on this laptop…")
    try {
      const response = await fetch(portfolioPath("/api/admin/projects/start"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "The project could not start.")
      setStarting(projectId)
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The project could not start."); setMessage("") }
  }
  const stop = async (projectId: string) => {
    setStopping(true); setError(""); setMessage("")
    try {
      const response = await fetch(portfolioPath("/api/admin/projects/stop"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId }) })
      const result = await response.json() as { message?: string; error?: string }
      if (!response.ok) throw new Error(result.error || "The project could not be stopped.")
      setMessage(result.message || `${projectId} is no longer shared.`)
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The project could not be stopped.") }
    finally { await refresh().catch(() => undefined); setStopping(false) }
  }
  return <section className="owner-local-projects">
    <div><h2>Start a project on this laptop</h2><p>The portfolio remains at /portfolio. Each app uses its own local port, and the selected app opens through your shared ngrok address when a booking is available.</p></div>
    <div className="owner-local-actions">{localProjects.map(projectId => <button type="button" className="button" key={projectId} disabled={Boolean(starting) || stopping} onClick={() => void start(projectId)}>{starting === projectId ? "Starting " + projectId + "…" : "Start " + projectId}</button>)}</div>
    {data?.running.project_id && <div className="running-project-link"><p className="running-status">Public now: {data.running.project_id} · {data.running.app_url}</p><div className="running-project-controls"><a className="text-button" href="/" target="_blank" rel="noopener noreferrer">Open {data.running.project_id} on this address ↗</a><button type="button" className="text-button" disabled={Boolean(starting) || stopping} onClick={() => void stop(data.running.project_id!)}><Square size={14} aria-hidden="true" />{stopping ? "Stopping…" : `Stop ${data.running.project_id}`}</button></div><p>Stop closes a verified local app process and pauses its booking link. The portfolio and ngrok stay online.</p></div>}
    {message && <p className="owner-notice" role="status">{message}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </section>
}
