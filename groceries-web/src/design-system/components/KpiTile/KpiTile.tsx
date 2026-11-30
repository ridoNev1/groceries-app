import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { Skeleton } from '../Skeleton/Skeleton'
import './KpiTile.css'

/* Ikon garis besar dekoratif, grid 24 */
const TILE_ICONS = {
  cash: ['M2.5 6.5h19v11h-19z', 'M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M5.5 9.5v.01', 'M18.5 14.5v.01'],
  wallet: [
    'M19 7V5.5A1.5 1.5 0 0 0 17.5 4h-12A2.5 2.5 0 0 0 3 6.5v11A2.5 2.5 0 0 0 5.5 20h14a1.5 1.5 0 0 0 1.5-1.5V9a1.5 1.5 0 0 0-1.5-1.5H5.5A2.5 2.5 0 0 1 3 5',
    'M17 13.5h.01',
  ],
  bag: [
    'M9 3.5h6l-1.5 3h-3z',
    'M10.5 6.5C6 8.5 4 12 4 15.5 4 19 6.5 20.5 12 20.5s8-1.5 8-5c0-3.5-2-7-6.5-9',
    'M13.8 11.2c-.4-.6-1.1-.9-1.8-.9-1.1 0-2 .6-2 1.5s.9 1.3 2 1.5 2 .6 2 1.5-.9 1.5-2 1.5c-.8 0-1.5-.3-1.9-.9',
    'M12 9.5v1',
    'M12 16.5v1',
  ],
  users: [
    'M16 20v-1.5a4 4 0 0 0-4-4H6.5a4 4 0 0 0-4 4V20',
    'M9.25 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
    'M21.5 20v-1.5a4 4 0 0 0-3-3.9',
    'M15.5 3.6a3.5 3.5 0 0 1 0 6.8',
  ],
  alert: ['M12 9v4', 'M12 16.5v.01', 'M10.3 3.9L2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
  target: [
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
    'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z',
    'M12 12.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z',
  ],
  receipt: ['M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21z', 'M9 8h6', 'M9 12h6', 'M9 16h3'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
} as const

export type KpiIcon = keyof typeof TILE_ICONS
export type KpiColor = 'mint' | 'peach' | 'pink' | 'blue' | 'violet'

export interface KpiTileProps {
  label: string
  value: ReactNode
  /** Sebut penyebut atau periode: "412 dari 577 rekening" */
  hint?: ReactNode
  /** mint: beres · peach: menunggu · pink: perlu tindakan · blue: hitungan netral · violet: rasio/target */
  color?: KpiColor
  icon?: KpiIcon
  /** Lama: warning → peach, danger → pink */
  tone?: 'warning' | 'danger'
  loading?: boolean
  className?: string
}

export function KpiTile({ label, value, hint, color, icon, tone, loading, className }: KpiTileProps) {
  const c = color ?? (tone === 'warning' ? 'peach' : tone === 'danger' ? 'pink' : 'violet')
  const paths = icon ? TILE_ICONS[icon] : undefined
  return (
    <section className={cx('ca-kpi', `ca-kpi--${c}`, className)} aria-label={label} aria-busy={loading || undefined}>
      {paths ? (
        <svg
          className="ca-kpi__art"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          {paths.map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
      ) : null}
      <p className="ca-kpi__label">{label}</p>
      <p className="ca-kpi__value">{loading ? <Skeleton width="70%" height={24} /> : value}</p>
      {hint || loading ? <p className="ca-kpi__hint">{loading ? <Skeleton width="50%" height={10} /> : hint}</p> : null}
    </section>
  )
}

export function KpiRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('ca-kpi-row', className)}>{children}</div>
}
