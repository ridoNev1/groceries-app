import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { Money } from '../Money/Money'
import './BulkActionBar.css'

export interface BulkActionBarProps {
  count: number
  /** Total Rupiah baris terpilih */
  total?: number | string
  actions?: ReactNode
  onClear?: () => void
  className?: string
}

export function BulkActionBar({ count, total, actions, onClear, className }: BulkActionBarProps) {
  if (!count) return null
  return (
    <div className={cx('ca-bulk', className)} role="region" aria-label="Aksi untuk baris terpilih">
      <span className="ca-bulk__count" aria-live="polite">
        <strong>{count}</strong> dipilih
      </span>
      {total !== undefined ? (
        <span className="ca-bulk__sum">
          Total <Money value={total} />
        </span>
      ) : null}
      <div className="ca-bulk__actions">{actions}</div>
      {onClear ? (
        <button type="button" className="ca-bulk__clear" onClick={onClear}>
          Batalkan pilihan
        </button>
      ) : null}
    </div>
  )
}
