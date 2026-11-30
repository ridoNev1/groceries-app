// FA-05 voucher (tipe Potongan/Persen saja) dan satu sesi flash sale.
import { Plus, Send, Zap } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  DataTable,
  EmptyState,
  KpiRow,
  KpiTile,
  Menu,
  ProgressBar,
  SegmentedControl,
  StatusBadge,
  TextField,
  formatDate,
  formatNumber,
  formatTime,
  toast,
  type DataTableColumn,
} from '../design-system'
import { Halaman } from '../components/Layout'
import { ModeBadge } from '../components/ModeBadge'
import { api, qs, useApi } from '../lib/api'
import { LABEL_MODE, MODES, rupiahRingkas, type Mode } from '../lib/domain'

type Voucher = {
  id: number
  nama: string
  kode: string
  tipe: 'POTONGAN' | 'PERSEN'
  nilai: number
  maksPotongan: number | null
  minBelanja: number
  kuota: number
  terpakai: number
  modeBerlaku: Mode[]
  khususPenggunaBaru: boolean
  mulai: string
  berakhir: string
  status: 'DRAFT' | 'TERBIT'
  statusEfektif: string
}
type Daftar = { kpi: { aktif: number; dipakai7Hari: number; totalDiskon7Hari: number; akuisisiPenggunaBaru: number }; hitung: Record<string, number>; data: Voucher[] }
type Flash = { sesi: { id: number; mulai: string; berakhir: string } | null; berlangsung: boolean; jumlahProdukIkut: number }

const rp = (n: number) => `Rp${n.toLocaleString('id-ID')}`
const nilaiTeks = (v: Voucher) => (v.tipe === 'POTONGAN' ? rp(v.nilai) : `${v.nilai}% maks. ${rp(v.maksPotongan ?? 0)}`) + (v.minBelanja ? ` · min. ${rp(v.minBelanja)}` : '')

/** datetime-local ↔ ISO, waktu lokal. */
const keLokal = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function VoucherPage() {
  const [status, setStatus] = useState('')
  const { data, loading, error, reload } = useApi<Daftar>(`/admin/voucher${qs({ status })}`)
  const [edit, setEdit] = useState<Voucher | 'baru'>('baru')

  const kolom: DataTableColumn<Voucher>[] = [
    {
      key: 'kode',
      label: 'Voucher',
      render: (v) => (
        <span className="ca-cell-main">
          <strong className="ca-mono">{v.kode}</strong>
          <small>
            {v.nama}
            {v.khususPenggunaBaru ? ' · pengguna baru' : ''}
          </small>
        </span>
      ),
    },
    {
      key: 'nilai',
      label: 'Nilai & mode',
      render: (v) => (
        <span className="g-voucher-nilai">
          {nilaiTeks(v)}
          <span className="g-modes">{v.modeBerlaku.length === 3 ? <small className="g-muted">Semua mode</small> : v.modeBerlaku.map((m) => <ModeBadge key={m} mode={m} />)}</span>
        </span>
      ),
    },
    {
      key: 'pemakaian',
      label: 'Pemakaian',
      width: '150px',
      render: (v) => <ProgressBar value={(v.terpakai / v.kuota) * 100} valueText={`${formatNumber(v.terpakai)}/${formatNumber(v.kuota)}`} tone="primary" />,
    },
    { key: 'periode', label: 'Periode', render: (v) => <span className="g-small">s/d {formatDate(v.berakhir)}</span> },
    { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v.statusEfektif} /> },
  ]

  return (
    <Halaman eyebrow="Pemasaran" title="Voucher & promo">
      <KpiRow>
        <KpiTile color="mint" icon="receipt" label="Voucher aktif" value={formatNumber(data?.kpi.aktif ?? 0)} hint={`${data?.hitung.TERJADWAL ?? 0} terjadwal`} loading={loading && !data} />
        <KpiTile color="blue" icon="bag" label="Dipakai 7 hari" value={formatNumber(data?.kpi.dipakai7Hari ?? 0)} hint="order dengan voucher" loading={loading && !data} />
        <KpiTile color="peach" icon="cash" label="Total diskon 7 hari" value={rupiahRingkas(data?.kpi.totalDiskon7Hari ?? 0)} hint="potongan belanja" loading={loading && !data} />
        <KpiTile color="violet" icon="users" label="Akuisisi pengguna baru" value={formatNumber(data?.kpi.akuisisiPenggunaBaru ?? 0)} hint="lewat voucher pengguna baru, 7 hari" loading={loading && !data} />
      </KpiRow>

      <div className="g-grid-2">
        <Card flush>
          <div className="g-filterbar">
            <SegmentedControl
              label="Filter status voucher"
              value={status}
              onChange={setStatus}
              options={[
                { value: '', label: 'Semua', count: data?.hitung.SEMUA },
                { value: 'AKTIF', label: 'Aktif', count: data?.hitung.AKTIF },
                { value: 'TERJADWAL', label: 'Terjadwal', count: data?.hitung.TERJADWAL },
                { value: 'BERAKHIR', label: 'Berakhir', count: data?.hitung.BERAKHIR },
                { value: 'DRAFT', label: 'Draft', count: data?.hitung.DRAFT },
              ]}
            />
            <span className="g-toolbar__spacer" />
            <Button size="sm" icon={<Plus size={14} />} onClick={() => setEdit('baru')}>
              Voucher baru
            </Button>
          </div>
          {error ? <EmptyState tone="danger" title="Voucher gagal dimuat" description={error} /> : null}
          <DataTable
            caption="Daftar voucher"
            columns={kolom}
            rows={data?.data ?? []}
            loading={loading && !data}
            onRowClick={(v) => setEdit(v)}
            rowActions={(v) => <Menu label={`Aksi untuk ${v.kode}`} items={[{ label: 'Ubah', icon: 'eye', onClick: () => setEdit(v) }]} />}
            empty={<EmptyState title="Belum ada voucher di status ini" />}
          />
        </Card>
        <div className="g-stack">
          <FormVoucher key={edit === 'baru' ? 'baru' : edit.id} voucher={edit === 'baru' ? null : edit} onSaved={() => reload({ silent: true })} onBaru={() => setEdit('baru')} />
          <SesiFlashSale />
        </div>
      </div>
    </Halaman>
  )
}

function FormVoucher({ voucher, onSaved, onBaru }: { voucher: Voucher | null; onSaved: () => void; onBaru: () => void }) {

  const [f, setF] = useState(() => ({
    nama: voucher?.nama ?? '',
    kode: voucher?.kode ?? '',
    tipe: voucher?.tipe ?? 'POTONGAN',
    nilai: voucher ? String(voucher.nilai) : '',
    maksPotongan: voucher?.maksPotongan ? String(voucher.maksPotongan) : '',
    minBelanja: voucher ? String(voucher.minBelanja) : '',
    kuota: voucher ? String(voucher.kuota) : '',
    modeBerlaku: voucher?.modeBerlaku ?? (['INSTAN', 'SAMEDAY', 'JADWAL'] as Mode[]),
    khususPenggunaBaru: voucher?.khususPenggunaBaru ?? false,
    mulai: voucher ? keLokal(voucher.mulai) : keLokal(new Date().toISOString()),
    berakhir: voucher ? keLokal(voucher.berakhir) : keLokal(new Date(Date.now() + 7 * 86_400_000).toISOString()),
  }))
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }))
  const num = (s: string) => Number(s.replace(/\D/g, '') || 0)

  async function simpan(status: 'DRAFT' | 'TERBIT', e?: FormEvent) {
    e?.preventDefault()
    setBusy(true)
    setErr(null)
    const body = {
      ...f,
      nilai: num(f.nilai),
      maksPotongan: f.tipe === 'PERSEN' ? num(f.maksPotongan) : null,
      minBelanja: num(f.minBelanja),
      kuota: num(f.kuota),
      mulai: new Date(f.mulai).toISOString(),
      berakhir: new Date(f.berakhir).toISOString(),
      status,
    }
    try {
      if (voucher) await api(`/admin/voucher/${voucher.id}`, { method: 'PATCH', body })
      else await api('/admin/voucher', { body })
      toast({ title: `Voucher ${body.kode.toUpperCase()} ${status === 'TERBIT' ? 'diterbitkan' : 'disimpan sebagai draft'}` })
      onSaved()
      if (!voucher) onBaru()
    } catch (e2) {
      setErr((e2 as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title={voucher ? `Ubah ${voucher.kode}` : 'Buat voucher'} actions={voucher ? <Button size="sm" variant="ghost" onClick={onBaru}>Voucher baru</Button> : null}>
      <form className="g-form" onSubmit={(e) => simpan('TERBIT', e)}>
        {err ? <Alert tone="danger">{err}</Alert> : null}
        <TextField label="Nama voucher" required value={f.nama} onChange={(e) => set({ nama: e.target.value })} />
        <TextField label="Kode" required mono value={f.kode} onChange={(e) => set({ kode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} hint="Huruf besar dan angka" />
        <SegmentedControl label="Tipe" value={f.tipe} onChange={(v) => set({ tipe: v as 'POTONGAN' | 'PERSEN' })} options={[{ value: 'POTONGAN', label: 'Potongan' }, { value: 'PERSEN', label: 'Persen' }]} />
        <div className="g-form__row">
          <TextField label="Nilai" required inputMode="numeric" prefix={f.tipe === 'POTONGAN' ? 'Rp' : undefined} suffix={f.tipe === 'PERSEN' ? '%' : undefined} value={f.nilai} onChange={(e) => set({ nilai: e.target.value })} />
          {f.tipe === 'PERSEN' ? <TextField label="Maks. potongan" required inputMode="numeric" prefix="Rp" value={f.maksPotongan} onChange={(e) => set({ maksPotongan: e.target.value })} /> : null}
        </div>
        <div className="g-form__row">
          <TextField label="Min. belanja" inputMode="numeric" prefix="Rp" value={f.minBelanja} onChange={(e) => set({ minBelanja: e.target.value })} />
          <TextField label="Kuota" required inputMode="numeric" value={f.kuota} onChange={(e) => set({ kuota: e.target.value })} />
        </div>
        <fieldset className="g-fieldset">
          <legend>Berlaku untuk mode</legend>
          <div className="g-modes">
            {MODES.map((m) => (
              <Checkbox key={m} label={LABEL_MODE[m]} checked={f.modeBerlaku.includes(m)} onChange={(e) => set({ modeBerlaku: e.target.checked ? [...f.modeBerlaku, m] : f.modeBerlaku.filter((x) => x !== m) })} />
            ))}
          </div>
          <Checkbox label="Khusus pengguna baru (belum pernah punya order Selesai)" checked={f.khususPenggunaBaru} onChange={(e) => set({ khususPenggunaBaru: e.target.checked })} />
        </fieldset>
        <div className="g-form__row">
          <TextField label="Mulai" type="datetime-local" required value={f.mulai} onChange={(e) => set({ mulai: e.target.value })} />
          <TextField label="Berakhir" type="datetime-local" required value={f.berakhir} onChange={(e) => set({ berakhir: e.target.value })} />
        </div>
        <p className="g-muted g-small">Voucher hanya memotong harga belanja, tidak memotong ongkir. Satu voucher per order.</p>
        <div className="g-form__actions">
          <Button type="button" onClick={() => simpan('DRAFT')} disabled={busy}>
            Simpan draft
          </Button>
          <Button type="submit" variant="primary" icon={<Send size={14} />} disabled={busy}>
            Terbitkan
          </Button>
        </div>
      </form>
    </Card>
  )
}

/** Hanya satu sesi; menyimpan menggantikan sesi yang belum selesai (BR-07). */
function SesiFlashSale() {
  const { data, reload } = useApi<Flash>('/admin/flash-sale')
  const [mulai, setMulai] = useState('')
  const [berakhir, setBerakhir] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!data) return
    const m = data.sesi?.mulai ?? new Date().toISOString()
    setMulai(keLokal(m))
    setBerakhir(keLokal(data.sesi?.berakhir ?? new Date(new Date(m).getTime() + 3 * 3_600_000).toISOString()))
  }, [data])

  async function jalankan(fn: () => Promise<unknown>, pesan: string) {
    setBusy(true)
    setErr(null)
    try {
      await fn()
      toast({ title: pesan })
      await reload({ silent: true })
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Sesi flash sale" icon={<Zap size={18} strokeWidth={1.8} />} meta={data?.berlangsung ? '· sedang berlangsung' : data?.sesi ? '· terjadwal' : '· tidak ada sesi'}>
      <div className="g-form">
        {err ? <Alert tone="danger">{err}</Alert> : null}
        {data?.sesi ? (
          <p className="g-small">
            {data.berlangsung ? 'Berakhir' : 'Mulai'} {formatDate(data.berlangsung ? data.sesi.berakhir : data.sesi.mulai)} {formatTime(data.berlangsung ? data.sesi.berakhir : data.sesi.mulai)}.{' '}
          </p>
        ) : null}
        <p className="g-small">
          <strong>{data?.jumlahProdukIkut ?? 0} produk</strong> ikut (diatur lewat toggle flash sale di form produk).
        </p>
        <div className="g-form__row">
          <TextField label="Mulai" type="datetime-local" value={mulai} onChange={(e) => setMulai(e.target.value)} />
          <TextField label="Berakhir" type="datetime-local" value={berakhir} onChange={(e) => setBerakhir(e.target.value)} />
        </div>
        <div className="g-form__actions">
          {data?.berlangsung ? (
            <Button variant="danger" disabled={busy} onClick={() => jalankan(() => api('/admin/flash-sale/akhiri', { body: {} }), 'Sesi flash sale diakhiri')}>
              Akhiri sekarang
            </Button>
          ) : null}
          <Button
            variant="primary"
            disabled={busy || !mulai || !berakhir}
            onClick={() => jalankan(() => api('/admin/flash-sale', { method: 'PUT', body: { mulai: new Date(mulai).toISOString(), berakhir: new Date(berakhir).toISOString() } }), 'Sesi flash sale disimpan')}
          >
            Simpan sesi
          </Button>
        </div>
      </div>
    </Card>
  )
}
