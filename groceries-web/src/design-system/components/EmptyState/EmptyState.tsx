import type { ReactNode } from 'react'
import { Icon, type IconName } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import './EmptyState.css'

export interface EmptyStateProps {
  icon?: IconName
  title: string
  description?: string
  action?: ReactNode
  /** danger: state error dengan tombol "Coba lagi" */
  tone?: 'default' | 'danger'
  className?: string
}

/**
 * Bedakan: belum ada data sama sekali, tidak ada yang cocok dengan filter, dan gagal memuat.
 * Untuk gagal memuat pakai `tone="danger"` + aksi "Coba lagi".
 */
export function EmptyState({ icon = 'inbox', title, description, action, tone = 'default', className }: EmptyStateProps) {
  return (
    <div className={cx('ca-empty', tone === 'danger' && 'ca-empty--danger', className)} role={tone === 'danger' ? 'alert' : undefined}>
      <span className="ca-empty__icon" aria-hidden="true">
        <Icon name={icon} size={22} />
      </span>
      <p className="ca-empty__title">{title}</p>
      {description ? <p className="ca-empty__desc">{description}</p> : null}
      {action ? <div className="ca-empty__action">{action}</div> : null}
    </div>
  )
}
