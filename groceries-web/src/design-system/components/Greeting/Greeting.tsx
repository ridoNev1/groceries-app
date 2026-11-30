import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import './Greeting.css'

export interface GreetingProps {
  /** "Rabu, 7 Oktober 2026" (formatDateLong) */
  date?: string
  /** "Selamat pagi, Bu Ratna" */
  title: string
  /** Satu kalimat ringkasan dari data, tampil bergradien */
  subtitle?: string
  /** 2–4 Button; yang pertama boleh primary */
  actions?: ReactNode
  className?: string
}

/** Header khusus Overview. Halaman lain memakai PageHeader. */
export function Greeting({ date, title, subtitle, actions, className }: GreetingProps) {
  return (
    <header className={cx('ca-greeting', className)}>
      {date ? <p className="ca-greeting__date">{date}</p> : null}
      <h1 className="ca-greeting__title">
        {title}
        {subtitle ? <span className="ca-greeting__grad">{subtitle}</span> : null}
      </h1>
      {actions ? <div className="ca-greeting__actions">{actions}</div> : null}
    </header>
  )
}

export interface PageHeaderProps {
  title: string
  description?: string
  /** Kanan: DataFreshness, tombol sekunder, satu tombol primary */
  actions?: ReactNode
  /** Di atas judul, mis. Breadcrumb */
  above?: ReactNode
  className?: string
}

/** Header halaman non-Overview: page-title + deskripsi satu kalimat + aksi di kanan. */
export function PageHeader({ title, description, actions, above, className }: PageHeaderProps) {
  return (
    <header className={cx('ca-pagehead', className)}>
      <div className="ca-pagehead__text">
        {above}
        <h1 className="ca-pagehead__title">{title}</h1>
        {description ? <p className="ca-pagehead__desc">{description}</p> : null}
      </div>
      {actions ? <div className="ca-pagehead__right">{actions}</div> : null}
    </header>
  )
}
