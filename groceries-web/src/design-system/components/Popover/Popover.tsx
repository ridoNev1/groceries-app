import * as RP from '@radix-ui/react-popover'
import type { ComponentProps } from 'react'
import { cx } from '../../lib/cx'
import './Popover.css'

export const Popover = RP.Root
export const PopoverTrigger = RP.Trigger
export const PopoverClose = RP.Close

export interface PopoverContentProps extends ComponentProps<typeof RP.Content> {
  /** Padding 6px untuk daftar; false untuk panel yang mengatur padding sendiri */
  padded?: boolean
}

export function PopoverContent({ className, padded = true, sideOffset = 6, align = 'start', ...rest }: PopoverContentProps) {
  return (
    <RP.Portal>
      <RP.Content
        sideOffset={sideOffset}
        align={align}
        collisionPadding={16}
        className={cx('ca-pop', padded && 'ca-pop--pad', className)}
        {...rest}
      />
    </RP.Portal>
  )
}
