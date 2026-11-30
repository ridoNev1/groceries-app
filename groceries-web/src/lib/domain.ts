// Istilah domain grocery yang dipakai lintas halaman.

export type Mode = 'INSTAN' | 'SAMEDAY' | 'JADWAL'
export const MODES: Mode[] = ['INSTAN', 'SAMEDAY', 'JADWAL']
export const LABEL_MODE: Record<Mode, string> = { INSTAN: 'Instan', SAMEDAY: 'Same-day', JADWAL: 'Jadwal' }
export const KOLOM_MODE = { INSTAN: 'modeInstan', SAMEDAY: 'modeSameday', JADWAL: 'modeJadwal' } as const

export type StatusPengiriman = 'MENUNGGU_PEMBAYARAN' | 'BARU' | 'DIJADWALKAN' | 'DIKEMAS' | 'SIAP_DIAMBIL' | 'DIANTAR' | 'SELESAI' | 'DIBATALKAN'

export const LABEL_METODE: Record<string, string> = { QRIS: 'QRIS', EWALLET: 'E-wallet', VIRTUAL_ACCOUNT: 'Virtual Account' }

export const KOLOM_PAPAN = [
  { status: 'BARU', label: 'Baru' },
  { status: 'DIKEMAS', label: 'Dikemas' },
  { status: 'SIAP_DIAMBIL', label: 'Siap diambil' },
  { status: 'DIANTAR', label: 'Diantar' },
] as const

/** Menit:detik sejak `dari` sampai `now`. */
export function durasi(dari: string | Date, now: number) {
  const s = Math.max(0, Math.floor((now - new Date(dari).getTime()) / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/** BR-28: hijau aman, oranye < 10 menit tersisa, merah lewat 30 menit. */
export function nadaTimer(lunasAt: string | Date, now: number): 'aman' | 'mepet' | 'lewat' {
  const menit = (now - new Date(lunasAt).getTime()) / 60000
  if (menit > 30) return 'lewat'
  if (menit > 20) return 'mepet'
  return 'aman'
}

export const persenTeks = (x: number | null | undefined, digit = 1) =>
  x == null ? 'N/A' : `${(x * 100).toLocaleString('id-ID', { maximumFractionDigits: digit })}%`

export const selisihTeks = (x: number | null | undefined) =>
  x == null ? null : `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`

export const hariIniIso = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** "Rp38,6 jt" untuk KPI ringkas seperti mockup. */
export function rupiahRingkas(n: number) {
  if (n >= 1e9) return `Rp${(n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`
  if (n >= 1e6) return `Rp${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
  return `Rp${n.toLocaleString('id-ID')}`
}
