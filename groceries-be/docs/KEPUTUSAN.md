# Keputusan implementasi (untuk dibahas)

Diambil sendiri selama pengerjaan BE + dashboard, sesuai arahan "putuskan dulu, bahas di akhir".

## Perlu konfirmasi

1. **Versi yang dibangun: PRD (Jakarta, Rupiah).** Paket Sariraya (Tokyo, Yen, dua bahasa) hanya dipakai sebagai referensi visual dan sumber foto produk seed.
2. **Server di bawah spesifikasi SRS.** SRS-NF-05 meminta RAM 4 GB; finna-vps 1,9 GB. MariaDB dibatasi (buffer pool 128 MB). Cukup untuk demo; load test k6 50 pengguna (NFR-01) mungkin perlu VPS lebih besar.
3. **MinIO memakai image `pgsty/minio`.** `minio/minio` sudah tidak tersedia di Docker Hub. `pgsty/minio` adalah fork komunitas yang masih dirawat (RELEASE.2026-08-04).
4. **Deploy: https://grocery.finna-hub.com** di finna-vps (API di Docker, dashboard statis via nginx, HTTPS Let's Encrypt). Database dipakai bersama laptop dan produksi.
5. **Status order ditambah `DIBATALKAN`.** BR-25 hanya menyebut Menunggu pembayaran / Kedaluwarsa / Lunas; tab "Dibatalkan" di app butuh status order sendiri.
6. **Voucher: min. belanja dan potongan dihitung dari subtotal item di mode yang berlaku**, bukan seluruh keranjang (penting untuk JADWALHEMAT).
7. **Hak akses admin.** Admin hub hanya melihat hubnya; `admin@demo.id` (admin pusat) melihat semua hub dan bisa menambah hub.

8. **Mobile: login tanpa OTP (dipilih Rido).** App memanggil `POST /auth/otp` lalu langsung `POST /auth/verifikasi` dengan `kodeDemo` dari respons; nomor baru diminta nama lalu diverifikasi ulang dengan kode yang sama (kode baru otomatis bila lewat 5 menit). Backend tidak diubah dan OTP bisa dihidupkan lagi dengan menampilkan layar kode. Konsekuensi: siapa pun yang tahu nomor HP bisa masuk; diterima untuk demo.

## Detail yang diputuskan

- Stok: kolom `stok` (fisik) dan `reservasi`. Tersedia = stok âˆ’ reservasi. Reservasi saat order dibuat, stok berkurang saat Lunas (BR-36). Semua lewat `UPDATE ... WHERE stok - reservasi >= qty` sehingga dua pembeli unit terakhir hanya satu yang berhasil (diuji).
- Kedaluwarsa 15 menit dijalankan job di proses API tiap 30 detik (cukup untuk satu instance).
- Pengiriman Jadwal berstatus Dijadwalkan sampai 1 jam sebelum slot, lalu tampil di kolom Baru papan (BR-30).
- Kapasitas kurir: satu Instan per kurir; beberapa Same-day hanya bila batch sama.
- Pelanggan bisa batal sebelum Dikemas; admin sebelum Selesai, alasan wajib (BR-26, BR-41). Refund simulasi = status pembayaran Dikembalikan.
- OTP disimpan sebagai HMAC, berlaku 5 menit, maksimal 3 salah. Password admin memakai scrypt.
- Order lama tetap menunjuk alamatnya: hapus alamat = soft delete.
- Nomor order berurutan `ORD-249xx` dari tabel penghitung.
- Dashboard: "Order hari ini" dan "Nilai transaksi" dihitung dari order Lunas (tidak termasuk dibatalkan); tepat waktu = Instan Selesai â‰¤ 30 menit sejak Lunas (BR-22).
- Ekspor CSV mengikuti filter yang aktif (pengganti menu Laporan).
- Design system: token dan komponen `template-ui` disalin ke `groceries-web/src/design-system`; warna diganti hijau dengan kontras AA, ditambah token warna mode (Instan hijau, Same-day biru, Jadwal abu). Komponen yang disesuaikan: StatusBadge (status grocery), AppShell (slot pemilih hub), DataTable (`rowClassName`), Switch (`hideLabel`), BarTrendChart (format angka).

- Mobile: foto produk memakai `Image.network` bawaan Flutter (dengan placeholder saat gagal), bukan `cached_network_image`; cache HTTP bawaan cukup untuk demo dan mengurangi satu dependensi.
- Mobile: semua angka (subtotal, ongkir, diskon, total) diambil dari server; app tidak menghitung sendiri. Subtotal di rincian ditampilkan sebelum diskon produk supaya baris-barisnya menjumlah ke total.
- Slot Jadwal dibuat saat tanggalnya pertama kali diminta (`GET /slot`), kuota 20, sehingga tetap tersedia setelah 7 hari sejak seed.

## Belum dikerjakan

- Push notification FCM (SRS 5.4): OTP demo dikembalikan di respons API, status lewat WebSocket.
- Midtrans sandbox (Increment 5, opsional).
- Load test k6 (NFR-01).
