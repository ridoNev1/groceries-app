import { useRef, type KeyboardEvent } from 'react'
import { cx } from '../../lib/cx'
import { formatNumber } from '../../lib/format'
import { useControlled } from '../../lib/useControlled'
import './SegmentedControl.css'

export interface SegmentedOption {
  value: string
  label: string
  count?: number
}

export interface SegmentedControlProps {
  options: SegmentedOption[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  /** aria-label grup */
  label: string
  size?: 'md' | 'sm'
  className?: string
}

const ARROW_STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/** Satu dari 2–5 opsi: tab status di atas tabel atau preset periode. Panah kiri/kanan berpindah opsi. */
export function SegmentedControl({ options, value, defaultValue, onChange, label, size = 'md', className }: SegmentedControlProps) {
  const [current, setCurrent] = useControlled(value, defaultValue ?? options[0]?.value ?? '')
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  function select(i: number) {
    const o = options[(i + options.length) % options.length]
    if (!o) return
    setCurrent(o.value)
    onChange?.(o.value)
    refs.current[(i + options.length) % options.length]?.focus()
  }
  function onKey(e: KeyboardEvent, i: number) {
    const step = ARROW_STEP[e.key]
    if (!step) return
    e.preventDefault()
    select(i + step)
  }

  return (
    <div className={cx('ca-seg', size === 'sm' && 'ca-seg--sm', className)} role="radiogroup" aria-label={label}>
      {options.map((o, i) => {
        const on = o.value === current
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className={cx('ca-seg__opt', on && 'ca-seg__opt--on')}
            onClick={() => select(i)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {o.label}
            {o.count != null ? <span className="ca-seg__count">{formatNumber(o.count)}</span> : null}
          </button>
        )
      })}
    </div>
  )
}
