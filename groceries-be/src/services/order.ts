// Siklus hidup order: buat (reservasi), bayar simulasi, kedaluwarsa, batal, pindah status papan.
// Semua perubahan stok/slot/kuota memakai UPDATE bersyarat agar aman dari balapan (FC-07 AC).
import { randomInt } from "node:crypto";
import type { Db, Tx } from "../db";
import type { MetodeBayar, Pembatal, StatusPengiriman } from "../generated/prisma/client";
import { HttpError, konflik, tidakAda, tolak } from "../http";
import { siarkanOrder } from "../realtime";
import { cekVoucher, hitungTotal } from "../rules/harga";
import { adminBolehBatal, cekPindahStatus, kurirBisaDitugaskan, pelangganBolehBatal } from "../rules/status";
import { batchBerikutnya, BATCH_SAMEDAY, hitungEta, modeBuka, slotBisaDipilih } from "../rules/waktu";
import { penggunaBaru } from "./katalog";
import { lihatKeranjang, voucherData } from "./keranjang";

export const BATAS_BAYAR_MENIT = 15;

const refSimulasi = () => `SIM-${Date.now().toString(36).toUpperCase()}${randomInt(1000, 9999)}`;

const includeOrder = { pengiriman: { include: { item: true } }, pemakaian: true } as const;

// ---------- Buat order (FC-07, seq 04a) ----------

export async function buatOrder(
  db: Db,
  pelangganId: number,
  input: { metode: MetodeBayar; slotId?: number | null; catatanKurir?: string },
  now = new Date(),
) {
  const k = await lihatKeranjang(db, pelangganId, now);
  if (!k.alamat) throw tolak("Tambahkan alamat pengiriman dulu");
  if (k.grup.length === 0) throw tolak("Keranjang masih kosong");
  if (k.adaMasalah) throw tolak("Ada item yang tidak tersedia. Periksa keranjang dulu");
  if (k.voucher && !k.voucher.bisa) throw tolak(`Voucher ${k.voucher.kode}: ${k.voucher.alasan}`);
  for (const g of k.grup) if (g.mode !== "JADWAL" && !modeBuka(g.mode, now)) throw tolak(`Mode ${g.mode} sedang tutup`);

  const adaJadwal = k.grup.some((g) => g.mode === "JADWAL");
  if (adaJadwal && !input.slotId) throw tolak("Pilih slot untuk pengiriman Jadwal"); // BR-14
  const hubId = k.alamat.hub.id;
  const keranjang = await db.keranjang.findUniqueOrThrow({ where: { pelangganId } });

  const order = await db.$transaction(async (tx) => {
    let slot = null;
    if (adaJadwal) {
      slot = await tx.slotJadwal.findUnique({ where: { id: input.slotId! } });
      if (!slot || slot.hubId !== hubId) throw tolak("Slot tidak ditemukan untuk hub ini");
      const cek = slotBisaDipilih(slot, now);
      if (!cek.bisa) throw tolak(`Slot ${slot.jamMulai}: ${cek.alasan}`);
      const n = await tx.$executeRaw`UPDATE slot_jadwal SET terisi = terisi + 1 WHERE id = ${slot.id} AND terisi < kuota`;
      if (n === 0) throw konflik("Slot baru saja penuh, pilih slot lain");
    }

    // Reservasi stok per produk (gabungan semua mode).
    const perProduk = new Map<number, number>();
    for (const g of k.grup) for (const it of g.item) perProduk.set(it.produk.id, (perProduk.get(it.produk.id) ?? 0) + it.jumlah);
    for (const [produkId, qty] of perProduk) {
      const n = await tx.$executeRaw`UPDATE stok_hub SET reservasi = reservasi + ${qty}
        WHERE produk_id = ${produkId} AND hub_id = ${hubId} AND stok - reservasi >= ${qty}`;
      if (n === 0) {
        const nama = k.grup.flatMap((g) => g.item).find((i) => i.produk.id === produkId)!.produk.nama;
        throw konflik(`Stok ${nama} tidak cukup`, { produkId });
      }
    }

    // Voucher: kuota berkurang saat order dibuat (BR-18). Cek ulang di dalam transaksi.
    let potongan = 0;
    let voucherId: number | null = null;
    if (keranjang.voucherId) {
      const v = await tx.voucher.findUniqueOrThrow({ where: { id: keranjang.voucherId } });
      const c = cekVoucher(voucherData(v), { subtotalPerMode: k.ringkasan!.subtotalPerMode, penggunaBaru: await penggunaBaru(tx, pelangganId), now });
      if (!c.bisa) throw tolak(`Voucher ${v.kode}: ${c.alasan}`);
      const n = await tx.$executeRaw`UPDATE voucher SET terpakai = terpakai + 1 WHERE id = ${v.id} AND terpakai < kuota`;
      if (n === 0) throw konflik("Kuota voucher baru saja habis");
      potongan = c.potongan;
      voucherId = v.id;
    }

    const items = k.grup.flatMap((g) => g.item.map((i) => ({ mode: g.mode, jumlah: i.jumlah, hargaJual: i.produk.hargaJual, hargaNormal: i.produk.hargaNormal })));
    const t = hitungTotal(items, potongan);
    const seq = await tx.orderSeq.create({ data: {} });
    const id = `ORD-${24900 + seq.id}`;

    const created = await tx.order.create({
      data: {
        id,
        pelangganId,
        alamatId: k.alamat!.id,
        hubId,
        subtotal: t.subtotal,
        totalDiskon: t.diskonProduk + potongan,
        potonganVoucher: potongan,
        totalOngkir: t.totalOngkir,
        ongkirDigratiskan: t.ongkirDigratiskan,
        totalBayar: t.totalBayar,
        voucherId,
        catatanKurir: input.catatanKurir ?? "",
        pengiriman: {
          create: k.grup.map((g, i) => ({
            noUrut: i + 1,
            mode: g.mode,
            ongkir: t.pengiriman.find((p) => p.mode === g.mode)!.ongkir,
            slotId: g.mode === "JADWAL" ? slot!.id : null,
            batch: g.mode === "SAMEDAY" ? batchBerikutnya(now) : null,
            eta: g.mode === "JADWAL" ? hitungEta("JADWAL", now, { slot: slot! }) : null,
            item: { create: g.item.map((it) => ({ produkId: it.produk.id, jumlah: it.jumlah, hargaNormal: it.produk.hargaNormal, hargaJual: it.produk.hargaJual })) },
          })),
        },
        pembayaran: {
          create: { metode: input.metode, jumlah: t.totalBayar, refSimulasi: refSimulasi(), batasBayar: new Date(now.getTime() + BATAS_BAYAR_MENIT * 60_000) },
        },
      },
      include: { pembayaran: true },
    });
    if (voucherId) await tx.pemakaianVoucher.create({ data: { voucherId, orderId: id, pelangganId, nilaiPotongan: potongan } });

    // Keranjang dikosongkan setelah order dibuat.
    await tx.itemKeranjang.deleteMany({ where: { keranjangId: keranjang.id } });
    await tx.keranjang.update({ where: { id: keranjang.id }, data: { voucherId: null } });
    return created;
  });
  return order;
}

// ---------- Pelepasan reservasi / pengembalian ----------

async function ambilOrderTx(tx: Tx, orderId: string) {
  const o = await tx.order.findUnique({ where: { id: orderId }, include: includeOrder });
  if (!o) throw tidakAda("Order");
  return o;
}
type OrderLengkap = Awaited<ReturnType<typeof ambilOrderTx>>;

const jumlahPerProduk = (o: OrderLengkap) => {
  const m = new Map<number, number>();
  for (const p of o.pengiriman) for (const it of p.item) m.set(it.produkId, (m.get(it.produkId) ?? 0) + it.jumlah);
  return m;
};

/** Kembalikan slot & kuota voucher (BR-18, BR-36). */
async function kembalikanSlotVoucher(tx: Tx, o: OrderLengkap) {
  for (const p of o.pengiriman) if (p.slotId) await tx.$executeRaw`UPDATE slot_jadwal SET terisi = GREATEST(terisi - 1, 0) WHERE id = ${p.slotId}`;
  if (o.voucherId) await tx.$executeRaw`UPDATE voucher SET terpakai = GREATEST(terpakai - 1, 0) WHERE id = ${o.voucherId}`;
}

/** Sebelum Lunas: lepas reservasi. */
async function lepasReservasi(tx: Tx, o: OrderLengkap) {
  for (const [produkId, qty] of jumlahPerProduk(o))
    await tx.$executeRaw`UPDATE stok_hub SET reservasi = GREATEST(reservasi - ${qty}, 0) WHERE produk_id = ${produkId} AND hub_id = ${o.hubId}`;
}

/** Sesudah Lunas: stok fisik kembali + catat mutasi. */
async function kembalikanStok(tx: Tx, o: OrderLengkap, adminId: number | null) {
  for (const [produkId, qty] of jumlahPerProduk(o)) {
    await tx.$executeRaw`UPDATE stok_hub SET stok = stok + ${qty} WHERE produk_id = ${produkId} AND hub_id = ${o.hubId}`;
    await tx.mutasiStok.create({ data: { produkId, hubId: o.hubId, jumlah: qty, alasan: "BATAL", catatan: `Batal ${o.id}`, orderId: o.id, adminId } });
  }
}

// ---------- Pembayaran simulasi (BR-15, seq 04b) ----------

export async function bayarSimulasi(db: Db, orderId: string, pelangganId: number, now = new Date()) {
  const o = await db.$transaction(async (tx) => {
    const o = await ambilOrderTx(tx, orderId);
    if (o.pelangganId !== pelangganId) throw tidakAda("Order");
    const bayar = await tx.pembayaran.findUniqueOrThrow({ where: { orderId } });
    if (bayar.status !== "MENUNGGU") throw tolak("Pembayaran ini sudah tidak menunggu");
    if (bayar.batasBayar < now) throw tolak("Batas bayar sudah lewat");
    const n = await tx.pembayaran.updateMany({ where: { id: bayar.id, status: "MENUNGGU" }, data: { status: "LUNAS", dibayarAt: now } });
    if (n.count === 0) throw konflik("Pembayaran sudah diproses");

    for (const [produkId, qty] of jumlahPerProduk(o)) {
      await tx.$executeRaw`UPDATE stok_hub SET stok = stok - ${qty}, reservasi = GREATEST(reservasi - ${qty}, 0) WHERE produk_id = ${produkId} AND hub_id = ${o.hubId}`;
      await tx.mutasiStok.create({ data: { produkId, hubId: o.hubId, jumlah: -qty, alasan: "ORDER", catatan: o.id, orderId: o.id } });
    }
    for (const p of o.pengiriman) {
      const status: StatusPengiriman = p.mode === "JADWAL" ? "DIJADWALKAN" : "BARU";
      const batch = p.mode === "SAMEDAY" ? (batchBerikutnya(now) ?? BATCH_SAMEDAY.at(-1)!) : p.batch;
      const eta = p.mode === "JADWAL" ? p.eta : hitungEta(p.mode, now, { batch });
      await tx.pengiriman.update({ where: { id: p.id }, data: { status, batch, eta, riwayat: { create: { status, waktu: now } } } });
    }
    return tx.order.update({ where: { id: orderId }, data: { status: "LUNAS", lunasAt: now } });
  });
  siarkanOrder(o);
  return o;
}

/** Sebelum Lunas: pelanggan menekan Batalkan di layar simulasi, atau 15 menit lewat. */
async function akhiriSebelumLunas(tx: Tx, o: OrderLengkap, jenis: "KEDALUWARSA" | "BATAL", oleh: Pembatal, alasan: string | null) {
  const n = await tx.pembayaran.updateMany({ where: { orderId: o.id, status: "MENUNGGU" }, data: { status: "KEDALUWARSA" } });
  if (n.count === 0) return false;
  await lepasReservasi(tx, o);
  await kembalikanSlotVoucher(tx, o);
  await tx.pengiriman.updateMany({ where: { orderId: o.id }, data: { status: "DIBATALKAN" } });
  await tx.order.update({
    where: { id: o.id },
    data: jenis === "KEDALUWARSA" ? { status: "KEDALUWARSA", dibatalkanOleh: "SISTEM", alasanBatal: "Tidak dibayar dalam 15 menit" } : { status: "DIBATALKAN", dibatalkanOleh: oleh, alasanBatal: alasan },
  });
  return true;
}

/** Job: order Menunggu pembayaran yang lewat batas menjadi Kedaluwarsa. */
export async function kedaluwarsakan(db: Db, now = new Date()) {
  const lewat = await db.pembayaran.findMany({ where: { status: "MENUNGGU", batasBayar: { lt: now } }, select: { orderId: true } });
  for (const { orderId } of lewat) {
    const o = await db.$transaction(async (tx) => {
      const o = await ambilOrderTx(tx, orderId);
      return (await akhiriSebelumLunas(tx, o, "KEDALUWARSA", "SISTEM", null)) ? o : null;
    });
    if (o) siarkanOrder({ ...o, status: "KEDALUWARSA" });
  }
  return lewat.length;
}

// ---------- Pembatalan (BR-26, BR-41) ----------

export async function batalkanOrder(
  db: Db,
  orderId: string,
  oleh: { pelangganId: number } | { adminId: number; hubIds: number[] | null },
  alasan: string,
) {
  const o = await db.$transaction(async (tx) => {
    const o = await ambilOrderTx(tx, orderId);
    const isAdmin = "adminId" in oleh;
    if (isAdmin ? oleh.hubIds && !oleh.hubIds.includes(o.hubId) : o.pelangganId !== oleh.pelangganId) throw tidakAda("Order");
    const boleh = isAdmin ? adminBolehBatal(o, o.pengiriman) : pelangganBolehBatal(o, o.pengiriman);
    if (!boleh)
      throw tolak(isAdmin ? "Order yang sudah punya pengiriman Selesai tidak bisa dibatalkan" : "Pesanan sudah dikemas. Hubungi CS untuk membatalkan");

    if (o.status === "MENUNGGU_PEMBAYARAN") {
      await akhiriSebelumLunas(tx, o, "BATAL", isAdmin ? "ADMIN" : "PELANGGAN", alasan);
      return o;
    }
    // Sudah Lunas: refund simulasi, stok & kuota kembali, kurir dilepas.
    await tx.pembayaran.update({ where: { orderId }, data: { status: "DIKEMBALIKAN" } });
    await kembalikanStok(tx, o, isAdmin ? oleh.adminId : null);
    await kembalikanSlotVoucher(tx, o);
    for (const p of o.pengiriman) {
      if (p.status === "DIBATALKAN") continue;
      await tx.pengiriman.update({
        where: { id: p.id },
        data: { status: "DIBATALKAN", riwayat: { create: { status: "DIBATALKAN", adminId: isAdmin ? oleh.adminId : null } } },
      });
      if (p.kurirId) await lepasKurirBilaKosong(tx, p.kurirId);
    }
    await tx.order.update({ where: { id: orderId }, data: { status: "DIBATALKAN", dibatalkanOleh: isAdmin ? "ADMIN" : "PELANGGAN", alasanBatal: alasan } });
    return o;
  });
  siarkanOrder({ ...o, status: "DIBATALKAN" });
}

// ---------- Papan pemenuhan (FA-03, seq 04c) ----------

async function lepasKurirBilaKosong(tx: Tx, kurirId: number) {
  const masih = await tx.pengiriman.count({ where: { kurirId, status: "DIANTAR" } });
  if (masih === 0) await tx.kurir.updateMany({ where: { id: kurirId, status: "SEDANG_ANTAR" }, data: { status: "TERSEDIA" } });
}

/** Kurir yang bisa membawa pengiriman ini (dropdown saat pindah ke Diantar). */
export async function kurirUntuk(db: Db | Tx, pengiriman: { mode: "INSTAN" | "SAMEDAY" | "JADWAL"; batch: string | null; hubId: number }) {
  const kurir = await db.kurir.findMany({
    where: { hubId: pengiriman.hubId, status: { in: ["TERSEDIA", "SEDANG_ANTAR"] } },
    include: { pengiriman: { where: { status: "DIANTAR" }, select: { mode: true, batch: true } } },
    orderBy: { nama: "asc" },
  });
  return kurir.filter((k) => kurirBisaDitugaskan(pengiriman, k.pengiriman)).map(({ pengiriman: aktif, ...k }) => ({ ...k, membawa: aktif.length }));
}

export async function pindahStatus(
  db: Db,
  pengirimanId: number,
  input: { status: StatusPengiriman; kurirId?: number | null; konfirmasiMundur?: boolean },
  admin: { id: number; hubIds: number[] | null },
) {
  const hasil = await db.$transaction(async (tx) => {
    const p = await tx.pengiriman.findUnique({ where: { id: pengirimanId }, include: { order: true } });
    if (!p || (admin.hubIds && !admin.hubIds.includes(p.order.hubId))) throw tidakAda("Pengiriman");
    const cek = cekPindahStatus(p.status, input.status, !!input.konfirmasiMundur);
    if (!cek.boleh) throw new HttpError(cek.alasan.includes("konfirmasi") ? 409 : 400, cek.alasan, { perluKonfirmasi: cek.alasan.includes("konfirmasi") });

    const data: { status: StatusPengiriman; kurirId?: number | null; selesaiAt?: Date | null } = { status: input.status };
    if (input.status === "DIANTAR") {
      if (!input.kurirId) throw tolak("Pilih kurir sebelum memindahkan ke Diantar");
      const boleh = await kurirUntuk(tx, { mode: p.mode, batch: p.batch, hubId: p.order.hubId });
      if (!boleh.some((k) => k.id === input.kurirId)) throw konflik("Kurir ini sedang mengantar pesanan lain");
      data.kurirId = input.kurirId;
      await tx.kurir.update({ where: { id: input.kurirId }, data: { status: "SEDANG_ANTAR" } });
    }
    if (input.status === "SELESAI") data.selesaiAt = new Date();
    if (cek.mundur && p.status === "DIANTAR") data.kurirId = null; // mundur dari Diantar melepas kurir
    if (cek.mundur && p.status === "SELESAI") data.selesaiAt = null;

    const updated = await tx.pengiriman.update({ where: { id: p.id }, data: { ...data, riwayat: { create: { status: input.status, adminId: admin.id } } } });
    if (p.kurirId && (input.status === "SELESAI" || data.kurirId === null)) await lepasKurirBilaKosong(tx, p.kurirId);
    return { updated, order: p.order };
  });
  siarkanOrder(hasil.order);
  return hasil.updated;
}
