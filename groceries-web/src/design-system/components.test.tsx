import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { cashSegments, DataTable, StatusBadge, statusInfo, type RowId } from '.'

describe('StatusBadge', () => {
  it.each([
    ['BARU', 'warning', 'Baru'],
    ['SIAP_DIAMBIL', 'info', 'Siap diambil'],
    ['SELESAI', 'success', 'Selesai'],
    ['DIBATALKAN', 'danger', 'Dibatalkan'],
    ['MENUNGGU_PEMBAYARAN', 'warning', 'Menunggu bayar'],
    ['MENIPIS', 'warning', 'Menipis'],
    ['SEDANG_ANTAR', 'info', 'Sedang antar'],
  ])('%s → %s "%s"', (code, tone, label) => {
    expect(statusInfo(code)).toEqual({ tone, label })
  })
  it('kode tak dikenal tampil apa adanya, netral, kode asli di title', () => {
    render(<StatusBadge status="WEIRD" />)
    const el = screen.getByText('WEIRD')
    expect(el).toHaveClass('ca-badge--neutral')
    expect(el).toHaveAttribute('title', 'WEIRD')
  })
})

describe('cashSegments', () => {
  it('masih dibawa = belum diverifikasi kasir, termasuk yang sudah diajukan', () => {
    expect(cashSegments({ received: 3_000_000, verified: 1_000_000, submitted: 500_000 })).toMatchObject({ pending: 1_500_000, onHand: 2_000_000 })
  })
  it('bagian dibatasi oleh total diterima', () => {
    const s = cashSegments({ received: 100, verified: 80, submitted: 50 })
    expect(s).toMatchObject({ verified: 80, submitted: 20, pending: 0, onHand: 20 })
  })
})

describe('DataTable seleksi', () => {
  const rows = [
    { id: 'a', nama: 'Siti' },
    { id: 'b', nama: 'Budi' },
  ]
  function Harness() {
    const [sel, setSel] = useState<RowId[]>([])
    return (
      <DataTable
        caption="uji"
        selectable
        selected={sel}
        onSelect={setSel}
        rowLabel={(r) => r.nama}
        columns={[{ key: 'nama', label: 'Nama' }]}
        rows={rows}
      />
    )
  }
  it('pilih sebagian membuat header indeterminate, pilih semua menandai semua', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const all = screen.getByLabelText('Pilih semua baris di halaman ini') as HTMLInputElement
    await user.click(screen.getByLabelText('Pilih Siti'))
    expect(all.indeterminate).toBe(true)
    expect(all.checked).toBe(false)
    await user.click(all)
    expect(all.checked).toBe(true)
    expect(screen.getByLabelText('Pilih Budi')).toBeChecked()
    await user.click(all)
    expect(screen.getByLabelText('Pilih Siti')).not.toBeChecked()
  })
  it('header sort memakai aria-sort', () => {
    render(
      <DataTable
        columns={[{ key: 'nama', label: 'Nama', sortable: true }]}
        rows={rows}
        sort={{ key: 'nama', dir: 'desc' }}
      />,
    )
    expect(screen.getByRole('columnheader', { name: /Nama/ })).toHaveAttribute('aria-sort', 'descending')
  })
})
