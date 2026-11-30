import { nextSort, pageList, selectionState, toggleAll, toggleOne } from './table'

describe('pageList', () => {
  it('tanpa elipsis bila ≤ 7 halaman', () => {
    expect(pageList(1, 5)).toEqual([1, 2, 3, 4, 5])
  })
  it('elipsis di kanan, tengah, dan kiri', () => {
    expect(pageList(1, 13)).toEqual([1, 2, 3, 4, '…', 13])
    expect(pageList(6, 13)).toEqual([1, '…', 5, 6, 7, '…', 13])
    expect(pageList(13, 13)).toEqual([1, '…', 10, 11, 12, 13])
  })
})

describe('nextSort', () => {
  it('klik pertama menurun, kedua menaik, kolom lain kembali menurun', () => {
    const a = nextSort(undefined, 'amount')
    expect(a).toEqual({ key: 'amount', dir: 'desc' })
    const b = nextSort(a, 'amount')
    expect(b).toEqual({ key: 'amount', dir: 'asc' })
    expect(nextSort(b, 'amount')).toEqual({ key: 'amount', dir: 'desc' })
    expect(nextSort(b, 'tgl')).toEqual({ key: 'tgl', dir: 'desc' })
  })
})

describe('seleksi', () => {
  const page = [1, 2, 3]
  it('status none/some/all', () => {
    expect(selectionState(page, [])).toBe('none')
    expect(selectionState(page, [2])).toBe('some')
    expect(selectionState(page, [1, 2, 3])).toBe('all')
  })
  it('pilih semua menambah halaman ini tanpa menyentuh halaman lain', () => {
    expect(toggleAll(page, [9, 2])).toEqual([9, 2, 1, 3])
    expect(toggleAll(page, [9, 1, 2, 3])).toEqual([9])
  })
  it('toggle satu', () => {
    expect(toggleOne(2, [1])).toEqual([1, 2])
    expect(toggleOne(1, [1, 2])).toEqual([2])
  })
})
