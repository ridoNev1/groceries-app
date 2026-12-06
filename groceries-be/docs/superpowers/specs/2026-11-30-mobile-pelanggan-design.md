# Desain: App mobile pelanggan (Flutter)

Tanggal: 2026-11-30. Status: disetujui garis besarnya oleh Rido (chat 30 Nov), menunggu review dokumen.

## Maksud

Melengkapi tugas PPL "Toko Online Grocery": sisi pelanggan dari PRD (FC-01..FC-17) sebagai app Android, memakai API yang sudah live di `https://grocery.finna-hub.com/api`. Tujuannya demo tugas kuliah, bukan rilis Play Store. APK dibagikan langsung, tidak dipublikasikan.

Sukses = alur lengkap bisa didemokan di HP/emulator: masuk → atur alamat → belanja tiga mode → keranjang terpisah per mode → checkout + voucher + slot → bayar simulasi → pantau status real-time (digerakkan dari dashboard admin) → ulasan / beli lagi / batal.

## Sumber kebenaran

- Fitur dan aturan: PRD, SRS, UML di `Paket-Final-Toko-Online-Grocery` (aturan bisnis sudah ditegakkan di API; app tidak menghitung ulang harga/ongkir/voucher, hanya menampilkan hasil API).
- Tampilan: mockup mobile di `Paket-Final-Toko-Online-Grocery/5-Desain/mockup` (01 beranda, 02 flash sale, 03 mode jadwal, 13 detail produk, 04 checkout, 05 status pesanan, 06 voucher, 07 daftar order). Tidak ada mockup keranjang, login, profil; dibuat mengikuti gaya yang sama.
- Sariraya: hanya foto/banner pelengkap (aset banner hero).

## Tujuan

1. Semua layar pelanggan di bawah, terhubung ke API produksi.
2. Gaya visual mengikuti mockup: hijau `#00C853`-ish pada header, kartu putih radius besar, badge mode (Instan hijau, Same-day biru, Jadwal abu), font Plus Jakarta Sans.
3. Status pesanan ter-update tanpa tarik-ulang (WebSocket `/api/ws`).
4. APK debug/release yang bisa dipasang di Android.

## Bukan tujuan

- OTP terlihat oleh pengguna (lihat Keputusan 1), FCM push, Midtrans, iOS build.
- Elemen mockup tanpa backend: rail "Produk Lokal UMKM", voucher cashback/poin, favorit, share, chat CS, telepon/chat kurir, peta.
- Mode offline / cache lokal data katalog.

## Anti-tujuan

- App menghitung total/ongkir/diskon sendiri sehingga bisa beda dengan server.
- Layar yang macet tanpa pesan saat API menolak (stok habis, slot penuh, voucher tak berlaku): setiap penolakan 4xx tampil sebagai pesan dari API.

## Keputusan

1. **Login tanpa OTP (dipilih Rido).** Backend tidak diubah. App: input no HP → `POST /auth/otp` → langsung `POST /auth/verifikasi` dengan `kodeDemo` dari respons. Bila respons `perluNama`, tampilkan isian nama lalu verifikasi ulang dengan kode yang sama + `nama` (kode tidak dihapus saat `perluNama` dan berlaku 5 menit; bila sudah lewat, minta kode baru otomatis). Satu login = 2–3 request ke `/api/auth/*`, aman di bawah batas nginx 10/menit (+5 burst) per IP. OTP bisa dihidupkan lagi dengan menampilkan layar kode. Konsekuensi: siapa pun yang tahu nomor HP bisa masuk; diterima untuk demo. Dicatat di `docs/KEPUTUSAN.md`.
2. **Pendekatan app (pilihan saya):** Flutter, satu app di `groceries-mobile`, target Android. Selama pengembangan diverifikasi lewat Flutter web di browser (lebih cepat) pada port tetap `http://localhost:5180` (`flutter run -d web-server --web-port 5180`); verifikasi web memakai API lokal (`http://localhost:4000/api`, lewat SSH tunnel ke DB) dengan origin itu di `CORS_ORIGIN` lokal, jadi CORS produksi tidak diubah (pilihan saya, revisi 6 Des). App Android tidak terkena CORS.
3. **Paket:** `go_router` (navigasi + tab bawah), `http`, `web_socket_channel`, `shared_preferences` (token), `intl` (Rupiah/tanggal), `google_fonts`. State: `ChangeNotifier` + `ListenableBuilder` bawaan Flutter, tanpa Riverpod/Bloc.
4. **Base URL** lewat `--dart-define=API_URL`, default produksi.

## Layar

Tab bawah: Home · Promo · Keranjang (badge jumlah) · Order · Profil.

| Layar | API | Catatan |
|---|---|---|
| Masuk (no HP, nama bila baru) | `/auth/otp`, `/auth/verifikasi` | Token disimpan 90 hari |
| Atur alamat pertama | `/kecamatan`, `POST /alamat` | Wajib bila `punyaAlamat=false`; kecamatan di luar area → pesan dari API |
| Home | `/beranda?mode=`, `/rekomendasi?tab=` | Header hijau: "Kirim ke" alamat utama, segmented mode (tutup → abu + jam buka), cari, hero, kategori, flash sale + timer, rail per mode, pilih slot (Jadwal), rekomendasi 4 tab |
| Katalog / hasil cari / kategori | `/katalog` | Grid 2 kolom, filter mode aktif |
| Detail produk | `/produk/:id` | Foto, harga coret, timer flash, mode tersedia, stepper + "Tambah · RpX" |
| Promo | `/promo`, `/voucher` | Flash sale + daftar voucher |
| Keranjang | `/keranjang` GET/POST/PATCH | Grup per mode + ongkir, item bermasalah ditandai, sisa gratis ongkir, voucher, total |
| Voucher | `/voucher`, `/voucher/validasi`, `PUT /keranjang/voucher` | Input kode, "bisa dipakai" vs "belum memenuhi syarat" |
| Checkout | `/slot`, `PUT /keranjang/alamat`, `POST /order` | Satu order untuk seluruh keranjang. Alamat, pengiriman per mode (satu `slotId` untuk grup Jadwal), catatan kurir, metode `QRIS`/`EWALLET`/`VIRTUAL_ACCOUNT`, rincian dari `ringkasan` keranjang, "Bayar sekarang" |
| Bayar (simulasi) | `/pembayaran/:id/simulasi` | Hitung mundur 15 menit dari `batasBayar`, tombol "Simulasikan bayar" |
| Order (3 tab) | `/order?tab=` | Berlangsung / Selesai / Dibatalkan, beli lagi, beri ulasan |
| Status pesanan | `/order/:id`, WS | Progress per pengiriman, kurir, rincian harga, info pesanan, batal (bila boleh) |
| Ulasan | `POST /ulasan` | Bintang produk + kurir |
| Profil | `/profil`, `/alamat`, `/faq` | Ubah nama/email, kelola alamat, FAQ, keluar |

## Penanganan galat

- 401 → hapus token, kembali ke Masuk.
- 4xx lain → SnackBar dengan `message` dari API.
- Jaringan putus → pesan + tombol coba lagi pada layar; WebSocket menyambung ulang dengan jeda (seperti dashboard).

## Pengujian

- Unit test format Rupiah/tanggal dan parsing model inti.
- Widget test layar Masuk dan Keranjang dengan klien API palsu.
- Verifikasi manual end-to-end di Flutter web lalu APK di emulator `cyberwatch`.

## Prasyarat dari Rido

- `flutter doctor --android-licenses` (menerima lisensi SDK) sebelum build APK.

## Keputusan kecil (pilihan saya, boleh dikoreksi)

- `google_fonts` memuat Plus Jakarta Sans saat runtime (butuh internet, sudah pasti ada karena app online).
- `/order?tab=` mengembalikan maks. 100 order, tanpa paginasi; cukup untuk demo.
- Hero banner memakai 3 gambar Sariraya (`banner-30min`, `banner-halal`, `banner-newuser`) sebagai aset app.

## Diserahkan ke pembuat

Struktur folder, nama widget, animasi, ikon (Material Symbols / lucide), detail spacing selama setia pada mockup.
