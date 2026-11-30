import { Command } from 'cmdk'
import { useId, useState, type ReactNode } from 'react'
import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import { FieldFrame } from '../TextField/TextField'
import { Popover, PopoverContent, PopoverTrigger } from '../Popover/Popover'
import '../Select/Select.css'
import './Combobox.css'

export interface ComboboxOption {
  value: string
  label: string
  /** Baris kedua kecil, mis. kode petugas atau cabang */
  description?: string
}

export interface ComboboxProps {
  label?: string
  options: ComboboxOption[]
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  pill?: boolean
  size?: 'md' | 'sm'
  hint?: ReactNode
  error?: string
  disabled?: boolean
  required?: boolean
  id?: string
  className?: string
}

/** Pilihan tunggal yang bisa dicari, untuk daftar panjang (petugas, wilayah kerja, cabang). */
export function Combobox({
  label,
  options,
  value,
  onChange,
  placeholder = 'Pilih…',
  searchPlaceholder = 'Cari…',
  emptyText = 'Tidak ada yang cocok.',
  pill,
  size = 'md',
  hint,
  error,
  disabled,
  required,
  id,
  className,
}: ComboboxProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const [open, setOpen] = useState(false)
  const current = options.find((o) => o.value === value)
  const control = (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={fieldId}
        disabled={disabled}
        role="combobox"
        aria-expanded={open}
        aria-label={pill || !label ? label : undefined}
        aria-invalid={error ? true : undefined}
        className={cx('ca-select', pill && 'ca-select--pill', size === 'sm' && 'ca-select--sm', !label || pill ? className : undefined)}
        data-placeholder={current ? undefined : ''}
      >
        <span className="ca-select__value">{current?.label ?? placeholder}</span>
        <Icon name="chevdown" className="ca-select__chev" />
      </PopoverTrigger>
      <PopoverContent className="ca-combo" padded={false}>
        <Command label={label ?? placeholder}>
          <div className="ca-combo__search">
            <Icon name="search" />
            <Command.Input className="ca-combo__input" placeholder={searchPlaceholder} />
          </div>
          <Command.List className="ca-combo__list">
            <Command.Empty className="ca-combo__empty">{emptyText}</Command.Empty>
            {options.map((o) => (
              <Command.Item
                key={o.value}
                value={`${o.label} ${o.description ?? ''} ${o.value}`}
                className="ca-item"
                aria-selected={o.value === value}
                onSelect={() => {
                  onChange?.(o.value)
                  setOpen(false)
                }}
              >
                <span className="ca-combo__item-text">
                  <span>{o.label}</span>
                  {o.description ? <span className="ca-item__sub">{o.description}</span> : null}
                </span>
                {o.value === value ? <Icon name="check" size={14} className="ca-item__check" /> : null}
              </Command.Item>
            ))}
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  )
  if (pill || !label) return control
  return (
    <FieldFrame id={fieldId} label={label} hint={hint} error={error} required={required} className={className}>
      {control}
    </FieldFrame>
  )
}
