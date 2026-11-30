# Design system — Admin Panel Collection App

Implementasi React dari paket desain di `docs/design-system/`. Aturan visual, bahasa, format angka, dan pola halaman ada di:

- [`docs/design-system/README.md`](design-system/README.md): aturan kapan dan bagaimana komponen dipakai (sumber kebenaran).
- [`docs/design-system/COMPONENTS.md`](design-system/COMPONENTS.md) dan `docs/design-system/components/<Nama>.md`: spesifikasi per komponen.
- `docs/design-system/screenshots/`: acuan visual terang dan gelap.

Dokumen ini hanya mencatat cara pakai, komponen tambahan, dan bagian yang **sengaja berbeda** dari paket asli.

## Cara pakai

```tsx
import { Button, Card, DataTable, Money, StatusBadge, toast } from '../../design-system'
```

- Satu titik import: `src/design-system/index.ts`. `tokens.css` dan `global.css` diimport sekali di `src/main.tsx`.
- Pasang `<Toaster />` sekali per layout. Panggil `toast({...})` atau `useToast()` dari mana saja.
- Tema: `data-theme="light|dark"` di `<html>`, tanpa atribut = ikut OS. Diatur lewat `useTheme()` / `<ThemeToggle />`, tersimpan di localStorage.
- Galeri hidup: `pnpm dev` lalu buka `/design-system`. Contoh layar: `/design-system/overview` dan `/design-system/list`.

## Daftar komponen

**30 komponen paket asli** (API kompatibel dengan `docs/design-system/reference/index.d.ts`):
Greeting, Card, Button, TextField, TextArea, Select, Checkbox, Switch, SearchInput, FilterChip, DateRange, SegmentedControl, Menu, Pagination, BulkActionBar, EmptyState, Skeleton, Modal, Toast, StatusBadge, KolBadge, Money, MaskedValue, DataFreshness, KpiTile, CashPosition, ProgressBar, AvatarStack, DataTable, Alert. Ditambah `Icon` dan helper `formatRupiah`, `maskValue`.

**Tambahan:**

| Komponen | Fungsi |
|---|---|
| `AppShell` + `ThemeToggle` | Sidebar 272px (kartu lembaga, menu, pil hitungan, kartu highlight, user + tema). Di bawah 768px menjadi topbar + menu drawer. Tautan dirender lewat `renderLink` supaya tidak terikat router. |
| `PageHeader` | Header halaman non-Overview: breadcrumb, `page-title`, deskripsi, aksi kanan. |
| `Breadcrumb`, `Tabs` | Navigasi halaman detail. Tabs bergaris bawah (Radix Tabs). |
| `Drawer` + `DetailList` | Panel kanan 480px untuk detail debitur/pinjaman/setoran (Radix Dialog). |
| `Tooltip` | Latar `ink`, teks `surface`, 12px; muncul saat hover dan fokus (Radix Tooltip). |
| `PasswordField` | TextField kata sandi dengan tombol tampilkan/sembunyikan dan peringatan Caps Lock. TextField kini punya slot `suffix`. |
| `Combobox` | Pilihan tunggal yang bisa dicari untuk daftar panjang (Radix Popover + cmdk). |
| `FilterPopover` | FilterChip yang membuka panel 280px: pencarian kecil, daftar checkbox atau pilih satu, tombol Terapkan/Hapus. Ringkasan chip "3, 4, 5" atau "4 petugas". |
| `DatePicker`, `Calendar` | Kalender bergaya DS (react-day-picker, locale `id`, minggu mulai Senin). Native `<input type="date">` di bawah 768px. |
| `BarTrendChart` | Kolom tren Rupiah per periode (Recharts), seri bertumpuk, legenda + total, tooltip berformat Rupiah. |
| `KpiRow`, `CellMain`, `IconButton`, `Avatar`, `Popover*` | Utilitas tata letak dan primitif yang dipakai ulang. |
| `lib/table.ts` | `nextSort`, `pageList`, `selectionState`, `toggleAll`, `toggleOne` (logika murni, teruji). |
| `lib/format.ts` | `formatRupiah` (presisi untuk string desimal), `formatRupiahShort` ("Rp 11,6 juta"), `formatPercent` (`N/A` bila penyebut 0), `formatDate`, `formatDateLong`, `formatTime` ("14.05 WIB"), `maskValue`, `initials`. |

## Berbeda dari paket asli (disengaja)

| Bagian | Paket asli | Implementasi | Alasan |
|---|---|---|---|
| Select | `<select>` native distilkan | Radix Select (trigger identik), + Combobox untuk daftar panjang | Daftar opsi native tidak bisa di-style (popup OS, beda di dark mode). Keputusan user 2026-10-07. |
| DateRange | Dua input tanggal native | Pill → popover kalender dua bulan + preset (Hari ini, 7 hari terakhir, Bulan ini, Bulan lalu) + tombol Terapkan. Native di mobile. | Input native menampilkan format OS (`10/01/2026`), bukan `01 Okt 2026`. Sesuai brief "komponen pelengkap". |
| Menu, Modal | Implementasi manual | Radix DropdownMenu / Dialog | Fokus terkunci, navigasi panah, Esc, kembali fokus — sesuai syarat aksesibilitas brief. |
| Modal | — | Prop `busy` (Esc/klik latar/tutup nonaktif saat menyimpan) dan `onSubmit` (bungkus `<form>`) | Aturan Modal.md "kecuali saat sedang menyimpan"; dipakai react-hook-form. |
| CashPosition | Selisih hanya badge; "masih dibawa" = diterima − terverifikasi − diajukan | Selisih jadi segmen merah sendiri; masih dibawa = diterima − terverifikasi − diajukan − selisih | Di sampel lama uang Rp 250.000 yang sama tampil dua kali (selisih dan masih dibawa). |
| KpiTile | Nilai 26px/800 | 24px/800 | README menetapkan `kpi` 24/32; 26px terpotong pada 4 kolom + sidebar di 1280px. Ditambah prop `loading`. |
| DataTable | — | `rowLabel` (label checkbox per baris), `onRowClick` (klik/Enter buka detail), teks sel tidak membungkus (tabel scroll di dalam kartu) | Pola README "aksi utama baris lewat klik baris". |
| SearchInput | `onChange` saja | Tambah `onSearch` dengan debounce 300 ms, Enter langsung | README: pencarian server 300 ms setelah berhenti mengetik. |
| SegmentedControl | Klik saja | Panah kiri/kanan berpindah opsi (roving tabindex), ukuran `sm` | Pola radiogroup yang benar. |
| EmptyState | — | `tone="danger"` untuk state gagal memuat + "Coba lagi" | README: setiap layar punya state error. |
| Lebar sidebar | 240px | 272px (`--sidebar-width`) | Keputusan user 2026-10-07: sidebar diperbesar. |
| Menu sidebar | Overview, Assignments, Payments, Audit Log | Ringkasan, Penugasan, Pembayaran, Log Audit; urutan tetap PRD bagian 9 | README: UI sepenuhnya Bahasa Indonesia. |

## Token tambahan

Semua tercatat di `docs/design-system/tokens.json` (versi 4) dengan `usage` diawali "Added":

- `--chart-cash`, `--chart-transfer`: seri chart. Divalidasi dengan validator palet dataviz (lightness band, chroma, separasi CVD, kontras ≥ 3:1) di surface terang `#FFFFFF` dan gelap `#181826`. `--accent` tidak dipakai untuk chart karena kontrasnya 2,1:1 di tema terang.
- `--scrim`, `--shadow-thumb`: sebelumnya nilai mentah di `bundle.css`.
- `--drawer-width`, `--z-overlay`, `--z-popover`, `--z-toast`.

## Aturan yang dijaga otomatis

- `src/design-system/no-hex.test.ts`: tidak boleh ada hex atau `rgb()/rgba()` di file `.ts/.tsx/.css` mana pun di `src/` selain `tokens.css`.
- Test unit: `formatRupiah`, `maskValue`, pemetaan StatusBadge, elipsis Pagination, seleksi DataTable (semua/sebagian), siklus sort, pembagian CashPosition.

## Halaman

Semua 12 halaman admin di `docs/fsd/web/` (root project) sudah dibangun memakai komponen ini; daftar rute ada di `README.md`. Halaman acuan pola:

- **Halaman daftar**: `/setoran` (tab status + hitungan, search 300 ms, FilterPopover, Select cabang, DataTable sortable + seleksi + BulkActionBar + Menu baris, Pagination, Drawer detail, state di URL, `?simulasi=kosong|gagal`).
- **Dashboard**: `/ringkasan` (filter global, KPI, BarTrendChart grafik/tabel, CashPosition, ProgressBar).
- **Detail**: `/pinjaman/:id`, `/petugas/:id`, `/setoran/batch/:id` (PageHeader + Breadcrumb, KPI, Card, Tabs, DetailList).
- **Form**: OfficerForm, TargetModal, CreateBatchModal (react-hook-form + zod, Combobox, DatePicker, DateRange); konfirmasi beralasan lewat `ReasonModal`.
- **Auth**: `/login`, `/lupa-sandi`, `/atur-sandi?token=`, `/aktivasi?token=`. Tanpa registrasi publik. Layout dua kolom ≥ 1024px: kiri gambar `public/auth-hero.jpg` (polos bila belum ada), kanan form. Token contoh: `undangan-demo`, `reset-demo`, `kedaluwarsa`.

Catatan data: semua angka di halaman contoh sintetis dan diagregasi di frontend hanya untuk simulasi. Di produksi metrik dihitung backend metric service (PRD bagian 6).
