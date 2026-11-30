import * as RP from '@radix-ui/react-popover'
import { useRef, useState } from 'react'
import { Icon, type IconName } from '../../icons/Icon'
import { Button } from '../Button/Button'
import { Checkbox } from '../Checkbox/Checkbox'
import { FilterChip } from '../FilterChip/FilterChip'
import { PopoverContent } from '../Popover/Popover'
import { SearchInput } from '../SearchInput/SearchInput'
import './FilterPopover.css'

export interface FilterOption {
  value: string
  label: string
  /** Teks kecil di kanan, mis. kode petugas atau jumlah */
  description?: string
  /** Label pendek untuk ringkasan chip, mis. "3" untuk "3 · Kurang Lancar" */
  short?: string
}

export interface FilterPopoverProps {
  /** Nama dimensi, mis. "Petugas" */
  label: string
  options: FilterOption[]
  value: string[]
  onChange: (value: string[]) => void
  /** false: pilih satu */
  multiple?: boolean
  /** Default otomatis bila opsi > 8 */
  searchable?: boolean
  /** Satuan ringkasan bila > 3 terpilih: "3 petugas" */
  unit?: string
  icon?: IconName
}

export function summarizeFilter(options: FilterOption[], value: string[], unit = 'dipilih'): string {
  if (!value.length) return ''
  const picked = options.filter((o) => value.includes(o.value))
  if (picked.length > 3) return `${picked.length} ${unit}`
  return picked.map((o) => o.short ?? o.label).join(', ')
}

/** FilterChip yang membuka panel pilihan: pencarian kecil, daftar checkbox, tombol Terapkan dan Hapus. */
export function FilterPopover({
  label,
  options,
  value,
  onChange,
  multiple = true,
  searchable,
  unit,
  icon,
}: FilterPopoverProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string[]>(value)
  const [q, setQ] = useState('')
  const chipRef = useRef<HTMLButtonElement>(null)
  const showSearch = searchable ?? options.length > 8
  const term = q.trim().toLowerCase()
  const shown = term
    ? options.filter((o) => `${o.label} ${o.description ?? ''}`.toLowerCase().includes(term))
    : options

  function toggleOpen(next: boolean) {
    if (next) {
      setDraft(value)
      setQ('')
    }
    setOpen(next)
  }
  function apply(next: string[]) {
    onChange(next)
    setOpen(false)
  }

  return (
    <RP.Root open={open} onOpenChange={toggleOpen}>
      <RP.Anchor asChild>
        <span>
          <FilterChip
            ref={chipRef}
            label={label}
            icon={icon}
            value={summarizeFilter(options, value, unit)}
            expanded={open}
            onClick={() => toggleOpen(!open)}
            onClear={() => onChange([])}
          />
        </span>
      </RP.Anchor>
      <PopoverContent
        className="ca-fpop"
        padded={false}
        aria-label={`Filter ${label}`}
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          chipRef.current?.focus()
        }}
      >
        {showSearch ? (
          <div className="ca-fpop__search">
            <SearchInput size="sm" value={q} onChange={setQ} placeholder={`Cari ${label.toLowerCase()}`} autoFocus />
          </div>
        ) : null}
        <div className="ca-fpop__list" role={multiple ? 'group' : 'listbox'} aria-label={label}>
          {shown.length === 0 ? <p className="ca-fpop__empty">Tidak ada yang cocok.</p> : null}
          {shown.map((o) =>
            multiple ? (
              <div key={o.value} className="ca-fpop__opt">
                <Checkbox
                  label={o.label}
                  checked={draft.includes(o.value)}
                  onChange={() =>
                    setDraft((d) => (d.includes(o.value) ? d.filter((x) => x !== o.value) : [...d, o.value]))
                  }
                />
                {o.description ? <span className="ca-fpop__desc">{o.description}</span> : null}
              </div>
            ) : (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={draft[0] === o.value}
                className="ca-item ca-fpop__radio"
                onClick={() => apply([o.value])}
              >
                {o.label}
                {o.description ? <span className="ca-fpop__desc">{o.description}</span> : null}
                {draft[0] === o.value ? <Icon name="check" size={14} className="ca-item__check" /> : null}
              </button>
            ),
          )}
        </div>
        <div className="ca-fpop__foot">
          <Button size="sm" variant="ghost" onClick={() => apply([])}>
            Hapus
          </Button>
          {multiple ? (
            <Button size="sm" variant="primary" onClick={() => apply(draft)}>
              Terapkan
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </RP.Root>
  )
}
