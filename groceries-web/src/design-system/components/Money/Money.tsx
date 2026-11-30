import { cx } from '../../lib/cx'
import { formatRupiah } from '../../lib/format'
import './Money.css'

export interface MoneyProps {
  /** Rupiah utuh. Dari API berupa string desimal; tidak dikonversi ke float untuk format. */
  value: number | string | null | undefined
  size?: 'sm' | 'md' | 'lg'
  /** Tampilkan tanda + / − (perubahan, koreksi) */
  signed?: boolean
  tone?: 'danger' | 'warning' | 'success'
  className?: string
}

export function Money({ value, size, signed, tone, className }: MoneyProps) {
  const s = value === null || value === undefined ? '' : String(value).trim()
  const negative = s.startsWith('-') && !/^-0+(\.0+)?$/.test(s)
  const positive = s !== '' && !negative && !/^0+(\.0+)?$/.test(s)
  const t = tone ?? (signed && negative ? 'danger' : undefined)
  let text = formatRupiah(value)
  if (signed && positive && text !== '—') text = '+' + text
  return (
    <span className={cx('ca-money', size && size !== 'md' && `ca-money--${size}`, t && `ca-text--${t}`, className)}>
      {text}
    </span>
  )
}
