import * as DM from '@radix-ui/react-dropdown-menu'
import type { ReactElement } from 'react'
import { Icon, type IconName } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import '../Button/Button.css'
import '../Popover/Popover.css'

export interface MenuItem {
  label: string
  icon?: IconName
  onClick?: () => void
  /** Aksi destruktif: taruh paling bawah, konfirmasi lewat Modal */
  danger?: boolean
  disabled?: boolean
}

export interface MenuProps {
  /** Item atau '-' untuk pemisah */
  items: Array<MenuItem | '-'>
  /** aria-label tombol; sebut barisnya, mis. "Aksi untuk RCP-20261007-0001" */
  label?: string
  /** Tombol pemicu khusus; default ikon titik tiga */
  trigger?: ReactElement
  align?: 'start' | 'end'
  defaultOpen?: boolean
}

export function Menu({ items, label = 'Aksi lainnya', trigger, align = 'end', defaultOpen }: MenuProps) {
  return (
    <DM.Root defaultOpen={defaultOpen} modal={false}>
      <DM.Trigger asChild>
        {trigger ?? (
          <button type="button" className="ca-iconbtn" aria-label={label}>
            <Icon name="more" />
          </button>
        )}
      </DM.Trigger>
      <DM.Portal>
        <DM.Content className="ca-pop ca-pop--pad ca-menu" align={align} sideOffset={4} collisionPadding={16}>
          {items.map((it, i) =>
            it === '-' ? (
              <DM.Separator key={`sep-${i}`} className="ca-sep" />
            ) : (
              <DM.Item
                key={it.label}
                disabled={it.disabled}
                onSelect={it.onClick}
                className={cx('ca-item', it.danger && 'ca-item--danger')}
              >
                {it.icon ? <Icon name={it.icon} size={14} /> : null}
                {it.label}
              </DM.Item>
            ),
          )}
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  )
}
