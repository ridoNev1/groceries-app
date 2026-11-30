// Integration test memakai database grocery_test (TEST_DATABASE_URL) di VPS lewat SSH tunnel.
import { execSync } from "node:child_process";
import type { FastifyInstance } from "fastify";
import { buatApp } from "../src/app";
import { buatPrisma, type Db } from "../src/db";
import { hashPassword } from "../src/routes/auth";
import { SLOT_JADWAL } from "../src/rules/waktu";

const url = process.env.TEST_DATABASE_URL!;
let migrated = false;

/** Jam "palsu" hanya untuk Date; timer & I/O tetap asli. */
export function setJam(iso: string) {
  jest.useFakeTimers({
    doNotFake: ["nextTick", "setImmediate", "clearImmediate", "setTimeout", "clearTimeout", "setInterval", "clearInterval", "queueMicrotask", "hrtime", "performance"],
    now: new Date(iso),
  });
}

export async function siapkan(): Promise<{ app: FastifyInstance; db: Db }> {
  if (!migrated) {
    execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
    migrated = true;
  }
  const db = buatPrisma(url);
  const app = await buatApp(db);
  await app.ready();
  return { app, db };
}

export async function kosongkan(db: Db) {
  const tabel = await db.$queryRawUnsafe<{ t: string }[]>("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name <> '_prisma_migrations'");
  await db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 0");
    for (const { t } of tabel) await tx.$executeRawUnsafe(`DELETE FROM \`${t}\``);
    await tx.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 1");
  });
}

/** Data minimum: 1 hub, 1 kecamatan, 1 kategori, 3 produk, admin, 2 kurir, voucher BARU10, slot hari ini & besok. */
export async function fixture(db: Db, tanggal: string) {
  const hub = await db.hub.create({ data: { nama: "Hub Uji", alamat: "Jl. Uji", kecamatan: { create: [{ nama: "Tebet" }] } }, include: { kecamatan: true } });
  const kat = await db.kategori.create({ data: { nama: "Mi Instan", ikon: "-", urutanPrioritas: 1 } });
  const buat = (sku: string, nama: string, harga: number, mode: string, stok: number, besar = false) =>
    db.produk.create({
      data: { sku, nama, harga, kategoriId: kat.id, foto: ["https://example.test/a.jpg"], status: "AKTIF", isBesarBeku: besar, modeInstan: mode.includes("I"), modeSameday: mode.includes("S"), modeJadwal: mode.includes("J"), stok: { create: { hubId: hub.id, stok } } },
    });
  const mi = await buat("MI-1", "Indomie Goreng", 15000, "ISJ", 50);
  const krat = await buat("KRAT-1", "Teh Botol 1 krat", 98000, "SJ", 10, true);
  const langka = await buat("LANGKA-1", "Kopi Langka", 30000, "ISJ", 1);
  const admin = await db.admin.create({ data: { nama: "Admin Uji", email: "uji@demo.id", passwordHash: hashPassword("rahasia"), hubId: hub.id } });
  const kurir = await Promise.all(["Kurir A", "Kurir B"].map((nama) => db.kurir.create({ data: { nama, hubId: hub.id, noHp: "081100000000", kendaraan: "Motor", plat: "B 1 UJI" } })));
  const voucher = await db.voucher.create({
    data: { nama: "Baru", kode: "BARU10", tipe: "POTONGAN", nilai: 10000, minBelanja: 50000, kuota: 5, modeBerlaku: ["INSTAN", "SAMEDAY", "JADWAL"], khususPenggunaBaru: true, mulai: new Date("2026-01-01"), berakhir: new Date("2027-01-01"), status: "TERBIT" },
  });
  const besok = new Date(new Date(`${tanggal}T00:00:00Z`).getTime() + 86_400_000);
  for (const tgl of [new Date(`${tanggal}T00:00:00Z`), besok])
    await db.slotJadwal.createMany({ data: SLOT_JADWAL.map(([m, s]) => ({ hubId: hub.id, tanggal: tgl, jamMulai: m, jamSelesai: s, kuota: 20 })) });
  return { hub, kecamatan: hub.kecamatan[0], mi, krat, langka, admin, kurir, voucher };
}

/** Login OTP mode demo + satu alamat. */
export async function pelanggan(app: FastifyInstance, noHp: string, kecamatanId: number) {
  const otp = await app.inject({ method: "POST", url: "/api/auth/otp", payload: { noHp } });
  const kode = otp.json().kodeDemo;
  const v = await app.inject({ method: "POST", url: "/api/auth/verifikasi", payload: { noHp, kode, nama: `Pelanggan ${noHp.slice(-2)}` } });
  const token = v.json().token as string;
  const h = { authorization: `Bearer ${token}` };
  await app.inject({ method: "POST", url: "/api/alamat", headers: h, payload: { label: "Rumah", namaPenerima: "Uji", noHp, alamatLengkap: "Jl. Uji No. 1", kecamatanId } });
  return h;
}

export async function loginAdmin(app: FastifyInstance) {
  const r = await app.inject({ method: "POST", url: "/api/admin/login", payload: { email: "uji@demo.id", password: "rahasia" } });
  return { authorization: `Bearer ${r.json().token}` };
}
