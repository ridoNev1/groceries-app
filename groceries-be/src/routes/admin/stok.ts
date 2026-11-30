// FA-06 stok per hub: daftar, ubah stok bercatatan, riwayat mutasi (BR-36).
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { auth, parse, tolak, zInt } from "../../http";
import { keAdmin } from "../../realtime";
import { statusStok } from "../../rules/produk";
import { cekHub, pilihHub } from "./akses";

export const ruteAdminStok: FastifyPluginAsync = async (app) => {
  const db = app.db;

  app.get("/stok", async (req) => {
    const hubId = pilihHub(req);
    const q = parse(
      z.object({
        q: z.string().trim().max(100).optional(),
        status: z.enum(["AMAN", "MENIPIS", "HABIS"]).optional(),
        page: zInt.min(1).default(1),
        pageSize: zInt.min(5).max(100).default(20),
      }),
      req.query,
    );
    const rows = await db.stokHub.findMany({
      where: { hubId, ...(q.q ? { produk: { OR: [{ nama: { contains: q.q } }, { sku: { contains: q.q } }] } } : {}) },
      include: { produk: { select: { id: true, nama: true, sku: true, foto: true, minStok: true, status: true, kategori: { select: { nama: true } } } } },
      orderBy: { produk: { nama: "asc" } },
    });
    const baris = rows.map((r) => {
      const tersedia = r.stok - r.reservasi;
      return {
        produkId: r.produkId,
        nama: r.produk.nama,
        sku: r.produk.sku,
        foto: (r.produk.foto as string[])[0] ?? null,
        kategori: r.produk.kategori.nama,
        statusProduk: r.produk.status,
        stok: r.stok,
        reservasi: r.reservasi,
        tersedia,
        minStok: r.produk.minStok,
        status: statusStok(tersedia, r.produk.minStok),
      };
    });
    const hitung = { SEMUA: baris.length, AMAN: 0, MENIPIS: 0, HABIS: 0 } as Record<string, number>;
    for (const b of baris) hitung[b.status]++;
    const tersaring = q.status ? baris.filter((b) => b.status === q.status) : baris;
    const start = (q.page - 1) * q.pageSize;
    return { total: tersaring.length, page: q.page, pageSize: q.pageSize, hitung, data: tersaring.slice(start, start + q.pageSize) };
  });

  // Jumlah masuk (+) atau keluar (-); catatan wajib; stok tidak boleh minus dan tidak boleh di bawah reservasi.
  app.post("/stok/mutasi", async (req) => {
    const body = parse(z.object({ produkId: zInt, hubId: zInt, jumlah: zInt.refine((n) => n !== 0, "Jumlah tidak boleh 0"), catatan: z.string().trim().min(3, "Catatan wajib diisi").max(255) }), req.body);
    cekHub(req, body.hubId);
    const adminId = auth(req).sub;
    const hasil = await db.$transaction(async (tx) => {
      await tx.stokHub.upsert({ where: { produkId_hubId: { produkId: body.produkId, hubId: body.hubId } }, create: { produkId: body.produkId, hubId: body.hubId }, update: {} });
      const n = await tx.$executeRaw`UPDATE stok_hub SET stok = stok + ${body.jumlah}
        WHERE produk_id = ${body.produkId} AND hub_id = ${body.hubId} AND stok + ${body.jumlah} >= reservasi AND stok + ${body.jumlah} >= 0`;
      if (n === 0) throw tolak("Stok tidak boleh minus atau di bawah jumlah yang sedang direservasi order");
      await tx.mutasiStok.create({ data: { produkId: body.produkId, hubId: body.hubId, jumlah: body.jumlah, alasan: "MANUAL", catatan: body.catatan, adminId } });
      return tx.stokHub.findUniqueOrThrow({ where: { produkId_hubId: { produkId: body.produkId, hubId: body.hubId } } });
    });
    keAdmin(body.hubId, { type: "stok", hubId: body.hubId });
    return { ...hasil, tersedia: hasil.stok - hasil.reservasi };
  });

  app.get("/stok/riwayat", async (req) => {
    const hubId = pilihHub(req);
    const q = parse(z.object({ produkId: zInt.optional(), take: zInt.min(1).max(200).default(50) }), req.query);
    return db.mutasiStok.findMany({
      where: { hubId, ...(q.produkId ? { produkId: q.produkId } : {}) },
      include: { produk: { select: { nama: true, sku: true } }, admin: { select: { nama: true } } },
      orderBy: { waktu: "desc" },
      take: q.take,
    });
  });
};
