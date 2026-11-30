import type { ReactNode } from 'react'
import { Icon, type IconName } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import './Alert.css'

export type FeedbackTone = 'info' | 'success' | 'warning' | 'danger'

export const FEEDBACK_ICON: Record<FeedbackTone, IconName> = {
  info: 'info',
  success: 'check',
  warning: 'clock',
  danger: 'alert',
}

export interface AlertProps {
  tone?: FeedbackTone
  /** Kejadian dengan data spesifik: "Setoran DEP-0042 menunggu verifikasi" */
  title?: string
  children?: ReactNode
  /** Biasanya <Button size="sm"> */
  action?: ReactNode
  className?: string
}

export function Alert({ tone = 'info', title, children, action, className }: AlertProps) {
  return (
    <div className={cx('ca-alert', `ca-alert--${tone}`, className)} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon name={FEEDBACK_ICON[tone]} />
      <div className="ca-alert__body">
        {title ? <p className="ca-alert__title">{title}</p> : null}
        {children ? <div className="ca-alert__text">{children}</div> : null}
      </div>
      {action ? <div className="ca-alert__action">{action}</div> : null}
    </div>
  )
}
