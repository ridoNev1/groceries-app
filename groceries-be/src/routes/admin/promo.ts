// FA-05 voucher & sesi flash sale (BR-07, BR-16–18, BR-34, BR-35).
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { konflik, parse, tidakAda, tolak, zInt } from "../../http";
import { statusVoucher } from "../../rules/harga";
import { tambahHari } from "../../rules/waktu";

const voucherInput = z.object({
  nama: z.string().trim().min(2).max(100),
  kode: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,30}$/, "Kode hanya huruf besar dan angka"),
  tipe: z.enum(["POTONGAN", "PERSEN"]),
  nilai: zInt.min(1),
  maksPotongan: zInt.min(1).nullable().default(null),
  minBelanja: zInt.min(0).default(0),
  kuota: zInt.min(1),
  modeBerlaku: z.array(z.enum(["INSTAN", "SAMEDAY", "JADWAL"])).min(1, "Pilih minimal satu mode"),
  khususPenggunaBaru: z.boolean().default(false),
  mulai: z.coerce.date(),
  berakhir: z.coerce.date(),
  status: z.enum(["DRAFT", "TERBIT"]).default("DRAFT"),
});

function validasiVoucher(v: z.infer<typeof voucherInput>) {
  if (v.berakhir <= v.mulai) throw tolak("Periode berakhir harus setelah mulai");
  if (v.tipe === "PERSEN" && (v.nilai > 100 || v.maksPotongan == null)) throw tolak("Voucher persen wajib 1–100% dan punya maks. potongan");
}

export const ruteAdminPromo: FastifyPluginAsync = async (app) => {
  const db = app.db;

  app.get("/voucher", async (req) => {
    const q = parse(z.object({ status: z.enum(["DRAFT", "TERJADWAL", "AKTIF", "BERAKHIR"]).optional(), q: z.string().trim().max(50).optional() }), req.query);
    const now = new Date();
    const list = await db.voucher.findMany({ where: q.q ? { OR: [{ kode: { contains: q.q } }, { nama: { contains: q.q } }] } : {}, orderBy: { createdAt: "desc" } });
    const baris = list.map((v) => ({ ...v, statusEfektif: statusVoucher(v, now) }));
    const hitung = { SEMUA: baris.length, DRAFT: 0, TERJADWAL: 0, AKTIF: 0, BERAKHIR: 0 } as Record<string, number>;
    for (const b of baris) hitung[b.statusEfektif]++;

    // KPI 7 hari (order yang tidak dibatalkan).
    const sejak = tambahHari(now, -7);
    const pakai = await db.pemakaianVoucher.findMany({ where: { createdAt: { gte: sejak }, order: { status: { in: ["LUNAS", "MENUNGGU_PEMBAYARAN"] } } }, include: { voucher: { select: { khususPenggunaBaru: true } } } });
    return {
      kpi: {
        aktif: hitung.AKTIF,
        dipakai7Hari: pakai.length,
        totalDiskon7Hari: pakai.reduce((s, p) => s + p.nilaiPotongan, 0),
        akuisisiPenggunaBaru: new Set(pakai.filter((p) => p.voucher.khususPenggunaBaru).map((p) => p.pelangganId)).size,
      },
      hitung,
      data: q.status ? baris.filter((b) => b.statusEfektif === q.status) : baris,
    };
  });

  app.post("/voucher", async (req) => {
    const body = parse(voucherInput, req.body);
    validasiVoucher(body);
    if (await db.voucher.findUnique({ where: { kode: body.kode } })) throw konflik(`Kode ${body.kode} sudah dipakai`);
    return db.voucher.create({ data: body });
  });

  app.patch("/voucher/:id", async (req) => {
    const { id } = parse(z.object({ id: zInt }), req.params);
    const lama = await db.voucher.findUnique({ where: { id } });
    if (!lama) throw tidakAda("Voucher");
    const patch = parse(voucherInput.partial(), req.body);
    const gabung = { ...voucherInput.parse({ ...lama, modeBerlaku: lama.modeBerlaku }), ...patch };
    validasiVoucher(gabung);
    if (patch.kode && patch.kode !== lama.kode && (await db.voucher.findUnique({ where: { kode: patch.kode } }))) throw konflik(`Kode ${patch.kode} sudah dipakai`);
    if (gabung.kuota < lama.terpakai) throw tolak(`Kuota tidak boleh di bawah yang sudah terpakai (${lama.terpakai})`);
    return db.voucher.update({ where: { id }, data: gabung });
  });

  // ---------- Sesi flash sale: hanya satu yang tersimpan ----------
  app.get("/flash-sale", async () => {
    const now = new Date();
    const sesi = await db.sesiFlashSale.findFirst({ where: { berakhir: { gt: now } }, orderBy: { mulai: "asc" } });
    const ikut = await db.produk.count({ where: { isFlashSale: true, status: "AKTIF" } });
    return { sesi, berlangsung: !!sesi && sesi.mulai <= now, jumlahProdukIkut: ikut };
  });

  app.put("/flash-sale", async (req) => {
    const body = parse(z.object({ mulai: z.coerce.date(), berakhir: z.coerce.date() }), req.body);
    if (body.berakhir <= body.mulai) throw tolak("Waktu berakhir harus setelah mulai");
    if (body.berakhir <= new Date()) throw tolak("Waktu berakhir sudah lewat");
    // Satu sesi: menyimpan menggantikan sesi yang belum selesai (tidak ada tumpang tindih).
    return db.$transaction(async (tx) => {
      await tx.sesiFlashSale.deleteMany({ where: { berakhir: { gt: new Date() } } });
      return tx.sesiFlashSale.create({ data: body });
    });
  });

  app.post("/flash-sale/akhiri", async () => {
    const now = new Date();
    const n = await db.sesiFlashSale.updateMany({ where: { mulai: { lte: now }, berakhir: { gt: now } }, data: { berakhir: now } });
    await db.sesiFlashSale.deleteMany({ where: { mulai: { gt: now } } });
    return { diakhiri: n.count };
  });
};
