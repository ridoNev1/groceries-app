// FA-01 Dashboard: KPI vs hari yang sama minggu lalu, order per jam per mode, stok menipis,
// order Instan perlu perhatian (BR-22–24). Plus pencarian global & notifikasi header.
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import type { Db } from "../../db";
import { parse } from "../../http";
import { statusStok } from "../../rules/produk";
import { awalHari, INSTAN_MENIT, tambahHari } from "../../rules/waktu";
import { hubIds, pilihHub } from "./akses";

const zTanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

async function kpiHari(db: Db, hubId: number, hari: Date) {
  const sampai = tambahHari(hari, 1);
  const orders = await db.order.findMany({
    where: { hubId, lunasAt: { gte: hari, lt: sampai } },
    select: { totalBayar: true, status: true, lunasAt: true, pengiriman: { select: { mode: true, status: true, selesaiAt: true } } },
  });
  const sah = orders.filter((o) => o.status !== "DIBATALKAN");
  const instan = sah.flatMap((o) => o.pengiriman.filter((p) => p.mode === "INSTAN" && p.status === "SELESAI" && p.selesaiAt).map((p) => (p.selesaiAt!.getTime() - o.lunasAt!.getTime()) / 60_000));
  return {
    order: sah.length,
    nilai: sah.reduce((s, o) => s + o.totalBayar, 0),
    rataInstan: instan.length ? instan.reduce((a, b) => a + b, 0) / instan.length : null,
    tepatWaktu: instan.length ? instan.filter((m) => m <= INSTAN_MENIT).length / instan.length : null, // BR-22
    terlambat: instan.filter((m) => m > INSTAN_MENIT).length,
    orders: sah,
  };
}

/** BR-23: perlu perhatian bila sisa < 10 menit, lewat 30 menit, atau Baru belum diproses > 2 menit. */
export function perhatianInstan(p: { status: string }, lunasAt: Date, now: Date) {
  const lewat = (now.getTime() - lunasAt.getTime()) / 60_000;
  if (lewat > INSTAN_MENIT) return { level: "terlambat" as const, menit: Math.floor(lewat - INSTAN_MENIT) };
  if (INSTAN_MENIT - lewat < 10) return { level: "sisa" as const, menit: Math.max(0, Math.ceil(INSTAN_MENIT - lewat)) };
  if (p.status === "BARU" && lewat > 2) return { level: "belum-diambil" as const, menit: Math.floor(lewat) };
  return null;
}

export const ruteAdminDashboard: FastifyPluginAsync = async (app) => {
  const db = app.db;

  app.get("/dashboard", async (req) => {
    const hubId = pilihHub(req);
    const { tanggal } = parse(z.object({ tanggal: zTanggal.optional() }), req.query);
    const hari = tanggal ? new Date(`${tanggal}T00:00:00`) : awalHari(new Date());
    const [ini, lalu] = await Promise.all([kpiHari(db, hubId, hari), kpiHari(db, hubId, tambahHari(hari, -7))]);
    const delta = (a: number | null, b: number | null) => (a == null || b == null || b === 0 ? null : (a - b) / b);

    // Order per jam 07–22 bertumpuk per mode (per pengiriman).
    const perJam = Array.from({ length: 16 }, (_, i) => ({ jam: 7 + i, INSTAN: 0, SAMEDAY: 0, JADWAL: 0 }));
    for (const o of ini.orders)
      for (const p of o.pengiriman) {
        const j = perJam.find((x) => x.jam === o.lunasAt!.getHours());
        if (j) j[p.mode]++;
      }

    const stok = await db.stokHub.findMany({ where: { hubId, produk: { status: "AKTIF" } }, include: { produk: { select: { id: true, nama: true, foto: true, minStok: true, status: true } } } });
    const menipis = stok
      .map((s) => ({ produkId: s.produkId, nama: s.produk.nama, foto: (s.produk.foto as string[])[0] ?? null, tersedia: s.stok - s.reservasi, minStok: s.produk.minStok }))
      .filter((s) => statusStok(s.tersedia, s.minStok) !== "AMAN")
      .sort((a, b) => a.tersedia / Math.max(1, a.minStok) - b.tersedia / Math.max(1, b.minStok));

    const now = new Date();
    const aktif = await db.pengiriman.findMany({
      where: { mode: "INSTAN", status: { in: ["BARU", "DIKEMAS", "SIAP_DIAMBIL", "DIANTAR"] }, order: { hubId, status: "LUNAS" } },
      include: { order: { include: { pelanggan: { select: { nama: true } } } } },
    });
    const perhatian = aktif
      .map((p) => ({ p, h: perhatianInstan(p, p.order.lunasAt!, now) }))
      .filter((x) => x.h)
      .map(({ p, h }) => ({ orderId: p.orderId, pengirimanId: p.id, pelanggan: p.order.pelanggan.nama, status: p.status, ...h! }));

    return {
      tanggal: hari,
      kpi: {
        order: { nilai: ini.order, delta: delta(ini.order, lalu.order) },
        nilaiTransaksi: { nilai: ini.nilai, delta: delta(ini.nilai, lalu.nilai) },
        rataInstan: { nilai: ini.rataInstan, selisih: ini.rataInstan == null || lalu.rataInstan == null ? null : ini.rataInstan - lalu.rataInstan },
        tepatWaktu: { nilai: ini.tepatWaktu, selisih: ini.tepatWaktu == null || lalu.tepatWaktu == null ? null : ini.tepatWaktu - lalu.tepatWaktu, terlambat: ini.terlambat },
      },
      perJam,
      stokMenipis: menipis.slice(0, 8),
      jumlahStokMenipis: menipis.length,
      perhatian,
    };
  });

  // Ikon lonceng: ringkasan hal yang perlu ditindak.
  app.get("/notifikasi", async (req) => {
    const hubId = pilihHub(req);
    const now = new Date();
    const [aktif, stok] = await Promise.all([
      db.pengiriman.findMany({ where: { mode: "INSTAN", status: { in: ["BARU", "DIKEMAS", "SIAP_DIAMBIL", "DIANTAR"] }, order: { hubId, status: "LUNAS" } }, include: { order: true } }),
      db.stokHub.findMany({ where: { hubId }, include: { produk: { select: { minStok: true } } } }),
    ]);
    const perhatian = aktif.filter((p) => perhatianInstan(p, p.order.lunasAt!, now)).length;
    const menipis = stok.filter((s) => statusStok(s.stok - s.reservasi, s.produk.minStok) !== "AMAN").length;
    return { perhatian, stokMenipis: menipis, total: perhatian + menipis };
  });

  // Pencarian global header: order, produk, pelanggan.
  app.get("/cari", async (req) => {
    const { q } = parse(z.object({ q: z.string().trim().min(2).max(100) }), req.query);
    const ids = hubIds(req);
    const [order, produk, pelanggan] = await Promise.all([
      db.order.findMany({
        where: { ...(ids ? { hubId: { in: ids } } : {}), OR: [{ id: { contains: q } }, { pelanggan: { nama: { contains: q } } }] },
        include: { pelanggan: { select: { nama: true } } },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      db.produk.findMany({ where: { OR: [{ nama: { contains: q } }, { sku: { contains: q } }] }, select: { id: true, nama: true, sku: true }, take: 6 }),
      db.pelanggan.findMany({ where: { OR: [{ nama: { contains: q } }, { noHp: { contains: q } }] }, select: { id: true, nama: true, noHp: true }, take: 6 }),
    ]);
    return { order: order.map((o) => ({ id: o.id, pelanggan: o.pelanggan.nama, status: o.status })), produk, pelanggan };
  });
};
