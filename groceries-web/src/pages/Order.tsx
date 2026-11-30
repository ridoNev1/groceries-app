// FA-02 daftar order, detail sederhana, pembatalan dengan alasan (BR-26), ekspor CSV.
import { ArrowLeft, Download, MapPin, Receipt, Star, Truck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  CellMain,
  DataTable,
  DatePicker,
  DetailList,
  EmptyState,
  Menu,
  Modal,
  Money,
  Pagination,
  SearchInput,
  SegmentedControl,
  Select,
  Skeleton,
  StatusBadge,
  TextField,
  formatDate,
  formatTime,
  toast,
  type DataTableColumn,
} from '../design-system'
import { Halaman } from '../components/Layout'
import { ModeBadge } from '../components/ModeBadge'
import { api, qs, unduh, useApi, useLive, useSesi } from '../lib/api'
import { LABEL_METODE, LABEL_MODE, hariIniIso, type Mode } from '../lib/domain'
import { useNow, useUrlState } from '../lib/hooks'

type Baris = {
  id: string
  pelanggan: string
  hub: { id: number; nama: string }
  mode: Mode
  modeLain: Mode[]
  jumlahItem: number
  totalBayar: number
  status: string
  statusOrder: string
  createdAt: string
  lunasAt: string | null
  terlambat: boolean
  eta: string | null
  selesaiAt: string | null
  slot: { tanggal: string; jamMulai: string; jamSelesai: string } | null
  alasanBatal: string | null
}
type DaftarOrder = { total: number; hitungMode: Record<string, number>; data: Baris[]; alasanBatal: string[] }

const jam = (d: string) => formatTime(d).replace(' WIB', '')
const STATUS_OPSI = [
  ['', 'Status: Semua'],
  ['MENUNGGU_PEMBAYARAN', 'Menunggu bayar'],
  ['BARU', 'Baru'],
  ['DIJADWALKAN', 'Dijadwalkan'],
  ['DIKEMAS', 'Dikemas'],
  ['SIAP_DIAMBIL', 'Siap diambil'],
  ['DIANTAR', 'Diantar'],
  ['SELESAI', 'Selesai'],
  ['DIBATALKAN', 'Dibatalkan'],
  ['KEDALUWARSA', 'Kedaluwarsa'],
].map(([value, label]) => ({ value: value!, label: label! }))

function infoWaktu(b: Baris) {
  const awal = jam(b.createdAt)
  if (b.status === 'DIBATALKAN' || b.status === 'KEDALUWARSA') return `${awal} · ${(b.alasanBatal ?? 'dibatalkan').toLowerCase()}`
  if (b.status === 'MENUNGGU_PEMBAYARAN') return `${awal} · menunggu bayar`
  if (b.status === 'SELESAI' && b.selesaiAt) return `${awal} · tiba ${jam(b.selesaiAt)}`
  if (b.mode === 'JADWAL' && b.slot) return `${formatDate(b.slot.tanggal)}, ${b.slot.jamMulai}–${b.slot.jamSelesai}`
  if (b.terlambat && b.lunasAt) return null // dirender merah di kolom
  if (b.mode === 'SAMEDAY' && b.eta) return `${awal} · tiba sebelum ${jam(b.eta)}`
  return b.eta ? `${awal} · ETA ${jam(b.eta)}` : awal
}

export function OrderList() {
  const { hubId, admin, hubs } = useSesi()
  const nav = useNavigate()
  const [f, setF] = useUrlState({ mode: '', status: '', hub: admin?.hubId ? '' : String(hubId ?? ''), q: '', tanggal: hariIniIso(), page: '1' })
  const page = Number(f.page)
  const query = qs({ mode: f.mode, status: f.status, hub: admin?.hubId ? undefined : f.hub, q: f.q, dari: f.tanggal, sampai: f.tanggal, page, pageSize: 12 })
  const { data, loading, error, reload } = useApi<DaftarOrder>(`/admin/order${query}`)
  useLive(['papan', 'order'], () => reload({ silent: true }))
  const [batal, setBatal] = useState<Baris | null>(null)
  const now = useNow(30_000)

  const kolom: DataTableColumn<Baris>[] = [
    { key: 'id', label: 'No. order', render: (b) => <strong>#{b.id}</strong> },
    { key: 'pelanggan', label: 'Pelanggan' },
    { key: 'mode', label: 'Mode', render: (b) => <ModeBadge mode={b.mode} /> },
    { key: 'hub', label: 'Hub', render: (b) => b.hub.nama.replace('Hub ', '') },
    { key: 'jumlahItem', label: 'Item', align: 'right' },
    { key: 'totalBayar', label: 'Total', align: 'right', render: (b) => <Money value={b.totalBayar} /> },
    { key: 'status', label: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    {
      key: 'waktu',
      label: 'Waktu',
      render: (b) => {
        const lain = b.modeLain.length ? ` · +${b.modeLain.length} ${b.modeLain.map((m) => LABEL_MODE[m]).join(', ')}` : ''
        const info = infoWaktu(b)
        if (info === null)
          return (
            <span>
              {jam(b.createdAt)} · <strong className="ca-text--danger">terlambat {Math.floor((now - new Date(b.lunasAt!).getTime()) / 60000 - 30)} mnt</strong>
              {lain}
            </span>
          )
        return (
          <span>
            {info}
            {lain}
          </span>
        )
      },
    },
  ]

  return (
    <Halaman eyebrow={`${f.hub && !admin?.hubId ? (hubs.find((h) => String(h.id) === f.hub)?.nama ?? 'Hub') : admin?.hubId ? (hubs[0]?.nama ?? '') : 'Semua hub'} · ${f.tanggal === hariIniIso() ? 'Hari ini' : formatDate(f.tanggal)}`} title="Order">
      <Card flush>
        <div className="g-filterbar">
          <SegmentedControl
            label="Filter mode"
            value={f.mode}
            onChange={(v) => setF({ mode: v })}
            options={[
              { value: '', label: 'Semua', count: data?.hitungMode.SEMUA },
              { value: 'INSTAN', label: 'Instan', count: data?.hitungMode.INSTAN },
              { value: 'SAMEDAY', label: 'Same-day', count: data?.hitungMode.SAMEDAY },
              { value: 'JADWAL', label: 'Jadwal', count: data?.hitungMode.JADWAL },
            ]}
          />
          <Select pill label="Status" value={f.status} onChange={(v) => setF({ status: v })} options={STATUS_OPSI} />
          {admin?.hubId ? null : (
            <Select pill label="Hub" value={f.hub} onChange={(v) => setF({ hub: v })} options={[{ value: '', label: 'Hub: Semua' }, ...hubs.map((h) => ({ value: String(h.id), label: `Hub: ${h.nama.replace('Hub ', '')}` }))]} />
          )}
          <span className="g-toolbar__spacer" />
          <Button icon={<Download size={16} strokeWidth={1.8} />} onClick={() => unduh(`/admin/order.csv${query}`, `order-${f.tanggal}.csv`).catch((e) => toast({ tone: 'danger', title: e.message }))}>
            Ekspor
          </Button>
        </div>
        <div className="g-filterbar g-filterbar--sub">
          <SearchInput label="Cari order" placeholder="No. order, nama, atau no. HP pelanggan" defaultValue={f.q} onSearch={(q) => setF({ q })} />
          <DatePicker label="Tanggal" value={f.tanggal} max={hariIniIso()} onChange={(v) => setF({ tanggal: v ?? hariIniIso() })} />
        </div>
        {error ? <EmptyState tone="danger" title="Daftar order gagal dimuat" description={error} action={<Button onClick={() => reload()}>Coba lagi</Button>} /> : null}
        <DataTable
          caption="Daftar order"
          columns={kolom}
          rows={data?.data ?? []}
          loading={loading && !data}
          onRowClick={(b) => nav(`/order/${b.id}`)}
          rowClassName={(b) => (b.terlambat ? 'ca-table__row--danger' : undefined)}
          rowActions={(b) => (
            <Menu
              label={`Aksi untuk ${b.id}`}
              items={[
                { label: 'Lihat detail', icon: 'eye', onClick: () => nav(`/order/${b.id}`) },
                '-',
                { label: 'Batalkan order', icon: 'x', danger: true, disabled: ['SELESAI', 'DIBATALKAN', 'KEDALUWARSA'].includes(b.status), onClick: () => setBatal(b) },
              ]}
            />
          )}
          empty={<EmptyState title={f.q || f.status || f.mode ? 'Tidak ada order yang cocok' : 'Belum ada order di tanggal ini'} description="Ubah filter atau pilih tanggal lain." />}
        />
        <Pagination page={page} pageSize={12} total={data?.total ?? 0} onPageChange={(p) => setF({ page: String(p) })} />
      </Card>
      <ModalBatal orderId={batal?.id ?? null} alasan={data?.alasanBatal ?? []} onClose={() => setBatal(null)} onDone={() => reload({ silent: true })} />
    </Halaman>
  )
}

/** BR-26: alasan wajib dipilih; "Lainnya" wajib teks. */
function ModalBatal({ orderId, alasan, onClose, onDone }: { orderId: string | null; alasan: string[]; onClose: () => void; onDone: () => void }) {
  const [pilih, setPilih] = useState('')
  const [catatan, setCatatan] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const tutup = () => {
    setPilih('')
    setCatatan('')
    setErr(null)
    onClose()
  }
  return (
    <Modal
      open={!!orderId}
      onClose={tutup}
      busy={busy}
      title={`Batalkan order #${orderId}?`}
      description="Seluruh pengiriman dibatalkan. Stok dan kuota voucher dikembalikan; pembayaran yang sudah lunas ditandai Dikembalikan."
      onSubmit={async (e) => {
        e.preventDefault()
        if (!pilih) return setErr('Pilih alasan pembatalan')
        setBusy(true)
        try {
          await api(`/admin/order/${orderId}/batal`, { body: { alasan: pilih, catatan: catatan || undefined } })
          toast({ title: `Order #${orderId} dibatalkan` })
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
            Kembali
          </Button>
          <Button type="submit" variant="danger" disabled={busy}>
            Batalkan order
          </Button>
        </>
      }
    >
      <div className="g-form">
        {err ? <Alert tone="danger">{err}</Alert> : null}
        <Select label="Alasan" required placeholder="Pilih alasan" value={pilih} onChange={setPilih} options={alasan} />
        {pilih === 'Lainnya' ? <TextField label="Tulis alasan" required value={catatan} onChange={(e) => setCatatan(e.target.value)} maxLength={200} /> : null}
      </div>
    </Modal>
  )
}

// ---------- Detail ----------

type DetailOrder = {
  id: string
  status: string
  createdAt: string
  lunasAt: string | null
  subtotal: number
  totalDiskon: number
  potonganVoucher: number
  totalOngkir: number
  ongkirDigratiskan: number
  totalBayar: number
  catatanKurir: string
  alasanBatal: string | null
  dibatalkanOleh: string | null
  pelanggan: { nama: string; noHp: string; email: string | null }
  alamat: { label: string; alamatLengkap: string; namaPenerima: string; noHp: string; patokan: string | null; kecamatan: { nama: string } }
  hub: { nama: string }
  pembayaran: { metode: string; status: string; refSimulasi: string; jumlah: number; batasBayar: string; dibayarAt: string | null } | null
  voucher: { kode: string; nama: string } | null
  ulasan: { ratingPesanan: number; komentar: string | null; ratingKurir: { pengirimanId: number; rating: number }[] } | null
  pengiriman: {
    id: number
    noUrut: number
    mode: Mode
    status: string
    eta: string | null
    batch: string | null
    ongkir: number
    slot: { tanggal: string; jamMulai: string; jamSelesai: string } | null
    kurir: { nama: string; noHp: string; kendaraan: string; plat: string } | null
    item: { id: number; jumlah: number; hargaNormal: number; hargaJual: number; produk: { nama: string; sku: string } }[]
    riwayat: { id: number; status: string; waktu: string; admin: { nama: string } | null }[]
  }[]
  bisaBatal: boolean
  alasanBatalPilihan: string[]
}

export function OrderDetail() {
  const { id } = useParams()
  const { data, error, loading, reload } = useApi<DetailOrder>(`/admin/order/${id}`)
  useLive(['papan', 'order'], () => reload({ silent: true }))
  const [batal, setBatal] = useState(false)

  if (error) return <EmptyState tone="danger" title="Order tidak bisa dibuka" description={error} action={<Link to="/order">Kembali ke daftar order</Link>} />
  if (loading || !data) return <Skeleton height={400} />
  const d = data
  return (
    <Halaman eyebrow={`${d.hub.nama} · dibuat ${formatDate(d.createdAt)} ${formatTime(d.createdAt)}`} title={`Order #${d.id}`}>
      <div className="g-toolbar">
        <Breadcrumb items={[{ label: 'Order', href: '/order' }, { label: `#${d.id}` }]} />
        <span className="g-toolbar__spacer" />
        <Link to="/order" className="g-link">
          <ArrowLeft size={14} aria-hidden="true" /> Kembali
        </Link>
        {d.bisaBatal ? (
          <Button variant="danger" onClick={() => setBatal(true)}>
            Batalkan order
          </Button>
        ) : null}
      </div>
      {d.status === 'DIBATALKAN' || d.status === 'KEDALUWARSA' ? (
        <Alert tone="danger" title={d.status === 'KEDALUWARSA' ? 'Order kedaluwarsa' : `Dibatalkan oleh ${d.dibatalkanOleh?.toLowerCase()}`}>
          {d.alasanBatal}
        </Alert>
      ) : null}

      <div className="g-grid-2">
        <div className="g-stack">
          {d.pengiriman.map((p) => {
            const rating = d.ulasan?.ratingKurir.find((r) => r.pengirimanId === p.id)
            return (
              <Card key={p.id} title={`Pengiriman ${p.noUrut}`} icon={<Truck size={18} strokeWidth={1.8} />} actions={<StatusBadge status={p.status} />}>
                <div className="g-pengiriman__meta">
                  <ModeBadge mode={p.mode} />
                  <span>
                    {p.slot ? `Slot ${formatDate(p.slot.tanggal)}, ${p.slot.jamMulai}–${p.slot.jamSelesai}` : p.batch ? `Batch ${p.batch}` : null}
                    {p.eta ? ` · ETA ${formatTime(p.eta)}` : ''}
                  </span>
                  <span>Ongkir {p.ongkir ? <Money value={p.ongkir} /> : 'Gratis'}</span>
                </div>
                <table className="ca-table ca-table--dense g-items">
                  <caption className="ca-sr">Item pengiriman {p.noUrut}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Produk</th>
                      <th scope="col" className="ca-num">
                        Jumlah
                      </th>
                      <th scope="col" className="ca-num">
                        Harga
                      </th>
                      <th scope="col" className="ca-num">
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.item.map((i) => (
                      <tr key={i.id}>
                        <td>
                          <CellMain title={i.produk.nama} sub={i.produk.sku} />
                        </td>
                        <td className="ca-num">{i.jumlah}</td>
                        <td className="ca-num">
                          <Money value={i.hargaJual} />
                          {i.hargaNormal > i.hargaJual ? (
                            <s className="g-coret">
                              <Money value={i.hargaNormal} />
                            </s>
                          ) : null}
                        </td>
                        <td className="ca-num">
                          <Money value={i.hargaJual * i.jumlah} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="g-grid-2 g-grid-2--even">
                  <div>
                    <p className="g-label">Kurir</p>
                    {p.kurir ? (
                      <p>
                        <strong>{p.kurir.nama}</strong> · {p.kurir.kendaraan} · {p.kurir.plat}
                        <br />
                        <span className="g-muted">{p.kurir.noHp}</span>
                        {rating ? (
                          <span className="g-rating">
                            <Star size={12} aria-hidden="true" /> {rating.rating}
                          </span>
                        ) : null}
                      </p>
                    ) : (
                      <p className="g-muted">Belum ditugaskan</p>
                    )}
                  </div>
                  <div>
                    <p className="g-label">Riwayat status</p>
                    <ol className="g-timeline">
                      {p.riwayat.map((r) => (
                        <li key={r.id}>
                          <StatusBadge status={r.status} /> {formatTime(r.waktu)}
                          {r.admin ? <span className="g-muted"> · {r.admin.nama}</span> : null}
                        </li>
                      ))}
                      {!p.riwayat.length ? <li className="g-muted">Belum dibayar</li> : null}
                    </ol>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>

        <div className="g-stack">
          <Card title="Pelanggan & alamat" icon={<MapPin size={18} strokeWidth={1.8} />}>
            <DetailList
              items={[
                ['Pelanggan', `${d.pelanggan.nama} · ${d.pelanggan.noHp}`],
                ['Penerima', `${d.alamat.namaPenerima} · ${d.alamat.noHp}`],
                ['Alamat', `${d.alamat.label}: ${d.alamat.alamatLengkap}, ${d.alamat.kecamatan.nama}`],
                ['Patokan', d.alamat.patokan || '—'],
                ['Catatan kurir', d.catatanKurir || '—'],
              ]}
            />
          </Card>
          <Card title="Rincian harga" icon={<Receipt size={18} strokeWidth={1.8} />}>
            <DetailList
              items={[
                ['Subtotal', <Money key="s" value={d.subtotal} />],
                ['Ongkir', d.totalOngkir ? <Money key="o" value={d.totalOngkir} /> : `Gratis (hemat Rp ${d.ongkirDigratiskan.toLocaleString('id-ID')})`],
                ['Voucher', d.voucher ? `${d.voucher.kode} · −Rp ${d.potonganVoucher.toLocaleString('id-ID')}` : '—'],
                ['Total bayar', <strong key="t">{<Money value={d.totalBayar} />}</strong>],
              ]}
            />
          </Card>
          <Card title="Pembayaran">
            {d.pembayaran ? (
              <DetailList
                items={[
                  ['Metode', LABEL_METODE[d.pembayaran.metode] ?? d.pembayaran.metode],
                  ['Status', <StatusBadge key="st" status={d.pembayaran.status} />],
                  ['Ref. simulasi', <span key="r" className="ca-mono">{d.pembayaran.refSimulasi}</span>],
                  ['Dibayar', d.pembayaran.dibayarAt ? `${formatDate(d.pembayaran.dibayarAt)} ${formatTime(d.pembayaran.dibayarAt)}` : `Batas ${formatTime(d.pembayaran.batasBayar)}`],
                ]}
              />
            ) : null}
          </Card>
          <Card title="Ulasan" icon={<Star size={18} strokeWidth={1.8} />}>
            {d.ulasan ? (
              <p>
                <strong>{'★'.repeat(d.ulasan.ratingPesanan)}</strong>
                <span className="g-muted">{'★'.repeat(5 - d.ulasan.ratingPesanan)}</span> {d.ulasan.komentar ?? <span className="g-muted">Tanpa komentar</span>}
              </p>
            ) : (
              <p className="g-muted">Belum ada ulasan</p>
            )}
          </Card>
        </div>
      </div>
      <ModalBatal orderId={batal ? d.id : null} alasan={d.alasanBatalPilihan} onClose={() => setBatal(false)} onDone={() => reload({ silent: true })} />
    </Halaman>
  )
}
