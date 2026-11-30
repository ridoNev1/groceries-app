/*
 * Format angka, tanggal, dan PII untuk UI. Nilai uang dari API berupa string desimal;
 * Intl.NumberFormat memformat string secara presisi, jadi tidak ada float di jalur uang.
 */

const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })

type Amount = number | string | null | undefined

function isBlank(value: Amount): value is null | undefined | '' {
  return value === null || value === undefined || value === ''
}

/** `Rp 1.250.000`. Kosong/invalid → `—`. Negatif memakai tanda minus `−`. */
export function formatRupiah(value: Amount): string {
  if (isBlank(value)) return '—'
  const s = String(value).trim()
  if (!/^-?\d+(\.\d+)?$/.test(s)) return '—'
  const negative = s.startsWith('-') && !/^-0+(\.0+)?$/.test(s)
  const abs = s.replace(/^-/, '') as `${number}`
  return (negative ? '−' : '') + 'Rp ' + nf.format(abs)
}

/** Ringkas untuk kalimat: `Rp 11,6 juta`, `Rp 1,2 miliar`. Di bawah 1 juta memakai format penuh. */
export function formatRupiahShort(value: Amount): string {
  if (isBlank(value)) return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return '—'
  const abs = Math.abs(n)
  const sign = n < 0 ? '−' : ''
  if (abs >= 1e12) return `${sign}Rp ${nf1.format(abs / 1e12)} triliun`
  if (abs >= 1e9) return `${sign}Rp ${nf1.format(abs / 1e9)} miliar`
  if (abs >= 1e6) return `${sign}Rp ${nf1.format(abs / 1e6)} juta`
  return formatRupiah(value)
}

/** `71,4%`. Penyebut nol atau kosong → `N/A` (PRD bagian 6). */
export function formatPercent(numerator: number, denominator: number): string {
  if (!denominator) return 'N/A'
  return nf1.format((numerator / denominator) * 100) + '%'
}

/** Angka biasa dengan pemisah ribuan titik. */
export function formatNumber(value: number): string {
  return nf.format(value)
}

function toDate(value: string | Date): Date {
  if (value instanceof Date) return value
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  // Tanggal tanpa jam: tengah hari UTC supaya tetap hari yang sama di zona WIB.
  if (m) return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12))
  return new Date(value)
}

const dfShort = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' })
const dfDayMonth = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', timeZone: 'Asia/Jakarta' })
const dfLong = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })
const dfTime = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })

/** `07 Okt 2026`. Input `yyyy-mm-dd` dibaca sebagai tanggal lokal. */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—'
  const d = toDate(value)
  return Number.isNaN(d.getTime()) ? '—' : dfShort.format(d)
}

/** `07 Okt` untuk kolom tabel dalam tahun berjalan. */
export function formatDayMonth(value: string | Date): string {
  const d = toDate(value)
  return Number.isNaN(d.getTime()) ? '—' : dfDayMonth.format(d)
}

/** `Rabu, 7 Oktober 2026` untuk header Overview. */
export function formatDateLong(value: string | Date): string {
  return dfLong.format(toDate(value))
}

/** `14.05 WIB`. */
export function formatTime(value: string | Date): string {
  return dfTime.format(toDate(value)) + ' WIB'
}

/** Tanggal lokal ke `yyyy-mm-dd`. */
export function toIsoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function parseIsoDate(value: string | undefined): Date | undefined {
  if (!value) return undefined
  const d = toDate(value)
  return Number.isNaN(d.getTime()) ? undefined : d
}

export type MaskKind = 'nik' | 'phone' | 'account'

/** Samarkan PII: NIK 4 depan + 4 belakang, telepon 4 + 3, rekening 4 belakang. */
export function maskValue(value: string, kind?: MaskKind): string {
  const s = String(value ?? '')
  if (kind === 'nik') return s.slice(0, 4) + '•'.repeat(Math.max(0, s.length - 8)) + s.slice(-4)
  if (kind === 'phone') return s.slice(0, 4) + '•'.repeat(Math.max(0, s.length - 7)) + s.slice(-3)
  if (kind === 'account') return '•'.repeat(Math.max(0, s.length - 4)) + s.slice(-4)
  return s.replace(/.(?=.{4})/g, '•')
}

/** Inisial dari nama: "Andi Pratama" → "AP". */
export function initials(name: string): string {
  const p = String(name || '?').trim().split(/\s+/)
  const first = p[0]?.[0] ?? '?'
  const last = p.length > 1 ? (p[p.length - 1]?.[0] ?? '') : ''
  return (first + last).toUpperCase()
}
