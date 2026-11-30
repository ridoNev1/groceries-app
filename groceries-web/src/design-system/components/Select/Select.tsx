import * as RS from '@radix-ui/react-select'
import { useId, type ReactNode } from 'react'
import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import '../Popover/Popover.css'
import { FieldFrame } from '../TextField/TextField'
import './Select.css'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps {
  /** Label terlihat di form. Dengan `pill`, label menjadi aria-label. */
  label?: string
  options: Array<string | SelectOption>
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  placeholder?: string
  /** Gaya toolbar tanpa label terlihat */
  pill?: boolean
  size?: 'md' | 'sm'
  hint?: ReactNode
  error?: string
  disabled?: boolean
  required?: boolean
  name?: string
  id?: string
  className?: string
}

/* Radix Select tidak menerima value "", jadi opsi "semua" (value "") dipetakan ke sentinel. */
const EMPTY = '__ca_empty__'
const enc = (v: string | undefined) => (v === undefined ? undefined : v === '' ? EMPTY : v)
const dec = (v: string) => (v === EMPTY ? '' : v)

/**
 * Pilihan tunggal untuk daftar pendek (≤ 15 opsi). Daftar panjang yang perlu dicari: pakai Combobox.
 * Kode + nama ditulis berurutan: "002 · Cabang Tebet".
 */
export function Select({
  label,
  options,
  value,
  defaultValue,
  onChange,
  placeholder = 'Pilih…',
  pill,
  size = 'md',
  hint,
  error,
  disabled,
  required,
  name,
  id,
  className,
}: SelectProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  const control = (
    <RS.Root
      value={enc(value)}
      defaultValue={enc(defaultValue)}
      onValueChange={(v) => onChange?.(dec(v))}
      disabled={disabled}
      required={required}
      name={name}
    >
      <RS.Trigger
        id={fieldId}
        className={cx('ca-select', pill && 'ca-select--pill', size === 'sm' && 'ca-select--sm', !label || pill ? className : undefined)}
        aria-label={pill || !label ? label : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={!pill && (error || hint) ? `${fieldId}-hint` : undefined}
      >
        <span className="ca-select__value">
          <RS.Value placeholder={placeholder} />
        </span>
        <RS.Icon asChild>
          <Icon name="chevdown" className="ca-select__chev" />
        </RS.Icon>
      </RS.Trigger>
      <RS.Portal>
        <RS.Content className="ca-pop ca-select-list" position="popper" sideOffset={6} collisionPadding={16}>
          <RS.Viewport className="ca-select-list__viewport">
            {opts.map((o) => (
              <RS.Item key={o.value} value={enc(o.value)!} disabled={o.disabled} className="ca-item">
                <RS.ItemText>{o.label}</RS.ItemText>
                <RS.ItemIndicator className="ca-item__check">
                  <Icon name="check" size={14} />
                </RS.ItemIndicator>
              </RS.Item>
            ))}
          </RS.Viewport>
        </RS.Content>
      </RS.Portal>
    </RS.Root>
  )
  if (pill || !label) return control
  return (
    <FieldFrame id={fieldId} label={label} hint={hint} error={error} required={required} className={className}>
      {control}
    </FieldFrame>
  )
}
