# App Mobile Pelanggan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App Flutter pelanggan di `groceries-mobile/` yang menjalankan alur belanja lengkap (masuk → alamat → belanja tiga mode → keranjang → checkout → bayar simulasi → status real-time → ulasan) memakai API yang sudah live.

**Architecture:** Satu app Flutter (Android + web untuk verifikasi). Lapisan tipis: `ApiClient` (http + token + pemetaan galat) → model `fromJson` → layar. State bersama (sesi, keranjang, mode aktif, slot terpilih, WebSocket) berupa `ChangeNotifier`/`ValueNotifier` yang dibagikan lewat satu `InheritedWidget` (`Deps`). Navigasi `go_router` dengan shell 5 tab. Semua harga, ongkir, diskon, dan voucher dibaca dari API, tidak dihitung di app.

**Tech Stack:** Flutter 3.47.3 / Dart 3.13.3, `go_router`, `http`, `web_socket_channel`, `shared_preferences`, `intl`, `google_fonts`. Test: `flutter_test` + `package:http/testing.dart` (`MockClient`).

**Spec:** `groceries-be/docs/superpowers/specs/2026-11-30-mobile-pelanggan-design.md`

## Global Constraints

- Folder app: `groceries-mobile/` di root repo, dibuat dengan `flutter create --org com.ridonev1 --project-name groceries_mobile --platforms android,web groceries-mobile`. Label app Android: `Grocery`.
- Base URL: `const apiUrl = String.fromEnvironment('API_URL', defaultValue: 'https://grocery.finna-hub.com/api');`. WebSocket: `apiUrl.replaceFirst('http', 'ws') + '/ws?token=<JWT>'`.
- Header auth: `Authorization: Bearer <token>`. Token pelanggan berlaku 90 hari, disimpan di `shared_preferences`.
- Galat API berbentuk `{ "message": "..." }`. 401 berarti hapus sesi lalu kembali ke Masuk. 4xx lain tampil sebagai SnackBar berisi `message`. Gagal jaringan tampil sebagai pesan + tombol "Coba lagi".
- App tidak menghitung total, ongkir, diskon, atau voucher. Satu-satunya perkalian yang boleh adalah label tombol detail "Tambah · Rp{hargaJual × jumlah}".
- Login tanpa OTP (Keputusan 1 spec): `POST /auth/otp` lalu langsung `POST /auth/verifikasi` dengan `kodeDemo`. Kode tidak pernah ditampilkan.
- Visual: hijau `#00C853` pada header dan tombol utama, kartu putih radius 16, font Plus Jakarta Sans (`google_fonts`, dimuat saat runtime). Badge mode: Instan hijau `#00C853`, Same-day biru `#2563EB`, Jadwal abu `#6B7280`. Patokan layar: `Paket-Final-Toko-Online-Grocery/5-Desain/mockup/mockup-01/02/03/04/05/06/07/13.jpg`.
- Label mode: tab beranda `Instan 30 mnt` / `Same-day` / `Jadwal`. Badge: `Instan` / `Same-day` / `Jadwal`.
- Teks UI bahasa Indonesia.
- Fitur di luar cakupan (jangan dibuat): rail UMKM, cashback/poin, favorit, share, chat CS, telepon/chat kurir, peta, FCM, Midtrans, iOS, cache offline.
- Commit: `git config --local` di repo ini sudah berisi identitas `ridonev1`. Pesan commit TANPA baris `Co-Authored-By`. Jangan push sebelum Rido mengizinkan.
- Verifikasi di browser memakai API lokal (`http://localhost:4000/api`, lewat SSH tunnel ke DB), bukan API produksi. Akun uji dari seed: `081200000001` (pengguna baru) dan `081200000002` (punya riwayat).
- Flutter tidak ada di PATH; pakai `C:\Users\Rido\flutter\bin\flutter.bat` (di Git Bash: `export PATH="$PATH:/c/Users/Rido/flutter/bin"`).

## Review Focus

1. **Mode tutup** (Instan/Same-day di luar 07.00 sampai jam tutup): tab abu berisi `keterangan` dari API dan tidak bisa dipilih. Beranda memakai `mode` dari respons (bisa berbeda dari yang diminta). Test di Task 5.
2. **Token kedaluwarsa atau dicabut di tengah alur**: request apa pun yang membalas 401 menghapus sesi dan router kembali ke `/masuk` tanpa loop. Test di Task 2.
3. **Item keranjang bermasalah** (`masalah` ≠ null, `adaMasalah` true): baris ditandai merah dengan teksnya, dan tombol Checkout nonaktif dengan teks "Periksa item bermasalah". Test di Task 8.
4. **Batas bayar lewat saat layar Bayar terbuka**: hitung mundur berhenti di `00:00`, tombol bayar nonaktif, tertulis "Batas bayar sudah lewat". Test di Task 9.
5. **WebSocket putus** (jaringan hilang atau server restart): sambung ulang dengan jeda 1, 2, 4, 8, 16, 30, 30… detik. Saat tersambung lagi, kirim event `{type: 'tersambung'}` supaya layar order memuat ulang. Test di Task 10.

---

## File Structure

```
groceries-mobile/
  pubspec.yaml
  assets/banner/banner-30min.jpg, banner-halal.jpg, banner-newuser.jpg   (salin dari groceries-be/prisma/seed-assets)
  android/app/src/main/AndroidManifest.xml   (+INTERNET, label "Grocery")
  lib/
    main.dart                 bootstrap: muat Sesi, buat Deps, MaterialApp.router
    config.dart               apiUrl, wsUrl
    format.dart               rupiah, labelMode, labelStatus, hitungMundur, tanggalJam
    models.dart               Mode + semua model fromJson
    api.dart                  ApiException, ApiClient
    sesi.dart                 Sesi (token, pelanggan, punyaAlamat)
    auth.dart                 Auth.masuk (alur tanpa OTP)
    keranjang_state.dart      KeranjangState
    realtime.dart             Realtime + jedaSambung
    deps.dart                 Deps (InheritedWidget) berisi api, sesi, auth, keranjang, realtime, modeAktif, slotDipilih
    router.dart               GoRouter + redirect + shell 5 tab
    ui/theme.dart             warna, temaApp({bool fontJaringan})
    ui/widgets.dart           BadgeMode, KartuProduk, HargaProduk, Stepper, TimerSampai, PesanGalat, FotoProduk, Bintang
    ui/pemilih_slot.dart      PemilihSlot (dipakai Home-Jadwal dan Checkout)
    ui/daftar_voucher.dart    DaftarVoucher (dipakai Promo dan Voucher)
    screens/masuk.dart, alamat_form.dart, home.dart, katalog.dart, produk.dart,
            promo.dart, keranjang.dart, voucher.dart, checkout.dart, bayar.dart,
            order_list.dart, order_detail.dart, ulasan.dart, profil.dart
  test/
    format_test.dart, models_test.dart, api_test.dart, realtime_test.dart
    masuk_test.dart, home_test.dart, keranjang_test.dart, bayar_test.dart
    fixtures.dart             JSON contoh hasil API (salin bentuk dari respons nyata)
```

`cached_network_image` dari spec diganti `Image.network` + `errorBuilder` (`FotoProduk`). Alasannya: cache memori bawaan cukup untuk demo, dan plugin itu butuh `path_provider` yang memecahkan widget test.

---

### Task 1: Scaffold, format, tema

**Files:**
- Create: `groceries-mobile/` (flutter create), `lib/config.dart`, `lib/format.dart`, `lib/models.dart` (hanya `Mode` dulu), `lib/ui/theme.dart`, `assets/banner/*`
- Modify: `groceries-mobile/pubspec.yaml`, `android/app/src/main/AndroidManifest.xml`, `.claude/launch.json` (lokal, tidak di-commit)
- Test: `test/format_test.dart`

**Interfaces:**
- Produces: `enum Mode { instan, sameday, jadwal }` dengan `String get api` (`'INSTAN'`/`'SAMEDAY'`/`'JADWAL'`) dan `static Mode dari(String)`. `String rupiah(int)`, `String labelMode(Mode, {bool tab = false})`, `String labelStatus(String)`, `String hitungMundur(Duration)`, `String tanggalJam(DateTime)`, `Color warnaMode(Mode)`, `ThemeData temaApp({bool fontJaringan = true})`, `const hijau = Color(0xFF00C853)`, `apiUrl`, `String wsUrl(String token)`.

- [ ] **Step 1:** Jalankan `flutter create` (lihat Global Constraints). Tambahkan dependensi: `flutter pub add go_router http web_socket_channel shared_preferences intl google_fonts`. Daftarkan `assets/banner/` di pubspec. Salin 3 banner dari `groceries-be/prisma/seed-assets/`. Di AndroidManifest tambahkan `<uses-permission android:name="android.permission.INTERNET"/>` dan `android:label="Grocery"`.
- [ ] **Step 2: Tulis test yang gagal** `test/format_test.dart`:

```dart
test('rupiah', () { expect(rupiah(12500), 'Rp12.500'); expect(rupiah(0), 'Rp0'); });
test('labelMode', () {
  expect(labelMode(Mode.instan, tab: true), 'Instan 30 mnt');
  expect(labelMode(Mode.sameday), 'Same-day');
  expect(labelMode(Mode.jadwal), 'Jadwal');
});
test('Mode.dari/api', () { expect(Mode.dari('SAMEDAY'), Mode.sameday); expect(Mode.jadwal.api, 'JADWAL'); });
test('labelStatus', () {
  expect(labelStatus('MENUNGGU_PEMBAYARAN'), 'Menunggu pembayaran');
  expect(labelStatus('TIBA'), 'Tiba');
  expect(labelStatus('DIBATALKAN'), 'Dibatalkan');
});
test('hitungMundur', () {
  expect(hitungMundur(const Duration(minutes: 14, seconds: 5)), '14:05');
  expect(hitungMundur(const Duration(seconds: -3)), '00:00');
  expect(hitungMundur(const Duration(hours: 1, minutes: 2)), '1:02:00');
});
```

- [ ] **Step 3:** `flutter test test/format_test.dart`. Hasil yang diharapkan: FAIL (fungsi belum ada).
- [ ] **Step 4: Implementasi.**
  - `rupiah` memakai `NumberFormat.currency(locale: 'id_ID', symbol: 'Rp', decimalDigits: 0)`.
  - `labelStatus` memetakan: `MENUNGGU_PEMBAYARAN` → Menunggu pembayaran, `DITERIMA` → Diterima, `DIJADWALKAN` → Dijadwalkan, `DIKEMAS` → Dikemas, `DIANTAR` → Diantar, `TIBA` → Tiba, `DIBATALKAN` → Dibatalkan, `KEDALUWARSA` → Kedaluwarsa, `LUNAS` → Lunas. Status lain tampil apa adanya.
  - `tanggalJam` memakai format `d MMM yyyy, HH.mm` (`id_ID`) pada `toLocal()`. Panggil `initializeDateFormatting('id_ID')` di `main` dan di `setUpAll` test.
  - `temaApp(fontJaringan: false)` memakai font bawaan. Ini untuk test, karena google_fonts mengambil font dari jaringan.
- [ ] **Step 5:** `flutter test`. Hasil yang diharapkan: PASS.
- [ ] **Step 6: Konfigurasi verifikasi lokal (tidak di-commit).**
  - Tambahkan `http://localhost:5180` ke `CORS_ORIGIN` di `groceries-be/.env`.
  - Tambahkan ke `.claude/launch.json`:
    - `api`: `pnpm -C groceries-be dev`, port 4000
    - `mobile`: `cmd` dengan argumen `/c cd groceries-mobile && C:\Users\Rido\flutter\bin\flutter.bat run -d web-server --web-port 5180 --dart-define=API_URL=http://localhost:4000/api`, port 5180
- [ ] **Step 7: Commit** `feat(mobile): scaffold Flutter, format, tema`.

### Task 2: Model, ApiClient, Sesi

**Files:**
- Create/Modify: `lib/models.dart`, `lib/api.dart`, `lib/sesi.dart`
- Test: `test/fixtures.dart`, `test/models_test.dart`, `test/api_test.dart`

**Interfaces:**
- Consumes: `Mode` (Task 1).
- Produces:
  - `class ApiException implements Exception { final int status; final String message; }` dengan status 0 untuk gagal jaringan dan pesan `Tidak ada koneksi. Coba lagi.`
  - `class ApiClient { ApiClient({required String baseUrl, required Sesi sesi, http.Client? client}); Future<dynamic> get(String path, [Map<String, String>? query]); Future<dynamic> post(String path, [Object? body]); Future<dynamic> patch(String path, Object body); Future<dynamic> put(String path, Object body); Future<dynamic> delete(String path); }`
  - `class Sesi extends ChangeNotifier { String? token; Pelanggan? pelanggan; bool punyaAlamat; static Future<Sesi> muat(); Future<void> simpan({required String token, required Pelanggan pelanggan, required bool punyaAlamat}); Future<void> setPunyaAlamat(bool v); Future<void> setPelanggan(Pelanggan p); Future<void> keluar(); }`
  - Model dengan `factory X.fromJson(Map<String, dynamic>)`. Nama field sama dengan JSON API, tanggal di-`DateTime.parse`:
    - `Pelanggan(id, nama, noHp, email?)`
    - `Kartu(id, nama, berat, foto?, kategoriId, kategoriNama, hargaJual, hargaNormal, flashSale, persenDiskon, modes: List<Mode>, stok, habis, barTerjual: double?)`
    - `Kategori(id, nama, ikon)`
    - `StatusMode(mode, buka, keterangan)`
    - `AlamatSingkat(id, label, alamatLengkap, kecamatan)`, dengan `kecamatan` berupa String nama
    - `Beranda(alamat, statusMode, mode, kategori, flashSale: FlashSale?, rail, gratisOngkir: GratisOngkir(ambang, subtotal, sisa), jumlahKeranjang)` dan `FlashSale(berakhir, produk: List<Kartu>)`
    - `ProdukDetail(kartu, fotoSemua, deskripsi, terjualBulanIni, flashBerakhir?, kirimKe: AlamatSingkat, seringDibeliBersama)`
    - `KeranjangView(alamat?, grup, ringkasan?, voucher: VoucherDipakai?, jumlahItem, adaMasalah)`
      - `GrupKeranjang(mode, item: List<BarisKeranjang>, subtotal, ongkir, ongkirAsli, batch?, eta?)`
      - `BarisKeranjang(produk: Kartu, mode, jumlah, masalah?)`
      - `Ringkasan(subtotal, diskonProduk, totalOngkir, ongkirDigratiskan, gratisOngkir, sisaGratisOngkir, potonganVoucher, totalBayar, hemat)`
      - `VoucherDipakai(kode, nama, bisa, potongan, alasan?)`
    - `Voucher(id, kode, nama, minBelanja, berakhir, bisa, potongan?, alasan?)`
    - `Slot(id?, jamMulai, jamSelesai, sisa?, bisa, alasan?)` dan `HariSlot(hari: List<String>, tanggal, slot)`
    - `Pembayaran(metode, jumlah, status, refSimulasi, batasBayar)`
    - `OrderRingkas(id, status, createdAt, totalBayar, sudahDiulas, pengiriman: List<PengirimanRingkas(id, mode, status, eta?, jumlahProduk, item: List<(nama, foto?)>)>)`
    - `OrderDetail(id, status, createdAt, alamat, catatanKurir?, pembayaran?, voucher?, rincian: Rincian(subtotal, ongkir, ongkirDigratiskan, potonganVoucher, diskonProduk, totalBayar, hemat), pengiriman: List<Pengiriman(id, noUrut, mode, status, eta?, batch?, slot?, riwayat, kurir: Kurir?(nama, kendaraan, plat, rating?), item)>, bisaBatal, bisaUlas, alasanBatal?)`
    - `Alamat(id, label, namaPenerima, noHp, alamatLengkap, kecamatanId, kecamatanNama, patokan?, isUtama)`
    - `Kecamatan(id, nama, hubNama)`
    - `Faq(pertanyaan, jawaban)`

- [ ] **Step 1: Tulis fixture dan test yang gagal.**
  - `test/fixtures.dart` berisi Map JSON untuk `beranda`, `keranjang`, `orderDetail`, dan `orderList`. Bentuknya disalin dari route API (`groceries-be/src/routes/katalog.ts`, `belanja.ts`, `services/keranjang.ts`). Keranjang punya 2 grup (INSTAN, JADWAL); satu baris punya `masalah: 'Stok habis'`, dan `adaMasalah: true`.
  - `test/models_test.dart`:

```dart
test('Beranda.fromJson', () {
  final b = Beranda.fromJson(fxBeranda);
  expect(b.mode, Mode.sameday);
  expect(b.statusMode.first.buka, false);
  expect(b.rail.first.modes, contains(Mode.instan));
  expect(b.flashSale!.berakhir.isUtc, true);
});
test('KeranjangView.fromJson', () {
  final k = KeranjangView.fromJson(fxKeranjang);
  expect(k.grup.map((g) => g.mode), [Mode.instan, Mode.jadwal]);
  expect(k.grup.first.item.first.masalah, 'Stok habis');
  expect(k.ringkasan!.totalBayar, fxKeranjang['ringkasan']['totalBayar']);
  expect(k.adaMasalah, true);
});
test('KeranjangView kosong tanpa alamat', () {
  final k = KeranjangView.fromJson({'alamat': null, 'grup': [], 'ringkasan': null, 'voucher': null, 'jumlahItem': 0});
  expect(k.ringkasan, isNull); expect(k.adaMasalah, false);
});
test('OrderDetail.fromJson', () {
  final o = OrderDetail.fromJson(fxOrderDetail);
  expect(o.pengiriman.first.kurir?.nama, isNotNull);
  expect(o.pembayaran!.batasBayar, isA<DateTime>());
});
```

  - `test/api_test.dart` memakai `MockClient`, dengan `SharedPreferences.setMockInitialValues({})` lalu `Sesi.muat()`:

```dart
test('kirim Bearer token & decode JSON', ...);           // header Authorization == 'Bearer t1', hasil Map
test('4xx -> ApiException dengan message API', ...);      // 400 {"message":"Stok tersisa 2"} -> status 400, message 'Stok tersisa 2'
test('401 -> sesi.keluar() lalu ApiException(401)', ...); // setelah itu sesi.token == null dan prefs 'token' terhapus
test('gagal jaringan -> ApiException(0)', ...);           // MockClient melempar http.ClientException
test('Sesi.simpan lalu Sesi.muat memulihkan token, pelanggan, punyaAlamat', ...);
```

- [ ] **Step 2:** `flutter test test/models_test.dart test/api_test.dart`. Hasil yang diharapkan: FAIL.
- [ ] **Step 3: Implementasi** model, `ApiClient`, dan `Sesi`.
  - `ApiClient` mengirim `content-type: application/json` hanya bila ada body.
  - Body kosong dianggap `null`.
  - Pesan galat diambil dari `body['message']`. Bila tidak ada, pakai `Terjadi kesalahan (<status>)`.
  - `Sesi` menyimpan key prefs `token`, `pelanggan` (JSON), dan `punyaAlamat`.
- [ ] **Step 4:** `flutter test`. Hasil yang diharapkan: PASS.
- [ ] **Step 5: Commit** `feat(mobile): model, ApiClient, sesi`.

### Task 3: Deps, router, shell tab, layar Masuk

**Files:**
- Create: `lib/auth.dart`, `lib/deps.dart`, `lib/router.dart`, `lib/main.dart`, `lib/screens/masuk.dart`, dan kerangka kosong (Scaffold + judul) untuk setiap layar tab supaya router bisa dibuild
- Test: `test/masuk_test.dart`

**Interfaces:**
- Consumes: `ApiClient`, `Sesi`, `Pelanggan` (Task 2).
- Produces:
  - `enum HasilMasuk { berhasil, perluNama }`
  - `class Auth { Auth(ApiClient api, Sesi sesi); Future<HasilMasuk> masuk(String noHp, {String? nama}); }`
  - `class Deps extends InheritedWidget { final ApiClient api; final Sesi sesi; final Auth auth; final KeranjangState keranjang; final Realtime realtime; final ValueNotifier<Mode> modeAktif; final ValueNotifier<Slot?> slotDipilih; static Deps of(BuildContext c); }`. `KeranjangState` dan `Realtime` dibuat sebagai stub kosong di task ini dan diisi pada Task 5 dan Task 10.
  - `GoRouter buatRouter(Sesi sesi)`.
  - Rute: `/masuk`, `/alamat/baru` (`?pertama=1`), shell `/home` `/promo` `/keranjang` `/order` `/profil`, lalu `/katalog` (`?mode&kategoriId&q`), `/produk/:id` (`?mode`), `/voucher`, `/checkout`, `/bayar/:orderId`, `/order/:id`, `/ulasan/:orderId`, `/alamat`, `/alamat/:id`, `/faq`.
  - `redirect`:
    - tanpa token dan bukan `/masuk` → `/masuk`
    - punya token, `!punyaAlamat`, dan bukan `/alamat/baru` → `/alamat/baru?pertama=1`
    - punya token di `/masuk` → `/home`
    - `refreshListenable: sesi`
  - Shell memakai `NavigationBar` 5 tujuan (Home, Promo, Keranjang, Order, Profil). Tujuan Keranjang diberi `Badge` berisi `keranjang.jumlah` bila > 0.

- [ ] **Step 1: Tulis test yang gagal** `test/masuk_test.dart`. Pompa `MasukScreen` di dalam `Deps` + `MaterialApp`, dengan `MockClient` yang merekam request:

```dart
testWidgets('nomor terdaftar: otp lalu verifikasi dengan kodeDemo, token tersimpan', (t) async {
  // /auth/otp -> {noHp:'081200000002', kodeDemo:'123456', berlakuSampai: now+5m, terdaftar:true}
  // /auth/verifikasi body kode=='123456' -> {token:'t', pelanggan:{...}, punyaAlamat:true}
  // ketik nomor, tap 'Masuk' -> sesi.token == 't'; urutan path == ['/auth/otp','/auth/verifikasi']
});
testWidgets('nomor baru: perluNama memunculkan isian Nama, verifikasi ulang dengan kode sama + nama', (t) async {
  // verifikasi pertama -> {perluNama:true}; field 'Nama' muncul; isi 'Budi', tap 'Lanjut'
  // request ke-3 = /auth/verifikasi body {kode:'123456', nama:'Budi'}; TIDAK ada /auth/otp kedua
});
testWidgets('kode sudah lewat saat isi nama -> minta otp baru otomatis', (t) async {
  // berlakuSampai di masa lalu -> request berikutnya /auth/otp lalu /auth/verifikasi dengan nama
});
testWidgets('400 dari API tampil di SnackBar', (t) async {
  // /auth/otp -> 400 {message:'Nomor HP tidak valid, contoh 081234567890'} -> find.text(...) ditemukan
});
```

- [ ] **Step 2:** `flutter test test/masuk_test.dart`. Hasil yang diharapkan: FAIL.
- [ ] **Step 3: Implementasi** `Auth.masuk`, `MasukScreen`, `Deps`, `buatRouter`, dan `main`.
  - `Auth.masuk` menyimpan `noHp`, `kode`, dan `berlakuSampai` terakhir di memori. Panggilan dengan `nama` memakai ulang kode bila noHp sama dan kode belum lewat. Bila sudah lewat, minta OTP baru dulu.
  - `MasukScreen` menampilkan logo/judul, field `Nomor HP` (keyboard phone), lalu field `Nama` bila perluNama, dan tombol `Masuk`/`Lanjut` dengan status loading.
  - `main` menjalankan: `initializeDateFormatting`, lalu `Sesi.muat()`, lalu membuat `Deps` dan `MaterialApp.router(theme: temaApp())`.
- [ ] **Step 4:** `flutter test`. Hasil yang diharapkan: PASS. `flutter analyze` harus tanpa error.
- [ ] **Step 5: Commit** `feat(mobile): router, shell tab, masuk tanpa OTP`.

### Task 4: Form alamat (alamat pertama dan kelola)

**Files:**
- Create: `lib/screens/alamat_form.dart`. Daftar alamat ditulis di `lib/screens/profil.dart` (bagian alamat saja di task ini).

**Interfaces:**
- Consumes: `ApiClient`, `Sesi.setPunyaAlamat`, `Alamat`, `Kecamatan`.
- Produces:
  - `AlamatFormScreen({int? id, bool pertama = false})`. Dengan `id` → mode edit (`PATCH /alamat/:id`). Tanpa `id` → tambah (`POST /alamat`). Bila `pertama`, sukses memanggil `sesi.setPunyaAlamat(true)` dan redirect membawa ke `/home`. Bila bukan, `context.pop(true)`.
  - `AlamatListScreen` di `/alamat` memakai `GET /alamat` dan menyediakan:
    - "Jadikan utama" → `PATCH /alamat/:id {isUtama:true}`
    - "Hapus" dengan dialog konfirmasi → `DELETE /alamat/:id`. Pesan 400 dari API ditampilkan.
    - "Tambah alamat" → `/alamat/baru`

- [ ] **Step 1: Implementasi form.**
  - Field: `label` (chip saran Rumah/Kantor/Kos + teks bebas, maks 50), `namaPenerima` (min 2), `noHp` (validasi lokal `^(\+62|62|0)8\d{8,11}$`), `alamatLengkap` (min 5), `kecamatanId` (dropdown dari `GET /kecamatan`, label `nama · hubNama`), dan `patokan` (opsional).
  - Switch `Jadikan alamat utama` tidak tampil bila `pertama`.
  - Bila `pertama`, `namaPenerima` dan `noHp` terisi dari `sesi.pelanggan`.
- [ ] **Step 2: Verifikasi.** `flutter analyze` harus bersih, `flutter test` PASS. Verifikasi alur ada di Task 12.
- [ ] **Step 3: Commit** `feat(mobile): form dan daftar alamat`.

### Task 5: Home, kartu produk, KeranjangState

**Files:**
- Create: `lib/keranjang_state.dart`, `lib/ui/widgets.dart`, `lib/ui/pemilih_slot.dart`, `lib/screens/home.dart`
- Test: `test/home_test.dart`

**Interfaces:**
- Consumes: `Beranda`, `Kartu`, `Slot`, `HariSlot`, `Deps.modeAktif`, `Deps.slotDipilih`.
- Produces:
  - `class KeranjangState extends ChangeNotifier { KeranjangState(ApiClient api); KeranjangView? data; int get jumlah; Future<void> muat(); Future<Mode> tambah(int produkId, Mode modeTab, {int jumlah = 1}); Future<void> ubah(int produkId, Mode mode, int jumlah); Future<void> pasangVoucher(String? kode); }`. `tambah` memanggil `POST /keranjang` dan mengembalikan `mode` dari respons (BR-12: bisa berbeda dari `modeTab`). `ubah` memanggil `PATCH`, dengan jumlah 0 berarti hapus. `pasangVoucher` memanggil `PUT /keranjang/voucher`. Semua memperbarui `data` lalu `notifyListeners()`.
  - Widget:
    - `BadgeMode(Mode)`
    - `HargaProduk(Kartu)`: harga jual, harga coret bila `hargaNormal > hargaJual`, badge `-{persenDiskon}%`
    - `FotoProduk(String? url, {double size})`: `Image.network` dengan `errorBuilder` berupa ikon abu
    - `KartuProduk(Kartu, {VoidCallback? onTap})`: berisi tombol `+` yang memanggil `keranjang.tambah(id, modeAktif.value)` lalu SnackBar `Masuk keranjang {labelMode(modeHasil)}`. Overlay `Habis` dan tombol nonaktif bila `habis`.
    - `TimerSampai(DateTime, {String prefix})`: tick per detik
    - `Stepper(jumlah, min, max, onChanged)`
    - `PesanGalat(String pesan, VoidCallback coba)`
  - `PemilihSlot()`: chip tanggal dari `GET /slot` (`hari`), daftar slot untuk `GET /slot?tanggal=`. Slot `bisa=false` abu dengan `alasan`. Memilih slot menulis ke `Deps.slotDipilih`.

- [ ] **Step 1: Tulis test yang gagal** `test/home_test.dart`, memakai `fxBeranda` dengan `statusMode` INSTAN `buka:false, keterangan:'Buka pukul 07.00'` dan `mode:'SAMEDAY'`:

```dart
testWidgets('mode tutup abu + keterangan, tab aktif = mode dari API', (t) async {
  // find.text('Buka pukul 07.00') ada; tab 'Same-day' terpilih; tap 'Instan 30 mnt' tidak memicu GET /beranda?mode=INSTAN
});
testWidgets('tap + pada kartu -> POST /keranjang dengan modeTab aktif, SnackBar pakai mode respons', (t) async {
  // respons {mode:'JADWAL', keranjang:{...}} -> find.text('Masuk keranjang Jadwal')
});
testWidgets('GET /beranda 400 "Tambahkan alamat pengiriman dulu" -> PesanGalat + tombol Coba lagi', (t) async {});
```

- [ ] **Step 2:** `flutter test test/home_test.dart`. Hasil yang diharapkan: FAIL.
- [ ] **Step 3: Implementasi** `HomeScreen` (`GET /beranda?mode=`) mengikuti mockup-01, mockup-02, dan mockup-03, dari atas ke bawah:
  1. Header hijau: `Kirim ke` + `alamat.label · kecamatan`. Tap membuka bottom sheet daftar alamat (`GET /alamat`); memilih alamat → `PUT /keranjang/alamat`, lalu muat ulang beranda dan keranjang.
  2. Segmented 3 mode dari `statusMode`.
  3. Kotak cari → `/katalog?q=&mode=`.
  4. Hero `PageView` 3 banner aset dengan indikator titik.
  5. Grid kategori 4 kolom (`ikon`, `nama`) → `/katalog?kategoriId=&mode=`.
  6. Kartu info `{labelMode} {keterangan}` untuk mode aktif.
  7. Flash sale bila ada: judul + `TimerSampai(berakhir)` + rail horizontal dengan bar terjual (`barTerjual`).
  8. Bila mode Jadwal: `PemilihSlot`.
  9. Rail produk mode aktif.
  10. Progres gratis ongkir: `Belanja {rupiah(sisa)} lagi untuk gratis ongkir`, atau `Kamu dapat gratis ongkir` bila sisa 0.
  11. Rekomendasi 4 tab (`untukmu`, `beli-lagi`, `hemat`, `baru` → label Untukmu/Beli lagi/Hemat/Baru) memakai `GET /rekomendasi?tab=&mode=`, grid 2 kolom.

  Mengganti mode menulis `modeAktif`. Pull-to-refresh memuat ulang. Shell memanggil `keranjang.muat()` sekali setelah login.
- [ ] **Step 4:** `flutter test`. Hasil yang diharapkan: PASS.
- [ ] **Step 5: Commit** `feat(mobile): beranda, kartu produk, state keranjang`.

### Task 6: Katalog/cari/kategori dan Detail produk

**Files:**
- Create: `lib/screens/katalog.dart`, `lib/screens/produk.dart`

**Interfaces:**
- Consumes: `KartuProduk`, `HargaProduk`, `TimerSampai`, `Stepper`, `KeranjangState.tambah`, `ProdukDetail`.
- Produces: `KatalogScreen({Mode? mode, int? kategoriId, String? q})` dan `ProdukScreen(int id)`.

- [ ] **Step 1: Implementasi `KatalogScreen`** (`GET /katalog`): AppBar dengan field cari (submit memuat ulang), chip mode (Semua/Instan/Same-day/Jadwal), dan grid 2 kolom `KartuProduk`. Hasil kosong menampilkan `Produk tidak ditemukan`.
- [ ] **Step 2: Implementasi `ProdukScreen`** (`GET /produk/:id`) mengikuti mockup-13:
  - `PageView` `fotoSemua`, nama, berat
  - `HargaProduk`, lalu `TimerSampai(flashBerakhir)` bila flash
  - `BadgeMode` untuk tiap mode tersedia, `Terjual {terjualBulanIni} bulan ini`
  - deskripsi, `Kirim ke {kirimKe.label}`, rail `Sering dibeli bersama`
  - bottom bar: `Stepper` (1..stok) + tombol `Tambah · {rupiah(hargaJual*jumlah)}` → `keranjang.tambah(id, modeAktif.value, jumlah: n)`, lalu SnackBar dan `pop`
  - bila habis: tombol nonaktif `Stok habis`
- [ ] **Step 3: Verifikasi.** `flutter analyze` bersih, `flutter test` PASS.
- [ ] **Step 4: Commit** `feat(mobile): katalog, cari, detail produk`.

### Task 7: Promo dan Voucher

**Files:**
- Create: `lib/ui/daftar_voucher.dart`, `lib/screens/promo.dart`, `lib/screens/voucher.dart`

**Interfaces:**
- Consumes: `Voucher`, `KeranjangState.pasangVoucher`.
- Produces: `DaftarVoucher({required List<Voucher> bisa, required List<Voucher> belum, String? dipakai})`. Kartu `bisa` punya tombol `Pakai`; kartu `belum` abu dengan `alasan`.

- [ ] **Step 1: Implementasi `PromoScreen`** (tab, mockup-02): `GET /promo?mode=modeAktif` menampilkan `TimerSampai(flashBerakhir)` bila ada + grid produk diskon. Di bawahnya bagian `Voucher untukmu` dari `GET /voucher` (`DaftarVoucher`).
- [ ] **Step 2: Implementasi `VoucherScreen`** (mockup-06): field kode + `Cek` → `POST /voucher/validasi`. Hasilnya `Bisa dipakai · hemat {rupiah(potongan)}` atau `alasan`. `Pakai` → `pasangVoucher(kode)` lalu `pop`. Bila ada voucher terpasang, tampilkan tombol `Lepas voucher` → `pasangVoucher(null)`. Daftar dari `GET /voucher`.
- [ ] **Step 3: Verifikasi.** `flutter analyze` bersih, `flutter test` PASS.
- [ ] **Step 4: Commit** `feat(mobile): promo dan voucher`.

### Task 8: Keranjang

**Files:**
- Create: `lib/screens/keranjang.dart`
- Test: `test/keranjang_test.dart`

**Interfaces:**
- Consumes: `KeranjangState` (`data`, `ubah`, `muat`), `KeranjangView`, `BadgeMode`, `Stepper`.
- Produces: `KeranjangScreen()`.

- [ ] **Step 1: Tulis test yang gagal**, memakai `fxKeranjang`:

```dart
testWidgets('grup per mode dengan badge, subtotal, ongkir', (t) async {
  // find.text('Instan') dan find.text('Jadwal') ada; rupiah(ringkasan.totalBayar) tampil
});
testWidgets('item bermasalah ditandai, Checkout nonaktif', (t) async {
  // find.text('Stok habis') ada; tombol 'Periksa item bermasalah' onPressed == null
});
testWidgets('tombol minus -> PATCH /keranjang jumlah-1', (t) async {
  // body {produkId, mode:'INSTAN', jumlah: n-1}
});
testWidgets('keranjang kosong -> teks "Keranjang masih kosong" + tombol "Mulai belanja"', (t) async {});
```

- [ ] **Step 2:** `flutter test test/keranjang_test.dart`. Hasil yang diharapkan: FAIL.
- [ ] **Step 3: Implementasi.** Layout per grup:
  - header berisi `BadgeMode` + info waktu: Instan `Tiba sekitar {HH.mm eta}`, Same-day `Batch {batch} · tiba {HH.mm eta}`, Jadwal `Pilih slot saat checkout`
  - baris item: `FotoProduk`, nama, `HargaProduk`, `Stepper` (ubah), teks `masalah` merah
  - footer grup: `Subtotal` dan `Ongkir`. Bila `ongkir == 0 && ongkirAsli > 0`, tampilkan ongkir asli dicoret + `Gratis`.

  Di bawah semua grup:
  - banner sisa gratis ongkir
  - baris voucher → `/voucher`, berisi `kode · -rupiah(potongan)` atau alasan merah
  - ringkasan: Subtotal, Diskon produk, Ongkir, Voucher, **Total**, dan `Kamu hemat {rupiah(hemat)}` bila > 0
  - tombol `Checkout` → `/checkout`, nonaktif bila `adaMasalah`

  Muat ulang (`keranjang.muat()`) setiap kali tab dibuka.
- [ ] **Step 4:** `flutter test`. Hasil yang diharapkan: PASS.
- [ ] **Step 5: Commit** `feat(mobile): keranjang per mode`.

### Task 9: Checkout dan Bayar simulasi

**Files:**
- Create: `lib/screens/checkout.dart`, `lib/screens/bayar.dart`
- Test: `test/bayar_test.dart`

**Interfaces:**
- Consumes: `KeranjangView`, `PemilihSlot`, `Deps.slotDipilih`, `OrderDetail`, `Pembayaran`, `TimerSampai`, `hitungMundur`.
- Produces: `CheckoutScreen()` dan `BayarScreen(String orderId, {DateTime Function() now = DateTime.now})`. `now` dapat disuntik supaya bisa dites.

- [ ] **Step 1: Tulis test yang gagal** `test/bayar_test.dart`:

```dart
testWidgets('hitung mundur dari batasBayar', (t) async {
  // GET /order/:id -> pembayaran.batasBayar = now+10m -> find.text('10:00') (± format hitungMundur)
});
testWidgets('batas lewat -> 00:00, tombol nonaktif, teks "Batas bayar sudah lewat"', (t) async {
  // batasBayar = now-1m
});
testWidgets('Simulasikan bayar -> POST /pembayaran/:id/simulasi {aksi:"bayar"} lalu ke /order/:id', (t) async {});
```

- [ ] **Step 2:** `flutter test test/bayar_test.dart`. Hasil yang diharapkan: FAIL.
- [ ] **Step 3: Implementasi `CheckoutScreen`** (mockup-04, memakai data `keranjang.data`):
  - kartu alamat (`Ubah` membuka bottom sheet `GET /alamat`, lalu `PUT /keranjang/alamat` dan `keranjang.muat()`)
  - daftar pengiriman per grup. Untuk grup Jadwal ada `PemilihSlot`, dan pilihan dari Home terisi otomatis lewat `slotDipilih`.
  - `TextField` catatan kurir (maks 255)
  - radio metode: `QRIS`, `E-Wallet` (`EWALLET`), `Virtual Account` (`VIRTUAL_ACCOUNT`)
  - rincian dari `ringkasan`
  - tombol `Bayar sekarang · {rupiah(totalBayar)}`, nonaktif bila ada grup Jadwal dan `slotDipilih == null`
  - kirim `POST /order {metode, slotId, catatanKurir}`. Bila sukses: `slotDipilih.value = null`, `keranjang.muat()`, lalu `context.go('/bayar/<id>')`. Pesan 4xx (slot penuh, mode tutup, voucher) tampil di SnackBar.
- [ ] **Step 4: Implementasi `BayarScreen`.**
  - `GET /order/:id` lalu tampilkan metode, `refSimulasi`, total, dan hitung mundur `hitungMundur(batasBayar - now())` yang tick per detik.
  - Tombol `Simulasikan bayar` → `POST /pembayaran/:id/simulasi {aksi:'bayar'}` → `context.go('/order/<id>')`.
  - Tombol teks `Batalkan pesanan` dengan dialog konfirmasi → `{aksi:'batal'}` → `/order/<id>`.
  - Bila status order bukan `MENUNGGU_PEMBAYARAN`, langsung `go('/order/<id>')`.
- [ ] **Step 5:** `flutter test`. Hasil yang diharapkan: PASS.
- [ ] **Step 6: Commit** `feat(mobile): checkout dan bayar simulasi`.

### Task 10: Order, status real-time, batal, beli lagi

**Files:**
- Create: `lib/realtime.dart`, `lib/screens/order_list.dart`, `lib/screens/order_detail.dart`
- Test: `test/realtime_test.dart`

**Interfaces:**
- Consumes: `Sesi.token`, `wsUrl`, `OrderRingkas`, `OrderDetail`, `KeranjangState.muat`.
- Produces:
  - `Duration jedaSambung(int percobaan)`: 1, 2, 4, 8, 16, lalu 30 detik seterusnya
  - `class Realtime { Realtime(Sesi sesi, {WebSocketChannel Function(Uri)? connect}); Stream<Map<String, dynamic>> get event; void mulai(); void berhenti(); }`
    - `mulai` hanya berjalan bila ada token
    - setiap sambungan yang berhasil (bukan yang pertama) memancarkan `{'type': 'tersambung'}`
    - putus memicu jadwal sambung ulang dengan `jedaSambung`
    - `sesi.keluar` memanggil `berhenti`
  - `OrderListScreen()` dan `OrderDetailScreen(String id)`

- [ ] **Step 1: Tulis test yang gagal** `test/realtime_test.dart`:

```dart
test('jedaSambung', () {
  expect([0,1,2,3,4,5,9].map((i) => jedaSambung(i).inSeconds), [1,2,4,8,16,30,30]);
});
test('putus lalu sambung ulang memancarkan tersambung', () async {
  // connect palsu: channel pertama ditutup, channel kedua sukses -> stream memuat {'type':'tersambung'} (pakai fakeAsync)
});
```

- [ ] **Step 2:** `flutter test test/realtime_test.dart`. Hasil yang diharapkan: FAIL.
- [ ] **Step 3: Implementasi `Realtime`.** Shell memanggil `realtime.mulai()` setelah login.
- [ ] **Step 4: Implementasi `OrderListScreen`** (mockup-07):
  - `TabBar` Berlangsung/Selesai/Dibatalkan → `GET /order?tab=`
  - kartu: `#id`, `tanggalJam(createdAt)`, `rupiah(totalBayar)`, per pengiriman `BadgeMode` + `labelStatus` + `jumlahProduk produk`, dan foto 3 item
  - tombol `Beli lagi` (tab Selesai/Dibatalkan)
  - tombol `Beri ulasan` (Selesai dan `!sudahDiulas`) → `/ulasan/<id>`
  - tap kartu → `/order/<id>`
  - muat ulang tab aktif saat event `order` atau `tersambung`
- [ ] **Step 5: Implementasi `OrderDetailScreen`** (mockup-05):
  - status order + `alasanBatal`
  - bila `MENUNGGU_PEMBAYARAN`: tombol `Bayar sekarang` → `/bayar/<id>`
  - per pengiriman: `BadgeMode`, progres langkah
    - Instan/Same-day: Diterima → Dikemas → Diantar → Tiba
    - Jadwal: Dijadwalkan → Dikemas → Diantar → Tiba
    - langkah yang ada di `riwayat` ditandai beserta jamnya; `eta`/slot; kartu kurir (nama, kendaraan, plat, ★rating) bila `kurir != null`; item
  - alamat dan catatan, rincian (`rincian.*` + `Kamu hemat`), info pembayaran
  - `Batalkan` (bila `bisaBatal`, dialog alasan opsional → `POST /order/:id/batal`)
  - `Beri ulasan` (bila `bisaUlas`)
  - `Beli lagi` → `POST /order/:id/beli-lagi` → SnackBar `{ditambah} produk masuk keranjang` + `· {dilewati.join(', ')} tidak tersedia` bila ada, lalu `keranjang.muat()` dan `go('/keranjang')`
  - muat ulang saat event `order` dengan `orderId == id` atau `tersambung`
- [ ] **Step 6:** `flutter test`. Hasil yang diharapkan: PASS.
- [ ] **Step 7: Commit** `feat(mobile): order, status real-time, beli lagi`.

### Task 11: Ulasan dan Profil

**Files:**
- Create: `lib/screens/ulasan.dart`. Modify: `lib/screens/profil.dart`

**Interfaces:**
- Consumes: `OrderDetail` (pengiriman dengan kurir), `Sesi.setPelanggan`, `Sesi.keluar`, `Faq`, `AlamatListScreen` (Task 4).
- Produces: `UlasanScreen(String orderId)`, `ProfilScreen()`, `FaqScreen()`.

- [ ] **Step 1: Implementasi `UlasanScreen`:**
  - `GET /order/:id`
  - `Bintang` 1–5 untuk pesanan (wajib) dan untuk setiap pengiriman ber-kurir (wajib, label `Kurir {nama} · Pengiriman {noUrut}`)
  - komentar opsional, maks 300, dengan penghitung karakter
  - `Kirim` nonaktif sampai semua bintang terisi, lalu `POST /ulasan {orderId, ratingPesanan, komentar, kurir:[{pengirimanId, rating}]}` → SnackBar `Terima kasih atas ulasannya` → `go('/order/<id>')`
- [ ] **Step 2: Implementasi `ProfilScreen`:**
  - `GET /profil`: nama, noHp (tidak bisa diubah), email
  - `Ubah profil` (dialog nama min 2, email opsional) → `PATCH /profil` → `sesi.setPelanggan`
  - menu: `Alamat saya` → `/alamat`, `FAQ` → `/faq` (`GET /faq`, `ExpansionTile` pertanyaan/jawaban), `Keluar` dengan konfirmasi → `sesi.keluar()`
- [ ] **Step 3: Verifikasi.** `flutter analyze` bersih, `flutter test` PASS.
- [ ] **Step 4: Commit** `feat(mobile): ulasan dan profil`.

### Task 12: Verifikasi end-to-end, APK, dokumen

**Files:**
- Modify: `README.md` (root: bagian `groceries-mobile`), `groceries-be/docs/KEPUTUSAN.md` (keputusan login tanpa OTP + `Image.network`)

- [ ] **Step 1: Jalankan stack lokal.**
  - Buka SSH tunnel DB/MinIO (lihat README), lalu `preview_start api` dan `preview_start mobile`.
  - Cek `GET http://localhost:4000/api/health` mengembalikan 200.
- [ ] **Step 2: E2E di browser (viewport mobile 375×812)** dengan `081200000002`:
  1. Masuk. Beranda tampil dengan alamat.
  2. Ganti mode. Tambah 1 produk Instan dan 1 produk Jadwal.
  3. Keranjang menampilkan 2 grup.
  4. Pasang voucher.
  5. Checkout: pilih slot, lalu metode QRIS.
  6. Bayar simulasi. Status menjadi `Diterima`.
  7. Di dashboard admin lokal (`pnpm -C groceries-web dev`, login dilakukan Rido), ubah status pengiriman ke Dikemas lalu Diantar. Layar detail order berubah tanpa refresh (≤10 detik).
  8. Batal pada order lain berhasil.
  9. Beli lagi mengisi keranjang.
  10. Setelah semua pengiriman Selesai, ulasan terkirim.

  Bersihkan data uji bila perlu. DB dipakai bersama produksi.
- [ ] **Step 3: Cek `081200000001`** (pengguna baru): isian nama muncul, lalu layar alamat pertama, lalu beranda.
- [ ] **Step 4: APK.** Prasyarat: Rido sudah menjalankan `flutter doctor --android-licenses`.
  - `flutter build apk --release` (default ke API produksi). Hasil yang diharapkan: `build/app/outputs/flutter-apk/app-release.apk` ada.
  - Pasang di emulator `cyberwatch` dengan build debug ke API lokal: `flutter run -d emulator-5554 --dart-define=API_URL=http://10.0.2.2:4000/api`. Ulangi langkah 1–6 E2E.
- [ ] **Step 5: Dokumen.**
  - Tambahkan bagian `groceries-mobile` di README: cara jalan (web dan emulator), `API_URL`, dan build APK.
  - Catat di `KEPUTUSAN.md`: login tanpa OTP (alasan dan konsekuensi, dari spec Keputusan 1) dan penggantian `cached_network_image`.
- [ ] **Step 6: Final.** `flutter analyze` bersih dan `flutter test` semua PASS. Commit `docs(mobile): cara jalan dan keputusan`. Tanya Rido sebelum push dan sebelum mengirim APK.
