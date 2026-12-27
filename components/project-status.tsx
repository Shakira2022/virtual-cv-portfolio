import type { Project } from "@/lib/portfolio-projects"

export function ProjectStatus({ project }: { project: Project }) {
  if (!project.releaseStatus) return null
  const label = project.releaseStatus === "production"
    ? (project.bookable ? "Production ready · Live testing" : "Production ready")
    : (project.bookable ? "In development · Test available" : "In development")
  return <span className={`project-status status-${project.releaseStatus}`}><span aria-hidden="true" />{label}</span>
}
