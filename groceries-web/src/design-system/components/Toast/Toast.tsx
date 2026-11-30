import type { ReactNode } from 'react'
import { create } from 'zustand'
import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import { FEEDBACK_ICON, type FeedbackTone } from '../Alert/Alert'
import { IconButton } from '../Button/Button'
import './Toast.css'

export interface ToastProps {
  tone?: FeedbackTone
  /** Hasil dalam bentuk lampau: "Setoran DEP-0041 terverifikasi" */
  title: string
  message?: string
  /** Mis. tombol "Coba lagi" atau tautan unduh */
  action?: ReactNode
  onClose?: () => void
  className?: string
}

export function Toast({ tone = 'success', title, message, action, onClose, className }: ToastProps) {
  return (
    <div className={cx('ca-toast', `ca-toast--${tone}`, className)} role={tone === 'danger' ? 'alert' : 'status'}>
      <span className="ca-toast__icon">
        <Icon name={FEEDBACK_ICON[tone]} />
      </span>
      <div className="ca-toast__body">
        <p className="ca-toast__title">{title}</p>
        {message ? <p className="ca-toast__msg">{message}</p> : null}
      </div>
      {action ? <div className="ca-toast__action">{action}</div> : null}
      {onClose ? <IconButton size="sm" icon="x" aria-label="Tutup notifikasi" onClick={onClose} /> : null}
    </div>
  )
}

/* ---------- antrean toast (zustand) ---------- */

export interface ToastItem extends Omit<ToastProps, 'onClose' | 'className'> {
  id: number
}

interface ToastStore {
  items: ToastItem[]
  show: (t: Omit<ToastItem, 'id'>) => number
  dismiss: (id: number) => void
}

let seq = 0
const AUTO_DISMISS_MS = 5000

export const useToastStore = create<ToastStore>((set, get) => ({
  items: [],
  show: (t) => {
    const id = ++seq
    set({ items: [...get().items, { ...t, id }].slice(-4) })
    // Sukses/info hilang sendiri; peringatan dan gagal tetap sampai ditutup.
    const tone = t.tone ?? 'success'
    if (tone === 'success' || tone === 'info') setTimeout(() => get().dismiss(id), AUTO_DISMISS_MS)
    return id
  },
  dismiss: (id) => set({ items: get().items.filter((x) => x.id !== id) }),
}))

/** Tampilkan toast dari mana saja (handler, di luar komponen). */
export const toast = (t: Omit<ToastItem, 'id'>) => useToastStore.getState().show(t)

export function useToast() {
  const show = useToastStore((s) => s.show)
  const dismiss = useToastStore((s) => s.dismiss)
  return { show, dismiss }
}

/** Pasang sekali di root aplikasi: antrean pojok kanan bawah. */
export function Toaster() {
  const items = useToastStore((s) => s.items)
  const dismiss = useToastStore((s) => s.dismiss)
  return (
    <div className="ca-toaster" aria-live="polite">
      {items.map(({ id, ...t }) => (
        <Toast key={id} {...t} onClose={() => dismiss(id)} />
      ))}
    </div>
  )
}
