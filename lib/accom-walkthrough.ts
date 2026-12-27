import walkthrough from "./accom-walkthrough.json"
import type { Screenshot } from "./portfolio-projects"

export const accomScreenshots: Screenshot[] = walkthrough.map(({ paragraphs: _paragraphs, ...screen }) => ({
  ...screen,
  device: screen.device as Screenshot["device"],
}))

export const accomScreenStories: Record<string, { paragraphs: string[] }> = Object.fromEntries(
  walkthrough.map(screen => [screen.src.split("/").pop()!.replace(/\.png$/, ""), { paragraphs: screen.paragraphs }]),
)
