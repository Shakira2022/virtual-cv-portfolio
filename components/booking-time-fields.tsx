"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import * as Popover from "@radix-ui/react-popover"
import { Check, Clock3 } from "lucide-react"
import { johannesburgInput, portfolioPath } from "@/lib/bookings"
import { useBookingChanges } from "@/components/booking-live"

export type BookingSlot = { time: string; available: boolean }
export function useBookingTimes(date: string, time: string, onTimeChange: (time: string) => void, paused = false, bookingId = "") {
  const [slots, setSlots] = useState<BookingSlot[]>([]), [loading, setLoading] = useState(true)
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [revision, setRevision] = useState(0)
  const selected = useRef(time), change = useRef(onTimeChange)
  const liveReload = useRef<(() => void) | null>(null)
  useBookingChanges(() => liveReload.current?.(), "availability")
  selected.current = time; change.current = onTimeChange
  useEffect(() => {
    if (paused) return
    const controller = new AbortController(); let sequence = 0
    setLoading(true); setSlots([]); setError("")
    const load = async (initial = false) => {
      const current = ++sequence
      try {
        const query = new URLSearchParams({ date }); if (bookingId) query.set("excludeBooking", bookingId)
        const response = await fetch(portfolioPath(`/api/bookings/availability?${query}`), { cache: "no-store", signal: controller.signal })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || "Available times could not be loaded.")
        if (controller.signal.aborted || current !== sequence) return
        setSlots(result.slots); setError("")
        if (selected.current && !result.slots.some((slot: BookingSlot) => slot.time === selected.current && slot.available)) {
          setNotice(`${selected.current} is unavailable on ${date}. Choose another available time.`)
          change.current("")
        }
      } catch (error) { if (!controller.signal.aborted && current === sequence) { setSlots([]); setError(error instanceof Error ? error.message : "Available times could not be loaded.") } }
      finally { if (initial && !controller.signal.aborted) setLoading(false) }
    }
    void load(true)
    const focus = () => void load()
    liveReload.current = focus
    window.addEventListener("focus", focus)
    return () => { controller.abort(); liveReload.current = null; window.removeEventListener("focus", focus) }
  }, [date, paused, bookingId, revision])
  return { slots, loading, error, notice, clearNotice: () => setNotice(""), reload: () => setRevision(value => value + 1) }
}

function TimeScroller({ slots, value, onChange, disabled }: { slots: BookingSlot[]; value: string; onChange: (value: string) => void; disabled: boolean }) {
  const [open, setOpen] = useState(false), [portalContainer, setPortalContainer] = useState<HTMLElement | undefined>(), id = useId()
  const available = slots.filter(slot => slot.available), hours = [...new Set(available.map(slot => slot.time.slice(0, 2)))]
  const hour = value.slice(0, 2) || hours[0], minutes = available.filter(slot => slot.time.startsWith(`${hour}:`)).map(slot => slot.time.slice(3))
  const minute = value.slice(3) || minutes[0]
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (disabled) setOpen(false) }, [disabled])
  useEffect(() => { setPortalContainer(trigger.current?.closest<HTMLElement>('[role="dialog"]') ?? undefined) }, [])
  const chooseHour = (next: string) => {
    const candidates = available.filter(slot => slot.time.startsWith(`${next}:`))
    onChange(candidates.find(slot => slot.time.slice(3) === minute)?.time || candidates[0].time)
  }
  const navigate = (event: KeyboardEvent<HTMLDivElement>, items: string[], current: string, select: (value: string) => void) => {
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return
    event.preventDefault()
    const index = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : Math.max(0, Math.min(items.length - 1, items.indexOf(current) + (event.key === "ArrowUp" ? -1 : 1)))
    select(items[index]); event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]')[index]?.focus()
  }
  return <Popover.Root open={open} onOpenChange={next => { if (!disabled) { setOpen(next); if (next && !value && available.length) onChange(available[0].time) } }}>
    <Popover.Trigger asChild><button ref={trigger} type="button" className="time-scroller-trigger" aria-label="Preferred time (SAST)" disabled={disabled}><span>{value || "Choose a time"}</span><Clock3 size={17} /></button></Popover.Trigger>
    <Popover.Portal container={portalContainer}><Popover.Content className="time-scroller" align="start" sideOffset={8} collisionPadding={16} aria-label="Choose an available start time" ref={panel} onOpenAutoFocus={event => { event.preventDefault(); const selected = panel.current?.querySelectorAll<HTMLElement>('[aria-selected="true"]'); selected?.[0]?.focus({ preventScroll: true }); selected?.forEach(option => option.scrollIntoView({ block: "nearest" })) }}>
      <p>Available start times · SAST</p><div className="time-scroller-columns">
        <div><span id={`${id}-hours`}>Hour</span><div role="listbox" aria-labelledby={`${id}-hours`} className="time-wheel" onKeyDown={event => navigate(event, hours, hour, chooseHour)}>{hours.map(item => <button key={item} type="button" role="option" aria-selected={hour === item} tabIndex={hour === item ? 0 : -1} onClick={() => chooseHour(item)}>{item}</button>)}</div></div>
        <span className="time-scroller-colon" aria-hidden="true">:</span>
        <div><span id={`${id}-minutes`}>Minute</span><div role="listbox" aria-labelledby={`${id}-minutes`} className="time-wheel" onKeyDown={event => navigate(event, minutes, minute, next => onChange(`${hour}:${next}`))}>{minutes.map(item => <button key={item} type="button" role="option" aria-selected={minute === item} tabIndex={minute === item ? 0 : -1} onClick={() => onChange(`${hour}:${item}`)}>{item}</button>)}</div></div>
      </div><Popover.Close asChild><button type="button" className="button"><Check size={16} />Use {value || "time"}</button></Popover.Close>
    </Popover.Content></Popover.Portal>
  </Popover.Root>
}

export function BookingTimeFields({ date, time, onDateChange, onTimeChange, availability, disabled = false }: { date: string; time: string; onDateChange: (date: string) => void; onTimeChange: (time: string) => void; availability: ReturnType<typeof useBookingTimes>; disabled?: boolean }) {
  const { slots, loading, error, notice } = availability
  return <>
    <div className="booking-time-fields"><label>Preferred date<input required name="date" type="date" disabled={disabled} min={johannesburgInput(new Date().toISOString()).date} max={johannesburgInput(new Date(Date.now() + 120 * 86400000).toISOString()).date} value={date} onChange={event => { availability.clearNotice(); onDateChange(event.target.value) }} /></label><div className="booking-time-choice"><span>Preferred time (SAST)</span><TimeScroller slots={slots} value={time} disabled={disabled || loading || Boolean(error) || !slots.some(slot => slot.available)} onChange={value => { availability.clearNotice(); onTimeChange(value) }} /><input type="hidden" name="time" value={time} /></div></div>
    <p className="time-window-note">Start times: 09:00–18:00 SAST. Each request holds one hour.{loading ? " Checking availability…" : ""}</p>
    {notice && <p className="booking-time-notice" role="alert">{notice}</p>}
    {error && <div className="booking-time-notice" role="alert"><p>{error}</p><button type="button" className="text-button" disabled={disabled} onClick={availability.reload}>Retry available times</button></div>}
    {!loading && !error && slots.length > 0 && slots.every(slot => !slot.available) && <p className="booking-time-notice" role="status">No times are available on this date. Please choose another day.</p>}
  </>
}
