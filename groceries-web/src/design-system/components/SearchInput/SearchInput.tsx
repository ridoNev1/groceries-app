import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import { useControlled } from '../../lib/useControlled'
import './SearchInput.css'

export interface SearchInputProps {
  value?: string
  defaultValue?: string
  /** Dipanggil setiap ketikan */
  onChange?: (text: string) => void
  /** Dipanggil setelah user berhenti mengetik `debounceMs` (default 300 ms). Untuk query ke server. */
  onSearch?: (text: string) => void
  debounceMs?: number
  placeholder?: string
  label?: string
  size?: 'md' | 'sm'
  autoFocus?: boolean
  className?: string
}

export function SearchInput({
  value,
  defaultValue = '',
  onChange,
  onSearch,
  debounceMs = 300,
  placeholder = 'Cari…',
  label,
  size = 'md',
  autoFocus,
  className,
}: SearchInputProps) {
  const [text, setText] = useControlled(value, defaultValue)
  const [pending, setPending] = useState<string | null>(null)
  const onSearchRef = useRef(onSearch)
  useEffect(() => {
    onSearchRef.current = onSearch
  })

  useEffect(() => {
    if (pending === null) return
    const t = setTimeout(() => onSearchRef.current?.(pending), debounceMs)
    return () => clearTimeout(t)
  }, [pending, debounceMs])

  function set(next: string, immediate = false) {
    setText(next)
    onChange?.(next)
    if (immediate) {
      setPending(null)
      onSearch?.(next)
    } else setPending(next)
  }

  return (
    <div className={cx('ca-search', size === 'sm' && 'ca-search--sm', className)} role="search">
      <Icon name="search" className="ca-search__icon" size={size === 'sm' ? 14 : 16} />
      <input
        type="search"
        className="ca-search__input"
        value={text}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        autoFocus={autoFocus}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && text) {
            e.stopPropagation()
            set('', true)
          }
          if (e.key === 'Enter') set(text, true)
        }}
      />
      {text ? (
        <button type="button" className="ca-search__clear" aria-label="Hapus pencarian" onClick={() => set('', true)}>
          <Icon name="x" size={size === 'sm' ? 12 : 14} />
        </button>
      ) : null}
    </div>
  )
}
