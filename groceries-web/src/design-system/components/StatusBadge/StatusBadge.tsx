import { Icon, type IconName } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import './StatusBadge.css'

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

/** Pemetaan kode status backend (PRD Toko Online Grocery) → tone dan label Bahasa Indonesia. */
export const STATUS_MAP = {
  /* pengiriman (BR-25) */
  BARU: ['warning', 'Baru'],
  DIJADWALKAN: ['neutral', 'Dijadwalkan'],
  DIKEMAS: ['neutral', 'Dikemas'],
  SIAP_DIAMBIL: ['info', 'Siap diambil'],
  DIANTAR: ['info', 'Diantar'],
  SELESAI: ['success', 'Selesai'],
  DIBATALKAN: ['danger', 'Dibatalkan'],
  /* order & pembayaran */
  MENUNGGU_PEMBAYARAN: ['warning', 'Menunggu bayar'],
  MENUNGGU: ['warning', 'Menunggu'],
  LUNAS: ['success', 'Lunas'],
  KEDALUWARSA: ['neutral', 'Kedaluwarsa'],
  DIKEMBALIKAN: ['info', 'Dikembalikan'],
  /* produk & stok */
  AKTIF: ['success', 'Aktif'],
  DRAFT: ['neutral', 'Draft'],
  AMAN: ['success', 'Aman'],
  MENIPIS: ['warning', 'Menipis'],
  HABIS: ['danger', 'Habis'],
  /* voucher (BR-34) */
  TERJADWAL: ['info', 'Terjadwal'],
  BERAKHIR: ['neutral', 'Berakhir'],
  /* kurir */
  TERSEDIA: ['success', 'Tersedia'],
  SEDANG_ANTAR: ['info', 'Sedang antar'],
  NONAKTIF: ['neutral', 'Nonaktif'],
} as const satisfies Record<string, readonly [Tone, string]>

export type StatusCode = keyof typeof STATUS_MAP

const TONE_ICON: Record<Tone, IconName> = {
  success: 'check',
  warning: 'clock',
  danger: 'alert',
  info: 'dot',
  neutral: 'dash',
}

export function statusInfo(status: string): { tone: Tone; label: string } {
  const def = (STATUS_MAP as Record<string, readonly [Tone, string]>)[status]
  return def ? { tone: def[0], label: def[1] } : { tone: 'neutral', label: status || '-' }
}

export interface StatusBadgeProps {
  /** Kode status dari backend. Label dan tone ditentukan otomatis. */
  status: StatusCode | (string & {})
  /** Override label, mis. "Menunggu persetujuan batal" */
  label?: string
  tone?: Tone
  /** Tampilkan ikon tone (untuk area padat warna) */
  icon?: boolean
  className?: string
}

export function StatusBadge({ status, label, tone, icon, className }: StatusBadgeProps) {
  const def = statusInfo(status)
  const t = tone ?? def.tone
  return (
    <span className={cx('ca-badge', `ca-badge--${t}`, className)} title={status}>
      {icon ? <Icon name={TONE_ICON[t]} size={12} /> : null}
      {label ?? def.label}
    </span>
  )
}
