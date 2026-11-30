/* Logika murni tabel & pagination, dipisah supaya bisa diuji tanpa DOM. */

export type SortDir = 'asc' | 'desc'
export interface SortState {
  key: string
  dir: SortDir
}

/** Klik pertama menurun (terbesar/terbaru dulu), klik kedua menaik, klik kolom lain mulai dari menurun. */
export function nextSort(current: SortState | undefined, key: string): SortState {
  if (current?.key === key) return { key, dir: current.dir === 'desc' ? 'asc' : 'desc' }
  return { key, dir: 'desc' }
}

export type RowId = string | number

/** Status checkbox header untuk baris di halaman yang tampil. */
export function selectionState(pageIds: RowId[], selected: RowId[]): 'none' | 'some' | 'all' {
  const n = pageIds.filter((id) => selected.includes(id)).length
  if (n === 0) return 'none'
  return n === pageIds.length ? 'all' : 'some'
}

/** Pilih semua di halaman, atau lepas semua bila semuanya sudah terpilih. Pilihan di halaman lain tidak disentuh. */
export function toggleAll(pageIds: RowId[], selected: RowId[]): RowId[] {
  if (selectionState(pageIds, selected) === 'all') return selected.filter((id) => !pageIds.includes(id))
  return [...selected, ...pageIds.filter((id) => !selected.includes(id))]
}

export function toggleOne(id: RowId, selected: RowId[]): RowId[] {
  return selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]
}

/** Nomor halaman dengan elipsis: 1 … 4 5 6 … 13. Maksimal 7 slot. */
export function pageList(page: number, count: number): Array<number | '…'> {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  let a = Math.max(2, page - 1)
  let b = Math.min(count - 1, page + 1)
  if (page <= 3) {
    a = 2
    b = 4
  }
  if (page >= count - 2) {
    a = count - 3
    b = count - 1
  }
  const out: Array<number | '…'> = [1]
  if (a > 2) out.push('…')
  for (let i = a; i <= b; i++) out.push(i)
  if (b < count - 1) out.push('…')
  out.push(count)
  return out
}
