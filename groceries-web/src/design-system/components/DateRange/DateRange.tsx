import { useState } from 'react'
import type { DateRange as DayRange } from 'react-day-picker'
import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import { formatDate, parseIsoDate, toIsoDate } from '../../lib/format'
import { MOBILE_QUERY, useMediaQuery } from '../../lib/useMediaQuery'
import { Button } from '../Button/Button'
import { Calendar } from '../DatePicker/Calendar'
import { Popover, PopoverContent, PopoverTrigger } from '../Popover/Popover'
import './DateRange.css'

export interface DateRangeValue {
  from?: string
  to?: string
}

export interface DateRangePreset {
  label: string
  range: (today: Date) => { from: Date; to: Date }
}

export const DEFAULT_PRESETS: DateRangePreset[] = [
  { label: 'Hari ini', range: (t) => ({ from: t, to: t }) },
  { label: '7 hari terakhir', range: (t) => ({ from: addDays(t, -6), to: t }) },
  { label: 'Bulan ini', range: (t) => ({ from: new Date(t.getFullYear(), t.getMonth(), 1), to: t }) },
  {
    label: 'Bulan lalu',
    range: (t) => ({
      from: new Date(t.getFullYear(), t.getMonth() - 1, 1),
      to: new Date(t.getFullYear(), t.getMonth(), 0),
    }),
  },
]

function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

export interface DateRangeProps {
  /** yyyy-mm-dd, tanggal lokal Asia/Jakarta */
  from?: string
  to?: string
  onChange?: (range: DateRangeValue) => void
  label?: string
  presets?: DateRangePreset[]
  /** Override hari ini (yyyy-mm-dd) untuk preset, preview, dan test */
  today?: string
  /** Tidak bisa memilih setelah hari ini. Default true. */
  disableFuture?: boolean
  placeholder?: string
  className?: string
}

/**
 * Rentang tanggal dalam satu pill. Desktop: popover kalender dua bulan + preset.
 * Di bawah 768px: dua input tanggal native.
 */
export function DateRange({
  from,
  to,
  onChange,
  label = 'Rentang tanggal',
  presets = DEFAULT_PRESETS,
  today,
  disableFuture = true,
  placeholder = 'Pilih rentang tanggal',
  className,
}: DateRangeProps) {
  const mobile = useMediaQuery(MOBILE_QUERY)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<DayRange | undefined>()
  const [mountedAt] = useState(() => new Date())
  const now = parseIsoDate(today) ?? mountedAt
  const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  if (mobile) {
    return (
      <div className={cx('ca-daterange', 'ca-daterange--native', className)} role="group" aria-label={label}>
        <Icon name="calendar" className="ca-daterange__icon" />
        <input
          type="date"
          className="ca-daterange__input"
          aria-label="Dari tanggal"
          value={from ?? ''}
          max={to}
          onChange={(e) => onChange?.({ from: e.target.value || undefined, to })}
        />
        <span className="ca-daterange__sep" aria-hidden="true">
          –
        </span>
        <input
          type="date"
          className="ca-daterange__input"
          aria-label="Sampai tanggal"
          value={to ?? ''}
          min={from}
          onChange={(e) => onChange?.({ from, to: e.target.value || undefined })}
        />
      </div>
    )
  }

  const start = parseIsoDate(from)
  const end = parseIsoDate(to)

  function openChange(next: boolean) {
    if (next) setDraft(start ? { from: start, to: end } : undefined)
    setOpen(next)
  }
  function commit(r: { from: Date; to: Date }) {
    onChange?.({ from: toIsoDate(r.from), to: toIsoDate(r.to) })
    setOpen(false)
  }
  const isPreset = (p: DateRangePreset) => {
    const r = p.range(todayDate)
    return !!draft?.from && !!draft.to && toIsoDate(r.from) === toIsoDate(draft.from) && toIsoDate(r.to) === toIsoDate(draft.to)
  }

  return (
    <Popover open={open} onOpenChange={openChange}>
      <PopoverTrigger className={cx('ca-daterange', className)} aria-label={`${label}: ${start ? `${formatDate(start)} sampai ${formatDate(end)}` : 'belum dipilih'}`}>
        <Icon name="calendar" className="ca-daterange__icon" />
        {start ? (
          <>
            <span>{formatDate(start)}</span>
            <span className="ca-daterange__sep" aria-hidden="true">
              –
            </span>
            <span>{formatDate(end ?? start)}</span>
          </>
        ) : (
          <span className="ca-daterange__placeholder">{placeholder}</span>
        )}
      </PopoverTrigger>
      <PopoverContent className="ca-drpanel" padded={false} align="end" aria-label={label}>
        <div className="ca-drpanel__presets" role="group" aria-label="Preset rentang">
          {presets.map((p) => (
            <button key={p.label} type="button" className="ca-item" aria-pressed={isPreset(p)} onClick={() => commit(p.range(todayDate))}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="ca-drpanel__main">
          <Calendar
            mode="range"
            numberOfMonths={2}
            defaultMonth={draft?.from ? new Date(draft.from.getFullYear(), draft.from.getMonth() - (draft.to && draft.to.getMonth() !== draft.from.getMonth() ? 0 : 1), 1) : addDays(todayDate, -31)}
            selected={draft}
            disabled={disableFuture ? { after: todayDate } : undefined}
            onSelect={(_, day) => {
              setDraft((d) => {
                if (!d?.from || d.to) return { from: day, to: undefined }
                return day < d.from ? { from: day, to: d.from } : { from: d.from, to: day }
              })
            }}
          />
          <div className="ca-drpanel__foot">
            <span className="ca-drpanel__summary" aria-live="polite">
              {draft?.from ? (
                <>
                  <strong>{formatDate(draft.from)}</strong> – <strong>{draft.to ? formatDate(draft.to) : '…'}</strong>
                </>
              ) : (
                'Pilih tanggal awal'
              )}
            </span>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={!draft?.from || !draft.to}
              onClick={() => draft?.from && draft.to && commit({ from: draft.from, to: draft.to })}
            >
              Terapkan
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
