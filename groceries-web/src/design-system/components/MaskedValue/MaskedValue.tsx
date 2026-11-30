import { useState } from 'react'
import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import { maskValue, type MaskKind } from '../../lib/format'
import './MaskedValue.css'

export interface MaskedValueProps {
  /** Nilai lengkap yang sudah ada di klien (disamarkan di tampilan). Kosongkan bila nilai asli hanya diambil dari server. */
  value?: string
  /** Versi tersamar dari server; dipakai bila `value` tidak ada. */
  masked?: string
  kind?: MaskKind
  /** true hanya bila permission server mengizinkan full reveal */
  canReveal?: boolean
  /** Dipanggil saat nilai dibuka: kirim ke audit log */
  onReveal?: () => void
  /** Ambil nilai asli dari server (server mencatat audit dulu). Dipakai bersama `masked`. */
  reveal?: () => Promise<string | null>
  /** Nama nilai untuk aria-label tombol, mis. "NIK" */
  label?: string
  className?: string
}

export function MaskedValue({ value, masked, kind, canReveal, onReveal, reveal, label = 'nilai', className }: MaskedValueProps) {
  const [shown, setShown] = useState(false)
  const [fetched, setFetched] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const plain = value ?? fetched
  const hidden = value !== undefined ? maskValue(value, kind) : (masked ?? '—')
  return (
    <span className={cx('ca-masked', className)}>
      <span className="ca-mono">{shown && plain !== null ? plain : hidden}</span>
      {canReveal ? (
        <button
          type="button"
          className="ca-masked__toggle"
          aria-label={`${shown ? 'Sembunyikan' : 'Tampilkan'} ${label}`}
          aria-pressed={shown}
          aria-busy={busy}
          disabled={busy}
          onClick={async () => {
            if (shown) return setShown(false)
            if (value === undefined && reveal && fetched === null) {
              setBusy(true)
              try {
                setFetched((await reveal()) ?? '—')
              } catch {
                return
              } finally {
                setBusy(false)
              }
            } else onReveal?.()
            setShown(true)
          }}
        >
          <Icon name={shown ? 'eyeoff' : 'eye'} size={14} />
        </button>
      ) : null}
    </span>
  )
}
