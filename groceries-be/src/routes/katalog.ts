// Beranda, katalog per mode, cari, detail, promo, rekomendasi, slot (FC-01–03, 05, 13, 14, 17).
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import type { Db } from "../db";
import type { Mode, Prisma } from "../generated/prisma/client";
import { auth, parse, tidakAda, tolak, zInt } from "../http";
import { AMBANG_GRATIS_ONGKIR } from "../rules/harga";
import { awalHari, HARI_JADWAL, isoTanggal, modeDefault, SLOT_JADWAL, slotBisaDipilih, statusMode, tambahHari } from "../rules/waktu";
import { alamatAktif, includeKartu, kartuProduk, sesiFlashAktif, terjualSejak, whereKatalog } from "../services/katalog";
import { lihatKeranjang } from "../services/keranjang";

const zMode = z.enum(["INSTAN", "SAMEDAY", "JADWAL"]);
const TAB_REKOMENDASI = ["untukmu", "beli-lagi", "hemat", "baru"] as const;

async function hubPelanggan(db: Db, pelangganId: number) {
  const a = await alamatAktif(db, pelangganId);
  if (!a) throw tolak("Tambahkan alamat pengiriman dulu");
  return a;
}

/**
 * Produk aktif di hub, terfilter mode, sudah dalam bentuk kartu.
 * ponytail: memuat semua produk yang cocok lalu mengurutkan di memori; cukup untuk katalog ratusan SKU,
 * pindahkan ke query berhalaman bila katalog membesar.
 */
async function kartuHub(db: Db, hubId: number, mode: Mode | null, extra: Prisma.ProdukWhereInput = {}) {
  const [produk, flash] = await Promise.all([
    db.produk.findMany({ where: whereKatalog(mode, extra), include: includeKartu(hubId), orderBy: { id: "asc" } }),
    sesiFlashAktif(db),
  ]);
  return { kartu: produk.map((p) => kartuProduk(p, !!flash)), flash, produk };
}

/** FC-17: kategori prioritas (Kebutuhan Pokok, Mi Instan, Snack, Minuman, lainnya), lalu terlaris 30 hari. */
async function urutRekomendasi<T extends { id: number; kategori: { id: number } }>(db: Db, hubId: number, list: T[]) {
  const [kategori, laris] = await Promise.all([db.kategori.findMany(), terjualSejak(db, hubId, tambahHari(new Date(), -30))]);
  const prio = new Map(kategori.map((k) => [k.id, k.urutanPrioritas]));
  return [...list].sort((a, b) => (prio.get(a.kategori.id) ?? 99) - (prio.get(b.kategori.id) ?? 99) || (laris.get(b.id) ?? 0) - (laris.get(a.id) ?? 0));
}

export const ruteKatalog: FastifyPluginAsync = async (app) => {
  const db = app.db;
  app.addHook("preHandler", app.wajibPelanggan); // semua layar katalog butuh login (FC-11)

  app.get("/kategori", async () => db.kategori.findMany({ orderBy: { urutanPrioritas: "asc" } }));

  app.get("/beranda", async (req) => {
    const q = parse(z.object({ mode: zMode.optional() }), req.query);
    const now = new Date();
    const alamat = await hubPelanggan(db, auth(req).sub);
    const hubId = alamat.kecamatan.hubId;
    const status = statusMode(now);
    // Tab default Instan; bila tutup, pindah ke mode yang masih buka (FC-01 AC).
    const mode: Mode = q.mode && status.find((s) => s.mode === q.mode)?.buka ? q.mode : modeDefault(now);
    const [{ kartu, flash }, kategori, keranjang] = await Promise.all([kartuHub(db, hubId, mode), db.kategori.findMany({ orderBy: { urutanPrioritas: "asc" } }), lihatKeranjang(db, auth(req).sub, now)]);

    let flashSale = null;
    if (flash) {
      const ikut = kartu.filter((k) => k.flashSale);
      const terjual = await terjualSejak(db, hubId, flash.mulai, ikut.map((k) => k.id));
      flashSale = {
        berakhir: flash.berakhir,
        produk: ikut.map((k) => {
          const t = terjual.get(k.id) ?? 0;
          return { ...k, terjualSesi: t, barTerjual: t + k.stok === 0 ? 0 : t / (t + k.stok) }; // BR-08
        }),
      };
    }
    const subtotal = keranjang.ringkasan?.subtotal ?? 0;
    return {
      alamat: { id: alamat.id, label: alamat.label, alamatLengkap: alamat.alamatLengkap, kecamatan: alamat.kecamatan.nama, hub: alamat.kecamatan.hub.nama },
      statusMode: status,
      mode,
      kategori,
      flashSale,
      rail: kartu.filter((k) => !k.habis).slice(0, 20),
      gratisOngkir: { ambang: AMBANG_GRATIS_ONGKIR, subtotal, sisa: Math.max(0, AMBANG_GRATIS_ONGKIR - subtotal) }, // BR-37
      jumlahKeranjang: keranjang.jumlahItem,
    };
  });

  // Grid katalog + pencarian (FC-13): nama mengandung kata kunci, tidak peka huruf, terfilter mode.
  app.get("/katalog", async (req) => {
    const q = parse(z.object({ mode: zMode.optional(), kategoriId: zInt.optional(), q: z.string().trim().max(100).optional() }), req.query);
    const alamat = await hubPelanggan(db, auth(req).sub);
    const where: Prisma.ProdukWhereInput = { ...(q.kategoriId ? { kategoriId: q.kategoriId } : {}), ...(q.q ? { nama: { contains: q.q } } : {}) };
    const { kartu } = await kartuHub(db, alamat.kecamatan.hubId, q.mode ?? null, where);
    return { produk: await urutRekomendasi(db, alamat.kecamatan.hubId, kartu) };
  });

  app.get("/produk/:id", async (req) => {
    const { id } = parse(z.object({ id: zInt }), req.params);
    const alamat = await hubPelanggan(db, auth(req).sub);
    const hubId = alamat.kecamatan.hubId;
    const p = await db.produk.findFirst({ where: { id, status: "AKTIF" }, include: includeKartu(hubId) });
    if (!p) throw tidakAda("Produk");
    const flash = await sesiFlashAktif(db);
    const kartu = kartuProduk(p, !!flash);
    const [bulanIni, { kartu: lain }] = await Promise.all([
      terjualSejak(db, hubId, new Date(new Date().getFullYear(), new Date().getMonth(), 1), [id]),
      kartuHub(db, hubId, null, { id: { not: id } }),
    ]);
    return {
      ...kartu,
      fotoSemua: p.foto as string[],
      deskripsi: p.deskripsi,
      terjualBulanIni: bulanIni.get(id) ?? 0,
      flashBerakhir: kartu.flashSale ? flash!.berakhir : null,
      kirimKe: { label: alamat.label, alamatLengkap: alamat.alamatLengkap, kecamatan: alamat.kecamatan.nama },
      seringDibeliBersama: (await urutRekomendasi(db, hubId, lain.filter((k) => !k.habis))).slice(0, 10),
    };
  });

  // FC-14: produk diskon (harga coret / flash), urut persen terbesar.
  app.get("/promo", async (req) => {
    const q = parse(z.object({ mode: zMode.optional(), q: z.string().trim().max(100).optional() }), req.query);
    const alamat = await hubPelanggan(db, auth(req).sub);
    const { kartu, flash } = await kartuHub(db, alamat.kecamatan.hubId, q.mode ?? null, q.q ? { nama: { contains: q.q } } : {});
    return { flashBerakhir: flash?.berakhir ?? null, produk: kartu.filter((k) => k.persenDiskon > 0).sort((a, b) => b.persenDiskon - a.persenDiskon) };
  });

  app.get("/rekomendasi", async (req) => {
    const q = parse(z.object({ mode: zMode.optional(), tab: z.enum(TAB_REKOMENDASI).default("untukmu") }), req.query);
    const pelangganId = auth(req).sub;
    const alamat = await hubPelanggan(db, pelangganId);
    const hubId = alamat.kecamatan.hubId;
    let { kartu } = await kartuHub(db, hubId, q.mode ?? null);
    kartu = kartu.filter((k) => !k.habis); // selalu stok > 0
    if (q.tab === "beli-lagi") {
      const pernah = await db.itemOrder.findMany({ where: { pengiriman: { status: "SELESAI", order: { pelangganId } } }, select: { produkId: true }, distinct: ["produkId"] });
      const ids = new Set(pernah.map((x) => x.produkId));
      kartu = kartu.filter((k) => ids.has(k.id));
    }
    if (q.tab === "hemat") kartu = kartu.filter((k) => k.persenDiskon > 0);
    if (q.tab === "baru") {
      const terbaru = await db.produk.findMany({ where: { id: { in: kartu.map((k) => k.id) } }, select: { id: true }, orderBy: { createdAt: "desc" }, take: 20 });
      const urut = new Map(terbaru.map((p, i) => [p.id, i]));
      return { tab: q.tab, produk: kartu.filter((k) => urut.has(k.id)).sort((a, b) => urut.get(a.id)! - urut.get(b.id)!) };
    }
    return { tab: q.tab, produk: (await urutRekomendasi(db, hubId, kartu)).slice(0, 30) };
  });

  // FC-03: tanggal hari ini s.d. 7 hari, slot dengan status penuh/lewat.
  app.get("/slot", async (req) => {
    const q = parse(z.object({ tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }), req.query);
    const alamat = await hubPelanggan(db, auth(req).sub);
    const now = new Date();
    const hari = Array.from({ length: HARI_JADWAL + 1 }, (_, i) => isoTanggal(tambahHari(awalHari(now), i)));
    const tanggal = q.tanggal ?? hari[0];
    if (!hari.includes(tanggal)) throw tolak("Tanggal di luar rentang 7 hari");
    const where = { hubId: alamat.kecamatan.hubId, tanggal: new Date(`${tanggal}T00:00:00Z`) };
    // Slot bergulir: baris dibuat saat tanggalnya pertama kali diminta (kuota default skema).
    await db.slotJadwal.createMany({ data: SLOT_JADWAL.map(([jamMulai, jamSelesai]) => ({ ...where, jamMulai, jamSelesai })), skipDuplicates: true });
    const slot = await db.slotJadwal.findMany({ where, orderBy: { jamMulai: "asc" } });
    const lokal = new Date(`${tanggal}T00:00:00`);
    return {
      hari,
      tanggal,
      slot: SLOT_JADWAL.map(([mulai, selesai]) => {
        const s = slot.find((x) => x.jamMulai === mulai);
        if (!s) return { id: null, jamMulai: mulai, jamSelesai: selesai, bisa: false, alasan: "Tidak tersedia" };
        const c = slotBisaDipilih({ ...s, tanggal: lokal }, now);
        return { id: s.id, jamMulai: mulai, jamSelesai: selesai, sisa: s.kuota - s.terisi, bisa: c.bisa, alasan: c.alasan };
      }),
    };
  });

};
