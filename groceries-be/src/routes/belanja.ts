// Keranjang, voucher, order, pembayaran simulasi, ulasan (FC-06–10, FC-12).
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import type { Db } from "../db";
import { auth, parse, tidakAda, tolak, zInt } from "../http";
import { cekVoucher, statusVoucher } from "../rules/harga";
import { modeAktif, modeUntukKeranjang } from "../rules/produk";
import { pelangganBolehBatal, statusUntukPelanggan } from "../rules/status";
import { includeKartu, kartuProduk, penggunaBaru, sesiFlashAktif, alamatAktif } from "../services/katalog";
import { ambilKeranjang, lihatKeranjang, voucherData } from "../services/keranjang";
import { batalkanOrder, bayarSimulasi, buatOrder } from "../services/order";

const zMode = z.enum(["INSTAN", "SAMEDAY", "JADWAL"]);

/** Detail order untuk pelanggan (FC-09): status terpetakan BR-19, kurir setelah Diantar, hemat BR-20. */
export async function detailOrderPelanggan(db: Db, orderId: string, pelangganId: number) {
  const o = await db.order.findFirst({
    where: { id: orderId, pelangganId },
    include: {
      alamat: { include: { kecamatan: true } },
      hub: { select: { id: true, nama: true } },
      pembayaran: true,
      voucher: { select: { kode: true, nama: true } },
      ulasan: { include: { ratingKurir: true } },
      pengiriman: {
        orderBy: { noUrut: "asc" },
        include: { item: { include: { produk: { select: { id: true, nama: true, foto: true, berat: true } } } }, riwayat: { orderBy: { waktu: "asc" } }, kurir: true, slot: true },
      },
    },
  });
  if (!o) throw tidakAda("Order");
  const kurirIds = o.pengiriman.flatMap((p) => (p.kurirId ? [p.kurirId] : []));
  const rating = await db.ratingKurir.groupBy({ by: ["kurirId"], _avg: { rating: true }, where: { kurirId: { in: kurirIds } } });
  const ratingMap = new Map(rating.map((r) => [r.kurirId, r._avg.rating]));
  const diskonProduk = o.totalDiskon - o.potonganVoucher;
  return {
    id: o.id,
    status: o.status,
    createdAt: o.createdAt,
    lunasAt: o.lunasAt,
    alasanBatal: o.alasanBatal,
    dibatalkanOleh: o.dibatalkanOleh,
    alamat: { label: o.alamat.label, alamatLengkap: o.alamat.alamatLengkap, kecamatan: o.alamat.kecamatan.nama, namaPenerima: o.alamat.namaPenerima, noHp: o.alamat.noHp },
    hub: o.hub,
    catatanKurir: o.catatanKurir,
    pembayaran: o.pembayaran,
    voucher: o.voucher,
    rincian: {
      subtotal: o.subtotal,
      ongkir: o.totalOngkir,
      ongkirDigratiskan: o.ongkirDigratiskan,
      potonganVoucher: o.potonganVoucher,
      diskonProduk,
      totalBayar: o.totalBayar,
      hemat: diskonProduk + o.ongkirDigratiskan + o.potonganVoucher,
    },
    pengiriman: o.pengiriman.map((p) => ({
      id: p.id,
      noUrut: p.noUrut,
      mode: p.mode,
      status: statusUntukPelanggan(p.status),
      eta: p.eta,
      batch: p.batch,
      slot: p.slot ? { tanggal: p.slot.tanggal, jamMulai: p.slot.jamMulai, jamSelesai: p.slot.jamSelesai } : null,
      ongkir: p.ongkir,
      riwayat: p.riwayat.map((r) => ({ status: statusUntukPelanggan(r.status), waktu: r.waktu })),
      // Kartu kurir muncul setelah Diantar; telepon saja, tanpa chat (FC-09).
      kurir:
        p.kurir && (p.status === "DIANTAR" || p.status === "SELESAI")
          ? { nama: p.kurir.nama, noHp: p.kurir.noHp, kendaraan: p.kurir.kendaraan, plat: p.kurir.plat, rating: ratingMap.get(p.kurir.id) ?? null }
          : null,
      item: p.item.map((i) => ({ produkId: i.produkId, nama: i.produk.nama, foto: (i.produk.foto as string[])[0] ?? null, berat: i.produk.berat, jumlah: i.jumlah, hargaNormal: i.hargaNormal, hargaJual: i.hargaJual })),
    })),
    bisaBatal: pelangganBolehBatal(o, o.pengiriman),
    bisaUlas: !o.ulasan && o.status === "LUNAS" && o.pengiriman.every((p) => p.status === "SELESAI"), // BR-42
    ulasan: o.ulasan,
  };
}

export const ruteBelanja: FastifyPluginAsync = async (app) => {
  const db = app.db;
  app.addHook("preHandler", app.wajibPelanggan);

  // ---------- Keranjang ----------
  app.get("/keranjang", async (req) => lihatKeranjang(db, auth(req).sub));

  // Tambah: masuk ke mode tab aktif, atau mode tercepat yang tersedia (BR-12).
  app.post("/keranjang", async (req) => {
    const body = parse(z.object({ produkId: zInt, modeTab: zMode, jumlah: zInt.min(1).max(99).default(1) }), req.body);
    const pelangganId = auth(req).sub;
    const alamat = await alamatAktif(db, pelangganId);
    if (!alamat) throw tolak("Tambahkan alamat pengiriman dulu");
    const p = await db.produk.findFirst({ where: { id: body.produkId, status: "AKTIF" }, include: includeKartu(alamat.kecamatan.hubId) });
    if (!p) throw tidakAda("Produk");
    const mode = modeUntukKeranjang(p, body.modeTab);
    if (!mode) throw tolak("Produk ini belum bisa dikirim");
    const kartu = kartuProduk(p, !!(await sesiFlashAktif(db)));
    const k = await ambilKeranjang(db, pelangganId);
    const ada = await db.itemKeranjang.findUnique({ where: { keranjangId_produkId_mode: { keranjangId: k.id, produkId: p.id, mode } } });
    const total = (ada?.jumlah ?? 0) + body.jumlah;
    if (total > kartu.stok) throw tolak(kartu.stok === 0 ? "Stok habis" : `Stok tersisa ${kartu.stok}`); // BR-11
    await db.itemKeranjang.upsert({
      where: { keranjangId_produkId_mode: { keranjangId: k.id, produkId: p.id, mode } },
      create: { keranjangId: k.id, produkId: p.id, mode, jumlah: total },
      update: { jumlah: total },
    });
    return { mode, keranjang: await lihatKeranjang(db, pelangganId) };
  });

  // Ubah jumlah (0 = hapus). Mode tidak bisa dipindah (6.3).
  app.patch("/keranjang", async (req) => {
    const body = parse(z.object({ produkId: zInt, mode: zMode, jumlah: zInt.min(0).max(99) }), req.body);
    const pelangganId = auth(req).sub;
    const k = await ambilKeranjang(db, pelangganId);
    const key = { keranjangId_produkId_mode: { keranjangId: k.id, produkId: body.produkId, mode: body.mode } };
    if (body.jumlah === 0) await db.itemKeranjang.deleteMany({ where: { keranjangId: k.id, produkId: body.produkId, mode: body.mode } });
    else {
      const alamat = await alamatAktif(db, pelangganId);
      const s = alamat ? await db.stokHub.findUnique({ where: { produkId_hubId: { produkId: body.produkId, hubId: alamat.kecamatan.hubId } } }) : null;
      const tersedia = s ? s.stok - s.reservasi : 0;
      if (body.jumlah > tersedia) throw tolak(`Stok tersisa ${Math.max(0, tersedia)}`);
      await db.itemKeranjang.update({ where: key, data: { jumlah: body.jumlah } });
    }
    return lihatKeranjang(db, pelangganId);
  });

  // ---------- Voucher (FC-08) ----------
  app.get("/voucher", async (req) => {
    const pelangganId = auth(req).sub;
    const now = new Date();
    const [k, list, baru] = await Promise.all([lihatKeranjang(db, pelangganId, now), db.voucher.findMany({ where: { status: "TERBIT", mulai: { lte: now }, berakhir: { gte: now } } }), penggunaBaru(db, pelangganId)]);
    const subtotalPerMode = k.ringkasan?.subtotalPerMode ?? {};
    const hasil = list
      .filter((v) => statusVoucher(v, now) === "AKTIF")
      .map((v) => {
        const c = cekVoucher(voucherData(v), { subtotalPerMode, penggunaBaru: baru, now });
        return { id: v.id, kode: v.kode, nama: v.nama, tipe: v.tipe, nilai: v.nilai, maksPotongan: v.maksPotongan, minBelanja: v.minBelanja, modeBerlaku: v.modeBerlaku, berakhir: v.berakhir, khususPenggunaBaru: v.khususPenggunaBaru, ...c };
      });
    return { dipakai: k.voucher, bisaDipakai: hasil.filter((v) => v.bisa), belumMemenuhi: hasil.filter((v) => !v.bisa) };
  });

  app.post("/voucher/validasi", async (req) => {
    const { kode } = parse(z.object({ kode: z.string().trim().toUpperCase().min(1) }), req.body);
    const pelangganId = auth(req).sub;
    const v = await db.voucher.findUnique({ where: { kode } });
    if (!v || v.status === "DRAFT") throw tolak("Kode voucher tidak ditemukan");
    const k = await lihatKeranjang(db, pelangganId);
    const c = cekVoucher(voucherData(v), { subtotalPerMode: k.ringkasan?.subtotalPerMode ?? {}, penggunaBaru: await penggunaBaru(db, pelangganId), now: new Date() });
    return { kode: v.kode, nama: v.nama, ...c };
  });

  // Satu voucher per order: memilih voucher lain menggantikan yang lama (BR-18).
  app.put("/keranjang/voucher", async (req) => {
    const { kode } = parse(z.object({ kode: z.string().trim().toUpperCase().nullable() }), req.body);
    const pelangganId = auth(req).sub;
    const k = await ambilKeranjang(db, pelangganId);
    if (kode === null) {
      await db.keranjang.update({ where: { id: k.id }, data: { voucherId: null } });
      return lihatKeranjang(db, pelangganId);
    }
    const v = await db.voucher.findUnique({ where: { kode } });
    if (!v || v.status === "DRAFT") throw tolak("Kode voucher tidak ditemukan");
    const view = await lihatKeranjang(db, pelangganId);
    const c = cekVoucher(voucherData(v), { subtotalPerMode: view.ringkasan?.subtotalPerMode ?? {}, penggunaBaru: await penggunaBaru(db, pelangganId), now: new Date() });
    if (!c.bisa) throw tolak(c.alasan);
    await db.keranjang.update({ where: { id: k.id }, data: { voucherId: v.id } });
    return lihatKeranjang(db, pelangganId);
  });

  // ---------- Order ----------
  app.post("/order", async (req) => {
    const body = parse(
      z.object({ metode: z.enum(["QRIS", "EWALLET", "VIRTUAL_ACCOUNT"]), slotId: zInt.nullable().optional(), catatanKurir: z.string().trim().max(255).optional() }),
      req.body,
    );
    const o = await buatOrder(db, auth(req).sub, body);
    return { id: o.id, totalBayar: o.totalBayar, pembayaran: o.pembayaran };
  });

  app.get("/order", async (req) => {
    const q = parse(z.object({ tab: z.enum(["berlangsung", "selesai", "dibatalkan"]).default("berlangsung") }), req.query);
    const pelangganId = auth(req).sub;
    const orders = await db.order.findMany({
      where: { pelangganId },
      include: { pengiriman: { include: { item: { include: { produk: { select: { nama: true, foto: true } } } } }, orderBy: { noUrut: "asc" } }, ulasan: { select: { id: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    const tabOf = (o: (typeof orders)[number]) =>
      o.status === "KEDALUWARSA" || o.status === "DIBATALKAN" ? "dibatalkan" : o.pengiriman.every((p) => p.status === "SELESAI") ? "selesai" : "berlangsung";
    return orders
      .filter((o) => tabOf(o) === q.tab)
      .map((o) => ({
        id: o.id,
        status: o.status,
        createdAt: o.createdAt,
        totalBayar: o.totalBayar,
        sudahDiulas: !!o.ulasan,
        pengiriman: o.pengiriman.map((p) => ({
          id: p.id,
          mode: p.mode,
          status: statusUntukPelanggan(p.status),
          eta: p.eta,
          jumlahProduk: p.item.reduce((s, i) => s + i.jumlah, 0),
          item: p.item.slice(0, 3).map((i) => ({ nama: i.produk.nama, foto: (i.produk.foto as string[])[0] ?? null })),
        })),
      }));
  });

  app.get("/order/:id", async (req) => {
    const { id } = parse(z.object({ id: z.string() }), req.params);
    return detailOrderPelanggan(db, id, auth(req).sub);
  });

  app.post("/order/:id/batal", async (req) => {
    const { id } = parse(z.object({ id: z.string() }), req.params);
    const { alasan } = parse(z.object({ alasan: z.string().trim().min(1).max(255).default("Dibatalkan pelanggan") }), req.body ?? {});
    await batalkanOrder(db, id, { pelangganId: auth(req).sub }, alasan);
    return detailOrderPelanggan(db, id, auth(req).sub);
  });

  // Beli lagi: harga & ketersediaan saat ini; item habis/mode mati dilewati (BR-21).
  app.post("/order/:id/beli-lagi", async (req) => {
    const { id } = parse(z.object({ id: z.string() }), req.params);
    const pelangganId = auth(req).sub;
    const o = await db.order.findFirst({ where: { id, pelangganId }, include: { pengiriman: { include: { item: true } } } });
    if (!o) throw tidakAda("Order");
    const alamat = await alamatAktif(db, pelangganId);
    if (!alamat) throw tolak("Tambahkan alamat pengiriman dulu");
    const k = await ambilKeranjang(db, pelangganId);
    const dilewati: string[] = [];
    let ditambah = 0;
    for (const p of o.pengiriman)
      for (const it of p.item) {
        const pr = await db.produk.findUnique({ where: { id: it.produkId }, include: { stok: { where: { hubId: alamat.kecamatan.hubId } } } });
        const tersedia = pr?.stok[0] ? pr.stok[0].stok - pr.stok[0].reservasi : 0;
        if (!pr || pr.status !== "AKTIF" || !modeAktif(pr).includes(p.mode) || tersedia <= 0) {
          dilewati.push(pr?.nama ?? `Produk #${it.produkId}`);
          continue;
        }
        const ada = await db.itemKeranjang.findUnique({ where: { keranjangId_produkId_mode: { keranjangId: k.id, produkId: pr.id, mode: p.mode } } });
        const jumlah = Math.min(tersedia, (ada?.jumlah ?? 0) + it.jumlah);
        await db.itemKeranjang.upsert({
          where: { keranjangId_produkId_mode: { keranjangId: k.id, produkId: pr.id, mode: p.mode } },
          create: { keranjangId: k.id, produkId: pr.id, mode: p.mode, jumlah },
          update: { jumlah },
        });
        ditambah++;
      }
    return { ditambah, dilewati, keranjang: await lihatKeranjang(db, pelangganId) };
  });

  // ---------- Pembayaran simulasi (BR-15) ----------
  app.post("/pembayaran/:orderId/simulasi", async (req) => {
    const { orderId } = parse(z.object({ orderId: z.string() }), req.params);
    const { aksi } = parse(z.object({ aksi: z.enum(["bayar", "batal"]) }), req.body);
    const pelangganId = auth(req).sub;
    if (aksi === "bayar") await bayarSimulasi(db, orderId, pelangganId);
    else await batalkanOrder(db, orderId, { pelangganId }, "Dibatalkan di layar pembayaran");
    return detailOrderPelanggan(db, orderId, pelangganId);
  });

  // ---------- Ulasan (FC-12, BR-42) ----------
  app.post("/ulasan", async (req) => {
    const body = parse(
      z.object({
        orderId: z.string(),
        ratingPesanan: zInt.min(1).max(5),
        komentar: z.string().trim().max(300).optional(),
        kurir: z.array(z.object({ pengirimanId: zInt, rating: zInt.min(1).max(5) })).default([]),
      }),
      req.body,
    );
    const pelangganId = auth(req).sub;
    const o = await db.order.findFirst({ where: { id: body.orderId, pelangganId }, include: { pengiriman: true, ulasan: true } });
    if (!o) throw tidakAda("Order");
    if (o.ulasan) throw tolak("Order ini sudah diulas");
    if (o.status !== "LUNAS" || !o.pengiriman.every((p) => p.status === "SELESAI")) throw tolak("Ulasan bisa diberikan setelah semua pengiriman tiba");
    const ratingKurir = o.pengiriman
      .filter((p) => p.kurirId)
      .map((p) => {
        const r = body.kurir.find((k) => k.pengirimanId === p.id);
        if (!r) throw tolak(`Beri rating kurir untuk pengiriman ${p.noUrut}`);
        return { pengirimanId: p.id, kurirId: p.kurirId!, rating: r.rating };
      });
    await db.ulasan.create({ data: { orderId: o.id, ratingPesanan: body.ratingPesanan, komentar: body.komentar || null, ratingKurir: { create: ratingKurir } } });
    return detailOrderPelanggan(db, o.id, pelangganId);
  });
};
