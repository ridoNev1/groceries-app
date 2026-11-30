import * as RT from '@radix-ui/react-tooltip'
import type { ReactElement, ReactNode } from 'react'
import './Tooltip.css'

export interface TooltipProps {
  content: ReactNode
  /** Satu elemen yang bisa difokus (button, a) */
  children: ReactElement
  side?: 'top' | 'right' | 'bottom' | 'left'
}

/** Muncul saat hover dan fokus. Bukan tempat informasi penting: isi juga harus bisa ditemukan tanpa tooltip. */
export function Tooltip({ content, children, side = 'top' }: TooltipProps) {
  return (
    <RT.Provider delayDuration={300}>
      <RT.Root>
        <RT.Trigger asChild>{children}</RT.Trigger>
        <RT.Portal>
          <RT.Content className="ca-tooltip" side={side} sideOffset={6} collisionPadding={8}>
            {content}
          </RT.Content>
        </RT.Portal>
      </RT.Root>
    </RT.Provider>
  )
}
