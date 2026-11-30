// FA-04 produk: tabel dengan toggle Instan/Same-day/Jadwal langsung (KS1/KS2), form manual di Drawer,
// besar/beku mengunci Instan (BR-03), flash sale per produk, log perubahan mode (BR-31).
import { ImagePlus, Lock, Plus, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import {
  Alert,
  Button,
  Card,
  CellMain,
  Checkbox,
  DataTable,
  Drawer,
  EmptyState,
  Menu,
  Money,
  Pagination,
  SearchInput,
  SegmentedControl,
  Select,
  StatusBadge,
  Switch,
  TextArea,
  TextField,
  Tooltip,
  formatDate,
  formatTime,
  nextSort,
  toast,
  type DataTableColumn,
  type SortState,
} from '../design-system'
import { Foto } from '../components/Foto'
import { Halaman } from '../components/Layout'
import { api, qs, useApi, useSesi } from '../lib/api'
import { KOLOM_MODE, LABEL_MODE, MODES, type Mode } from '../lib/domain'
import { useUrlState } from '../lib/hooks'

type BarisProduk = {
  id: number
  nama: string
  sku: string
  foto: string | null
  kategori: { id: number; nama: string }
  harga: number
  hargaCoret: number | null
  stok: number
  minStok: number
  statusStok: 'AMAN' | 'MENIPIS' | 'HABIS'
  modeInstan: boolean
  modeSameday: boolean
  modeJadwal: boolean
  isBesarBeku: boolean
  isFlashSale: boolean
  status: 'AKTIF' | 'DRAFT'
}
type Daftar = { total: number; hitung: Record<string, number>; data: BarisProduk[] }
type Kategori = { id: number; nama: string }

export function ProdukPage() {
  const hubId = useSesi((s) => s.hubId)
  const hub = useSesi((s) => s.hubs.find((h) => h.id === s.hubId))
  const [f, setF] = useUrlState({ filter: 'semua', kategoriId: '', mode: '', q: '', sort: 'nama', arah: 'asc', page: '1' })
  const [sp, setSp] = useSearchParams()
  const page = Number(f.page)
  const { data, loading, error, reload, setData } = useApi<Daftar>(`/admin/produk${qs({ hub: hubId, ...f, page, pageSize: 20 })}`)
  const kategori = useApi<Kategori[]>('/admin/kategori')
  const [edit, setEdit] = useState<number | 'baru' | null>(sp.get('edit') ? Number(sp.get('edit')) : null)
  const sort: SortState = { key: f.sort, dir: f.arah as 'asc' | 'desc' }

  const tutupForm = () => {
    setEdit(null)
    if (sp.has('edit')) {
      sp.delete('edit')
      setSp(sp, { replace: true })
    }
  }

  // Toggle langsung dari tabel: optimistis, dikembalikan bila ditolak server (BR-02/03).
  async function toggle(p: BarisProduk, mode: Mode, nilai: boolean) {
    const kol = KOLOM_MODE[mode]
    const ganti = (v: boolean) => setData((d) => (d ? { ...d, data: d.data.map((x) => (x.id === p.id ? { ...x, [kol]: v } : x)) } : d))
    ganti(nilai)
    try {
      await api(`/admin/produk/${p.id}/mode`, { method: 'PATCH', body: { mode, nilai } })
      toast({ title: `${LABEL_MODE[mode]} ${nilai ? 'dinyalakan' : 'dimatikan'} untuk ${p.nama}` })
    } catch (e) {
      ganti(!nilai)
      toast({ tone: 'danger', title: 'Mode tidak bisa diubah', message: (e as Error).message })
    }
  }

  async function ubahStatus(p: BarisProduk) {
    try {
      await api(`/admin/produk/${p.id}`, { method: 'PATCH', body: { status: p.status === 'AKTIF' ? 'DRAFT' : 'AKTIF' } })
      toast({ title: `${p.nama} ${p.status === 'AKTIF' ? 'dijadikan draft' : 'diaktifkan'}` })
      void reload({ silent: true })
    } catch (e) {
      toast({ tone: 'danger', title: 'Status tidak bisa diubah', message: (e as Error).message })
    }
  }

  const kolom: DataTableColumn<BarisProduk>[] = [
    {
      key: 'nama',
      label: 'Produk',
      sortable: true,
      render: (p) => (
        <span className="g-produk">
          <Foto src={p.foto} alt={p.nama} />
          <CellMain title={p.nama} sub={<span className="ca-mono">{p.sku}</span>} />
        </span>
      ),
    },
    { key: 'kategori', label: 'Kategori', render: (p) => p.kategori.nama },
    {
      key: 'harga',
      label: 'Harga',
      align: 'right',
      sortable: true,
      render: (p) => (
        <span className="g-harga">
          <Money value={p.harga} />
          {p.hargaCoret ? (
            <s className="g-coret">
              <Money value={p.hargaCoret} />
            </s>
          ) : null}
        </span>
      ),
    },
    { key: 'stok', label: 'Stok', align: 'right', sortable: true, render: (p) => <strong className={p.statusStok !== 'AMAN' ? 'ca-text--danger' : undefined}>{p.stok}</strong> },
    ...MODES.map(
      (m): DataTableColumn<BarisProduk> => ({
        key: m,
        label: LABEL_MODE[m],
        render: (p) =>
          m === 'INSTAN' && p.isBesarBeku ? (
            <Tooltip content="Produk besar/beku tidak bisa dikirim Instan">
              <span className="g-lock" tabIndex={0}>
                <Switch checked={false} disabled hideLabel label={`Instan ${p.nama} (terkunci)`} />
                <Lock size={12} aria-hidden="true" />
              </span>
            </Tooltip>
          ) : (
            <Switch checked={p[KOLOM_MODE[m]]} onChange={(v) => toggle(p, m, v)} hideLabel label={`${LABEL_MODE[m]} ${p.nama}`} />
          ),
      }),
    ),
    { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status} /> },
  ]

  return (
    <Halaman eyebrow={`Katalog · ${data?.hitung.semua ?? '…'} SKU · stok ${hub?.nama ?? ''}`} title="Produk">
      <div className="g-toolbar">
        <SegmentedControl
          label="Filter produk"
          value={f.filter}
          onChange={(v) => setF({ filter: v })}
          options={[
            { value: 'semua', label: 'Semua', count: data?.hitung.semua },
            { value: 'aktif', label: 'Aktif', count: data?.hitung.aktif },
            { value: 'draft', label: 'Draft', count: data?.hitung.draft },
            { value: 'menipis', label: 'Stok menipis', count: data?.hitung.menipis },
          ]}
        />
        <Select pill label="Kategori" value={f.kategoriId} onChange={(v) => setF({ kategoriId: v })} options={[{ value: '', label: 'Kategori: Semua' }, ...(kategori.data ?? []).map((k) => ({ value: String(k.id), label: k.nama }))]} />
        <Select pill label="Mode" value={f.mode} onChange={(v) => setF({ mode: v })} options={[{ value: '', label: 'Mode: Semua' }, ...MODES.map((m) => ({ value: m, label: LABEL_MODE[m] }))]} />
        <span className="g-toolbar__spacer" />
        <Button variant="primary" icon={<Plus size={16} />} onClick={() => setEdit('baru')}>
          Tambah produk
        </Button>
      </div>
      <Alert tone="info">Mode pengiriman per produk menentukan rail, badge, dan pemisahan keranjang di aplikasi. Produk besar/beku otomatis terkunci untuk Instan.</Alert>
      <Card flush>
        <div className="g-filterbar">
          <SearchInput label="Cari produk" placeholder="Nama atau SKU" defaultValue={f.q} onSearch={(q) => setF({ q })} />
        </div>
        {error ? <EmptyState tone="danger" title="Produk gagal dimuat" description={error} action={<Button onClick={() => reload()}>Coba lagi</Button>} /> : null}
        <DataTable
          caption="Daftar produk"
          columns={kolom}
          rows={data?.data ?? []}
          loading={loading && !data}
          sort={sort}
          onSort={(key) => {
            const n = nextSort(sort, key)
            setF({ sort: n?.key ?? 'nama', arah: n?.dir ?? 'asc' })
          }}
          rowActions={(p) => (
            <Menu
              label={`Aksi untuk ${p.nama}`}
              items={[
                { label: 'Ubah', icon: 'eye', onClick: () => setEdit(p.id) },
                { label: p.status === 'AKTIF' ? 'Jadikan draft' : 'Aktifkan', icon: p.status === 'AKTIF' ? 'eyeoff' : 'check', onClick: () => ubahStatus(p) },
              ]}
            />
          )}
          empty={<EmptyState title={f.q || f.kategoriId || f.mode ? 'Tidak ada produk yang cocok' : 'Belum ada produk'} description="Ubah filter atau tambah produk baru." />}
        />
        <Pagination page={page} pageSize={20} total={data?.total ?? 0} onPageChange={(p) => setF({ page: String(p) })} />
      </Card>
      <FormProduk id={edit} kategori={kategori.data ?? []} onClose={tutupForm} onSaved={() => reload({ silent: true })} />
    </Halaman>
  )
}

// ---------- Form ----------

type FormData = {
  nama: string
  sku: string
  kategoriId: string
  deskripsi: string
  berat: string
  foto: string[]
  harga: string
  hargaCoret: string
  minStok: string
  isBesarBeku: boolean
  modeInstan: boolean
  modeSameday: boolean
  modeJadwal: boolean
  isFlashSale: boolean
  hargaFlashSale: string
  status: 'AKTIF' | 'DRAFT'
}
const KOSONG: FormData = {
  nama: '',
  sku: '',
  kategoriId: '',
  deskripsi: '',
  berat: '',
  foto: [],
  harga: '',
  hargaCoret: '',
  minStok: '5',
  isBesarBeku: false,
  modeInstan: true,
  modeSameday: true,
  modeJadwal: true,
  isFlashSale: false,
  hargaFlashSale: '',
  status: 'DRAFT',
}
type DetailProduk = Omit<FormData, 'kategoriId' | 'harga' | 'hargaCoret' | 'minStok' | 'hargaFlashSale'> & {
  kategoriId: number
  harga: number
  hargaCoret: number | null
  minStok: number
  hargaFlashSale: number | null
  logMode: { id: number; mode: Mode; nilaiLama: boolean; nilaiBaru: boolean; waktu: string; admin: { nama: string } }[]
}

const angka = (s: string) => (s.trim() === '' ? null : Number(s.replace(/\D/g, '')))

function FormProduk({ id, kategori, onClose, onSaved }: { id: number | 'baru' | null; kategori: Kategori[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<FormData>(KOSONG)
  const [log, setLog] = useState<DetailProduk['logMode']>([])
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [unggah, setUnggah] = useState(false)
  const set = (p: Partial<FormData>) => setF((x) => ({ ...x, ...p }))

  useEffect(() => {
    setErr(null)
    setLog([])
    if (id === null) return
    if (id === 'baru') return setF(KOSONG)
    api<DetailProduk>(`/admin/produk/${id}`).then((p) => {
      setF({
        ...p,
        kategoriId: String(p.kategoriId),
        harga: String(p.harga),
        hargaCoret: p.hargaCoret ? String(p.hargaCoret) : '',
        minStok: String(p.minStok),
        hargaFlashSale: p.hargaFlashSale ? String(p.hargaFlashSale) : '',
      })
      setLog(p.logMode)
    })
  }, [id])

  async function pilihFoto(files: FileList | null) {
    if (!files?.length) return
    const fd = new FormData()
    for (const file of Array.from(files).slice(0, 5 - f.foto.length)) fd.append('foto', file)
    setUnggah(true)
    try {
      const r = await api<{ urls: string[] }>('/admin/upload', { body: fd })
      set({ foto: [...f.foto, ...r.urls].slice(0, 5) })
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setUnggah(false)
    }
  }

  async function simpan(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    const body = {
      ...f,
      kategoriId: Number(f.kategoriId),
      harga: angka(f.harga),
      hargaCoret: angka(f.hargaCoret),
      minStok: angka(f.minStok) ?? 0,
      hargaFlashSale: f.isFlashSale ? angka(f.hargaFlashSale) : null,
      modeInstan: f.isBesarBeku ? false : f.modeInstan,
    }
    try {
      if (id === 'baru') await api('/admin/produk', { body })
      else await api(`/admin/produk/${id}`, { method: 'PATCH', body })
      toast({ title: id === 'baru' ? `${f.nama} ditambahkan` : `${f.nama} tersimpan` })
      onSaved()
      onClose()
    } catch (e2) {
      setErr((e2 as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Drawer
      open={id !== null}
      onClose={onClose}
      title={id === 'baru' ? 'Tambah produk' : 'Ubah produk'}
      description={id === 'baru' ? 'Stok awal per hub diisi di menu Stok.' : f.sku}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button variant="primary" type="submit" form="form-produk" disabled={busy || unggah}>
            {busy ? 'Menyimpan…' : 'Simpan produk'}
          </Button>
        </>
      }
    >
      <form id="form-produk" className="g-form" onSubmit={simpan}>
        {err ? <Alert tone="danger">{err}</Alert> : null}
        <TextField label="Nama produk" required value={f.nama} onChange={(e) => set({ nama: e.target.value })} />
        <div className="g-form__row">
          <TextField label="SKU" required mono value={f.sku} onChange={(e) => set({ sku: e.target.value.toUpperCase() })} hint="Unik, huruf besar dan angka" />
          <Select label="Kategori" required placeholder="Pilih kategori" value={f.kategoriId} onChange={(v) => set({ kategoriId: v })} options={kategori.map((k) => ({ value: String(k.id), label: k.nama }))} />
        </div>
        <TextArea label="Deskripsi" rows={3} value={f.deskripsi} onChange={(e) => set({ deskripsi: e.target.value })} />
        <TextField label="Berat / ukuran" value={f.berat} onChange={(e) => set({ berat: e.target.value })} placeholder="Mis. 5 × 90 g" />

        <fieldset className="g-fieldset">
          <legend>Foto (1–5)</legend>
          <div className="g-fotos">
            {f.foto.map((url) => (
              <span key={url} className="g-fotos__item">
                <img src={url} alt="" />
                <button type="button" aria-label="Hapus foto" onClick={() => set({ foto: f.foto.filter((x) => x !== url) })}>
                  <X size={12} />
                </button>
              </span>
            ))}
            {f.foto.length < 5 ? (
              <label className="g-fotos__add">
                <ImagePlus size={18} aria-hidden="true" />
                {unggah ? 'Mengunggah…' : 'Tambah'}
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => pilihFoto(e.target.files)} />
              </label>
            ) : null}
          </div>
        </fieldset>

        <div className="g-form__row">
          <TextField label="Harga" required inputMode="numeric" prefix="Rp" value={f.harga} onChange={(e) => set({ harga: e.target.value })} />
          <TextField label="Harga coret" inputMode="numeric" prefix="Rp" value={f.hargaCoret} onChange={(e) => set({ hargaCoret: e.target.value })} hint="Opsional, lebih tinggi dari harga" />
        </div>
        <TextField label="Min. stok alert" required inputMode="numeric" value={f.minStok} onChange={(e) => set({ minStok: e.target.value })} hint="Widget Stok menipis muncul bila stok ≤ angka ini" />

        <fieldset className="g-fieldset">
          <legend>Mode pengiriman (minimal satu)</legend>
          <Checkbox label="Produk besar/beku (1 dus, 1 krat, frozen)" checked={f.isBesarBeku} onChange={(e) => set({ isBesarBeku: e.target.checked, ...(e.target.checked ? { modeInstan: false } : {}) })} />
          <div className="g-modes">
            {MODES.map((m) => (
              <span key={m} className="g-lock">
                <Switch label={LABEL_MODE[m]} checked={m === 'INSTAN' && f.isBesarBeku ? false : f[KOLOM_MODE[m]]} disabled={m === 'INSTAN' && f.isBesarBeku} onChange={(v) => set({ [KOLOM_MODE[m]]: v })} />
                {m === 'INSTAN' && f.isBesarBeku ? <Lock size={12} aria-label="Terkunci" /> : null}
              </span>
            ))}
          </div>
        </fieldset>

        <fieldset className="g-fieldset">
          <legend>Flash sale</legend>
          <Switch label="Ikut flash sale" checked={f.isFlashSale} onChange={(v) => set({ isFlashSale: v })} />
          {f.isFlashSale ? <TextField label="Harga flash sale" required inputMode="numeric" prefix="Rp" value={f.hargaFlashSale} onChange={(e) => set({ hargaFlashSale: e.target.value })} hint="Harus lebih rendah dari harga" /> : null}
        </fieldset>

        <Select label="Status" value={f.status} onChange={(v) => set({ status: v as FormData['status'] })} options={[{ value: 'AKTIF', label: 'Aktif (tampil di aplikasi)' }, { value: 'DRAFT', label: 'Draft (disembunyikan)' }]} />

        {log.length ? (
          <fieldset className="g-fieldset">
            <legend>Riwayat perubahan mode</legend>
            <ul className="g-log">
              {log.map((l) => (
                <li key={l.id}>
                  <strong>{LABEL_MODE[l.mode]}</strong> {l.nilaiLama ? 'nyala' : 'mati'} → {l.nilaiBaru ? 'nyala' : 'mati'}
                  <span className="g-muted">
                    {' '}
                    · {l.admin.nama} · {formatDate(l.waktu)} {formatTime(l.waktu)}
                  </span>
                </li>
              ))}
            </ul>
          </fieldset>
        ) : null}
      </form>
    </Drawer>
  )
}
