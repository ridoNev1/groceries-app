// Integration test NFR-05: KS1, KS2, alur belanja ujung ke ujung, balapan unit terakhir,
// kedaluwarsa 15 menit, dan pembatalan admin dengan refund simulasi.
import type { FastifyInstance } from "fastify";
import type { Db } from "../src/db";
import { kedaluwarsakan } from "../src/services/order";
import { fixture, kosongkan, loginAdmin, pelanggan, setJam, siapkan } from "./setup";

const TGL = "2026-11-26";
let app: FastifyInstance;
let db: Db;
let f: Awaited<ReturnType<typeof fixture>>;
let admin: Record<string, string>;

beforeAll(async () => {
  ({ app, db } = await siapkan());
});
afterAll(async () => {
  jest.useRealTimers();
  await app.close();
  await db.$disconnect();
});
beforeEach(async () => {
  setJam(`${TGL}T10:00:00`);
  await kosongkan(db);
  f = await fixture(db, TGL);
  admin = await loginAdmin(app);
});

const stok = async (produkId: number) => db.stokHub.findUniqueOrThrow({ where: { produkId_hubId: { produkId, hubId: f.hub.id } } });

describe("KS1 & KS2: mode pengiriman per produk", () => {
  test("KS1: toggle tersimpan setelah halaman dibuka ulang, dan tercatat di log (BR-31)", async () => {
    const r = await app.inject({ method: "PATCH", url: `/api/admin/produk/${f.mi.id}/mode`, headers: admin, payload: { mode: "INSTAN", nilai: false } });
    expect(r.statusCode).toBe(200);
    const ulang = await app.inject({ method: "GET", url: `/api/admin/produk/${f.mi.id}`, headers: admin });
    expect(ulang.json().modeInstan).toBe(false);
    expect(ulang.json().logMode[0]).toMatchObject({ mode: "INSTAN", nilaiLama: true, nilaiBaru: false });
  });

  test("KS2: produk dengan Instan mati tidak tampil di katalog Instan dan masuk mode tercepat lain", async () => {
    await app.inject({ method: "PATCH", url: `/api/admin/produk/${f.mi.id}/mode`, headers: admin, payload: { mode: "INSTAN", nilai: false } });
    const p = await pelanggan(app, "081200000011", f.kecamatan.id);
    const kat = await app.inject({ method: "GET", url: "/api/katalog?mode=INSTAN", headers: p });
    const nama = kat.json().produk.map((x: { nama: string }) => x.nama);
    expect(nama).not.toContain("Indomie Goreng");
    expect(nama).not.toContain("Teh Botol 1 krat");
    const add = await app.inject({ method: "POST", url: "/api/keranjang", headers: p, payload: { produkId: f.mi.id, modeTab: "INSTAN" } });
    expect(add.json().mode).toBe("SAMEDAY"); // BR-12
  });

  test("BR-03: Instan tidak bisa dinyalakan untuk produk besar/beku", async () => {
    const r = await app.inject({ method: "PATCH", url: `/api/admin/produk/${f.krat.id}/mode`, headers: admin, payload: { mode: "INSTAN", nilai: true } });
    expect(r.statusCode).toBe(400);
    expect(r.json().message).toMatch(/besar\/beku/);
  });

  test("BR-02: mematikan mode terakhir produk aktif ditolak", async () => {
    await app.inject({ method: "PATCH", url: `/api/admin/produk/${f.krat.id}/mode`, headers: admin, payload: { mode: "SAMEDAY", nilai: false } });
    const r = await app.inject({ method: "PATCH", url: `/api/admin/produk/${f.krat.id}/mode`, headers: admin, payload: { mode: "JADWAL", nilai: false } });
    expect(r.statusCode).toBe(400);
  });

  test("BR-32: mode dimatikan setelah masuk keranjang → item ditandai, checkout ditolak", async () => {
    const p = await pelanggan(app, "081200000012", f.kecamatan.id);
    await app.inject({ method: "POST", url: "/api/keranjang", headers: p, payload: { produkId: f.mi.id, modeTab: "INSTAN", jumlah: 4 } });
    await app.inject({ method: "PATCH", url: `/api/admin/produk/${f.mi.id}/mode`, headers: admin, payload: { mode: "INSTAN", nilai: false } });
    const k = await app.inject({ method: "GET", url: "/api/keranjang", headers: p });
    expect(k.json().grup[0].item[0].masalah).toMatch(/Tidak tersedia/);
    const o = await app.inject({ method: "POST", url: "/api/order", headers: p, payload: { metode: "QRIS" } });
    expect(o.statusCode).toBe(400);
  });
});

describe("Alur belanja ujung ke ujung", () => {
  test("keranjang multi-mode + voucher → order → bayar → papan → kurir → selesai → ulasan", async () => {
    const p = await pelanggan(app, "081200000021", f.kecamatan.id);
    await app.inject({ method: "POST", url: "/api/keranjang", headers: p, payload: { produkId: f.mi.id, modeTab: "INSTAN", jumlah: 2 } });
    await app.inject({ method: "POST", url: "/api/keranjang", headers: p, payload: { produkId: f.krat.id, modeTab: "INSTAN", jumlah: 1 } }); // → Same-day
    const v = await app.inject({ method: "PUT", url: "/api/keranjang/voucher", headers: p, payload: { kode: "baru10" } });
    expect(v.statusCode).toBe(200);
    const k = v.json();
    expect(k.grup.map((g: { mode: string }) => g.mode)).toEqual(["INSTAN", "SAMEDAY"]);
    expect(k.ringkasan).toMatchObject({ subtotal: 128000, totalOngkir: 0, potonganVoucher: 10000, totalBayar: 118000 }); // BR-13, BR-37

    const o = await app.inject({ method: "POST", url: "/api/order", headers: p, payload: { metode: "QRIS" } });
    expect(o.statusCode).toBe(200);
    const orderId = o.json().id as string;
    expect((await stok(f.mi.id)).reservasi).toBe(2); // BR-36: reservasi saat dibuat
    expect((await db.voucher.findUniqueOrThrow({ where: { id: f.voucher.id } })).terpakai).toBe(1);

    // Belum lunas → belum di papan.
    let papan = await app.inject({ method: "GET", url: "/api/admin/papan", headers: admin });
    expect(papan.json().jumlah.SEMUA).toBe(0);

    const bayar = await app.inject({ method: "POST", url: `/api/pembayaran/${orderId}/simulasi`, headers: p, payload: { aksi: "bayar" } });
    expect(bayar.json().pembayaran.status).toBe("LUNAS");
    expect(await stok(f.mi.id)).toMatchObject({ stok: 48, reservasi: 0 }); // berkurang saat Lunas

    papan = await app.inject({ method: "GET", url: "/api/admin/papan", headers: admin });
    expect(papan.json().jumlah.SEMUA).toBe(2);
    const instan = await db.pengiriman.findFirstOrThrow({ where: { orderId, mode: "INSTAN" } });

    const maju = (status: string, extra = {}) => app.inject({ method: "PATCH", url: `/api/admin/pengiriman/${instan.id}/status`, headers: admin, payload: { status, ...extra } });
    expect((await maju("DIANTAR")).statusCode).toBe(400); // BR-29: tidak boleh lompat
    expect((await maju("DIKEMAS")).statusCode).toBe(200);
    expect((await maju("SIAP_DIAMBIL")).statusCode).toBe(200);
    expect((await maju("DIANTAR")).json().message).toMatch(/Pilih kurir/);
    expect((await maju("DIANTAR", { kurirId: f.kurir[0].id })).statusCode).toBe(200);
    expect((await db.kurir.findUniqueOrThrow({ where: { id: f.kurir[0].id } })).status).toBe("SEDANG_ANTAR");

    // Pelanggan tidak bisa batal setelah Dikemas (BR-41).
    const batal = await app.inject({ method: "POST", url: `/api/order/${orderId}/batal`, headers: p, payload: {} });
    expect(batal.statusCode).toBe(400);

    // Status pelanggan terpetakan + kartu kurir muncul (BR-19, FC-09).
    const detail = (await app.inject({ method: "GET", url: `/api/order/${orderId}`, headers: p })).json();
    expect(detail.pengiriman[0]).toMatchObject({ status: "DIANTAR", kurir: { nama: "Kurir A" } });
    expect(detail.rincian.hemat).toBe(10000 + 19000);

    expect((await maju("SELESAI")).statusCode).toBe(200);
    expect((await db.kurir.findUniqueOrThrow({ where: { id: f.kurir[0].id } })).status).toBe("TERSEDIA");

    // Ulasan hanya setelah semua pengiriman selesai (BR-42).
    const terlalucepat = await app.inject({ method: "POST", url: "/api/ulasan", headers: p, payload: { orderId, ratingPesanan: 5 } });
    expect(terlalucepat.statusCode).toBe(400);
    const sameday = await db.pengiriman.findFirstOrThrow({ where: { orderId, mode: "SAMEDAY" } });
    for (const s of ["DIKEMAS", "SIAP_DIAMBIL"]) await app.inject({ method: "PATCH", url: `/api/admin/pengiriman/${sameday.id}/status`, headers: admin, payload: { status: s } });
    await app.inject({ method: "PATCH", url: `/api/admin/pengiriman/${sameday.id}/status`, headers: admin, payload: { status: "DIANTAR", kurirId: f.kurir[1].id } });
    await app.inject({ method: "PATCH", url: `/api/admin/pengiriman/${sameday.id}/status`, headers: admin, payload: { status: "SELESAI" } });
    const ulas = await app.inject({
      method: "POST",
      url: "/api/ulasan",
      headers: p,
      payload: { orderId, ratingPesanan: 5, komentar: "Mantap", kurir: [{ pengirimanId: instan.id, rating: 4 }, { pengirimanId: sameday.id, rating: 5 }] },
    });
    expect(ulas.statusCode).toBe(200);
    expect(ulas.json().bisaUlas).toBe(false);
    const dua = await app.inject({ method: "POST", url: "/api/ulasan", headers: p, payload: { orderId, ratingPesanan: 1, kurir: [] } });
    expect(dua.statusCode).toBe(400);
  });

  test("BR-14: Jadwal wajib slot; slot < 1 jam lagi ditolak", async () => {
    const p = await pelanggan(app, "081200000022", f.kecamatan.id);
    await app.inject({ method: "POST", url: "/api/keranjang", headers: p, payload: { produkId: f.krat.id, modeTab: "JADWAL" } });
    expect((await app.inject({ method: "POST", url: "/api/order", headers: p, payload: { metode: "VIRTUAL_ACCOUNT" } })).statusCode).toBe(400);
    const slot = (await app.inject({ method: "GET", url: `/api/slot?tanggal=${TGL}`, headers: p })).json().slot;
    expect(slot.find((s: { jamMulai: string }) => s.jamMulai === "10:00").bisa).toBe(false);
    const ok = slot.find((s: { jamMulai: string }) => s.jamMulai === "13:00");
    const o = await app.inject({ method: "POST", url: "/api/order", headers: p, payload: { metode: "VIRTUAL_ACCOUNT", slotId: ok.id } });
    expect(o.statusCode).toBe(200);
    expect((await db.slotJadwal.findUniqueOrThrow({ where: { id: ok.id } })).terisi).toBe(1);
  });

  test("FC-03: slot bergulir — tanggal tanpa baris seed tetap bisa dipilih", async () => {
    const p = await pelanggan(app, "081200000025", f.kecamatan.id);
    const r = (await app.inject({ method: "GET", url: "/api/slot?tanggal=2026-12-02", headers: p })).json();
    expect(r.slot.every((s: { id: number | null; bisa: boolean }) => s.id !== null && s.bisa)).toBe(true);
  });

  test("CORS: origin yang diizinkan boleh PUT/PATCH/DELETE", async () => {
    const origin = (process.env.CORS_ORIGIN ?? "").split(",")[0];
    const r = await app.inject({ method: "OPTIONS", url: "/api/keranjang/voucher", headers: { origin, "access-control-request-method": "PUT" } });
    expect(r.headers["access-control-allow-methods"]).toMatch(/PUT.*PATCH.*DELETE|PUT,PATCH,DELETE/);
  });

  test("BR-38: setelah 21.30 order Instan ditolak", async () => {
    const p = await pelanggan(app, "081200000023", f.kecamatan.id);
    await app.inject({ method: "POST", url: "/api/keranjang", headers: p, payload: { produkId: f.mi.id, modeTab: "INSTAN" } });
    setJam(`${TGL}T21:45:00`);
    const o = await app.inject({ method: "POST", url: "/api/order", headers: p, payload: { metode: "QRIS" } });
    expect(o.statusCode).toBe(400);
  });
});

describe("Stok & pembayaran", () => {
  test("dua pelanggan membeli unit terakhir bersamaan → hanya satu order berhasil", async () => {
    const a = await pelanggan(app, "081200000031", f.kecamatan.id);
    const b = await pelanggan(app, "081200000032", f.kecamatan.id);
    for (const h of [a, b]) await app.inject({ method: "POST", url: "/api/keranjang", headers: h, payload: { produkId: f.langka.id, modeTab: "INSTAN" } });
    const hasil = await Promise.all([a, b].map((h) => app.inject({ method: "POST", url: "/api/order", headers: h, payload: { metode: "EWALLET" } })));
    expect(hasil.map((r) => r.statusCode).sort()).toEqual([200, 409]);
    expect(await stok(f.langka.id)).toMatchObject({ stok: 1, reservasi: 1 });
  });

  test("tidak dibayar 15 menit → Kedaluwarsa, stok & kuota voucher kembali", async () => {
    const p = await pelanggan(app, "081200000041", f.kecamatan.id);
    await app.inject({ method: "POST", url: "/api/keranjang", headers: p, payload: { produkId: f.mi.id, modeTab: "INSTAN", jumlah: 4 } });
    await app.inject({ method: "PUT", url: "/api/keranjang/voucher", headers: p, payload: { kode: "BARU10" } });
    const o = await app.inject({ method: "POST", url: "/api/order", headers: p, payload: { metode: "QRIS" } });
    const id = o.json().id;
    expect(await kedaluwarsakan(db, new Date(`${TGL}T10:14:00`))).toBe(0);
    expect(await kedaluwarsakan(db, new Date(`${TGL}T10:16:00`))).toBe(1);
    const order = await db.order.findUniqueOrThrow({ where: { id }, include: { pembayaran: true } });
    expect(order.status).toBe("KEDALUWARSA");
    expect(order.pembayaran!.status).toBe("KEDALUWARSA");
    expect((await stok(f.mi.id)).reservasi).toBe(0);
    expect((await db.voucher.findUniqueOrThrow({ where: { id: f.voucher.id } })).terpakai).toBe(0);
    setJam(`${TGL}T10:16:00`);
    const bayar = await app.inject({ method: "POST", url: `/api/pembayaran/${id}/simulasi`, headers: p, payload: { aksi: "bayar" } });
    expect(bayar.statusCode).toBe(400);
  });

  test("admin membatalkan order Lunas (BR-26) → refund simulasi, stok kembali, alasan wajib", async () => {
    const p = await pelanggan(app, "081200000051", f.kecamatan.id);
    await app.inject({ method: "POST", url: "/api/keranjang", headers: p, payload: { produkId: f.mi.id, modeTab: "INSTAN", jumlah: 3 } });
    const id = (await app.inject({ method: "POST", url: "/api/order", headers: p, payload: { metode: "QRIS" } })).json().id;
    await app.inject({ method: "POST", url: `/api/pembayaran/${id}/simulasi`, headers: p, payload: { aksi: "bayar" } });
    expect((await stok(f.mi.id)).stok).toBe(47);
    expect((await app.inject({ method: "POST", url: `/api/admin/order/${id}/batal`, headers: admin, payload: { alasan: "Lainnya" } })).statusCode).toBe(400);
    const r = await app.inject({ method: "POST", url: `/api/admin/order/${id}/batal`, headers: admin, payload: { alasan: "Stok habis" } });
    expect(r.statusCode).toBe(200);
    const o = await db.order.findUniqueOrThrow({ where: { id }, include: { pembayaran: true, pengiriman: true } });
    expect(o).toMatchObject({ status: "DIBATALKAN", dibatalkanOleh: "ADMIN", alasanBatal: "Stok habis" });
    expect(o.pembayaran!.status).toBe("DIKEMBALIKAN");
    expect(o.pengiriman.every((x) => x.status === "DIBATALKAN")).toBe(true);
    expect((await stok(f.mi.id)).stok).toBe(50);
  });

  test("OTP salah 3 kali → harus minta kode baru", async () => {
    await app.inject({ method: "POST", url: "/api/auth/otp", payload: { noHp: "081200000061" } });
    for (let i = 0; i < 3; i++) await app.inject({ method: "POST", url: "/api/auth/verifikasi", payload: { noHp: "081200000061", kode: "000000" } });
    const r = await app.inject({ method: "POST", url: "/api/auth/verifikasi", payload: { noHp: "081200000061", kode: "000000" } });
    expect(r.json().message).toMatch(/Minta kode baru/);
  });

  test("tanpa login katalog tidak bisa dibuka (FC-11)", async () => {
    expect((await app.inject({ method: "GET", url: "/api/katalog" })).statusCode).toBe(401);
  });
});
