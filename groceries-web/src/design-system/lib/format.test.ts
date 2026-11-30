import { formatDate, formatDateLong, formatPercent, formatRupiah, formatRupiahShort, initials, maskValue } from './format'

describe('formatRupiah', () => {
  it('memformat angka dan string desimal', () => {
    expect(formatRupiah(1250000)).toBe('Rp 1.250.000')
    expect(formatRupiah('186400000.00')).toBe('Rp 186.400.000')
    expect(formatRupiah(0)).toBe('Rp 0')
  })
  it('string desimal besar tetap presisi (tanpa float)', () => {
    expect(formatRupiah('9007199254740993')).toBe('Rp 9.007.199.254.740.993')
  })
  it('negatif memakai tanda minus', () => {
    expect(formatRupiah(-250000)).toBe('−Rp 250.000')
    expect(formatRupiah('-0.00')).toBe('Rp 0')
  })
  it('kosong atau invalid tampil —', () => {
    expect(formatRupiah(null)).toBe('—')
    expect(formatRupiah(undefined)).toBe('—')
    expect(formatRupiah('')).toBe('—')
    expect(formatRupiah('abc')).toBe('—')
  })
})

describe('formatRupiahShort', () => {
  it('meringkas juta dan miliar dengan koma desimal', () => {
    expect(formatRupiahShort(11600000)).toBe('Rp 11,6 juta')
    expect(formatRupiahShort(1_250_000_000)).toBe('Rp 1,3 miliar')
    expect(formatRupiahShort(875000)).toBe('Rp 875.000')
  })
})

describe('formatPercent', () => {
  it('koma desimal dan N/A untuk penyebut nol', () => {
    expect(formatPercent(412, 577)).toBe('71,4%')
    expect(formatPercent(5, 0)).toBe('N/A')
  })
})

describe('tanggal', () => {
  it('format pendek dan panjang Indonesia', () => {
    expect(formatDate('2026-10-07')).toBe('07 Okt 2026')
    expect(formatDateLong('2026-10-07')).toBe('Rabu, 7 Oktober 2026')
    expect(formatDate(undefined)).toBe('—')
  })
})

describe('maskValue', () => {
  it('menyamarkan NIK, telepon, rekening', () => {
    expect(maskValue('3174012345678901', 'nik')).toBe('3174••••••••8901')
    expect(maskValue('081234567890', 'phone')).toBe('0812•••••890')
    expect(maskValue('0010045778219', 'account')).toBe('•••••••••8219')
    expect(maskValue('ABCDEFGH')).toBe('••••EFGH')
  })
})

describe('initials', () => {
  it('ambil huruf depan dan belakang', () => {
    expect(initials('Andi Pratama')).toBe('AP')
    expect(initials('Rina Wulan Dari')).toBe('RD')
    expect(initials('Yoga')).toBe('Y')
  })
})
