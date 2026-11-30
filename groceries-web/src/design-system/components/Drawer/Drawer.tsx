import * as RD from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { IconButton } from '../Button/Button'
import '../Modal/Modal.css'
import './Drawer.css'

export interface DrawerProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  /** Baris kecil di bawah judul, mis. nomor struk atau rekening */
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  side?: 'right' | 'left'
  className?: string
}

/** Panel samping 480px untuk detail debitur/pinjaman/setoran. Halaman di belakang tetap konteksnya. */
export function Drawer({ open, onClose, title, description, children, footer, side = 'right', className }: DrawerProps) {
  return (
    <RD.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <RD.Portal>
        <RD.Overlay className="ca-overlay" />
        <RD.Content
          className={cx('ca-drawer', side === 'left' && 'ca-drawer--left', className)}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <div className="ca-drawer__head">
            <div className="ca-drawer__titles">
              <RD.Title className="ca-drawer__title">{title}</RD.Title>
              {description ? <RD.Description className="ca-drawer__desc">{description}</RD.Description> : null}
            </div>
            <IconButton icon="x" aria-label="Tutup panel" onClick={onClose} />
          </div>
          <div className="ca-drawer__body">{children}</div>
          {footer ? <div className="ca-drawer__foot">{footer}</div> : null}
        </RD.Content>
      </RD.Portal>
    </RD.Root>
  )
}

/** Daftar label–nilai untuk isi Drawer. */
export function DetailList({ items }: { items: Array<[label: string, value: ReactNode]> }) {
  return (
    <dl className="ca-dl">
      {items.map(([k, v]) => (
        <div key={k} style={{ display: 'contents' }}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}
