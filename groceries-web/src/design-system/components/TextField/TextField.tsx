import { useId, type ComponentProps, type ReactNode } from 'react'
import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import './TextField.css'

export interface FieldFrameProps {
  id: string
  label: string
  hint?: ReactNode
  error?: string
  required?: boolean
  className?: string
  children: ReactNode
}

/** Label + hint/error bersama untuk TextField, TextArea, Select, Combobox, DatePicker. */
export function FieldFrame({ id, label, hint, error, required, className, children }: FieldFrameProps) {
  return (
    <div className={cx('ca-field', error && 'ca-field--error', className)}>
      <label className="ca-field__label" htmlFor={id}>
        {label}
        {required ? (
          <span className="ca-field__req" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-hint`} className="ca-field__hint ca-field__hint--error">
          <Icon name="alert" size={14} />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="ca-field__hint">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export interface TextFieldProps extends Omit<ComponentProps<'input'>, 'prefix'> {
  label: string
  hint?: ReactNode
  error?: string
  /** Teks di depan input, mis. "Rp" */
  prefix?: string
  /** Font mono untuk nomor rekening/akad/referensi */
  mono?: boolean
  /** Elemen di ujung kanan field, mis. tombol tampilkan kata sandi */
  suffix?: ReactNode
}

export function TextField({ label, hint, error, prefix, suffix, mono, id, className, required, ...rest }: TextFieldProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  return (
    <FieldFrame id={fieldId} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="ca-field__control">
        {prefix ? (
          <span className="ca-field__prefix" aria-hidden="true">
            {prefix}
          </span>
        ) : null}
        <input
          id={fieldId}
          className={cx('ca-field__input', mono && 'ca-mono')}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${fieldId}-hint` : undefined}
          required={required}
          {...rest}
        />
        {suffix ? <span className="ca-field__suffix">{suffix}</span> : null}
      </div>
    </FieldFrame>
  )
}
