import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { Icon } from '../../icons/Icon'
import { cx } from '../../lib/cx'
import { selectionState, toggleAll, toggleOne, type RowId, type SortState } from '../../lib/table'
import { Checkbox } from '../Checkbox/Checkbox'
import { EmptyState } from '../EmptyState/EmptyState'
import { Skeleton } from '../Skeleton/Skeleton'
import './DataTable.css'

export interface DataTableColumn<R> {
  key: string
  label: string
  align?: 'left' | 'right'
  mono?: boolean
  width?: string
  /** Tampilkan tombol sort di header. Hanya kolom yang diizinkan backend. */
  sortable?: boolean
  render?: (row: R) => ReactNode
}

export interface DataTableProps<R extends { id: RowId }> {
  columns: DataTableColumn<R>[]
  rows: R[]
  sort?: SortState
  /** Terima key kolom; hitung arah berikutnya dengan `nextSort`. */
  onSort?: (key: string) => void
  selectable?: boolean
  selected?: RowId[]
  onSelect?: (ids: RowId[]) => void
  /** Nama baris untuk label checkbox, mis. nomor struk */
  rowLabel?: (row: R) => string
  rowActions?: (row: R) => ReactNode
  /** Klik/Enter pada baris membuka detail */
  onRowClick?: (row: R) => void
  /** Kelas tambahan per baris, mis. baris terlambat */
  rowClassName?: (row: R) => string | undefined
  loading?: boolean
  loadingRows?: number
  caption?: string
  dense?: boolean
  empty?: ReactNode
  className?: string
}

const INTERACTIVE = 'button, a, input, label, select, textarea, [role="menuitem"]'

export function DataTable<R extends { id: RowId }>({
  columns,
  rows,
  sort,
  onSort,
  selectable,
  selected = [],
  onSelect,
  rowLabel,
  rowActions,
  onRowClick,
  rowClassName,
  loading,
  loadingRows = 5,
  caption,
  dense,
  empty,
  className,
}: DataTableProps<R>) {
  const ids = rows.map((r) => r.id)
  const state = selectable ? selectionState(ids, selected) : 'none'
  const span = columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)

  function rowClick(e: MouseEvent<HTMLTableRowElement>, row: R) {
    if (!onRowClick || (e.target as HTMLElement).closest(INTERACTIVE)) return
    onRowClick(row)
  }
  function rowKey(e: KeyboardEvent<HTMLTableRowElement>, row: R) {
    if (onRowClick && e.key === 'Enter' && e.target === e.currentTarget) onRowClick(row)
  }

  let body: ReactNode
  if (loading) {
    body = Array.from({ length: loadingRows }, (_, i) => (
      <tr key={`sk${i}`} className="ca-table__skel">
        {selectable ? (
          <td className="ca-table__check">
            <Skeleton width={18} height={18} />
          </td>
        ) : null}
        {columns.map((c, j) => (
          <td key={c.key} className={c.align === 'right' ? 'ca-num' : undefined}>
            <Skeleton width={`${j === 0 ? 70 : 40 + ((i * 7 + j * 13) % 40)}%`} height={12} />
          </td>
        ))}
        {rowActions ? <td /> : null}
      </tr>
    ))
  } else if (!rows.length) {
    body = (
      <tr>
        <td colSpan={span} className="ca-table__empty">
          {empty ?? <EmptyState title="Belum ada data" description="Tidak ada baris untuk filter ini." />}
        </td>
      </tr>
    )
  } else {
    body = rows.map((r) => {
      const on = selected.includes(r.id)
      return (
        <tr
          key={r.id}
          aria-selected={selectable ? on : undefined}
          className={cx(onRowClick && 'ca-table__row--click', rowClassName?.(r)) || undefined}
          tabIndex={onRowClick ? 0 : undefined}
          onClick={(e) => rowClick(e, r)}
          onKeyDown={(e) => rowKey(e, r)}
        >
          {selectable ? (
            <td className="ca-table__check">
              <Checkbox
                checked={on}
                onChange={() => onSelect?.(toggleOne(r.id, selected))}
                label={`Pilih ${rowLabel ? rowLabel(r) : `baris ${r.id}`}`}
                hideLabel
              />
            </td>
          ) : null}
          {columns.map((c) => (
            <td key={c.key} className={cx(c.align === 'right' && 'ca-num', c.mono && 'ca-mono')}>
              {c.render ? c.render(r) : String((r as Record<string, unknown>)[c.key] ?? '')}
            </td>
          ))}
          {rowActions ? <td className="ca-table__actions">{rowActions(r)}</td> : null}
        </tr>
      )
    })
  }

  return (
    <div className={cx('ca-table-wrap', className)} aria-busy={loading || undefined}>
      <table className={cx('ca-table', dense && 'ca-table--dense')}>
        {caption ? <caption className="ca-sr">{caption}</caption> : null}
        <thead>
          <tr>
            {selectable ? (
              <th className="ca-table__check" scope="col">
                <Checkbox
                  checked={state === 'all'}
                  indeterminate={state === 'some'}
                  disabled={loading || !rows.length}
                  onChange={() => onSelect?.(toggleAll(ids, selected))}
                  label="Pilih semua baris di halaman ini"
                  hideLabel
                />
              </th>
            ) : null}
            {columns.map((c) => {
              const dir = sort?.key === c.key ? sort.dir : undefined
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={c.sortable ? (dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none') : undefined}
                  className={c.align === 'right' ? 'ca-num' : undefined}
                  style={c.width ? { width: c.width } : undefined}
                >
                  {c.sortable ? (
                    <button type="button" className={cx('ca-sortbtn', dir && 'ca-sortbtn--on')} onClick={() => onSort?.(c.key)}>
                      {c.label}
                      <Icon name={dir === 'asc' ? 'sortup' : dir === 'desc' ? 'sortdown' : 'sort'} size={14} />
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              )
            })}
            {rowActions ? (
              <th scope="col" className="ca-table__actions">
                <span className="ca-sr">Aksi</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>{body}</tbody>
      </table>
    </div>
  )
}

/** Sel nama tebal + nomor mono kecil di bawahnya (pola tabel README). */
export function CellMain({ title, sub }: { title: ReactNode; sub?: ReactNode }) {
  return (
    <span className="ca-cell-main">
      <strong>{title}</strong>
      {sub ? <small>{sub}</small> : null}
    </span>
  )
}
