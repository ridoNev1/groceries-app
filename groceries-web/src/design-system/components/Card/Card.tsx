import { useId, type ReactElement, type ReactNode } from 'react'
import { Icon, type IconName } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import './Card.css'

export interface CardProps {
  /** Menyebut isinya ("Uang dibawa per petugas"), bukan nama fitur */
  title?: string
  icon?: IconName | ReactElement
  /** Mis. "· hari ini" atau "9 petugas" */
  meta?: ReactNode
  actions?: ReactNode
  /** highlight: gradien violet, maksimal satu per layar, untuk kebijakan/pengumuman */
  variant?: 'default' | 'highlight'
  /** Tanpa padding samping dan bawah, untuk DataTable + Pagination */
  flush?: boolean
  children?: ReactNode
  className?: string
}

export function Card({ title, icon, meta, actions, variant = 'default', flush, children, className }: CardProps) {
  const titleId = useId()
  return (
    <section
      className={cx('ca-card', variant === 'highlight' && 'ca-card--highlight', flush && 'ca-card--flush', className)}
      aria-labelledby={title ? titleId : undefined}
    >
      {title || actions ? (
        <div className="ca-card__head">
          {icon ? <span className="ca-card__icon">{typeof icon === 'string' ? <Icon name={icon} /> : icon}</span> : null}
          {title ? (
            <h2 id={titleId} className="ca-card__title">
              {title}
            </h2>
          ) : null}
          {meta ? <span className="ca-card__meta">{meta}</span> : null}
          {actions ? <div className="ca-card__actions">{actions}</div> : null}
        </div>
      ) : null}
      <div className="ca-card__body">{children}</div>
    </section>
  )
}
