import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

/** Error dengan pesan berbahasa Indonesia yang aman ditampilkan ke pengguna. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public detail?: unknown,
  ) {
    super(message);
  }
}

export const tolak = (message: string, detail?: unknown) => new HttpError(400, message, detail);
export const tidakAda = (apa = "Data") => new HttpError(404, `${apa} tidak ditemukan`);
export const konflik = (message: string, detail?: unknown) => new HttpError(409, message, detail);

export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (!r.success) {
    const first = r.error.issues[0];
    throw new HttpError(400, `${first.path.join(".") || "input"}: ${first.message}`, r.error.issues);
  }
  return r.data;
}

export type Auth =
  | { role: "pelanggan"; sub: number }
  | { role: "admin"; sub: number; hubId: number | null };

export const auth = (req: FastifyRequest) => req.user as Auth;

/** Angka query string opsional. */
export const zInt = z.coerce.number().int();

export function kirimCsv(reply: FastifyReply, nama: string, baris: (string | number | null)[][]) {
  const esc = (v: string | number | null) => {
    const s = v == null ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const isi = "\uFEFF" + baris.map((r) => r.map(esc).join(",")).join("\r\n");
  return reply.header("content-type", "text/csv; charset=utf-8").header("content-disposition", `attachment; filename="${nama}"`).send(isi);
}
