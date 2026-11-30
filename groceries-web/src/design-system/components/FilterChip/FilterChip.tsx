import type { Ref } from 'react'
import { Icon, type IconName } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import './FilterChip.css'

export interface FilterChipProps {
  label: string
  /** Ringkasan pilihan; kosong = tidak aktif */
  value?: string
  /** Buka popover pilihan */
  onClick?: () => void
  onClear?: () => void
  icon?: IconName
  /** Status popover yang dikendalikan chip ini */
  expanded?: boolean
  /** Ref ke tombol utama (dipakai FilterPopover untuk anchor dan fokus) */
  ref?: Ref<HTMLButtonElement>
  className?: string
}

export function FilterChip({ label, value, onClick, onClear, icon, expanded, ref, className }: FilterChipProps) {
  const active = value != null && value !== ''
  return (
    <span className={cx('ca-chip', active && 'ca-chip--active', className)}>
      <button
        ref={ref}
        type="button"
        className="ca-chip__main"
        onClick={onClick}
        aria-haspopup="dialog"
        aria-expanded={expanded}
      >
        {icon ? <Icon name={icon} size={14} /> : null}
        <span>
          {label}
          {active ? <span className="ca-chip__value">: {value}</span> : null}
        </span>
        <Icon name="chevdown" size={14} />
      </button>
      {active && onClear ? (
        <button type="button" className="ca-chip__clear" aria-label={`Hapus filter ${label}`} onClick={onClear}>
          <Icon name="x" size={12} />
        </button>
      ) : null}
    </span>
  )
}
