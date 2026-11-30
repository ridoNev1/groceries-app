// FA-02 daftar/detail/batal/ekspor order, FA-03 papan pemenuhan & penugasan kurir.
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import type { Db } from "../../db";
import type { Mode, Prisma, StatusPengiriman } from "../../generated/prisma/client";
import { auth, kirimCsv, parse, tidakAda, zInt } from "../../http";
import { labelMode } from "../../rules/harga";
import { adminBolehBatal, ALASAN_BATAL_ADMIN } from "../../rules/status";
import { awalHari, INSTAN_MENIT, jadwalMasukPapan, tambahHari } from "../../rules/waktu";
import { batalkanOrder, kurirUntuk, pindahStatus } from "../../services/order";
import { cekHub, hubIds, pilihHub } from "./akses";

const zMode = z.enum(["INSTAN", "SAMEDAY", "JADWAL"]);
const STATUS_FILTER = ["MENUNGGU_PEMBAYARAN", "BARU", "DIJADWALKAN", "DIKEMAS", "SIAP_DIAMBIL", "DIANTAR", "SELESAI", "DIBATALKAN", "KEDALUWARSA"] as const;
const AKTIF: StatusPengiriman[] = ["BARU", "DIJADWALKAN", "DIKEMAS", "SIAP_DIAMBIL", "DIANTAR"];

const includeDaftar = {
  pelanggan: { select: { nama: true, noHp: true } },
  hub: { select: { id: true, nama: true } },
  pengiriman: { orderBy: { noUrut: "asc" }, include: { item: { select: { jumlah: true } }, slot: true } },
} satisfies Prisma.OrderInclude;
type OrderDaftar = Prisma.OrderGetPayload<{ include: typeof includeDaftar }>;

/** Status yang tampil di tabel: status order bila belum/tidak lunas, kalau tidak status pengiriman paling awal yang masih berjalan. */
function statusBaris(o: OrderDaftar): (typeof STATUS_FILTER)[number] {
  if (o.status !== "LUNAS") return o.status === "DIBATALKAN" ? "DIBATALKAN" : o.status;
  const urut: StatusPengiriman[] = ["BARU", "DIJADWALKAN", "DIKEMAS", "SIAP_DIAMBIL", "DIANTAR", "SELESAI", "DIBATALKAN"];
  return [...o.pengiriman].sort((a, b) => urut.indexOf(a.status) - urut.indexOf(b.status))[0].status as (typeof STATUS_FILTER)[number];
}

/** Terlambat: pengiriman berjalan yang melewati ETA (Instan: 30 menit sejak Lunas). */
function terlambat(o: OrderDaftar, now: Date) {
  return o.pengiriman.some((p) => {
    if (!AKTIF.includes(p.status)) return false;
    if (p.mode === "INSTAN") return o.lunasAt != null && now.getTime() - o.lunasAt.getTime() > INSTAN_MENIT * 60_000;
    return p.eta != null && p.eta < now;
  });
}

function barisOrder(o: OrderDaftar, now: Date) {
  const utama = o.pengiriman[0];
  return {
    id: o.id,
    pelanggan: o.pelanggan.nama,
    hub: o.hub,
    mode: utama.mode,
    modeLain: o.pengiriman.slice(1).map((p) => p.mode), // BR-27: "+1 Jadwal"
    jumlahItem: o.pengiriman.reduce((s, p) => s + p.item.reduce((x, i) => x + i.jumlah, 0), 0),
    totalBayar: o.totalBayar,
    status: statusBaris(o),
    statusOrder: o.status,
    createdAt: o.createdAt,
    lunasAt: o.lunasAt,
    terlambat: terlambat(o, now),
    // Info kolom Waktu: ETA / slot / jam tiba / alasan batal.
    eta: utama.eta,
    selesaiAt: o.pengiriman.every((p) => p.selesaiAt) ? o.pengiriman.map((p) => p.selesaiAt!).sort((a, b) => b.getTime() - a.getTime())[0] : null,
    slot: utama.slot ? { tanggal: utama.slot.tanggal, jamMulai: utama.slot.jamMulai, jamSelesai: utama.slot.jamSelesai } : null,
    alasanBatal: o.alasanBatal,
  };
}

async function cariOrder(db: Db, where: Prisma.OrderWhereInput, q: { mode?: Mode; status?: string }) {
  const orders = await db.order.findMany({ where, include: includeDaftar, orderBy: { createdAt: "desc" } });
  const now = new Date();
  const semua = orders.map((o) => barisOrder(o, now));
  const cocokMode = (b: ReturnType<typeof barisOrder>, m?: Mode) => !m || b.mode === m || b.modeLain.includes(m);
  const cocokStatus = (b: ReturnType<typeof barisOrder>) => !q.status || b.status === q.status;
  const hitungMode = { SEMUA: semua.filter(cocokStatus).length } as Record<string, number>;
  for (const m of ["INSTAN", "SAMEDAY", "JADWAL"] as Mode[]) hitungMode[m] = semua.filter((b) => cocokStatus(b) && cocokMode(b, m)).length;
  return { baris: semua.filter((b) => cocokStatus(b) && cocokMode(b, q.mode)), hitungMode };
}

export const ruteAdminOrder: FastifyPluginAsync = async (app) => {
  const db = app.db;

  const querySchema = z.object({
    hub: zInt.optional(),
    mode: zMode.optional(),
    status: z.enum(STATUS_FILTER).optional(),
    q: z.string().trim().max(100).optional(),
    dari: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    sampai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    page: zInt.min(1).default(1),
    pageSize: zInt.min(5).max(100).default(20),
  });

  function whereDari(req: Parameters<typeof pilihHub>[0], q: z.infer<typeof querySchema>): Prisma.OrderWhereInput {
    const ids = hubIds(req);
    const hubFilter = q.hub ? (cekHub(req, q.hub), { hubId: q.hub }) : ids ? { hubId: { in: ids } } : {};
    const dari = q.dari ? new Date(`${q.dari}T00:00:00`) : awalHari(new Date());
    const sampai = tambahHari(q.sampai ? new Date(`${q.sampai}T00:00:00`) : dari, 1);
    return {
      ...hubFilter,
      createdAt: { gte: dari, lt: sampai },
      ...(q.q ? { OR: [{ id: { contains: q.q } }, { pelanggan: { nama: { contains: q.q } } }, { pelanggan: { noHp: { contains: q.q } } }] } : {}),
    };
  }

  app.get("/order", async (req) => {
    const q = parse(querySchema, req.query);
    const { baris, hitungMode } = await cariOrder(db, whereDari(req, q), q);
    const start = (q.page - 1) * q.pageSize;
    return { total: baris.length, page: q.page, pageSize: q.pageSize, hitungMode, data: baris.slice(start, start + q.pageSize), alasanBatal: ALASAN_BATAL_ADMIN };
  });

  // Ekspor CSV sesuai filter (pengganti menu Laporan, PRD 6.1).
  app.get("/order.csv", async (req, reply) => {
    const q = parse(querySchema, req.query);
    const { baris } = await cariOrder(db, whereDari(req, q), q);
    const fmt = (d: Date) => d.toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" });
    return kirimCsv(reply, `order-${q.dari ?? "hari-ini"}.csv`, [
      ["No. order", "Waktu", "Pelanggan", "Hub", "Mode", "Item", "Total", "Status", "Terlambat"],
      ...baris.map((b) => [b.id, fmt(b.createdAt), b.pelanggan, b.hub.nama, [b.mode, ...b.modeLain].map(labelMode).join(" + "), b.jumlahItem, b.totalBayar, b.status, b.terlambat ? "Ya" : ""]),
    ]);
  });

  app.get("/order/:id", async (req) => {
    const { id } = parse(z.object({ id: z.string() }), req.params);
    const o = await db.order.findUnique({
      where: { id },
      include: {
        pelanggan: true,
        alamat: { include: { kecamatan: true } },
        hub: { select: { id: true, nama: true } },
        pembayaran: true,
        voucher: { select: { kode: true, nama: true } },
        ulasan: { include: { ratingKurir: true } },
        pengiriman: {
          orderBy: { noUrut: "asc" },
          include: {
            item: { include: { produk: { select: { id: true, nama: true, sku: true, foto: true } } } },
            riwayat: { orderBy: { waktu: "asc" }, include: { admin: { select: { nama: true } } } },
            kurir: true,
            slot: true,
          },
        },
      },
    });
    if (!o) throw tidakAda("Order");
    cekHub(req, o.hubId);
    return { ...o, bisaBatal: adminBolehBatal(o, o.pengiriman), alasanBatalPilihan: ALASAN_BATAL_ADMIN };
  });

  // BR-26: alasan wajib dipilih; "Lainnya" wajib teks.
  app.post("/order/:id/batal", async (req) => {
    const { id } = parse(z.object({ id: z.string() }), req.params);
    const body = parse(z.object({ alasan: z.enum(ALASAN_BATAL_ADMIN), catatan: z.string().trim().max(200).optional() }).refine((b) => b.alasan !== "Lainnya" || !!b.catatan, { message: "Tulis alasan lainnya", path: ["catatan"] }), req.body);
    const alasan = body.alasan === "Lainnya" ? `Lainnya: ${body.catatan}` : body.alasan;
    await batalkanOrder(db, id, { adminId: auth(req).sub, hubIds: hubIds(req) }, alasan);
    return { ok: true };
  });

  // ---------- Papan pemenuhan ----------
  app.get("/papan", async (req) => {
    const hubId = pilihHub(req);
    const { mode } = parse(z.object({ mode: z.enum(["INSTAN", "SAMEDAY", "JADWAL"]).optional() }), req.query);
    const now = new Date();
    const list = await db.pengiriman.findMany({
      where: { status: { in: ["BARU", "DIJADWALKAN", "DIKEMAS", "SIAP_DIAMBIL", "DIANTAR"] }, order: { hubId, status: "LUNAS" }, ...(mode ? { mode } : {}) },
      include: { order: { include: { pelanggan: { select: { nama: true } } } }, item: { select: { jumlah: true } }, kurir: { select: { id: true, nama: true } }, slot: true },
      orderBy: [{ order: { lunasAt: "asc" } }],
    });
    const kartu = list
      // BR-30: Jadwal masuk papan pada hari-H, 1 jam sebelum slot.
      .filter((p) => p.status !== "DIJADWALKAN" || (p.slot && jadwalMasukPapan({ tanggal: p.slot.tanggal, jamMulai: p.slot.jamMulai }, now)))
      .map((p) => ({
        id: p.id,
        orderId: p.orderId,
        mode: p.mode,
        status: p.status === "DIJADWALKAN" ? "BARU" : p.status,
        statusAsli: p.status,
        jumlahProduk: p.item.reduce((s, i) => s + i.jumlah, 0),
        pelanggan: p.order.pelanggan.nama,
        kurir: p.kurir,
        lunasAt: p.order.lunasAt,
        batch: p.batch,
        slot: p.slot ? `${p.slot.jamMulai}–${p.slot.jamSelesai}` : null,
        eta: p.eta,
      }));
    const kolom = (["BARU", "DIKEMAS", "SIAP_DIAMBIL", "DIANTAR"] as const).map((s) => ({ status: s, kartu: kartu.filter((k) => k.status === s) }));
    const jumlah = { SEMUA: 0, INSTAN: 0, SAMEDAY: 0, JADWAL: 0 } as Record<string, number>;
    for (const k of kartu) {
      jumlah.SEMUA++;
      jumlah[k.mode]++;
    }
    return { kolom, jumlah, server: now };
  });

  app.get("/pengiriman/:id/kurir", async (req) => {
    const { id } = parse(z.object({ id: zInt }), req.params);
    const p = await db.pengiriman.findUnique({ where: { id }, include: { order: { select: { hubId: true } } } });
    if (!p) throw tidakAda("Pengiriman");
    cekHub(req, p.order.hubId);
    return kurirUntuk(db, { mode: p.mode, batch: p.batch, hubId: p.order.hubId });
  });

  app.patch("/pengiriman/:id/status", async (req) => {
    const { id } = parse(z.object({ id: zInt }), req.params);
    const body = parse(
      z.object({ status: z.enum(["BARU", "DIKEMAS", "SIAP_DIAMBIL", "DIANTAR", "SELESAI"]), kurirId: zInt.nullable().optional(), konfirmasiMundur: z.boolean().optional() }),
      req.body,
    );
    return pindahStatus(db, id, body, { id: auth(req).sub, hubIds: hubIds(req) });
  });
};
