import { useId, useState, type ReactNode } from 'react'
import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import { formatDate, parseIsoDate, toIsoDate } from '../../lib/format'
import { MOBILE_QUERY, useMediaQuery } from '../../lib/useMediaQuery'
import { Popover, PopoverContent, PopoverTrigger } from '../Popover/Popover'
import '../Select/Select.css'
import { FieldFrame } from '../TextField/TextField'
import { Calendar } from './Calendar'
import './DatePicker.css'

export interface DatePickerProps {
  label: string
  /** yyyy-mm-dd */
  value?: string
  onChange?: (value: string | undefined) => void
  /** Batas bawah/atas yyyy-mm-dd */
  min?: string
  max?: string
  placeholder?: string
  hint?: ReactNode
  error?: string
  required?: boolean
  disabled?: boolean
  id?: string
  className?: string
}

/** Satu tanggal untuk form (mis. tanggal janji bayar). Di layar < 768px memakai input tanggal native. */
export function DatePicker({
  label,
  value,
  onChange,
  min,
  max,
  placeholder = 'Pilih tanggal',
  hint,
  error,
  required,
  disabled,
  id,
  className,
}: DatePickerProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const [open, setOpen] = useState(false)
  const mobile = useMediaQuery(MOBILE_QUERY)
  const selected = parseIsoDate(value)
  const describedBy = error || hint ? `${fieldId}-hint` : undefined

  return (
    <FieldFrame id={fieldId} label={label} hint={hint} error={error} required={required} className={className}>
      {mobile ? (
        <input
          id={fieldId}
          type="date"
          className="ca-date-native"
          value={value ?? ''}
          min={min}
          max={max}
          disabled={disabled}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange?.(e.target.value || undefined)}
        />
      ) : (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            id={fieldId}
            disabled={disabled}
            className={cx('ca-select', 'ca-datebtn')}
            data-placeholder={selected ? undefined : ''}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
          >
            <Icon name="calendar" />
            <span className="ca-select__value">{selected ? formatDate(selected) : placeholder}</span>
            <Icon name="chevdown" className="ca-select__chev" />
          </PopoverTrigger>
          <PopoverContent padded={false} aria-label={label}>
            <Calendar
              mode="single"
              selected={selected}
              defaultMonth={selected}
              disabled={[
                ...(min ? [{ before: parseIsoDate(min)! }] : []),
                ...(max ? [{ after: parseIsoDate(max)! }] : []),
              ]}
              onSelect={(d) => {
                onChange?.(d ? toIsoDate(d) : undefined)
                setOpen(false)
              }}
            />
          </PopoverContent>
        </Popover>
      )}
    </FieldFrame>
  )
}
