import { useId } from 'react'
import { cx } from '../../lib/cx'
import { useControlled } from '../../lib/useControlled'
import './Switch.css'

export interface SwitchProps {
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (on: boolean) => void
  label?: string
  /** Label hanya untuk pembaca layar (mis. di sel tabel) */
  hideLabel?: boolean
  disabled?: boolean
  className?: string
}

export function Switch({ checked, defaultChecked, onChange, label, hideLabel, disabled, className }: SwitchProps) {
  const [on, setOn] = useControlled(checked, !!defaultChecked)
  const id = useId()
  return (
    <span className={cx('ca-switch', className)}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        disabled={disabled}
        className="ca-switch__track"
        onClick={() => {
          setOn(!on)
          onChange?.(!on)
        }}
      >
        <span className="ca-switch__thumb" />
      </button>
      {label ? (
        <label className={cx('ca-switch__label', hideLabel && 'ca-sr')} htmlFor={id}>
          {label}
        </label>
      ) : null}
    </span>
  )
}
