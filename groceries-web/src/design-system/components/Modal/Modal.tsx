import * as RD from '@radix-ui/react-dialog'
import type { FormEventHandler, ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { IconButton } from '../Button/Button'
import './Modal.css'

export interface ModalProps {
  open: boolean
  /** Pertanyaan yang menyebut objeknya: "Tolak setoran DEP-0042?" */
  title: string
  description?: string
  children?: ReactNode
  /** Tombol aksi mengulang kata kerja: "Tolak setoran", bukan "Ya" */
  footer?: ReactNode
  onClose?: () => void
  size?: 'md' | 'lg'
  /** Sedang menyimpan: Esc, klik latar, dan tombol tutup dinonaktifkan */
  busy?: boolean
  /** Bungkus isi dengan <form>; tombol type="submit" di footer memicu onSubmit */
  onSubmit?: FormEventHandler<HTMLFormElement>
  /** Render tanpa overlay, untuk galeri */
  inline?: boolean
}

function Inner({ title, description, children, footer, onClose, busy, inline }: ModalProps) {
  const Title = inline ? 'h2' : RD.Title
  const Desc = inline ? 'p' : RD.Description
  return (
    <>
      <div className="ca-modal__head">
        <Title className="ca-modal__title">{title}</Title>
        {onClose ? <IconButton icon="x" aria-label="Tutup" disabled={busy} onClick={onClose} /> : null}
      </div>
      {description ? <Desc className="ca-modal__desc">{description}</Desc> : null}
      {children ? <div className="ca-modal__body">{children}</div> : null}
      {footer ? <div className="ca-modal__foot">{footer}</div> : null}
    </>
  )
}

/** Dialog konfirmasi dan form pendek. Fokus terkunci di dalam; Esc dan klik latar menutup kecuali `busy`. */
export function Modal(props: ModalProps) {
  const { open, onClose, size = 'md', busy, onSubmit, inline, description } = props
  const cls = cx('ca-modal', size === 'lg' && 'ca-modal--lg', inline && 'ca-modal--inline')
  if (inline) {
    if (!open) return null
    return (
      <div className={cls} role="dialog" aria-label={props.title}>
        <Inner {...props} />
      </div>
    )
  }
  return (
    <RD.Root open={open} onOpenChange={(o) => !o && !busy && onClose?.()}>
      <RD.Portal>
        <RD.Overlay className="ca-overlay" />
        {/* tanpa description: matikan aria-describedby supaya Radix tidak memperingatkan */}
        <RD.Content asChild {...(description ? {} : { 'aria-describedby': undefined })}>
          {onSubmit ? (
            <form className={cls} onSubmit={onSubmit} noValidate>
              <Inner {...props} />
            </form>
          ) : (
            <div className={cls}>
              <Inner {...props} />
            </div>
          )}
        </RD.Content>
      </RD.Portal>
    </RD.Root>
  )
}
