"use client"

import { ArrowRight } from "lucide-react"
import { ProjectPreview } from "@/components/portfolio-preview"
import { projects, type Project } from "@/lib/portfolio-projects"

const previews = [
  { project: "Accom", image: "accom-real-light-student-residence-overview-phone", title: "Finding a place before leaving home", description: "Students can compare accommodation, read house rules, review photos and check the route to campus from a phone. Explore also includes nearby businesses and services, helping a student understand the area before moving." },
  { project: "Accom", image: "accom-real-light-student-messaging-live-phone", title: "A conversation that stays with the application", description: "Students and accommodation operators can speak directly in the app. Messages, delivery states and replies keep the questions about a residence in one conversation, alongside the wider application journey." },
  { project: "Accom", image: "accom-real-light-student-ai-answer-phone", title: "AI support connected to the housing search", description: "The assistant works with the app’s accommodation information to answer a student’s questions. A conversation can bring together budget, campus, amenities and the practical details to compare before choosing a place." },
  { project: "Accom", image: "accom-real-light-landlord-property-profile-desktop", title: "A workspace for accommodation teams", description: "Operators can switch between properties and manage each residence in its own context. Applications, house rules, staff access, maintenance and verification belong to the selected accommodation, with layouts for both phones and computers." },
  { project: "Accom", image: "accom-real-light-university-accreditation-table-desktop", title: "University decisions remain with the university", description: "A university workspace reviews its own accommodation submissions and accreditation sources. Its policies define what must be checked before approval; the platform administrator has a separate view of the system and its administration." },
]

export function AccomDevelopment({ onOpen }: { onOpen: (project: Project, screenSrc?: string) => void }) {
  const accom = projects.find(project => project.shortTitle === "Accom")!
  return <section id="in-development" className="development-section page-width section-space" aria-labelledby="development-title">
    <div className="section-heading"><p className="eyebrow">In development</p><h2 id="development-title">Student living, beyond finding a room.</h2><p>Accom brings accommodation applications and everyday student life into one platform. I’m building the student experience alongside the tools used by accommodation teams, university reviewers and platform administrators.</p></div>
    <ProjectPreview label="Inside Accom / UniCOM" items={previews} onOpen={onOpen} />
    <div className="development-notes"><p>Street View currently opens in Google Maps. Embedded panoramas are planned. University verification is designed around each institution’s own campus records, accreditation lists and review policies.</p><button type="button" className="text-button" onClick={() => onOpen(accom)}>Open the full walkthrough <span>{accom.screenshots.length} screens</span><ArrowRight size={17} /></button></div>
  </section>
}
