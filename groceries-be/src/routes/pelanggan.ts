// Profil & alamat pelanggan (FC-11, FC-16, BR-05).
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { auth, parse, tidakAda, tolak, zInt } from "../http";
import { ambilKeranjang } from "../services/keranjang";

const alamatInput = z.object({
  label: z.string().trim().min(1).max(50),
  namaPenerima: z.string().trim().min(2).max(100),
  noHp: z.string().trim().regex(/^(\+62|62|0)8\d{8,11}$/, "Nomor HP tidak valid"),
  alamatLengkap: z.string().trim().min(5),
  kecamatanId: zInt,
  patokan: z.string().trim().max(255).optional().nullable(),
  isUtama: z.boolean().optional(),
});

export const rutePelanggan: FastifyPluginAsync = async (app) => {
  const db = app.db;

  // Dropdown hanya berisi kecamatan terlayani (BR-05).
  app.get("/kecamatan", async () => {
    const k = await db.kecamatan.findMany({ include: { hub: { select: { id: true, nama: true } } }, orderBy: { nama: "asc" } });
    return k.map((x) => ({ id: x.id, nama: x.nama, hub: x.hub }));
  });

  app.get("/faq", async () => db.faq.findMany({ orderBy: { urutan: "asc" } }));

  app.register(async (r) => {
    r.addHook("preHandler", app.wajibPelanggan);

    r.get("/profil", async (req) => {
      const p = await db.pelanggan.findUniqueOrThrow({ where: { id: auth(req).sub } });
      return { id: p.id, nama: p.nama, noHp: p.noHp, email: p.email, createdAt: p.createdAt };
    });

    // Nomor HP tidak bisa diubah (FC-16).
    r.patch("/profil", async (req) => {
      const body = parse(z.object({ nama: z.string().trim().min(2).max(100), email: z.string().trim().email().nullable().optional().or(z.literal("")) }), req.body);
      const p = await db.pelanggan.update({ where: { id: auth(req).sub }, data: { nama: body.nama, email: body.email || null } });
      return { id: p.id, nama: p.nama, noHp: p.noHp, email: p.email };
    });

    r.get("/alamat", async (req) =>
      db.alamat.findMany({
        where: { pelangganId: auth(req).sub, dihapus: false },
        include: { kecamatan: { include: { hub: { select: { id: true, nama: true } } } } },
        orderBy: [{ isUtama: "desc" }, { id: "asc" }],
      }),
    );

    r.post("/alamat", async (req) => {
      const body = parse(alamatInput, req.body);
      const pelangganId = auth(req).sub;
      if (!(await db.kecamatan.findUnique({ where: { id: body.kecamatanId } }))) throw tolak("Kecamatan belum terlayani");
      const jumlah = await db.alamat.count({ where: { pelangganId, dihapus: false } });
      const utama = body.isUtama || jumlah === 0;
      return db.$transaction(async (tx) => {
        if (utama) await tx.alamat.updateMany({ where: { pelangganId }, data: { isUtama: false } });
        const a = await tx.alamat.create({ data: { ...body, isUtama: utama, pelangganId } });
        if (jumlah === 0) await tx.keranjang.upsert({ where: { pelangganId }, create: { pelangganId, alamatId: a.id }, update: { alamatId: a.id } });
        return a;
      });
    });

    r.patch("/alamat/:id", async (req) => {
      const { id } = parse(z.object({ id: zInt }), req.params);
      const body = parse(alamatInput.partial(), req.body);
      const pelangganId = auth(req).sub;
      const a = await db.alamat.findFirst({ where: { id, pelangganId, dihapus: false } });
      if (!a) throw tidakAda("Alamat");
      if (body.kecamatanId && !(await db.kecamatan.findUnique({ where: { id: body.kecamatanId } }))) throw tolak("Kecamatan belum terlayani");
      if (body.isUtama === false && a.isUtama) throw tolak("Jadikan alamat lain sebagai utama dulu");
      return db.$transaction(async (tx) => {
        if (body.isUtama) await tx.alamat.updateMany({ where: { pelangganId }, data: { isUtama: false } });
        return tx.alamat.update({ where: { id }, data: body });
      });
    });

    // Alamat utama tidak bisa dihapus sebelum ada utama lain (FC-16 AC).
    r.delete("/alamat/:id", async (req) => {
      const { id } = parse(z.object({ id: zInt }), req.params);
      const pelangganId = auth(req).sub;
      const a = await db.alamat.findFirst({ where: { id, pelangganId, dihapus: false } });
      if (!a) throw tidakAda("Alamat");
      if (a.isUtama) throw tolak("Alamat utama tidak bisa dihapus. Jadikan alamat lain sebagai utama dulu");
      await db.alamat.update({ where: { id }, data: { dihapus: true } });
      await db.keranjang.updateMany({ where: { pelangganId, alamatId: id }, data: { alamatId: null } });
      return { ok: true };
    });

    // "Kirim ke" di beranda/keranjang: ganti alamat aktif → stok & mode divalidasi ulang (FC-06 AC).
    r.put("/keranjang/alamat", async (req) => {
      const { alamatId } = parse(z.object({ alamatId: zInt }), req.body);
      const pelangganId = auth(req).sub;
      const a = await db.alamat.findFirst({ where: { id: alamatId, pelangganId, dihapus: false } });
      if (!a) throw tidakAda("Alamat");
      const k = await ambilKeranjang(db, pelangganId);
      await db.keranjang.update({ where: { id: k.id }, data: { alamatId } });
      return { ok: true };
    });
  });
};
