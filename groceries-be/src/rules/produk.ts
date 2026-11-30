// Validasi produk (BR-01–03, FA-04).
import type { Mode, StatusProduk } from "../generated/prisma/enums";

export type ModeProduk = { modeInstan: boolean; modeSameday: boolean; modeJadwal: boolean };

export const kolomMode: Record<Mode, keyof ModeProduk> = { INSTAN: "modeInstan", SAMEDAY: "modeSameday", JADWAL: "modeJadwal" };

export const modeAktif = (p: ModeProduk): Mode[] =>
  (Object.keys(kolomMode) as Mode[]).filter((m) => p[kolomMode[m]]);

/** Mengembalikan pesan error pertama, atau null bila valid. */
export function validasiProduk(
  p: ModeProduk & { status: StatusProduk; isBesarBeku: boolean; harga: number; isFlashSale: boolean; hargaFlashSale: number | null },
): string | null {
  if (p.isBesarBeku && p.modeInstan) return "Produk besar/beku tidak bisa dikirim Instan";
  if (p.status === "AKTIF" && modeAktif(p).length === 0) return "Produk aktif wajib punya minimal satu mode pengiriman";
  if (p.isFlashSale) {
    if (p.hargaFlashSale == null) return "Harga flash sale wajib diisi bila ikut flash sale";
    if (p.hargaFlashSale >= p.harga) return "Harga flash sale harus lebih rendah dari harga";
  }
  return null;
}

/** BR-12: mode tab aktif bila tersedia, kalau tidak mode tercepat yang tersedia. */
export function modeUntukKeranjang(p: ModeProduk, modeTab: Mode): Mode | null {
  if (p[kolomMode[modeTab]]) return modeTab;
  return modeAktif(p)[0] ?? null;
}

export type StatusStok = "AMAN" | "MENIPIS" | "HABIS";
/** BR-24: menipis bila stok tersedia <= min. stok. */
export function statusStok(tersedia: number, minStok: number): StatusStok {
  if (tersedia <= 0) return "HABIS";
  if (tersedia <= minStok) return "MENIPIS";
  return "AMAN";
}
