import type { Screenshot } from "@/lib/portfolio-projects"

export function ProjectScreenList({ screens, selected, onSelect }: { screens: Screenshot[]; selected: number; onSelect: (index: number) => void }) {
  const chapters = [...new Set(screens.map(screen => screen.chapter ?? "Screens"))]
  return <div className="screen-list" aria-label="Walkthrough screens">
    {chapters.map(chapter => <section key={chapter}>
      {chapters.length > 1 && <h3>{chapter}</h3>}
      {screens.map((screen, index) => (screen.chapter ?? "Screens") === chapter && <button type="button" key={screen.src} aria-pressed={index === selected} onClick={() => onSelect(index)}>
        <span>{index + 1}.</span><span className="screen-list-caption">{screen.caption}{screen.device && <small>{screen.device}</small>}</span>
      </button>)}
    </section>)}
  </div>
}
