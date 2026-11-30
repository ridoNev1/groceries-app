// FA-04 produk: daftar, form manual, toggle mode + log (BR-31), besar/beku mengunci Instan (BR-03).
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import type { Tx } from "../../db";
import type { Mode, Prisma } from "../../generated/prisma/client";
import { auth, konflik, parse, tidakAda, tolak, zInt } from "../../http";
import { kolomMode, modeAktif, statusStok, validasiProduk, type ModeProduk } from "../../rules/produk";
import { tipeFotoDiizinkan, unggahFoto } from "../../storage";
import { pilihHub } from "./akses";

const zMode = z.enum(["INSTAN", "SAMEDAY", "JADWAL"]);

const produkInput = z.object({
  nama: z.string().trim().min(2).max(150),
  sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,50}$/, "SKU huruf besar, angka, dan tanda hubung"),
  kategoriId: zInt,
  deskripsi: z.string().trim().max(5000).default(""),
  berat: z.string().trim().max(50).default(""),
  foto: z.array(z.string().url()).max(5).default([]),
  harga: zInt.min(100),
  hargaCoret: zInt.min(100).nullable().default(null),
  minStok: zInt.min(0).default(5),
  isBesarBeku: z.boolean().default(false),
  modeInstan: z.boolean().default(false),
  modeSameday: z.boolean().default(false),
  modeJadwal: z.boolean().default(false),
  isFlashSale: z.boolean().default(false),
  hargaFlashSale: zInt.min(100).nullable().default(null),
  status: z.enum(["AKTIF", "DRAFT"]).default("DRAFT"),
});
type ProdukInput = z.infer<typeof produkInput>;

function validasi(p: ProdukInput) {
  if (p.hargaCoret != null && p.hargaCoret <= p.harga) throw tolak("Harga coret harus lebih tinggi dari harga");
  if (p.status === "AKTIF" && p.foto.length === 0) throw tolak("Produk aktif wajib punya minimal satu foto");
  const err = validasiProduk(p);
  if (err) throw tolak(err);
}

/** Catat setiap perubahan saklar mode (BR-31). */
async function logMode(tx: Tx, produkId: number, adminId: number, lama: ModeProduk | null, baru: ModeProduk) {
  for (const m of Object.keys(kolomMode) as Mode[]) {
    const a = lama ? lama[kolomMode[m]] : false;
    const b = baru[kolomMode[m]];
    if (a !== b) await tx.logModeProduk.create({ data: { produkId, adminId, mode: m, nilaiLama: a, nilaiBaru: b } });
  }
}

export const ruteAdminProduk: FastifyPluginAsync = async (app) => {
  const db = app.db;

  app.get("/kategori", async () => db.kategori.findMany({ orderBy: { urutanPrioritas: "asc" }, include: { _count: { select: { produk: true } } } }));

  app.get("/produk", async (req) => {
    const hubId = pilihHub(req);
    const q = parse(
      z.object({
        filter: z.enum(["semua", "aktif", "draft", "menipis"]).default("semua"),
        kategoriId: zInt.optional(),
        mode: zMode.optional(),
        q: z.string().trim().max(100).optional(),
        sort: z.enum(["nama", "harga", "stok", "terbaru"]).default("nama"),
        arah: z.enum(["asc", "desc"]).default("asc"),
        page: zInt.min(1).default(1),
        pageSize: zInt.min(5).max(100).default(20),
      }),
      req.query,
    );
    const where: Prisma.ProdukWhereInput = {
      ...(q.kategoriId ? { kategoriId: q.kategoriId } : {}),
      ...(q.mode ? { [kolomMode[q.mode]]: true } : {}),
      ...(q.q ? { OR: [{ nama: { contains: q.q } }, { sku: { contains: q.q } }] } : {}),
    };
    const produk = await db.produk.findMany({ where, include: { kategori: true, stok: { where: { hubId } } } });
    const baris = produk.map((p) => {
      const s = p.stok[0];
      const tersedia = s ? s.stok - s.reservasi : 0;
      return {
        id: p.id,
        nama: p.nama,
        sku: p.sku,
        foto: (p.foto as string[])[0] ?? null,
        kategori: { id: p.kategori.id, nama: p.kategori.nama },
        harga: p.harga,
        hargaCoret: p.hargaCoret,
        stok: tersedia,
        minStok: p.minStok,
        statusStok: statusStok(tersedia, p.minStok),
        modeInstan: p.modeInstan,
        modeSameday: p.modeSameday,
        modeJadwal: p.modeJadwal,
        isBesarBeku: p.isBesarBeku,
        isFlashSale: p.isFlashSale,
        status: p.status,
        createdAt: p.createdAt,
      };
    });
    const hitung = {
      semua: baris.length,
      aktif: baris.filter((b) => b.status === "AKTIF").length,
      draft: baris.filter((b) => b.status === "DRAFT").length,
      menipis: baris.filter((b) => b.statusStok !== "AMAN").length,
    };
    const tersaring = baris.filter((b) => q.filter === "semua" || (q.filter === "aktif" ? b.status === "AKTIF" : q.filter === "draft" ? b.status === "DRAFT" : b.statusStok !== "AMAN"));
    const kunci = { nama: (b: (typeof baris)[number]) => b.nama, harga: (b: (typeof baris)[number]) => b.harga, stok: (b: (typeof baris)[number]) => b.stok, terbaru: (b: (typeof baris)[number]) => b.createdAt.getTime() }[q.sort];
    tersaring.sort((a, b) => {
      const x = kunci(a);
      const y = kunci(b);
      const c = typeof x === "string" ? x.localeCompare(y as string, "id") : (x as number) - (y as number);
      return q.arah === "asc" ? c : -c;
    });
    const start = (q.page - 1) * q.pageSize;
    return { total: tersaring.length, page: q.page, pageSize: q.pageSize, hitung, data: tersaring.slice(start, start + q.pageSize) };
  });

  app.get("/produk/:id", async (req) => {
    const { id } = parse(z.object({ id: zInt }), req.params);
    const p = await db.produk.findUnique({
      where: { id },
      include: { kategori: true, stok: { include: { hub: { select: { nama: true } } } }, logMode: { orderBy: { waktu: "desc" }, take: 20, include: { admin: { select: { nama: true } } } } },
    });
    if (!p) throw tidakAda("Produk");
    return p;
  });

  app.post("/produk", async (req) => {
    const body = parse(produkInput, req.body);
    validasi(body);
    if (await db.produk.findUnique({ where: { sku: body.sku } })) throw konflik(`SKU ${body.sku} sudah dipakai`);
    const adminId = auth(req).sub;
    return db.$transaction(async (tx) => {
      const p = await tx.produk.create({ data: body });
      const hubs = await tx.hub.findMany({ select: { id: true } });
      await tx.stokHub.createMany({ data: hubs.map((h) => ({ produkId: p.id, hubId: h.id })) }); // stok awal diisi di FA-06
      await logMode(tx, p.id, adminId, null, body);
      return p;
    });
  });

  app.patch("/produk/:id", async (req) => {
    const { id } = parse(z.object({ id: zInt }), req.params);
    const lama = await db.produk.findUnique({ where: { id } });
    if (!lama) throw tidakAda("Produk");
    const patch = parse(produkInput.partial(), req.body);
    const gabung = { ...produkInput.parse({ ...lama, foto: lama.foto }), ...patch } as ProdukInput;
    if (gabung.isBesarBeku) gabung.modeInstan = false; // centang besar/beku → Instan mati dan terkunci
    validasi(gabung);
    if (patch.sku && patch.sku !== lama.sku && (await db.produk.findUnique({ where: { sku: patch.sku } }))) throw konflik(`SKU ${patch.sku} sudah dipakai`);
    const adminId = auth(req).sub;
    return db.$transaction(async (tx) => {
      await logMode(tx, id, adminId, lama, gabung);
      return tx.produk.update({ where: { id }, data: gabung });
    });
  });

  // Toggle satu mode langsung dari tabel (seq 04d).
  app.patch("/produk/:id/mode", async (req) => {
    const { id } = parse(z.object({ id: zInt }), req.params);
    const { mode, nilai } = parse(z.object({ mode: zMode, nilai: z.boolean() }), req.body);
    const p = await db.produk.findUnique({ where: { id } });
    if (!p) throw tidakAda("Produk");
    const baru = { ...p, [kolomMode[mode]]: nilai };
    const err = validasiProduk(baru);
    if (err) throw tolak(err);
    const adminId = auth(req).sub;
    return db.$transaction(async (tx) => {
      await logMode(tx, id, adminId, p, baru);
      const u = await tx.produk.update({ where: { id }, data: { [kolomMode[mode]]: nilai } });
      return { id: u.id, modeInstan: u.modeInstan, modeSameday: u.modeSameday, modeJadwal: u.modeJadwal, modes: modeAktif(u) };
    });
  });

  app.post("/upload", async (req) => {
    const urls: string[] = [];
    for await (const part of req.files()) {
      if (!tipeFotoDiizinkan(part.mimetype)) throw tolak("Foto harus JPG, PNG, atau WebP");
      const buf = await part.toBuffer();
      urls.push(await unggahFoto(buf, part.mimetype));
    }
    if (urls.length === 0) throw tolak("Pilih foto dulu");
    return { urls };
  });
};
