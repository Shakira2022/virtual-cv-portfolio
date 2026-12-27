"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { AnimatePresence, MotionConfig, motion } from "framer-motion"
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Download, Github, Menu, X, ZoomIn, ZoomOut } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { OwnerSessionsLabel } from "@/components/owner-bookings-provider"
import { AccountControl } from "@/components/guest-provider"
import { BookingSessions } from "@/components/booking-sessions"
import { ProjectCollection } from "@/components/project-collection"
import { ProjectStatus } from "@/components/project-status"
import { portfolioPath } from "@/lib/bookings"
import { BookingPanel } from "@/components/portfolio-booking"
import { PortfolioSkills } from "@/components/portfolio-skills"
import { appPreviews, learningPreviews, ProjectPreview } from "@/components/portfolio-preview"
import { projects, type FilterCategory, type Project } from "@/lib/portfolio-projects"
import { getScreenStory } from "@/lib/project-stories"
import { captureLabel } from "@/lib/capture-labels"
import { AccomDevelopment } from "@/components/accom-development"
import { ProjectScreenList } from "@/components/project-screen-list"
import { Portrait } from "@/components/portrait"

const navigation = [["About", "about"], ["Projects", "projects"], ["In development", "in-development"], ["Skills", "skills"], ["Contact", "contact"]]

export default function Portfolio() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState("about")
  const [showSessions, setShowSessions] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [activeProject, setActiveProject] = useState<Project | null>(null)
  const [filter, setFilter] = useState<FilterCategory>("All")
  const [screenIndex, setScreenIndex] = useState(0)
  const [panel, setPanel] = useState<"story" | "booking">("story")
  const [bookingSaving, setBookingSaving] = useState(false)
  const [footerVisible, setFooterVisible] = useState(true)
  const [zoomed, setZoomed] = useState(false)
  const [screensOpen, setScreensOpen] = useState(false)
  const detailScroll = useRef<HTMLDivElement>(null)
  const sheetBody = useRef<HTMLDivElement>(null)
  const screenshot = activeProject?.screenshots[screenIndex]
  const screenStory = screenshot ? getScreenStory(screenshot.src) : undefined
  const screenLabel = screenshot ? captureLabel(screenshot.src) : null

  useEffect(() => {
    const closeSessions = () => { if (showSessions) { setSheetOpen(false); setShowSessions(false) } }
    window.addEventListener("portfolio:close-sessions", closeSessions)
    return () => window.removeEventListener("portfolio:close-sessions", closeSessions)
  }, [showSessions])

  useEffect(() => {
    let previousY = window.scrollY
    let downwardTravel = 0
    let visible = true
    const onScroll = () => {
      const currentY = window.scrollY
      const movement = currentY - previousY
      previousY = currentY
      if (currentY <= 12 || movement < 0) {
        downwardTravel = 0
        if (!visible) { visible = true; setFooterVisible(true) }
      } else if (movement > 0) {
        downwardTravel += movement
        if (visible && downwardTravel >= 8 && !document.activeElement?.closest(".site-footer")) {
          visible = false
          setFooterVisible(false)
        }
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    const showSavedSessions = () => { setShowSessions(true); setActiveProject(null); setSheetOpen(true); setMenuOpen(false) }
    window.addEventListener("portfolio:open-sessions", showSavedSessions)
    if (new URLSearchParams(window.location.search).get("panel") === "sessions") { setShowSessions(true); setSheetOpen(true) }
    const observer = new IntersectionObserver((entries) => {
      const current = entries.find((entry) => entry.isIntersecting)
      if (current) setActiveSection(current.target.id)
    }, { rootMargin: "-15% 0px -65% 0px" })
    navigation.forEach(([, id]) => { const node = document.getElementById(id); if (node) observer.observe(node) })
    return () => { observer.disconnect(); window.removeEventListener("portfolio:open-sessions", showSavedSessions) }
  }, [])

  const openSessions = () => { setShowSessions(true); setActiveProject(null); setSheetOpen(true); setMenuOpen(false) }
  const openCollection = () => { setFilter("All"); setShowSessions(false); setActiveProject(null); setSheetOpen(true); setMenuOpen(false) }
  const openBookableCollection = () => { openCollection(); setFilter("Available to test") }
  const openProject = (project: Project, screenSrc?: string) => { setShowSessions(false); setActiveProject(project); setScreenIndex(Math.max(0, project.screenshots.findIndex(screen => screen.src === screenSrc))); setPanel("story"); setZoomed(false); setScreensOpen(false); setSheetOpen(true) }
  const changeSheetOpen = (open: boolean) => {
    setSheetOpen(open)
    if (!open) {
      const destination = new URL(window.location.href)
      if (destination.searchParams.has("panel")) { destination.searchParams.delete("panel"); window.history.replaceState(window.history.state, "", destination) }
    }
  }
  const changeScreen = (index: number) => { setScreenIndex(index); setZoomed(false); setPanel("story"); detailScroll.current?.scrollTo({ top: 0, behavior: "smooth" }); sheetBody.current?.scrollTo({ top: 0, behavior: "smooth" }) }
  const openBookingPanel = () => {
    setPanel("booking")
    if (window.matchMedia("(max-width: 800px)").matches) {
      const body = sheetBody.current
      const details = detailScroll.current
      if (body && details) body.scrollTo({ top: details.offsetTop - body.offsetTop, behavior: "smooth" })
    } else {
      detailScroll.current?.scrollTo({ top: 0, behavior: "smooth" })
    }
  }
  const stepScreen = (direction: number) => { if (activeProject) changeScreen((screenIndex + direction + activeProject.screenshots.length) % activeProject.screenshots.length) }
  useEffect(() => {
    if (!activeProject || zoomed) return
    const canvas = sheetBody.current?.querySelector<HTMLElement>(".screen-canvas")
    if (!canvas) return
    let start: { x: number; y: number } | null = null
    const down = (event: PointerEvent) => { start = event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : null }
    const up = (event: PointerEvent) => {
      if (!start || event.pointerType !== "touch") { start = null; return }
      const dx = event.clientX - start.x, dy = event.clientY - start.y
      start = null
      if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.25) stepScreen(dx < 0 ? 1 : -1)
    }
    const cancel = () => { start = null }
    canvas.addEventListener("pointerdown", down)
    canvas.addEventListener("pointerup", up)
    canvas.addEventListener("pointercancel", cancel)
    return () => {
      canvas.removeEventListener("pointerdown", down)
      canvas.removeEventListener("pointerup", up)
      canvas.removeEventListener("pointercancel", cancel)
    }
  }, [activeProject, screenIndex, zoomed])

  return <MotionConfig reducedMotion="user"><main>
    <header className="site-header"><div className="site-header-inner"><a className="wordmark" href="#home">Muhle Mabunda</a><nav aria-label="Main navigation" className="desktop-navigation">{navigation.map(([label, id]) => <a key={id} href={`#${id}`} aria-current={activeSection === id ? "location" : undefined}>{label}</a>)}</nav><button type="button" className="header-sessions text-button" onClick={openSessions}><OwnerSessionsLabel /></button><button type="button" className="header-book" aria-label="Book a test" onClick={openBookableCollection}><span className="header-book-label">Book a test</span><CalendarDays className="header-book-icon" size={19} aria-hidden="true" /><ArrowUpRight className="header-book-arrow" size={16} aria-hidden="true" /></button><button type="button" className="mobile-toggle icon-button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button></div><AnimatePresence>{menuOpen && <motion.nav aria-label="Mobile navigation" className="mobile-navigation" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>{navigation.map(([label, id]) => <a key={id} href={`#${id}`} onClick={() => setMenuOpen(false)}>{label}</a>)}<button type="button" onClick={openBookableCollection}>Choose a project to test <ArrowRight size={17} /></button><button type="button" onClick={openSessions}><OwnerSessionsLabel /> <CalendarDays size={17} /></button></motion.nav>}</AnimatePresence></header>

    <section className="hero page-width" id="home"><div className="hero-copy"><p className="eyebrow">Software developer · Johannesburg, South Africa</p><h1>From the backend<br />{" "}to the people<br />{" "}using it.</h1><p>I’m Muhle. I build web applications, APIs, and the services behind them. I enjoy working with AI and finding useful ways to bring it into the products I make.</p><div className="hero-actions"><a href="#projects" className="button">Explore my work <ArrowDown size={17} /></a><a href={portfolioPath("/Muhle_Mabunda_CV.pdf")} download className="text-button">Download CV <Download size={17} /></a></div></div><Portrait /></section>

    <section id="about" className="about-section page-width section-space"><div className="section-heading"><p className="eyebrow">About me</p><h2>I like understanding<br />how things work.</h2></div><div className="about-copy"><p>Backend development is where I put most of my focus: designing APIs, structuring data, connecting services, and handling access properly. I also work on the interface, because a well-built system needs to make sense to the person using it.</p><p>My projects cover emergency response, student services, community support, and machine learning. I enjoy using AI where it adds something useful, whether that means classifying a leaf image, reviewing an email, or helping someone navigate an application.</p><div className="education"><span>Education</span><p>Computer Science & Information Technology<br /><span>North-West University</span></p></div></div></section>

    <section id="projects" className="page-width section-space"><div className="section-heading projects-intro"><p className="eyebrow">Selected work</p><h2>A look inside the projects.</h2><p>These previews introduce a few of the systems I’ve built. Open a walkthrough to follow the screens, understand the decisions behind them, and book a test where one is available.</p></div><ProjectPreview label="Applications & services" items={appPreviews} onOpen={openProject} /><ProjectPreview label="Machine learning in practice" items={learningPreviews} onOpen={openProject} /><div className="collection-link"><p>There’s more to explore across all {projects.length} projects.</p><button type="button" className="button" onClick={openCollection}>View all projects <ArrowRight size={17} /></button></div></section>

    <AccomDevelopment onOpen={openProject} />

    <section id="skills" className="page-width section-space"><PortfolioSkills /></section>

    <section id="contact" className="page-width section-space contact-section"><div><p className="eyebrow">Get in touch</p><h2>Have something in mind?</h2><p>For work, collaboration, or a conversation about one of these projects, send me a message.</p><a className="contact-email" href="mailto:mabundamuhle46@gmail.com">mabundamuhle46@gmail.com <ArrowUpRight size={21} /></a></div><div className="contact-links"><a href="https://github.com/Shakira2022" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={17} /></a><a href="https://www.linkedin.com/in/muhle-mabunda-b951441a7" target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={17} /></a><a href={portfolioPath("/Muhle_Mabunda_CV.pdf")} download>Download CV <Download size={17} /></a><button type="button" onClick={openBookableCollection}>Choose a project to test <ArrowRight size={17} /></button><button type="button" onClick={openSessions}><OwnerSessionsLabel /> <CalendarDays size={17} /></button></div></section><footer className="site-footer page-width" data-hidden={!footerVisible}><span>Muhle Mabunda</span><span>Software development · South Africa</span><div className="footer-access"><AccountControl /></div></footer>

    <Sheet open={sheetOpen} onOpenChange={changeSheetOpen}><SheetContent side="right" className="portfolio-sheet" onEscapeKeyDown={event => { if (bookingSaving) event.preventDefault() }} onInteractOutside={event => { if (bookingSaving) event.preventDefault() }}><SheetTitle className="sr-only">{activeProject ? activeProject.title : showSessions ? "My test sessions" : "All projects"}</SheetTitle><SheetDescription className="sr-only">{activeProject ? "A screen-by-screen project walkthrough with an explanation and test session request." : showSessions ? "Saved test requests, confirmed times, and access to the selected application." : "Browse the project collection and choose a walkthrough."}</SheetDescription>
      <fieldset className="sheet-controls" disabled={bookingSaving} aria-busy={bookingSaving}>
      <AnimatePresence mode="wait" initial={false}>
        {!activeProject ? <motion.div key={showSessions ? "sessions" : "collection"} className="sheet-page" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>{showSessions ? <BookingSessions onBack={openCollection} onSavingChange={setBookingSaving} /> : <ProjectCollection filter={filter} onFilter={setFilter} onOpen={openProject} onSessions={openSessions} />}</motion.div> : screenshot && <motion.div key="project" className="project-sheet" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="project-sheet-header"><button type="button" className="text-button" onClick={() => { setActiveProject(null); setPanel("story") }}><ArrowLeft size={17} />All projects</button><span>{activeProject.title}</span></div>
          <div className="project-sheet-body" ref={sheetBody}><section className="screen-side" data-device={screenshot.device} aria-label="Project screenshot"><div className="screen-toolbar"><p>{screenIndex + 1} / {activeProject.screenshots.length} · {screenshot.caption}</p><button type="button" className="icon-button" aria-label={zoomed ? "Fit full screenshot" : "Enlarge screenshot"} aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>{zoomed ? <ZoomOut size={18} /> : <ZoomIn size={18} />}</button></div><div className={`screen-canvas ${zoomed ? "is-zoomed" : ""}`} tabIndex={zoomed ? 0 : undefined} aria-label={zoomed ? "Enlarged screenshot, scroll to explore" : undefined}><AnimatePresence mode="wait" initial={false}><motion.div className="screen-image" key={screenshot.src} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}><Image src={portfolioPath(screenshot.src)} alt={screenshot.alt} fill sizes="(max-width: 900px) 100vw, 50vw" className="object-contain" priority /></motion.div></AnimatePresence></div><div className="screen-bottom"><button type="button" className="text-button" onClick={() => stepScreen(-1)} aria-label="Previous screen"><ChevronLeft size={19} />Previous</button><button type="button" className="text-button" onClick={() => setScreensOpen(!screensOpen)} aria-expanded={screensOpen}>{screensOpen ? "Hide screen list" : "Choose a screen"}</button><button type="button" className="text-button" onClick={() => stepScreen(1)} aria-label="Next screen">Next<ChevronRight size={19} /></button></div>{screensOpen && <ProjectScreenList screens={activeProject.screenshots} selected={screenIndex} onSelect={index => { changeScreen(index); setScreensOpen(false) }} />}</section>
          <div className="explanation-side" ref={detailScroll}><AnimatePresence mode="wait" initial={false}>{panel === "booking" && activeProject.bookable ? <motion.div key="booking" initial={{ opacity: 0, x: -36 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.28 }}><BookingPanel project={activeProject} onBack={() => setPanel("story")} onSessions={openSessions} onSavingChange={setBookingSaving} /></motion.div> : <motion.div key={screenshot.src} className="screen-story" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 18 }} transition={{ duration: 0.2 }}><ProjectStatus project={activeProject} /><p className="eyebrow">{activeProject.category}</p><p className="project-context">{activeProject.description}</p><div className="screen-story-title"><span>{screenshot.chapter ? `${screenshot.chapter} ? ` : ""}Screen {String(screenIndex + 1).padStart(2, "0")}{screenshot.device ? ` ? ${screenshot.device}` : ""}</span><h2>{screenshot.caption}</h2></div><div className="screen-paragraphs">{screenStory?.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>{screenLabel && <p className="capture-scope">{screenLabel}</p>}<div className="project-technology"><h3>Built with</h3><p>{activeProject.technologies.join(", ")}</p></div>{!activeProject.bookable && <p className="project-test-unavailable">Scheduled testing for this project is coming later.</p>}</motion.div>}</AnimatePresence></div></div>{panel === "story" && <footer className="project-sheet-actions" aria-label="Project actions"><div className="project-sheet-actions-inner">{activeProject.bookable && <button type="button" className="button" onClick={openBookingPanel}><CalendarDays size={17} />Book a test</button>}<a href={activeProject.github} target="_blank" rel="noreferrer" className="text-button"><Github size={17} />View source <ArrowUpRight size={16} /></a></div></footer>}
        </motion.div>}
      </AnimatePresence>
      </fieldset>
    </SheetContent></Sheet>
  </main></MotionConfig>
}
