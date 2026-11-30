// FA-07 Hub & Area dan FA-08 Kurir.
import { Building2, Plus, Star, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import {
  Alert,
  Button,
  Card,
  CellMain,
  DataTable,
  Drawer,
  EmptyState,
  Menu,
  Modal,
  SearchInput,
  SegmentedControl,
  Select,
  StatusBadge,
  TextField,
  formatNumber,
  toast,
  type DataTableColumn,
} from '../design-system'
import { Halaman } from '../components/Layout'
import { api, qs, useApi, useSesi, type Hub } from '../lib/api'

type HubLengkap = Hub & { _count: { kurir: number } }

export function HubArea() {
  const { admin, setProfil } = useSesi()
  const { data, loading, error, reload } = useApi<HubLengkap[]>('/admin/hub')
  const [tambahHub, setTambahHub] = useState(false)

  async function segarkan() {
    await reload({ silent: true })
    const me = await api<{ id: number; nama: string; email: string; hubId: number | null; hubs: Hub[] }>('/admin/me')
    setProfil(me, me.hubs)
  }

  return (
    <Halaman eyebrow="Jangkauan layanan" title="Hub & Area">
      <div className="g-toolbar">
        <p className="g-muted">Alamat pelanggan memilih kecamatan; setiap kecamatan dilayani satu hub. Kecamatan di luar daftar tampil "Belum terlayani" di aplikasi.</p>
        <span className="g-toolbar__spacer" />
        {admin?.hubId ? null : (
          <Button variant="primary" icon={<Plus size={16} />} onClick={() => setTambahHub(true)}>
            Tambah hub
          </Button>
        )}
      </div>
      {error ? <EmptyState tone="danger" title="Hub gagal dimuat" description={error} /> : null}
      {loading && !data ? <p className="g-muted">Memuat…</p> : null}
      <div className="g-grid-2 g-grid-2--even">
        {data?.map((h) => (
          <KartuHub key={h.id} hub={h} onChange={segarkan} />
        ))}
      </div>
      <ModalHub open={tambahHub} onClose={() => setTambahHub(false)} onDone={segarkan} />
    </Halaman>
  )
}

function KartuHub({ hub, onChange }: { hub: HubLengkap; onChange: () => void }) {
  const [nama, setNama] = useState('')
  const [busy, setBusy] = useState(false)
  async function tambah(e: FormEvent) {
    e.preventDefault()
    if (!nama.trim()) return
    setBusy(true)
    try {
      await api(`/admin/hub/${hub.id}/kecamatan`, { body: { nama: nama.trim() } })
      toast({ title: `${nama.trim()} ditambahkan ke ${hub.nama}` })
      setNama('')
      onChange()
    } catch (err) {
      toast({ tone: 'danger', title: 'Kecamatan tidak bisa ditambahkan', message: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }
  async function hapus(k: { id: number; nama: string }) {
    try {
      await api(`/admin/hub/${hub.id}/kecamatan/${k.id}`, { method: 'DELETE' })
      toast({ title: `${k.nama} dihapus dari ${hub.nama}` })
      onChange()
    } catch (err) {
      toast({ tone: 'danger', title: 'Kecamatan tidak bisa dihapus', message: (err as Error).message })
    }
  }
  return (
    <Card title={hub.nama} icon={<Building2 size={18} strokeWidth={1.8} />} meta={`· ${hub.kecamatan.length} kecamatan · ${hub._count.kurir} kurir`}>
      <p className="g-small">{hub.alamat}</p>
      <p className="g-small g-muted">
        Buka {hub.jamBuka.replace(':', '.')} – tutup {hub.jamTutup.replace(':', '.')} WIB
      </p>
      <ul className="g-chips" aria-label={`Kecamatan dilayani ${hub.nama}`}>
        {hub.kecamatan.map((k) => (
          <li key={k.id} className="g-chip">
            {k.nama}
            <button type="button" aria-label={`Hapus ${k.nama}`} onClick={() => hapus(k)}>
              <X size={12} />
            </button>
          </li>
        ))}
      </ul>
      <form className="g-inline-form" onSubmit={tambah}>
        <TextField label="Tambah kecamatan" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Mis. Kebayoran Lama" />
        <Button type="submit" disabled={busy || !nama.trim()}>
          Tambah
        </Button>
      </form>
    </Card>
  )
}

function ModalHub({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ nama: '', alamat: '' })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={busy}
      title="Tambah hub"
      description="Jam buka 07.00 dan tutup 22.00. Stok produk di hub baru dimulai dari 0."
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setErr(null)
        try {
          await api('/admin/hub', { body: f })
          toast({ title: `${f.nama} ditambahkan` })
          setF({ nama: '', alamat: '' })
          onDone()
          onClose()
        } catch (e2) {
          setErr((e2 as Error).message)
        } finally {
          setBusy(false)
        }
      }}
      footer={
        <>
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button type="submit" variant="primary" disabled={busy}>
            Simpan hub
          </Button>
        </>
      }
    >
      <div className="g-form">
        {err ? <Alert tone="danger">{err}</Alert> : null}
        <TextField label="Nama hub" required value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="Hub Tebet" />
        <TextField label="Alamat" required value={f.alamat} onChange={(e) => setF({ ...f, alamat: e.target.value })} />
      </div>
    </Modal>
  )
}

// ---------- Kurir ----------

type Kurir = {
  id: number
  nama: string
  noHp: string
  kendaraan: string
  plat: string
  hubId: number
  hub: { id: number; nama: string }
  status: 'TERSEDIA' | 'SEDANG_ANTAR' | 'NONAKTIF'
  rating: number | null
  jumlahUlasan: number
  totalAntar: number
}

export function KurirPage() {
  const { hubId, hubs, admin } = useSesi()
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const { data, loading, error, reload } = useApi<Kurir[]>(`/admin/kurir${qs({ hub: hubId, status, q })}`)
  const [edit, setEdit] = useState<Kurir | 'baru' | null>(null)
  const hub = hubs.find((h) => h.id === hubId)

  async function aktif(k: Kurir, nilai: boolean) {
    try {
      await api(`/admin/kurir/${k.id}`, { method: 'PATCH', body: { aktif: nilai } })
      toast({ title: `${k.nama} ${nilai ? 'diaktifkan' : 'dinonaktifkan'}` })
      void reload({ silent: true })
    } catch (e) {
      toast({ tone: 'danger', title: 'Status kurir tidak bisa diubah', message: (e as Error).message })
    }
  }

  const kolom: DataTableColumn<Kurir>[] = [
    { key: 'nama', label: 'Kurir', render: (k) => <CellMain title={k.nama} sub={<span className="ca-mono">{k.noHp}</span>} /> },
    { key: 'kendaraan', label: 'Kendaraan', render: (k) => <CellMain title={k.kendaraan} sub={<span className="ca-mono">{k.plat}</span>} /> },
    { key: 'hub', label: 'Hub', render: (k) => k.hub.nama },
    {
      key: 'rating',
      label: 'Rating',
      render: (k) =>
        k.rating == null ? (
          <span className="g-muted">Belum ada</span>
        ) : (
          <span className="g-rating">
            <Star size={12} aria-hidden="true" /> {k.rating.toLocaleString('id-ID', { maximumFractionDigits: 1 })} <span className="g-muted">({k.jumlahUlasan})</span>
          </span>
        ),
    },
    { key: 'totalAntar', label: 'Selesai antar', align: 'right', render: (k) => formatNumber(k.totalAntar) },
    { key: 'status', label: 'Status', render: (k) => <StatusBadge status={k.status} /> },
  ]

  return (
    <Halaman eyebrow={`${hub?.nama ?? ''} · kurir internal`} title="Kurir">
      <div className="g-toolbar">
        <p className="g-muted">Status Tersedia dan Sedang antar berubah otomatis dari papan pemenuhan.</p>
        <span className="g-toolbar__spacer" />
        <Button variant="primary" icon={<Plus size={16} />} onClick={() => setEdit('baru')}>
          Tambah kurir
        </Button>
      </div>
      <Card flush>
        <div className="g-filterbar">
          <SegmentedControl
            label="Filter status kurir"
            value={status}
            onChange={setStatus}
            options={[
              { value: '', label: 'Semua' },
              { value: 'TERSEDIA', label: 'Tersedia' },
              { value: 'SEDANG_ANTAR', label: 'Sedang antar' },
              { value: 'NONAKTIF', label: 'Nonaktif' },
            ]}
          />
          <span className="g-toolbar__spacer" />
          <SearchInput label="Cari kurir" placeholder="Nama, plat, atau no. HP" onSearch={setQ} />
        </div>
        {error ? <EmptyState tone="danger" title="Kurir gagal dimuat" description={error} /> : null}
        <DataTable
          caption="Daftar kurir"
          columns={kolom}
          rows={data ?? []}
          loading={loading && !data}
          rowActions={(k) => (
            <Menu
              label={`Aksi untuk ${k.nama}`}
              items={[
                { label: 'Ubah', icon: 'eye', onClick: () => setEdit(k) },
                k.status === 'NONAKTIF' ? { label: 'Aktifkan', icon: 'check', onClick: () => aktif(k, true) } : { label: 'Nonaktifkan', icon: 'x', danger: true, disabled: k.status === 'SEDANG_ANTAR', onClick: () => aktif(k, false) },
              ]}
            />
          )}
          empty={<EmptyState title="Belum ada kurir" description="Tambah kurir untuk hub ini." />}
        />
      </Card>
      <FormKurir key={edit === 'baru' ? 'baru' : (edit?.id ?? 'x')} kurir={edit} hubs={admin?.hubId ? hubs.filter((h) => h.id === admin.hubId) : hubs} hubDefault={hubId!} onClose={() => setEdit(null)} onSaved={() => reload({ silent: true })} />
    </Halaman>
  )
}

function FormKurir({ kurir, hubs, hubDefault, onClose, onSaved }: { kurir: Kurir | 'baru' | null; hubs: Hub[]; hubDefault: number; onClose: () => void; onSaved: () => void }) {
  const k = kurir && kurir !== 'baru' ? kurir : null
  const [f, setF] = useState({ nama: k?.nama ?? '', noHp: k?.noHp ?? '', kendaraan: k?.kendaraan ?? 'Motor', plat: k?.plat ?? '', hubId: String(k?.hubId ?? hubDefault) })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function simpan(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    try {
      const body = { ...f, hubId: Number(f.hubId) }
      if (k) await api(`/admin/kurir/${k.id}`, { method: 'PATCH', body })
      else await api('/admin/kurir', { body })
      toast({ title: `${f.nama} tersimpan` })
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
      open={kurir !== null}
      onClose={onClose}
      title={k ? 'Ubah kurir' : 'Tambah kurir'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button variant="primary" type="submit" form="form-kurir" disabled={busy}>
            Simpan kurir
          </Button>
        </>
      }
    >
      <form id="form-kurir" className="g-form" onSubmit={simpan}>
        {err ? <Alert tone="danger">{err}</Alert> : null}
        <TextField label="Nama" required value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} />
        <TextField label="No. HP" required inputMode="tel" value={f.noHp} onChange={(e) => setF({ ...f, noHp: e.target.value })} hint="Dipakai tombol telepon di aplikasi pelanggan" />
        <div className="g-form__row">
          <TextField label="Kendaraan" required value={f.kendaraan} onChange={(e) => setF({ ...f, kendaraan: e.target.value })} />
          <TextField label="Plat" required mono value={f.plat} onChange={(e) => setF({ ...f, plat: e.target.value.toUpperCase() })} />
        </div>
        <Select label="Hub" value={f.hubId} onChange={(v) => setF({ ...f, hubId: v })} options={hubs.map((h) => ({ value: String(h.id), label: h.nama }))} />
      </form>
    </Drawer>
  )
}
