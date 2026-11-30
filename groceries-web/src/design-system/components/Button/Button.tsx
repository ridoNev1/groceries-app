import type { ComponentProps, ReactElement } from 'react'
import { Icon, type IconName } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import './Button.css'

export interface ButtonProps extends ComponentProps<'button'> {
  /** primary: satu aksi utama per area. secondary: default. ghost: aksi tersier. danger: tolak, batalkan, reversal. */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'md' | 'sm'
  /** Nama ikon bawaan, atau elemen ikon (mis. dari lucide-react). */
  icon?: IconName | ReactElement
  block?: boolean
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  block,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx('ca-btn', `ca-btn--${variant}`, `ca-btn--${size}`, block && 'ca-btn--block', className)}
      {...rest}
    >
      {typeof icon === 'string' ? <Icon name={icon} /> : icon}
      {children}
    </button>
  )
}

export interface IconButtonProps extends ComponentProps<'button'> {
  /** Wajib: tombol ikon-saja harus punya nama yang dibacakan. */
  'aria-label': string
  icon: IconName | ReactElement
  size?: 'md' | 'sm'
}

export function IconButton({ icon, size = 'md', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button type={type} className={cx('ca-iconbtn', size === 'sm' && 'ca-iconbtn--sm', className)} {...rest}>
      {typeof icon === 'string' ? <Icon name={icon} size={size === 'sm' ? 14 : 16} /> : icon}
    </button>
  )
}
