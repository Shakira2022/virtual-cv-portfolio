"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react"
import { projects, type Project } from "@/lib/portfolio-projects"
import { ProjectStatus } from "@/components/project-status"
import { portfolioPath } from "@/lib/bookings"

type Preview = { project: string; image: string; title: string; description: string }
export const appPreviews: Preview[] = [
  { project: "LIVE", image: "live-assistant-afrikaans-detail", title: "Help that stays connected to the request", description: "LIVE brings response maps, calls, and a multilingual assistant together. Its voice controls support people who cannot rely on tapping the screen. Open the walkthrough to see language changes, hands-free navigation, and the requester and responder maps on a phone." },
  { project: "RVAS", image: "rvas-ai-alert-answer", title: "Following an alert back to the evidence", description: "RVAS connects visitor access with a security operations service. Detection rules turn events into alerts, Neo4j connects the supporting records, and a local language model answers questions using the retrieved evidence. Open the walkthrough to follow alerts, controls, and service-dependency investigations." },
  { project: "HelpLift", image: "helplift-giver-dashboard", title: "Connecting community needs with people who can help", description: "HelpLift gives givers, organisations, and administrators different workspaces. A published need becomes something a giver can discover and respond to, while the organisation can manage the support it receives." },
]
export const learningPreviews: Preview[] = [
  { project: "LeafLens", image: "plant-training-learning-metrics", title: "A prediction is the start of the learning workflow", description: "LeafLens classifies a leaf photograph, then lets the user review the crop and condition before saving feedback. Its training interface shows dataset selection, checkpoints, and evaluation results, making the process behind the prediction visible." },
  { project: "Ncuva", image: "ncuva-ai-learning-dashboard", title: "Watching a learning agent make its next move", description: "Ncuva pairs a playable seed-board game with a developer mode. Self-play exposes rewards, Q-value updates, and a training log so a move on the board can be connected to the feedback the agent receives." },
  { project: "Phishing Detection", image: "phishing-training-metrics", title: "Evaluating the mistakes as well as the correct predictions", description: "The email classifier uses text and email-structure features to distinguish phishing from legitimate messages. Its recorded evaluation includes training metrics, a confusion matrix, and precision-recall curves to explain the results beyond a single accuracy score." },
]

export function ProjectPreview({ label, items, onOpen }: { label: string; items: Preview[]; onOpen: (project: Project, screenSrc?: string) => void }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [timerVersion, setTimerVersion] = useState(0)
  const storageKey = `portfolio-preview:${items.map(item => item.project).join(":")}`
  const current = items[index]
  const project = projects.find((item) => item.shortTitle === current.project)!
  const screenshot = project.screenshots.find((item) => item.src.includes(current.image)) ?? project.screenshots[0]

  useEffect(() => {
    let next = items.length > 1 ? 1 + Math.floor(Math.random() * (items.length - 1)) : 0
    try {
      const previous = Number(window.sessionStorage.getItem(storageKey))
      if (Number.isInteger(previous) && previous >= 0 && previous < items.length) next = (previous + 1) % items.length
      window.sessionStorage.setItem(storageKey, String(next))
    } catch { /* A fresh random preview still works when storage is unavailable. */ }
    setIndex(next)
  }, [items.length, storageKey])

  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setIndex((value) => {
        const next = (value + 1) % items.length
        try { window.sessionStorage.setItem(storageKey, String(next)) } catch { /* Rotation does not depend on storage. */ }
        return next
      })
    }, 45000)
    return () => window.clearInterval(timer)
  }, [paused, items.length, storageKey, timerVersion])

  const move = (position: number) => {
    const next = (position + items.length) % items.length
    setIndex(next)
    try { window.sessionStorage.setItem(storageKey, String(next)) } catch { /* Manual selection works without storage. */ }
    setTimerVersion((value) => value + 1)
  }
  return <section className="project-preview" aria-label={label}>
    <div className="preview-label"><h3>{label}</h3></div>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={current.image} className="preview-layout" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
        <button type="button" className="preview-picture" data-device={screenshot.device} onClick={() => onOpen(project, screenshot.src)} aria-label={`Explore ${project.shortTitle}`}>
          <Image src={portfolioPath(screenshot.src)} alt={screenshot.alt} fill sizes="(max-width: 800px) 100vw, 60vw" className="object-contain" loading="eager" unoptimized />
          <span className="preview-open">Explore project <ArrowUpRight size={17} /></span>
        </button>
        <div className="preview-copy"><ProjectStatus project={project} /><p className="muted">{project.title}</p><h4>{current.title}</h4><p>{current.description}</p><button type="button" className="text-button" onClick={() => onOpen(project, screenshot.src)}>See how it works <ArrowRight size={17} /></button></div>
      </motion.div>
    </AnimatePresence>
    <div className="preview-controls"><div className="preview-dots">{items.map((item, position) => <button key={`${item.project}:${item.image}`} type="button" aria-label={`Preview ${items.filter(preview => preview.project === item.project).length > 1 ? item.title : item.project}`} aria-pressed={index === position} onClick={() => move(position)}><span className={index === position ? "active" : ""} /></button>)}</div><div className="inline-actions"><button type="button" className="icon-button" onClick={() => move(index - 1)} aria-label={`Previous ${label} preview`}><ChevronLeft size={18} /></button><button type="button" className="icon-button" onClick={() => setPaused(!paused)} aria-label={paused ? `Play ${label} previews` : `Pause ${label} previews`}>{paused ? <Play size={15} /> : <Pause size={15} />}</button><button type="button" className="icon-button" onClick={() => move(index + 1)} aria-label={`Next ${label} preview`}><ChevronRight size={18} /></button></div></div>
  </section>
}
