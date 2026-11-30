import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import { formatDate } from '../../lib/format'
import './DataFreshness.css'

export interface DataFreshnessProps {
  /** Tgl. Data dari unggahan klien, yyyy-mm-dd */
  tglData: string
  /** Tidak dipakai lagi (peringatan basi dihapus 2026-10-15); dibiarkan agar pemanggil lama tetap jalan. */
  today?: string
  className?: string
}

/** Tanggal posisi data dari unggahan klien. Tanpa peringatan "basi": kedaluwarsa ditentukan per tagihan (jatuh tempo). */
export function DataFreshness({ tglData, className }: DataFreshnessProps) {
  return (
    <span className={cx('ca-fresh', className)} title="Tanggal posisi data dari unggahan klien.">
      <Icon name="clock" size={14} />
      <span>
        Tgl. Data <strong>{formatDate(tglData)}</strong>
      </span>
    </span>
  )
}
