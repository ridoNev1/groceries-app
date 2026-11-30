// FA-07 Hub & Area, FA-08 Kurir.
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { HttpError, konflik, parse, tidakAda, tolak, zInt } from "../../http";
import { cekHub, hubIds } from "./akses";

const jam = z.string().regex(/^\d{2}:\d{2}$/);

export const ruteAdminHubKurir: FastifyPluginAsync = async (app) => {
  const db = app.db;

  // ---------- Hub & Area ----------
  app.get("/hub", async (req) => {
    const ids = hubIds(req);
    const hubs = await db.hub.findMany({
      where: ids ? { id: { in: ids } } : {},
      include: { kecamatan: { orderBy: { nama: "asc" } }, _count: { select: { kurir: true } } },
      orderBy: { id: "asc" },
    });
    return hubs;
  });

  const hubInput = z.object({ nama: z.string().trim().min(2).max(100), alamat: z.string().trim().min(5), jamBuka: jam.default("07:00"), jamTutup: jam.default("22:00") });

  app.post("/hub", async (req) => {
    if (hubIds(req)) throw new HttpError(403, "Hanya admin pusat yang bisa menambah hub");
    const body = parse(hubInput, req.body);
    return db.$transaction(async (tx) => {
      const h = await tx.hub.create({ data: body });
      const produk = await tx.produk.findMany({ select: { id: true } });
      await tx.stokHub.createMany({ data: produk.map((p) => ({ produkId: p.id, hubId: h.id })) });
      return h;
    });
  });

  app.patch("/hub/:id", async (req) => {
    const { id } = parse(z.object({ id: zInt }), req.params);
    cekHub(req, id);
    return db.hub.update({ where: { id }, data: parse(hubInput.partial(), req.body) });
  });

  // Satu kecamatan hanya milik satu hub.
  app.post("/hub/:id/kecamatan", async (req) => {
    const { id } = parse(z.object({ id: zInt }), req.params);
    cekHub(req, id);
    const { nama } = parse(z.object({ nama: z.string().trim().min(2).max(100) }), req.body);
    const ada = await db.kecamatan.findUnique({ where: { nama }, include: { hub: true } });
    if (ada) throw konflik(ada.hubId === id ? `${nama} sudah ada di hub ini` : `${nama} sudah dilayani ${ada.hub.nama}`);
    return db.kecamatan.create({ data: { nama, hubId: id } });
  });

  app.delete("/hub/:id/kecamatan/:kecamatanId", async (req) => {
    const { id, kecamatanId } = parse(z.object({ id: zInt, kecamatanId: zInt }), req.params);
    cekHub(req, id);
    const k = await db.kecamatan.findFirst({ where: { id: kecamatanId, hubId: id } });
    if (!k) throw tidakAda("Kecamatan");
    const dipakai = await db.alamat.count({ where: { kecamatanId, dihapus: false } });
    if (dipakai > 0) throw tolak(`${k.nama} masih dipakai ${dipakai} alamat pelanggan`);
    await db.kecamatan.delete({ where: { id: kecamatanId } });
    return { ok: true };
  });

  // ---------- Kurir ----------
  app.get("/kurir", async (req) => {
    const q = parse(z.object({ hub: zInt.optional(), status: z.enum(["TERSEDIA", "SEDANG_ANTAR", "NONAKTIF"]).optional(), q: z.string().trim().max(100).optional() }), req.query);
    const ids = hubIds(req);
    if (q.hub) cekHub(req, q.hub);
    const kurir = await db.kurir.findMany({
      where: {
        ...(q.hub ? { hubId: q.hub } : ids ? { hubId: { in: ids } } : {}),
        ...(q.status ? { status: q.status } : {}),
        ...(q.q ? { OR: [{ nama: { contains: q.q } }, { plat: { contains: q.q } }, { noHp: { contains: q.q } }] } : {}),
      },
      include: { hub: { select: { id: true, nama: true } }, _count: { select: { pengiriman: { where: { status: "SELESAI" } } } } },
      orderBy: { nama: "asc" },
    });
    const rating = await db.ratingKurir.groupBy({ by: ["kurirId"], _avg: { rating: true }, _count: { rating: true } });
    const r = new Map(rating.map((x) => [x.kurirId, x]));
    return kurir.map((k) => ({ ...k, rating: r.get(k.id)?._avg.rating ?? null, jumlahUlasan: r.get(k.id)?._count.rating ?? 0, totalAntar: k._count.pengiriman }));
  });

  const kurirInput = z.object({
    nama: z.string().trim().min(2).max(100),
    noHp: z.string().trim().regex(/^08\d{8,11}$/, "Nomor HP tidak valid"),
    kendaraan: z.string().trim().min(2).max(50),
    plat: z.string().trim().toUpperCase().min(3).max(20),
    hubId: zInt,
  });

  app.post("/kurir", async (req) => {
    const body = parse(kurirInput, req.body);
    cekHub(req, body.hubId);
    return db.kurir.create({ data: body });
  });

  // Ubah data atau nonaktifkan/aktifkan. Status Tersedia/Sedang antar berubah otomatis dari papan.
  app.patch("/kurir/:id", async (req) => {
    const { id } = parse(z.object({ id: zInt }), req.params);
    const k = await db.kurir.findUnique({ where: { id } });
    if (!k) throw tidakAda("Kurir");
    cekHub(req, k.hubId);
    const body = parse(kurirInput.partial().extend({ aktif: z.boolean().optional() }), req.body);
    if (body.hubId) cekHub(req, body.hubId);
    const { aktif, ...data } = body;
    let status = k.status;
    if (aktif === false) {
      if (k.status === "SEDANG_ANTAR") throw tolak("Kurir sedang mengantar, tunggu sampai selesai");
      status = "NONAKTIF";
    }
    if (aktif === true && k.status === "NONAKTIF") status = "TERSEDIA";
    return db.kurir.update({ where: { id }, data: { ...data, status } });
  });
};
