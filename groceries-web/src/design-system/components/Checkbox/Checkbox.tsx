import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import './Checkbox.css'

export interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type'> {
  label?: ReactNode
  /** Label hanya untuk pembaca layar (wajib di tabel, sebut barisnya) */
  hideLabel?: boolean
  indeterminate?: boolean
}

export function Checkbox({ label, hideLabel, indeterminate, className, ...rest }: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate
  }, [indeterminate])
  return (
    <label className={cx('ca-check', className)}>
      <input ref={ref} type="checkbox" className="ca-check__input" {...rest} />
      <span className="ca-check__box" aria-hidden="true">
        <Icon name={indeterminate ? 'dash' : 'check'} size={12} />
      </span>
      {label ? <span className={hideLabel ? 'ca-sr' : 'ca-check__label'}>{label}</span> : null}
    </label>
  )
}
