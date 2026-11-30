// FA-03 papan pemenuhan: kanban Baru → Dikemas → Siap diambil → Diantar, timer 30 menit (BR-28),
// maju satu kolom / mundur dengan konfirmasi (BR-29), pilih kurir saat ke Diantar, tombol Selesai.
import { CheckCircle2, ChevronRight, Timer, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, Button, EmptyState, Menu, Modal, SegmentedControl, Skeleton, toast } from '../design-system'
import { Halaman } from '../components/Layout'
import { ModeBadge } from '../components/ModeBadge'
import { api, ApiError, qs, useApi, useLive, useSesi } from '../lib/api'
import { KOLOM_PAPAN, durasi, nadaTimer, type Mode } from '../lib/domain'
import { useNow } from '../lib/hooks'

type Kartu = {
  id: number
  orderId: string
  mode: Mode
  status: 'BARU' | 'DIKEMAS' | 'SIAP_DIAMBIL' | 'DIANTAR'
  statusAsli: string
  jumlahProduk: number
  pelanggan: string
  kurir: { id: number; nama: string } | null
  lunasAt: string
  batch: string | null
  slot: string | null
  eta: string | null
}
type Papan = { kolom: { status: Kartu['status']; kartu: Kartu[] }[]; jumlah: Record<string, number> }
type KurirOpsi = { id: number; nama: string; kendaraan: string; plat: string; status: string; membawa: number }

const URUT = ['BARU', 'DIKEMAS', 'SIAP_DIAMBIL', 'DIANTAR', 'SELESAI'] as const
const LABEL: Record<string, string> = { BARU: 'Baru', DIKEMAS: 'Dikemas', SIAP_DIAMBIL: 'Siap diambil', DIANTAR: 'Diantar', SELESAI: 'Selesai' }

function KartuPapan({ k, now, onPindah }: { k: Kartu; now: number; onPindah: (k: Kartu, ke: string, mundur?: boolean) => void }) {
  const i = URUT.indexOf(k.status)
  const maju = URUT[i + 1]!
  const mundur = i > 0 ? URUT[i - 1] : null
  const nada = k.mode === 'INSTAN' ? nadaTimer(k.lunasAt, now) : 'aman'
  const menit = (now - new Date(k.lunasAt).getTime()) / 60000
  const sub = k.status === 'DIANTAR' && k.kurir ? k.kurir.nama : k.mode === 'SAMEDAY' && k.batch ? `batch ${k.batch}` : k.mode === 'JADWAL' && k.slot ? `slot ${k.slot}` : k.pelanggan
  return (
    <article className={`g-kartu g-kartu--${nada}`} aria-label={`Order ${k.orderId}`}>
      <header className="g-kartu__head">
        <Link to={`/order/${k.orderId}`} className="g-kartu__no">
          #{k.orderId}
        </Link>
        <ModeBadge mode={k.mode} />
      </header>
      <p className="g-kartu__sub">
        {k.jumlahProduk} produk · {sub}
      </p>
      {k.mode === 'INSTAN' ? (
        <div className="g-kartu__timer">
          <span className="g-kartu__bar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, (menit / 30) * 100)}%` }} />
          </span>
          <span className="g-kartu__time" aria-label={`Berjalan ${durasi(k.lunasAt, now)} sejak lunas`}>
            <Timer size={14} strokeWidth={2} aria-hidden="true" />
            {durasi(k.lunasAt, now)}
          </span>
        </div>
      ) : null}
      <footer className="g-kartu__foot">
        <Button size="sm" variant={maju === 'SELESAI' ? 'primary' : 'secondary'} icon={maju === 'SELESAI' ? <CheckCircle2 size={14} /> : <ChevronRight size={14} />} onClick={() => onPindah(k, maju)}>
          {maju === 'SELESAI' ? 'Selesai' : LABEL[maju]}
        </Button>
        {mundur ? (
          <Menu
            label={`Aksi lain untuk ${k.orderId}`}
            items={[{ label: `Kembalikan ke ${LABEL[mundur]}`, icon: 'undo', onClick: () => onPindah(k, mundur, true) }]}
          />
        ) : null}
      </footer>
    </article>
  )
}

export function Pemenuhan() {
  const hubId = useSesi((s) => s.hubId)
  const hub = useSesi((s) => s.hubs.find((h) => h.id === s.hubId))
  const [mode, setMode] = useState('')
  const { data, loading, error, reload } = useApi<Papan>(`/admin/papan${qs({ hub: hubId, mode })}`)
  useLive(['papan'], () => reload({ silent: true })) // papan ter-update otomatis saat ada order baru
  const now = useNow()

  const [mundur, setMundur] = useState<{ k: Kartu; ke: string } | null>(null)
  const [pilihKurir, setPilihKurir] = useState<{ k: Kartu; opsi: KurirOpsi[] | null } | null>(null)
  const [busy, setBusy] = useState(false)

  async function pindah(k: Kartu, ke: string, opts: { kurirId?: number; konfirmasiMundur?: boolean } = {}) {
    setBusy(true)
    try {
      await api(`/admin/pengiriman/${k.id}/status`, { method: 'PATCH', body: { status: ke, ...opts } })
      toast({ title: ke === 'SELESAI' ? `#${k.orderId} selesai diantar` : `#${k.orderId} dipindah ke ${LABEL[ke]}` })
      setMundur(null)
      setPilihKurir(null)
      await reload({ silent: true })
    } catch (e) {
      toast({ tone: 'danger', title: 'Gagal memindahkan kartu', message: (e as ApiError).message })
    } finally {
      setBusy(false)
    }
  }

  function onPindah(k: Kartu, ke: string, isMundur?: boolean) {
    if (isMundur) return setMundur({ k, ke })
    if (ke === 'DIANTAR') {
      setPilihKurir({ k, opsi: null })
      api<KurirOpsi[]>(`/admin/pengiriman/${k.id}/kurir`).then((opsi) => setPilihKurir({ k, opsi }))
      return
    }
    void pindah(k, ke)
  }

  return (
    <Halaman eyebrow={`${hub?.nama ?? ''} · Live`} title="Papan pemenuhan">
      <div className="g-toolbar">
        <SegmentedControl
          label="Filter mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: '', label: 'Semua mode', count: data?.jumlah.SEMUA },
            { value: 'INSTAN', label: 'Instan' },
            { value: 'SAMEDAY', label: 'Same-day' },
            { value: 'JADWAL', label: 'Jadwal hari ini' },
          ]}
        />
        <span className="g-toolbar__spacer" />
        <ul className="g-legend" aria-label="Arti warna timer Instan">
          <li>
            <i className="g-legend__swatch g-legend__swatch--aman" aria-hidden="true" />
            Aman
          </li>
          <li>
            <i className="g-legend__swatch g-legend__swatch--mepet" aria-hidden="true" />
            &lt; 10 mnt tersisa
          </li>
          <li>
            <i className="g-legend__swatch g-legend__swatch--lewat" aria-hidden="true" />
            Lewat 30 mnt
          </li>
        </ul>
      </div>
      {error ? <EmptyState tone="danger" title="Papan gagal dimuat" description={error} action={<Button onClick={() => reload()}>Coba lagi</Button>} /> : null}
      <div className="g-papan">
        {(data?.kolom ?? KOLOM_PAPAN.map((c) => ({ status: c.status, kartu: [] }))).map((kol) => (
          <section key={kol.status} className="g-papan__kol" aria-label={`Kolom ${LABEL[kol.status]}`}>
            <h2 className="g-papan__judul">
              <i className={`g-papan__dot g-papan__dot--${kol.status.toLowerCase()}`} aria-hidden="true" />
              {LABEL[kol.status]}
              <span className="g-papan__count">{kol.kartu.length}</span>
            </h2>
            {loading && !data ? <Skeleton height={96} /> : null}
            {kol.kartu.map((k) => (
              <KartuPapan key={k.id} k={k} now={now} onPindah={onPindah} />
            ))}
            {data && !kol.kartu.length ? <p className="g-papan__kosong">Kosong</p> : null}
          </section>
        ))}
      </div>

      <Modal
        open={!!mundur}
        onClose={() => setMundur(null)}
        busy={busy}
        title={`Kembalikan #${mundur?.k.orderId} ke ${mundur ? LABEL[mundur.ke] : ''}?`}
        description={mundur?.k.status === 'DIANTAR' ? 'Kurir dilepas dan kembali Tersedia bila tidak membawa pengiriman lain.' : 'Kartu dipindah mundur satu kolom.'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setMundur(null)} disabled={busy}>
              Batal
            </Button>
            <Button variant="primary" icon={<Undo2 size={14} />} disabled={busy} onClick={() => mundur && pindah(mundur.k, mundur.ke, { konfirmasiMundur: true })}>
              Kembalikan ke {mundur ? LABEL[mundur.ke] : ''}
            </Button>
          </>
        }
      />

      <ModalKurir data={pilihKurir} busy={busy} onClose={() => setPilihKurir(null)} onPilih={(kurirId) => pilihKurir && pindah(pilihKurir.k, 'DIANTAR', { kurirId })} />
    </Halaman>
  )
}

function ModalKurir({ data, busy, onClose, onPilih }: { data: { k: Kartu; opsi: KurirOpsi[] | null } | null; busy: boolean; onClose: () => void; onPilih: (id: number) => void }) {
  const [pilih, setPilih] = useState<number | null>(null)
  const tutup = () => {
    setPilih(null)
    onClose()
  }
  return (
    <Modal
      open={!!data}
      onClose={tutup}
      busy={busy}
      title={`Tugaskan kurir untuk #${data?.k.orderId}`}
      description={data?.k.mode === 'SAMEDAY' ? `Same-day batch ${data.k.batch}: kurir yang sedang membawa batch yang sama boleh dipilih.` : 'Hanya kurir Tersedia di hub ini. Satu kurir membawa satu pengiriman Instan.'}
      footer={
        <>
          <Button variant="ghost" onClick={tutup} disabled={busy}>
            Batal
          </Button>
          <Button variant="primary" disabled={busy || !pilih} onClick={() => pilih && onPilih(pilih)}>
            Pindah ke Diantar
          </Button>
        </>
      }
    >
      {!data?.opsi ? <Skeleton height={120} /> : null}
      {data?.opsi && !data.opsi.length ? <Alert tone="warning" title="Tidak ada kurir tersedia">Tunggu kurir kembali atau aktifkan kurir lain di menu Kurir.</Alert> : null}
      <div className="g-pilihan" role="radiogroup" aria-label="Pilih kurir">
        {data?.opsi?.map((k) => (
          <label key={k.id} className={`g-pilihan__item${pilih === k.id ? ' g-pilihan__item--on' : ''}`}>
            <input type="radio" name="kurir" checked={pilih === k.id} onChange={() => setPilih(k.id)} />
            <span>
              <strong>{k.nama}</strong>
              <small>
                {k.kendaraan} · {k.plat}
                {k.membawa ? ` · membawa ${k.membawa} pengiriman batch ini` : ''}
              </small>
            </span>
          </label>
        ))}
      </div>
    </Modal>
  )
}
