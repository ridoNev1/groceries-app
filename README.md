# Toko Online Grocery

Tugas PPL: aplikasi grocery dengan tiga mode pengiriman (Instan 30 menit, Same-day, Jadwal).
Sumber kebenaran: PRD, SRS, dan UML di `Paket-Final-Toko-Online-Grocery.zip`.

| Folder | Isi |
|---|---|
| `groceries-be` | Backend REST + WebSocket (Fastify, Prisma 7, MariaDB, MinIO). Test Jest. Juga `deploy/`, `infra/` (MariaDB + MinIO di `finna-vps`), dan `docs/KEPUTUSAN.md`. |
| `groceries-web` | Dashboard admin web (React 19 + Vite), design system dari `template-ui` diwarnai hijau. |
| `groceries-mobile` | Aplikasi pelanggan Flutter (Android), memakai API yang sama. |

Setiap folder berdiri sendiri: `pnpm install` / `flutter pub get` dijalankan di masing-masing folder.

## Produksi

https://grocery.finna-hub.com (finna-vps, HTTPS Let's Encrypt, perpanjang otomatis).
nginx host melayani dashboard statis dari `/opt/grocery/admin`, meneruskan `/api` (termasuk WebSocket) ke container API `127.0.0.1:4000`, dan `/media/produk/` ke MinIO (baca saja).
Deploy ulang dari Git Bash (memakai commit HEAD): `bash groceries-be/deploy/deploy.sh`. Env produksi di `/opt/grocery/app/.env` (contoh: `groceries-be/deploy/.env.example`).

Laptop dan produksi memakai database yang sama: seed dari laptop ikut mengganti data produksi.

## Menjalankan di laptop

Database dan MinIO ada di VPS dan hanya mendengarkan `127.0.0.1`, jadi buka SSH tunnel dulu (biarkan terbuka):

```powershell
ssh -N -L 3307:127.0.0.1:3306 -L 9000:127.0.0.1:9000 -L 9001:127.0.0.1:9001 finna-vps
```

Lalu:

```powershell
cd groceries-be
pnpm install
pnpm generate        # Prisma client
pnpm db:deploy       # migrasi (sekali / bila ada migrasi baru)
pnpm db:seed         # data demo (mengosongkan DB grocery!)
pnpm dev             # http://localhost:4000

cd ../groceries-web
pnpm install
pnpm dev             # http://localhost:5173
```

`groceries-be/.env` berisi kredensial (tidak di-commit); contoh di `.env.example`. Kredensial infra ada di `groceries-be/infra/.env` dan `/opt/grocery/infra/.env` di VPS.

Seeder membuat order "hari ini" mundur dari jam saat dijalankan. Jalankan di jam operasional (07.00–22.00) supaya grafik per jam dan papan pemenuhan terisi wajar.

### Aplikasi mobile (`groceries-mobile`)

Base URL API lewat `--dart-define=API_URL=...`; default produksi (`https://grocery.finna-hub.com/api`). WebSocket diturunkan dari URL yang sama.

```powershell
cd groceries-mobile
flutter pub get
flutter test; flutter analyze

# Web (cepat untuk verifikasi) ke API lokal. CORS_ORIGIN di groceries-be/.env harus memuat http://localhost:5180.
flutter build web --dart-define=API_URL=http://localhost:4000/api
python -m http.server 5180 --bind 127.0.0.1 -d build/web

# Emulator Android ke API lokal (10.0.2.2 = localhost laptop)
flutter run -d emulator-5554 --dart-define=API_URL=http://10.0.2.2:4000/api

# APK rilis (ke API produksi). Sekali saja sebelumnya: flutter doctor --android-licenses
flutter build apk --release   # build/app/outputs/flutter-apk/app-release.apk
```

Login tanpa layar OTP: app meminta kode lalu langsung memverifikasi dengan `kodeDemo` (lihat `groceries-be/docs/KEPUTUSAN.md`).

### Akun demo

- Admin: `admin.kemang@demo.id`, `admin.cilandak@demo.id`, `admin@demo.id` (semua hub). Password `demo1234`.
- Pelanggan: `081200000001` (pengguna baru), `081200000002` (punya riwayat). OTP mode demo: kode dikembalikan oleh `POST /api/auth/otp`.

## Test

```powershell
cd groceries-be;  pnpm test   # 47 unit aturan bisnis + 15 integration (DB grocery_test di VPS)
cd groceries-web; pnpm test   # komponen design system + aturan tanpa warna hex
cd groceries-mobile; flutter test   # format, model, API client, router, layar Masuk/Home/Keranjang/Bayar, realtime
```

## Endpoint utama

Semua di bawah `/api`. Pelanggan: `/auth/otp`, `/auth/verifikasi`, `/kecamatan`, `/alamat`, `/profil`, `/beranda`, `/katalog`, `/produk/:id`, `/promo`, `/rekomendasi`, `/slot`, `/keranjang`, `/keranjang/voucher`, `/keranjang/alamat`, `/voucher`, `/voucher/validasi`, `/order`, `/order/:id/batal`, `/order/:id/beli-lagi`, `/pembayaran/:id/simulasi`, `/ulasan`, `/faq`.
Admin (`/admin/...`): `login`, `me`, `dashboard`, `notifikasi`, `cari`, `order`, `order.csv`, `order/:id/batal`, `papan`, `pengiriman/:id/status`, `pengiriman/:id/kurir`, `produk`, `produk/:id/mode`, `upload`, `kategori`, `stok`, `stok/mutasi`, `stok/riwayat`, `voucher`, `flash-sale`, `hub`, `kurir`.
Real-time: WebSocket `/api/ws?token=JWT` (event kecil, klien memuat ulang).
