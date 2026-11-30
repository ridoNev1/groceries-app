// Jam operasional & mode pengiriman (PRD bagian 2, BR-09, BR-30, BR-38).
// Semua perhitungan memakai jam lokal proses; server dijalankan dengan TZ=Asia/Jakarta.
import type { Mode } from "../generated/prisma/enums";

export const MODES: Mode[] = ["INSTAN", "SAMEDAY", "JADWAL"];

export const ONGKIR: Record<Mode, number> = { INSTAN: 9000, SAMEDAY: 10000, JADWAL: 12000 };

export const JAM_BUKA = "07:00";
const BATAS: Record<"INSTAN" | "SAMEDAY", string> = { INSTAN: "21:30", SAMEDAY: "18:00" };
export const BATCH_SAMEDAY = ["12:00", "15:00", "18:00"];
export const SLOT_JADWAL: [string, string][] = [
  ["08:00", "10:00"],
  ["10:00", "12:00"],
  ["13:00", "15:00"],
  ["16:00", "18:00"],
  ["19:00", "21:00"],
];
export const HARI_JADWAL = 7; // hari ini s.d. 7 hari ke depan
export const INSTAN_MENIT = 30;

export const menit = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
export const menitDari = (d: Date) => d.getHours() * 60 + d.getMinutes();

/** Tanggal lokal (00:00) + jam "HH:MM". */
export function padaJam(hari: Date, hhmm: string): Date {
  const d = new Date(hari);
  const [h, m] = hhmm.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

export function awalHari(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function tambahHari(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** "YYYY-MM-DD" dari tanggal lokal. */
export function isoTanggal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export type StatusMode = { mode: Mode; buka: boolean; keterangan: string };

/** BR-38: Instan s.d. 21.30, Same-day s.d. 18.00, Jadwal selalu bisa dipilih (slot yang menentukan). */
export function statusMode(now: Date): StatusMode[] {
  const t = menitDari(now);
  const buka = menit(JAM_BUKA);
  return MODES.map((mode) => {
    if (mode === "JADWAL") return { mode, buka: true, keterangan: "Pilih tanggal dan slot" };
    const tutup = menit(BATAS[mode]);
    if (t < buka) return { mode, buka: false, keterangan: `Buka pukul ${JAM_BUKA}` };
    if (t > tutup) return { mode, buka: false, keterangan: `Buka besok pukul ${JAM_BUKA}` };
    return { mode, buka: true, keterangan: `Sampai ${BATAS[mode].replace(":", ".")}` };
  });
}

export const modeBuka = (mode: Mode, now: Date) => statusMode(now).find((s) => s.mode === mode)!.buka;

/** Mode tercepat yang buka (untuk beranda saat tab default tutup). */
export const modeDefault = (now: Date): Mode => statusMode(now).find((s) => s.buka)!.mode;

/** Same-day: pesanan ikut batch berikutnya (>= sekarang). null bila lewat 18.00. */
export function batchBerikutnya(now: Date): string | null {
  const t = menitDari(now);
  return BATCH_SAMEDAY.find((b) => menit(b) >= t) ?? null;
}

/** Estimasi tiba per mode (PRD bagian 2). */
export function hitungEta(
  mode: Mode,
  now: Date,
  opts: { batch?: string | null; slot?: { tanggal: Date; jamSelesai: string } } = {},
): Date | null {
  if (mode === "INSTAN") return new Date(now.getTime() + INSTAN_MENIT * 60_000);
  if (mode === "SAMEDAY") {
    const b = opts.batch ?? batchBerikutnya(now);
    return b ? new Date(padaJam(now, b).getTime() + 3 * 3_600_000) : null;
  }
  return opts.slot ? padaJam(opts.slot.tanggal, opts.slot.jamSelesai) : null;
}

/** BR-09: slot bisa dipilih bila mulai >= 1 jam lagi dan kuota belum penuh. */
export function slotBisaDipilih(slot: { tanggal: Date; jamMulai: string; kuota: number; terisi: number }, now: Date) {
  const mulai = padaJam(slot.tanggal, slot.jamMulai);
  if (mulai.getTime() - now.getTime() < 3_600_000) return { bisa: false, alasan: "Sudah lewat" };
  if (slot.terisi >= slot.kuota) return { bisa: false, alasan: "Penuh" };
  return { bisa: true, alasan: null };
}

/** BR-30: pengiriman Jadwal masuk papan pemenuhan pada hari-H, 1 jam sebelum slot. */
export function jadwalMasukPapan(slot: { tanggal: Date; jamMulai: string }, now: Date): boolean {
  return padaJam(slot.tanggal, slot.jamMulai).getTime() - now.getTime() <= 3_600_000;
}
