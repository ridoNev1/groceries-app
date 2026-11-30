// Tampilan produk untuk pelanggan: harga efektif, mode aktif, stok tersedia di hub.
import type { Db, Tx } from "../db";
import type { Mode, Prisma } from "../generated/prisma/client";
import { hargaProduk } from "../rules/harga";
import { kolomMode, modeAktif } from "../rules/produk";

export async function sesiFlashAktif(db: Db | Tx, now = new Date()) {
  return db.sesiFlashSale.findFirst({ where: { mulai: { lte: now }, berakhir: { gt: now } } });
}

export const includeKartu = (hubId: number) =>
  ({ kategori: true, stok: { where: { hubId } } }) satisfies Prisma.ProdukInclude;

type ProdukKartu = Prisma.ProdukGetPayload<{ include: ReturnType<typeof includeKartu> }>;

export function kartuProduk(p: ProdukKartu, flashAktif: boolean) {
  const s = p.stok[0];
  const tersedia = s ? Math.max(0, s.stok - s.reservasi) : 0;
  const h = hargaProduk(p, flashAktif);
  const foto = p.foto as string[];
  return {
    id: p.id,
    sku: p.sku,
    nama: p.nama,
    berat: p.berat,
    foto: foto[0] ?? null,
    kategori: { id: p.kategori.id, nama: p.kategori.nama },
    ...h,
    modes: modeAktif(p),
    isBesarBeku: p.isBesarBeku,
    stok: tersedia,
    habis: tersedia === 0,
  };
}

/** Filter dasar katalog pelanggan: Aktif (BR-33) dan mode aktif (BR-01). */
export function whereKatalog(mode: Mode | null, extra: Prisma.ProdukWhereInput = {}): Prisma.ProdukWhereInput {
  return { status: "AKTIF", ...(mode ? { [kolomMode[mode]]: true } : {}), ...extra };
}

/** Terjual per produk sejak tanggal tertentu di hub (dari order Lunas, bukan dibatalkan). */
export async function terjualSejak(db: Db, hubId: number, sejak: Date, produkIds?: number[]) {
  const rows = await db.itemOrder.groupBy({
    by: ["produkId"],
    _sum: { jumlah: true },
    where: {
      ...(produkIds ? { produkId: { in: produkIds } } : {}),
      pengiriman: { status: { notIn: ["MENUNGGU_PEMBAYARAN", "DIBATALKAN"] }, order: { hubId, lunasAt: { gte: sejak } } },
    },
  });
  return new Map(rows.map((r) => [r.produkId, r._sum.jumlah ?? 0]));
}

/** Hub pelanggan = hub kecamatan alamat aktif keranjang, atau alamat utama. */
export async function alamatAktif(db: Db, pelangganId: number) {
  const k = await db.keranjang.findUnique({ where: { pelangganId }, include: { alamat: { include: { kecamatan: { include: { hub: true } } } } } });
  if (k?.alamat && !k.alamat.dihapus) return k.alamat;
  return db.alamat.findFirst({
    where: { pelangganId, dihapus: false },
    orderBy: [{ isUtama: "desc" }, { id: "asc" }],
    include: { kecamatan: { include: { hub: true } } },
  });
}

/** Pelanggan baru = belum pernah punya order Selesai (BR-16). */
export async function penggunaBaru(db: Db | Tx, pelangganId: number) {
  const n = await db.order.count({ where: { pelangganId, pengiriman: { some: { status: "SELESAI" } } } });
  return n === 0;
}
