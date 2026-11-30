// Keranjang dipisah per mode (FC-06) beserta validasi ulang stok/mode dan voucher.
import type { Db } from "../db";
import type { Mode, Voucher } from "../generated/prisma/client";
import { hitungTotal, cekVoucher, type VoucherData } from "../rules/harga";
import { modeAktif } from "../rules/produk";
import { MODES, statusMode, batchBerikutnya, hitungEta } from "../rules/waktu";
import { alamatAktif, includeKartu, kartuProduk, penggunaBaru, sesiFlashAktif } from "./katalog";

export const voucherData = (v: Voucher): VoucherData => ({ ...v, modeBerlaku: v.modeBerlaku as Mode[] });

export async function ambilKeranjang(db: Db, pelangganId: number) {
  return db.keranjang.upsert({ where: { pelangganId }, create: { pelangganId }, update: {} });
}

export async function lihatKeranjang(db: Db, pelangganId: number, now = new Date()) {
  const alamat = await alamatAktif(db, pelangganId);
  const keranjang = await ambilKeranjang(db, pelangganId);
  if (!alamat) return { alamat: null, grup: [], ringkasan: null, voucher: null, jumlahItem: 0 };
  const hubId = alamat.kecamatan.hubId;
  const [items, flash, voucher, baru] = await Promise.all([
    db.itemKeranjang.findMany({ where: { keranjangId: keranjang.id }, include: { produk: { include: includeKartu(hubId) } }, orderBy: { createdAt: "asc" } }),
    sesiFlashAktif(db, now),
    keranjang.voucherId ? db.voucher.findUnique({ where: { id: keranjang.voucherId } }) : null,
    penggunaBaru(db, pelangganId),
  ]);
  const jam = Object.fromEntries(statusMode(now).map((s) => [s.mode, s]));

  const baris = items.map((it) => {
    const kartu = kartuProduk(it.produk, !!flash);
    let masalah: string | null = null;
    if (it.produk.status !== "AKTIF") masalah = "Produk tidak dijual lagi";
    else if (!modeAktif(it.produk).includes(it.mode)) masalah = "Tidak tersedia untuk mode ini"; // BR-32
    else if (kartu.stok === 0) masalah = "Stok habis";
    else if (kartu.stok < it.jumlah) masalah = `Stok tersisa ${kartu.stok}`;
    else if (!jam[it.mode].buka) masalah = `${jam[it.mode].keterangan}`;
    return { produk: kartu, mode: it.mode, jumlah: it.jumlah, masalah };
  });

  const valid = baris.filter((b) => !b.masalah);
  const dasarTotal = valid.map((b) => ({ mode: b.mode, jumlah: b.jumlah, hargaJual: b.produk.hargaJual, hargaNormal: b.produk.hargaNormal }));
  const tanpaVoucher = hitungTotal(dasarTotal);

  let infoVoucher: null | { kode: string; nama: string; bisa: boolean; potongan: number; alasan: string | null } = null;
  let potongan = 0;
  if (voucher) {
    const c = cekVoucher(voucherData(voucher), { subtotalPerMode: tanpaVoucher.subtotalPerMode, penggunaBaru: baru, now });
    potongan = c.bisa ? c.potongan : 0;
    infoVoucher = { kode: voucher.kode, nama: voucher.nama, bisa: c.bisa, potongan, alasan: c.bisa ? null : c.alasan };
  }
  const ringkasan = hitungTotal(dasarTotal, potongan);

  const grup = MODES.filter((m) => baris.some((b) => b.mode === m)).map((mode) => {
    const p = ringkasan.pengiriman.find((x) => x.mode === mode);
    const batch = mode === "SAMEDAY" ? batchBerikutnya(now) : null;
    return {
      mode,
      item: baris.filter((b) => b.mode === mode),
      subtotal: p?.subtotal ?? 0,
      ongkir: p?.ongkir ?? 0,
      ongkirAsli: p?.ongkirAsli ?? 0,
      batch,
      eta: mode === "JADWAL" ? null : hitungEta(mode, now, { batch }),
    };
  });

  return {
    alamat: { id: alamat.id, label: alamat.label, alamatLengkap: alamat.alamatLengkap, kecamatan: alamat.kecamatan.nama, hub: { id: hubId, nama: alamat.kecamatan.hub.nama } },
    grup,
    ringkasan,
    voucher: infoVoucher,
    jumlahItem: baris.reduce((s, b) => s + b.jumlah, 0),
    adaMasalah: baris.some((b) => b.masalah),
  };
}
