"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { portfolioPath } from "@/lib/bookings"
import { portraitOutline } from "@/lib/portrait-outline"

export function Portrait() {
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading")
  const image = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const element = image.current
    let mounted = true
    // Also handle an image that finished downloading before hydration.
    if (element?.complete && element.naturalWidth > 0) {
      void element.decode().catch(() => undefined).then(() => { if (mounted) setState("loaded") })
    } else if (element?.complete) setState("error")
    return () => { mounted = false }
  }, [])

  return <div className="portrait" data-state={state} aria-busy={state === "loading"}>
    <svg className="portrait-loader" viewBox={`0 0 ${portraitOutline.width} ${portraitOutline.height}`} aria-hidden="true" focusable="false">
      <path className="portrait-outline" d={portraitOutline.path} vectorEffect="non-scaling-stroke" />
      <path className="portrait-outline-trace" d={portraitOutline.path} pathLength="100" vectorEffect="non-scaling-stroke" />
    </svg>
    <Image ref={image} src={portfolioPath("/muhle-graduation.png")} alt="Muhle Mabunda in graduation attire, holding his diploma" width={portraitOutline.width} height={portraitOutline.height} sizes="(max-width: 560px) 280px, (max-width: 800px) 40vw, 400px" priority className="portrait-image" onLoad={() => setState("loaded")} onError={() => setState("error")} />
    <noscript><style>{`.portrait .portrait-image { opacity: 1; }.portrait .portrait-loader { display: none; }`}</style></noscript>
  </div>
}
