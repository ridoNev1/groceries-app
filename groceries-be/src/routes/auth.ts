// FC-11 login OTP mode demo + login admin (NFR-07).
import { createHmac, randomInt, scryptSync, timingSafeEqual, randomBytes } from "node:crypto";
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { HttpError, parse, tolak } from "../http";

const OTP_MENIT = 5;
const OTP_MAKS_SALAH = 3;

const noHp = z
  .string()
  .transform((s) => s.replace(/[\s-]/g, "").replace(/^\+62/, "0").replace(/^62/, "0"))
  .pipe(z.string().regex(/^08\d{8,11}$/, "Nomor HP tidak valid, contoh 081234567890"));

const hashOtp = (hp: string, kode: string) => createHmac("sha256", process.env.JWT_SECRET!).update(`${hp}:${kode}`).digest("hex");

export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(pw, salt, 32).toString("hex")}`;
}
export function cocokPassword(pw: string, simpan: string) {
  const [, salt, hash] = simpan.split("$");
  if (!salt || !hash) return false;
  const a = scryptSync(pw, salt, 32);
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export const ruteAuth: FastifyPluginAsync = async (app) => {
  const db = app.db;

  app.post("/auth/otp", async (req) => {
    const { noHp: hp } = parse(z.object({ noHp }), req.body);
    const kode = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const kedaluwarsa = new Date(Date.now() + OTP_MENIT * 60_000);
    await db.otp.upsert({ where: { noHp: hp }, create: { noHp: hp, kodeHash: hashOtp(hp, kode), kedaluwarsa }, update: { kodeHash: hashOtp(hp, kode), kedaluwarsa, percobaan: 0 } });
    const terdaftar = !!(await db.pelanggan.findUnique({ where: { noHp: hp } }));
    // Mode demo: tanpa SMS gateway, kode dikirim balik untuk ditampilkan sebagai notifikasi di app.
    return { noHp: hp, kodeDemo: kode, berlakuSampai: kedaluwarsa, terdaftar };
  });

  app.post("/auth/verifikasi", async (req) => {
    const body = parse(z.object({ noHp, kode: z.string().regex(/^\d{6}$/, "Kode OTP 6 digit"), nama: z.string().trim().min(2).max(100).optional() }), req.body);
    const otp = await db.otp.findUnique({ where: { noHp: body.noHp } });
    if (!otp || otp.kedaluwarsa < new Date()) throw tolak("Kode sudah kedaluwarsa. Minta kode baru");
    if (otp.percobaan >= OTP_MAKS_SALAH) throw tolak("Salah 3 kali. Minta kode baru");
    if (otp.kodeHash !== hashOtp(body.noHp, body.kode)) {
      const o = await db.otp.update({ where: { noHp: body.noHp }, data: { percobaan: { increment: 1 } } });
      const sisa = OTP_MAKS_SALAH - o.percobaan;
      throw tolak(sisa > 0 ? `Kode salah. Sisa ${sisa} kali percobaan` : "Salah 3 kali. Minta kode baru");
    }
    let p = await db.pelanggan.findUnique({ where: { noHp: body.noHp } });
    if (!p) {
      if (!body.nama) return { perluNama: true }; // nomor baru: app meminta nama, lalu kirim ulang dengan nama
      p = await db.pelanggan.create({ data: { noHp: body.noHp, nama: body.nama } });
    }
    await db.otp.delete({ where: { noHp: body.noHp } });
    const token = app.jwt.sign({ role: "pelanggan", sub: p.id }, { expiresIn: "90d" });
    const punyaAlamat = (await db.alamat.count({ where: { pelangganId: p.id, dihapus: false } })) > 0;
    return { token, pelanggan: { id: p.id, nama: p.nama, noHp: p.noHp, email: p.email }, punyaAlamat };
  });

  app.post("/admin/login", async (req) => {
    const body = parse(z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) }), req.body);
    const a = await db.admin.findUnique({ where: { email: body.email }, include: { hub: true } });
    if (!a || !cocokPassword(body.password, a.passwordHash)) throw new HttpError(401, "Email atau password salah");
    const token = app.jwt.sign({ role: "admin", sub: a.id, hubId: a.hubId }, { expiresIn: "12h" });
    return { token, admin: { id: a.id, nama: a.nama, email: a.email, hubId: a.hubId, hub: a.hub } };
  });
};
