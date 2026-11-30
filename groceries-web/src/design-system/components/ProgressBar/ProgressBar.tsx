import { cx } from '../../lib/cx'
import './ProgressBar.css'

export interface ProgressBarProps {
  label?: string
  caption?: string
  /** 0–100, dihitung backend */
  value: number
  /** Default teal; oranye bila < 34% */
  tone?: 'accent' | 'warning' | 'primary'
  /** Override teks, mis. "N/A" bila target nol */
  valueText?: string
  className?: string
}

export function ProgressBar({ label, caption, value, tone, valueText, className }: ProgressBarProps) {
  const v = Math.max(0, Math.min(100, Number(value) || 0))
  const t = tone ?? (v < 34 ? 'warning' : 'accent')
  const text = valueText ?? `${String(Math.round(v * 10) / 10).replace('.', ',')}%`
  return (
    <div className={cx('ca-progress', !label && 'ca-progress--bare', className)}>
      {label ? (
        <div className="ca-progress__text">
          <span className="ca-progress__label">{label}</span>
          {caption ? <span className="ca-progress__caption">{caption}</span> : null}
        </div>
      ) : null}
      <div
        className="ca-progress__track"
        role="progressbar"
        aria-valuenow={v}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={text}
        aria-label={label ?? 'Progres'}
      >
        <span className={`ca-progress__fill ca-progress__fill--${t}`} style={{ width: `${v}%` }} />
      </div>
      <span className="ca-progress__value">{text}</span>
    </div>
  )
}
