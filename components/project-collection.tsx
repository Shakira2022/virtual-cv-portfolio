"use client"

import Image from "next/image"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight, CalendarDays } from "lucide-react"
import { projects, type FilterCategory, type Project } from "@/lib/portfolio-projects"
import { ProjectStatus } from "@/components/project-status"
import { portfolioPath } from "@/lib/bookings"

const categories: FilterCategory[] = ["All", "Available to test", "Web Apps", "AI & Data", "Security", "Systems & APIs", "Production-ready projects"]

function ProjectGrid({ items, onOpen }: { items: Project[]; onOpen: (project: Project) => void }) {
  return <motion.div layout className={`collection-grid${items.length < 3 ? " collection-grid-short" : ""}`}><AnimatePresence mode="popLayout">{items.map((project, index) => <motion.button layout key={project.shortTitle} type="button" className="collection-project" onClick={() => onOpen(project)} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.24, delay: index * 0.025 }}>
    <div className="collection-image"><Image src={portfolioPath(project.screenshots[0].src)} alt={project.screenshots[0].alt} fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" className="object-contain" /></div>
    <ProjectStatus project={project} />
    <div className="collection-title"><h3>{project.title}</h3><ArrowUpRight size={20} /></div><p>{project.description}</p><span className="muted">{project.screenshots.length} screens · {project.group}</span>
  </motion.button>)}</AnimatePresence></motion.div>
}

export function ProjectCollection({ filter, onFilter, onOpen, onSessions }: { filter: FilterCategory; onFilter: (filter: FilterCategory) => void; onOpen: (project: Project) => void; onSessions: () => void }) {
  const visibleProjects = filter === "Available to test" ? projects.filter(project => project.bookable) : projects.filter(project => filter === "All" || project.group === filter)
  return <div className="collection-sheet">
    <div className="collection-heading"><p className="eyebrow">Project collection</p><h2>Take a closer look.</h2><p>Explore every project. LIVE and Accom currently offer scheduled tests; you can also return to a session you already requested.</p><button type="button" className="text-button" onClick={onSessions}><CalendarDays size={17} />My test sessions</button></div>
    <div className="collection-filters" aria-label="Filter projects">{categories.map(category => <button type="button" key={category} aria-pressed={filter === category} onClick={() => onFilter(category)}>{category}</button>)}</div>
    {filter === "Production-ready projects" ? <>
      <div className="release-heading"><h3>Ready for production</h3><p>LIVE is available for scheduled testing. You can explore RVAS here; its test sessions will open after setup is complete.</p></div>
      <ProjectGrid items={projects.filter(project => project.releaseStatus === "production")} onOpen={onOpen} />
      <div className="release-heading development-heading"><h3>In development · available to test</h3><p>Accom is still being developed. Most features work, and you can request a session to explore them.</p></div>
      <ProjectGrid items={projects.filter(project => project.releaseStatus === "development")} onOpen={onOpen} />
    </> : <ProjectGrid items={visibleProjects} onOpen={onOpen} />}
  </div>
}
