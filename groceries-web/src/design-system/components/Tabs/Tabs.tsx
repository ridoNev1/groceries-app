import * as RT from '@radix-ui/react-tabs'
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import './Tabs.css'

export interface TabItem {
  value: string
  label: string
  count?: number
  content: ReactNode
}

export interface TabsProps {
  items: TabItem[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  /** aria-label daftar tab */
  label: string
  className?: string
}

/** Tab bergaris bawah untuk halaman/panel detail. Untuk tab status di atas tabel pakai SegmentedControl. */
export function Tabs({ items, value, defaultValue, onChange, label, className }: TabsProps) {
  return (
    <RT.Root
      value={value}
      defaultValue={defaultValue ?? items[0]?.value}
      onValueChange={onChange}
      className={cx('ca-tabs', className)}
    >
      <RT.List className="ca-tabs__list" aria-label={label}>
        {items.map((t) => (
          <RT.Trigger key={t.value} value={t.value} className="ca-tabs__tab">
            {t.label}
            {t.count != null ? <span className="ca-tabs__count">{t.count}</span> : null}
          </RT.Trigger>
        ))}
      </RT.List>
      {items.map((t) => (
        <RT.Content key={t.value} value={t.value} className="ca-tabs__panel">
          {t.content}
        </RT.Content>
      ))}
    </RT.Root>
  )
}
