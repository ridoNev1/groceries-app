// Harga, ongkir, voucher, dan total (BR-06, BR-08, BR-13, BR-16–18, BR-20, BR-37).
import type { Mode, TipeVoucher, StatusVoucher } from "../generated/prisma/enums";
import { ONGKIR } from "./waktu";

export const AMBANG_GRATIS_ONGKIR = 75_000;

type ProdukHarga = { harga: number; hargaCoret: number | null; isFlashSale: boolean; hargaFlashSale: number | null };

/**
 * Harga jual & harga coret.
 * Saat sesi flash sale aktif dan produk ikut: jual = harga flash, coret = harga normal (BR-08).
 * Di luar sesi: jual = harga, coret = harga_coret bila lebih tinggi.
 */
export function hargaProduk(p: ProdukHarga, flashAktif: boolean) {
  if (flashAktif && p.isFlashSale && p.hargaFlashSale != null && p.hargaFlashSale < p.harga) {
    return { hargaJual: p.hargaFlashSale, hargaNormal: p.harga, flashSale: true, persenDiskon: persen(p.harga, p.hargaFlashSale) };
  }
  const coret = p.hargaCoret != null && p.hargaCoret > p.harga ? p.hargaCoret : p.harga;
  return { hargaJual: p.harga, hargaNormal: coret, flashSale: false, persenDiskon: persen(coret, p.harga) };
}

export const persen = (normal: number, jual: number) => (normal > jual ? Math.round(((normal - jual) / normal) * 100) : 0);

// ---------- Voucher ----------

export type VoucherData = {
  kode: string;
  tipe: TipeVoucher;
  nilai: number;
  maksPotongan: number | null;
  minBelanja: number;
  kuota: number;
  terpakai: number;
  modeBerlaku: Mode[];
  khususPenggunaBaru: boolean;
  mulai: Date;
  berakhir: Date;
  status: StatusVoucher;
};

export type StatusVoucherEfektif = "DRAFT" | "TERJADWAL" | "AKTIF" | "BERAKHIR";

/** BR-34. */
export function statusVoucher(v: Pick<VoucherData, "status" | "mulai" | "berakhir" | "kuota" | "terpakai">, now: Date): StatusVoucherEfektif {
  if (v.status === "DRAFT") return "DRAFT";
  if (now < v.mulai) return "TERJADWAL";
  if (now > v.berakhir || v.terpakai >= v.kuota) return "BERAKHIR";
  return "AKTIF";
}

export function potonganVoucher(v: Pick<VoucherData, "tipe" | "nilai" | "maksPotongan">, subtotal: number) {
  const raw = v.tipe === "POTONGAN" ? v.nilai : Math.floor((subtotal * v.nilai) / 100);
  const capped = v.tipe === "PERSEN" && v.maksPotongan != null ? Math.min(raw, v.maksPotongan) : raw;
  return Math.min(capped, subtotal); // tidak pernah melebihi belanja; ongkir tidak dipotong (BR-17)
}

/**
 * BR-16. Min. belanja dan potongan dihitung dari subtotal item di mode yang berlaku.
 * Mengembalikan alasan dalam Bahasa Indonesia bila tidak bisa dipakai.
 */
export function cekVoucher(
  v: VoucherData,
  ctx: { subtotalPerMode: Partial<Record<Mode, number>>; penggunaBaru: boolean; now: Date },
): { bisa: true; potongan: number; dasar: number } | { bisa: false; alasan: string; kurang?: number } {
  const st = statusVoucher(v, ctx.now);
  if (st === "DRAFT" || st === "TERJADWAL") return { bisa: false, alasan: "Voucher belum berlaku" };
  if (st === "BERAKHIR") return { bisa: false, alasan: v.terpakai >= v.kuota ? "Kuota voucher habis" : "Voucher sudah berakhir" };
  if (v.khususPenggunaBaru && !ctx.penggunaBaru) return { bisa: false, alasan: "Khusus pengguna baru" };
  const dasar = v.modeBerlaku.reduce((s, m) => s + (ctx.subtotalPerMode[m] ?? 0), 0);
  if (dasar === 0) return { bisa: false, alasan: `Hanya untuk pengiriman ${v.modeBerlaku.map(labelMode).join(", ")}` };
  if (dasar < v.minBelanja) return { bisa: false, alasan: `Belanja ${rupiah(v.minBelanja - dasar)} lagi`, kurang: v.minBelanja - dasar };
  return { bisa: true, potongan: potonganVoucher(v, dasar), dasar };
}

// ---------- Total ----------

export type BarisHarga = { mode: Mode; jumlah: number; hargaJual: number; hargaNormal: number };

/** BR-06, BR-13, BR-20, BR-37. Satu pengiriman per mode yang ada di keranjang. */
export function hitungTotal(items: BarisHarga[], potongan = 0) {
  const subtotalPerMode: Partial<Record<Mode, number>> = {};
  let subtotal = 0;
  let diskonProduk = 0;
  for (const it of items) {
    const s = it.hargaJual * it.jumlah;
    subtotalPerMode[it.mode] = (subtotalPerMode[it.mode] ?? 0) + s;
    subtotal += s;
    diskonProduk += (it.hargaNormal - it.hargaJual) * it.jumlah;
  }
  const gratisOngkir = subtotal >= AMBANG_GRATIS_ONGKIR;
  const pengiriman = (Object.keys(subtotalPerMode) as Mode[]).map((mode) => ({
    mode,
    subtotal: subtotalPerMode[mode]!,
    ongkirAsli: ONGKIR[mode],
    ongkir: gratisOngkir ? 0 : ONGKIR[mode],
  }));
  const ongkirAsli = pengiriman.reduce((s, p) => s + p.ongkirAsli, 0);
  const totalOngkir = gratisOngkir ? 0 : ongkirAsli;
  const ongkirDigratiskan = ongkirAsli - totalOngkir;
  return {
    subtotal,
    subtotalPerMode,
    diskonProduk,
    pengiriman,
    totalOngkir,
    ongkirDigratiskan,
    gratisOngkir,
    sisaGratisOngkir: Math.max(0, AMBANG_GRATIS_ONGKIR - subtotal),
    potonganVoucher: potongan,
    totalBayar: subtotal + totalOngkir - potongan,
    hemat: diskonProduk + ongkirDigratiskan + potongan,
  };
}

export const labelMode = (m: Mode) => ({ INSTAN: "Instan", SAMEDAY: "Same-day", JADWAL: "Jadwal" })[m];
export const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
