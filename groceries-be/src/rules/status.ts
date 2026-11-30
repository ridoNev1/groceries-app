// Status pengiriman, pemetaan ke pelanggan, dan aturan pembatalan
// (BR-19, BR-25, BR-26, BR-29, BR-41, FA-03).
import type { StatusPengiriman, StatusOrder, Mode } from "../generated/prisma/enums";

/** Kolom papan pemenuhan, urut maju. DIJADWALKAN tampil di kolom Baru saat sudah hari-H. */
export const ALUR_PAPAN: StatusPengiriman[] = ["BARU", "DIKEMAS", "SIAP_DIAMBIL", "DIANTAR", "SELESAI"];

const posisi = (s: StatusPengiriman) => (s === "DIJADWALKAN" ? 0 : ALUR_PAPAN.indexOf(s));

export type CekPindah = { boleh: true; mundur: boolean } | { boleh: false; alasan: string };

/** BR-29: maju satu kolom; mundur butuh konfirmasi. Selesai/Dibatalkan final. */
export function cekPindahStatus(dari: StatusPengiriman, ke: StatusPengiriman, konfirmasiMundur: boolean): CekPindah {
  if (dari === "SELESAI" || dari === "DIBATALKAN" || dari === "MENUNGGU_PEMBAYARAN")
    return { boleh: false, alasan: "Pengiriman ini tidak bisa dipindah" };
  const a = posisi(dari);
  const b = posisi(ke);
  if (b < 0 || ke === "DIJADWALKAN") return { boleh: false, alasan: "Status tujuan tidak dikenal" };
  if (b === a) return { boleh: false, alasan: "Status sama" };
  if (b === a + 1) return { boleh: true, mundur: false };
  if (b > a + 1) return { boleh: false, alasan: "Kartu hanya bisa maju satu kolom" };
  if (!konfirmasiMundur) return { boleh: false, alasan: "Memindahkan mundur perlu konfirmasi" };
  return { boleh: true, mundur: true };
}

export type StatusPelanggan = "MENUNGGU_PEMBAYARAN" | "DITERIMA" | "DIJADWALKAN" | "DIKEMAS" | "DIANTAR" | "TIBA" | "DIBATALKAN";

/** BR-19. */
export function statusUntukPelanggan(s: StatusPengiriman): StatusPelanggan {
  switch (s) {
    case "MENUNGGU_PEMBAYARAN":
      return "MENUNGGU_PEMBAYARAN";
    case "BARU":
      return "DITERIMA";
    case "DIJADWALKAN":
      return "DIJADWALKAN";
    case "DIKEMAS":
    case "SIAP_DIAMBIL":
      return "DIKEMAS";
    case "DIANTAR":
      return "DIANTAR";
    case "SELESAI":
      return "TIBA";
    case "DIBATALKAN":
      return "DIBATALKAN";
  }
}

const SUDAH_DIPROSES: StatusPengiriman[] = ["DIKEMAS", "SIAP_DIAMBIL", "DIANTAR", "SELESAI"];

/** BR-41: pelanggan boleh batal selama belum ada pengiriman Dikemas (atau lebih jauh). */
export function pelangganBolehBatal(order: { status: StatusOrder }, pengiriman: { status: StatusPengiriman }[]) {
  if (order.status !== "MENUNGGU_PEMBAYARAN" && order.status !== "LUNAS") return false;
  return !pengiriman.some((p) => SUDAH_DIPROSES.includes(p.status));
}

/** BR-26: admin boleh batal selama belum ada pengiriman Selesai. */
export function adminBolehBatal(order: { status: StatusOrder }, pengiriman: { status: StatusPengiriman }[]) {
  if (order.status !== "MENUNGGU_PEMBAYARAN" && order.status !== "LUNAS") return false;
  return !pengiriman.some((p) => p.status === "SELESAI");
}

export const ALASAN_BATAL_ADMIN = ["Stok habis", "Permintaan pelanggan", "Di luar jangkauan", "Lainnya"] as const;

/**
 * FA-03: satu kurir bisa membawa beberapa pengiriman Same-day dalam satu batch,
 * tapi hanya satu pengiriman Instan (dan Instan tidak digabung dengan yang lain).
 */
export function kurirBisaDitugaskan(
  baru: { mode: Mode; batch: string | null },
  aktif: { mode: Mode; batch: string | null }[],
): boolean {
  if (aktif.length === 0) return true;
  if (baru.mode !== "SAMEDAY") return false;
  return aktif.every((a) => a.mode === "SAMEDAY" && a.batch === baru.batch);
}
