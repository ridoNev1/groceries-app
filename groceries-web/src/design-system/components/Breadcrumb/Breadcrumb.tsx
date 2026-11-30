import type { ReactElement } from 'react'
import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import './Breadcrumb.css'

export interface BreadcrumbItem {
  label: string
  href?: string
}

export interface BreadcrumbProps {
  /** Item terakhir = halaman saat ini */
  items: BreadcrumbItem[]
  /** Render tautan khusus (mis. Link router). Default <a href>. */
  renderLink?: (item: BreadcrumbItem) => ReactElement
  className?: string
}

export function Breadcrumb({ items, renderLink, className }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={cx('ca-crumbs', className)}>
      <ol>
        {items.map((it, i) => {
          const last = i === items.length - 1
          return (
            <li key={`${it.label}-${i}`}>
              {last || !it.href ? (
                <span aria-current={last ? 'page' : undefined}>{it.label}</span>
              ) : renderLink ? (
                renderLink(it)
              ) : (
                <a href={it.href}>{it.label}</a>
              )}
              {last ? null : <Icon name="chevright" size={12} />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
