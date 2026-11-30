import { cx } from '../../lib/cx'
import { formatRupiah } from '../../lib/format'
import { Money } from '../Money/Money'
import './CashPosition.css'

export interface CashPositionProps {
  /** Total cash receipt petugas pada periode */
  received: number
  /** Bagian yang setorannya DEPOSIT_VERIFIED */
  verified: number
  /** Bagian yang SUBMITTED_FOR_DEPOSIT, belum diverifikasi kasir */
  submitted: number
  className?: string
}

/**
 * Pembagian kas satu petugas (FSD 04). Tiga bagian saling lepas: terverifikasi, diajukan, belum diajukan.
 * Masih dibawa = semua yang belum diverifikasi kasir (diajukan + belum diajukan). Tidak ada selisih (DECISIONS 2026-10-13).
 */
export function cashSegments({ received, verified, submitted }: CashPositionProps) {
  const r = Math.max(0, received)
  const v = Math.min(Math.max(0, verified), r)
  const s = Math.min(Math.max(0, submitted), r - v)
  return { received: r, verified: v, submitted: s, pending: r - v - s, onHand: r - v }
}

/** Indikator fraud utama: berapa uang tunai yang masih di tangan petugas. */
export function CashPosition(props: CashPositionProps) {
  const seg = cashSegments(props)
  const pct = (n: number) => (seg.received ? `${(n / seg.received) * 100}%` : '0%')
  const parts = [
    { key: 'verified', label: 'Terverifikasi', value: seg.verified },
    { key: 'submitted', label: 'Diajukan setor', value: seg.submitted },
    { key: 'onhand', label: 'Belum diajukan', value: seg.pending },
  ]

  return (
    <div className={cx('ca-cash', props.className)}>
      <div className="ca-cash__head">
        <span className="ca-cash__title">
          Diterima <Money value={seg.received} />
        </span>
        <span className="ca-cash__title">
          Masih dibawa <Money value={seg.onHand} tone={seg.onHand ? 'warning' : undefined} />
        </span>
      </div>
      <div className="ca-cash__bar" role="img" aria-label={parts.map((p) => `${p.label} ${formatRupiah(p.value)}`).join(', ')}>
        {parts.map((p) =>
          p.value > 0 ? <span key={p.key} className={`ca-cash__seg ca-cash__seg--${p.key}`} style={{ width: pct(p.value) }} /> : null,
        )}
      </div>
      <dl className="ca-cash__legend">
        {parts.map((p) => (
          <div key={p.key}>
            <dt>
              <i className={`ca-cash__key ca-cash__seg--${p.key}`} aria-hidden="true" />
              {p.label}
            </dt>
            <dd>
              <Money value={p.value} tone={p.key === 'onhand' && p.value ? 'warning' : undefined} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
