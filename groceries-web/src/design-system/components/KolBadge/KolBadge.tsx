import { cx } from '../../lib/cx'
import './KolBadge.css'

/** Kolektibilitas dari data klien (PRD 7A). */
export const KOL_LABELS: Record<number, string> = {
  1: 'Lancar',
  2: 'Dalam Perhatian Khusus',
  3: 'Kurang Lancar',
  4: 'Diragukan',
  5: 'Macet',
}

export interface KolBadgeProps {
  /** Kode kolektibilitas 1 Lancar … 5 Macet */
  kol: number | string
  /** Hanya angka; label tetap dibacakan screen reader dan muncul di tooltip */
  compact?: boolean
  className?: string
}

export function KolBadge({ kol, compact, className }: KolBadgeProps) {
  const k = Number(kol)
  const label = KOL_LABELS[k]
  return (
    <span
      className={cx('ca-kol', `ca-kol--${label ? k : 'x'}`, compact && 'ca-kol--compact', className)}
      title={`Kolektibilitas ${label ? k : '?'} · ${label ?? 'Tidak diketahui'}`}
    >
      <span className="ca-kol__num">{label ? k : '?'}</span>
      <span className={compact ? 'ca-sr' : undefined}>{label ?? 'Tidak diketahui'}</span>
    </span>
  )
}
