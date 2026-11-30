import { CalendarClock, Truck, Zap } from 'lucide-react'
import { LABEL_MODE, type Mode } from '../lib/domain'

const IKON = { INSTAN: Zap, SAMEDAY: Truck, JADWAL: CalendarClock }

/** Badge mode dengan warna konsisten di semua layar (SRS 5.3). */
export function ModeBadge({ mode, extra }: { mode: Mode; extra?: string }) {
  const I = IKON[mode]
  return (
    <span className={`g-mode g-mode--${mode.toLowerCase()}`}>
      <I size={12} strokeWidth={2} aria-hidden="true" />
      {LABEL_MODE[mode]}
      {extra ? <span className="g-mode__extra">{extra}</span> : null}
    </span>
  )
}
