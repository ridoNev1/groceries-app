import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import { formatNumber } from '../../lib/format'
import { pageList } from '../../lib/table'
import { useControlled } from '../../lib/useControlled'
import { Select } from '../Select/Select'
import './Pagination.css'

export interface PaginationProps {
  page?: number
  /** Default 20 (README) */
  pageSize?: number
  /** Total baris dari respons API */
  total: number
  onPageChange?: (page: number) => void
  /** Bila diisi, pilihan "Baris" tampil */
  onPageSizeChange?: (size: number) => void
  pageSizes?: number[]
  className?: string
}

export function Pagination({
  page,
  pageSize = 20,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizes = [10, 20, 50, 100],
  className,
}: PaginationProps) {
  const count = Math.max(1, Math.ceil(total / pageSize))
  const [p, setP] = useControlled(page, 1)
  const current = Math.min(p, count)
  const go = (n: number) => {
    if (n < 1 || n > count || n === current) return
    setP(n)
    onPageChange?.(n)
  }
  const from = total ? (current - 1) * pageSize + 1 : 0
  const to = Math.min(total, current * pageSize)

  return (
    <nav className={cx('ca-pager', className)} aria-label="Navigasi halaman">
      <p className="ca-pager__info">
        Menampilkan <strong>{`${formatNumber(from)}–${formatNumber(to)}`}</strong> dari <strong>{formatNumber(total)}</strong>
      </p>
      <div className="ca-pager__right">
        {onPageSizeChange ? (
          <span className="ca-pager__size">
            <span aria-hidden="true">Baris</span>
            <Select
              pill
              size="sm"
              label="Baris per halaman"
              value={String(pageSize)}
              options={pageSizes.map(String)}
              onChange={(v) => onPageSizeChange(Number(v))}
            />
          </span>
        ) : null}
        <div className="ca-pager__pages">
          <button type="button" className="ca-pager__btn" disabled={current <= 1} aria-label="Halaman sebelumnya" onClick={() => go(current - 1)}>
            <Icon name="chevleft" />
          </button>
          {pageList(current, count).map((n, i) =>
            n === '…' ? (
              <span key={`gap${i}`} className="ca-pager__gap" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                className={cx('ca-pager__btn', n === current && 'ca-pager__btn--on')}
                aria-current={n === current ? 'page' : undefined}
                aria-label={`Halaman ${n}`}
                onClick={() => go(n)}
              >
                {n}
              </button>
            ),
          )}
          <button type="button" className="ca-pager__btn" disabled={current >= count} aria-label="Halaman berikutnya" onClick={() => go(current + 1)}>
            <Icon name="chevright" />
          </button>
        </div>
      </div>
    </nav>
  )
}
