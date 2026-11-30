// FA-06 stok per hub: status Aman/Menipis/Habis, ubah stok masuk/keluar bercatatan, riwayat mutasi.
import { History } from 'lucide-react'
import { useState } from 'react'
import {
  Alert,
  Button,
  Card,
  CellMain,
  DataTable,
  Drawer,
  EmptyState,
  Modal,
  Pagination,
  SearchInput,
  SegmentedControl,
  StatusBadge,
  TextField,
  formatDate,
  formatTime,
  toast,
  type DataTableColumn,
} from '../design-system'
import { Foto } from '../components/Foto'
import { Halaman } from '../components/Layout'
import { api, qs, useApi, useLive, useSesi } from '../lib/api'
import { useUrlState } from '../lib/hooks'

type Baris = { produkId: number; nama: string; sku: string; foto: string | null; kategori: string; statusProduk: string; stok: number; reservasi: number; tersedia: number; minStok: number; status: string }
type Daftar = { total: number; hitung: Record<string, number>; data: (Baris & { id: number })[] }
type Mutasi = { id: number; jumlah: number; alasan: 'ORDER' | 'BATAL' | 'MANUAL'; catatan: string; waktu: string; admin: { nama: string } | null; produk: { nama: string } }

const LABEL_ALASAN = { ORDER: 'Order', BATAL: 'Batal', MANUAL: 'Manual' }

export function Stok() {
  const hubId = useSesi((s) => s.hubId)
  const hub = useSesi((s) => s.hubs.find((h) => h.id === s.hubId))
  const [f, setF] = useUrlState({ status: '', q: '', page: '1' })
  const page = Number(f.page)
  const { data, loading, error, reload } = useApi<{ total: number; hitung: Record<string, number>; data: Baris[] }>(`/admin/stok${qs({ hub: hubId, ...f, page, pageSize: 20 })}`)
  useLive(['stok', 'papan'], () => reload({ silent: true }))
  const [ubah, setUbah] = useState<Baris | null>(null)
  const [riwayat, setRiwayat] = useState<Baris | null>(null)
  const rows: Daftar['data'] = (data?.data ?? []).map((b) => ({ ...b, id: b.produkId }))

  const kolom: DataTableColumn<Baris & { id: number }>[] = [
    {
      key: 'nama',
      label: 'Produk',
      render: (b) => (
        <span className="g-produk">
          <Foto src={b.foto} alt={b.nama} />
          <CellMain title={b.nama} sub={<span className="ca-mono">{b.sku}</span>} />
        </span>
      ),
    },
    { key: 'kategori', label: 'Kategori' },
    { key: 'stok', label: 'Stok fisik', align: 'right' },
    { key: 'reservasi', label: 'Direservasi', align: 'right', render: (b) => (b.reservasi ? b.reservasi : <span className="g-muted">0</span>) },
    { key: 'tersedia', label: 'Tersedia', align: 'right', render: (b) => <strong>{b.tersedia}</strong> },
    { key: 'minStok', label: 'Min. stok', align: 'right' },
    { key: 'status', label: 'Status', render: (b) => <StatusBadge status={b.status} /> },
  ]

  return (
    <Halaman eyebrow={`${hub?.nama ?? ''} · stok per hub`} title="Stok">
      <Card flush>
        <div className="g-filterbar">
          <SegmentedControl
            label="Filter status stok"
            value={f.status}
            onChange={(v) => setF({ status: v })}
            options={[
              { value: '', label: 'Semua', count: data?.hitung.SEMUA },
              { value: 'AMAN', label: 'Aman', count: data?.hitung.AMAN },
              { value: 'MENIPIS', label: 'Menipis', count: data?.hitung.MENIPIS },
              { value: 'HABIS', label: 'Habis', count: data?.hitung.HABIS },
            ]}
          />
          <span className="g-toolbar__spacer" />
          <SearchInput label="Cari produk" placeholder="Nama atau SKU" defaultValue={f.q} onSearch={(q) => setF({ q })} />
        </div>
        {error ? <EmptyState tone="danger" title="Stok gagal dimuat" description={error} action={<Button onClick={() => reload()}>Coba lagi</Button>} /> : null}
        <DataTable
          caption="Stok per produk"
          columns={kolom}
          rows={rows}
          loading={loading && !data}
          rowActions={(b) => (
            <span className="g-actions">
              <Button size="sm" onClick={() => setUbah(b)}>
                Ubah stok
              </Button>
              <Button size="sm" variant="ghost" icon={<History size={14} />} aria-label={`Riwayat stok ${b.nama}`} onClick={() => setRiwayat(b)} />
            </span>
          )}
          empty={<EmptyState title="Tidak ada produk yang cocok" description="Ubah filter atau kata kunci." />}
        />
        <Pagination page={page} pageSize={20} total={data?.total ?? 0} onPageChange={(p) => setF({ page: String(p) })} />
      </Card>
      <ModalUbahStok baris={ubah} hubId={hubId!} onClose={() => setUbah(null)} onDone={() => reload({ silent: true })} />
      <DrawerRiwayat baris={riwayat} hubId={hubId!} onClose={() => setRiwayat(null)} />
    </Halaman>
  )
}

function ModalUbahStok({ baris, hubId, onClose, onDone }: { baris: Baris | null; hubId: number; onClose: () => void; onDone: () => void }) {
  const [arah, setArah] = useState('masuk')
  const [jumlah, setJumlah] = useState('')
  const [catatan, setCatatan] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const tutup = () => {
    setArah('masuk')
    setJumlah('')
    setCatatan('')
    setErr(null)
    onClose()
  }
  const n = Number(jumlah) || 0
  const hasil = baris ? baris.stok + (arah === 'masuk' ? n : -n) : 0
  return (
    <Modal
      open={!!baris}
      onClose={tutup}
      busy={busy}
      title={`Ubah stok ${baris?.nama ?? ''}`}
      description={baris ? `Stok fisik ${baris.stok}, direservasi order ${baris.reservasi}. Perubahan tercatat di riwayat stok.` : undefined}
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setErr(null)
        try {
          await api('/admin/stok/mutasi', { body: { produkId: baris!.produkId, hubId, jumlah: arah === 'masuk' ? n : -n, catatan } })
          toast({ title: `Stok ${baris!.nama} menjadi ${hasil}` })
          onDone()
          tutup()
        } catch (e2) {
          setErr((e2 as Error).message)
        } finally {
          setBusy(false)
        }
      }}
      footer={
        <>
          <Button type="button" variant="ghost" onClick={tutup} disabled={busy}>
            Batal
          </Button>
          <Button type="submit" variant="primary" disabled={busy || n <= 0}>
            Simpan stok
          </Button>
        </>
      }
    >
      <div className="g-form">
        {err ? <Alert tone="danger">{err}</Alert> : null}
        <SegmentedControl label="Jenis perubahan" value={arah} onChange={setArah} options={[{ value: 'masuk', label: 'Barang masuk' }, { value: 'keluar', label: 'Barang keluar' }]} />
        <TextField label="Jumlah" required inputMode="numeric" value={jumlah} onChange={(e) => setJumlah(e.target.value.replace(/\D/g, ''))} hint={n ? `Stok fisik menjadi ${hasil}` : undefined} />
        <TextField label="Catatan" required value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder={arah === 'masuk' ? 'Mis. barang datang dari supplier' : 'Mis. rusak, kedaluwarsa'} maxLength={255} />
      </div>
    </Modal>
  )
}

function DrawerRiwayat({ baris, hubId, onClose }: { baris: Baris | null; hubId: number; onClose: () => void }) {
  const { data, loading } = useApi<Mutasi[]>(baris ? `/admin/stok/riwayat${qs({ hub: hubId, produkId: baris.produkId })}` : null)
  return (
    <Drawer open={!!baris} onClose={onClose} title="Riwayat stok" description={baris?.nama}>
      {loading ? <p className="g-muted">Memuat…</p> : null}
      {data && !data.length ? <EmptyState title="Belum ada mutasi" /> : null}
      <ul className="g-log">
        {data?.map((m) => (
          <li key={m.id}>
            <strong className={m.jumlah > 0 ? 'ca-text--success' : 'ca-text--danger'}>
              {m.jumlah > 0 ? '+' : '−'}
              {Math.abs(m.jumlah)}
            </strong>{' '}
            {LABEL_ALASAN[m.alasan]} · {m.catatan}
            <br />
            <span className="g-muted">
              {formatDate(m.waktu)} {formatTime(m.waktu)}
              {m.admin ? ` · ${m.admin.nama}` : ''}
            </span>
          </li>
        ))}
      </ul>
    </Drawer>
  )
}
