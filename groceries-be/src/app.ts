import Fastify, { type FastifyRequest } from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import websocket from "@fastify/websocket";
import type { Db } from "./db";
import { HttpError, type Auth } from "./http";
import { daftar } from "./realtime";
import { ruteAuth } from "./routes/auth";
import { rutePelanggan } from "./routes/pelanggan";
import { ruteKatalog } from "./routes/katalog";
import { ruteBelanja } from "./routes/belanja";
import { ruteAdmin } from "./routes/admin";

declare module "fastify" {
  interface FastifyInstance {
    db: Db;
    wajibPelanggan: (req: FastifyRequest) => Promise<void>;
    wajibAdmin: (req: FastifyRequest) => Promise<void>;
  }
}
declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: Auth;
    user: Auth;
  }
}

export async function buatApp(db: Db, opts: { logger?: boolean } = {}) {
  const app = Fastify({ logger: opts.logger ?? false, trustProxy: true });
  app.decorate("db", db);

  await app.register(cors, { origin: (process.env.CORS_ORIGIN ?? "").split(",").filter(Boolean), methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"], credentials: true });
  await app.register(jwt, { secret: process.env.JWT_SECRET! });
  await app.register(multipart, { limits: { fileSize: 3 * 1024 * 1024, files: 5 } });
  await app.register(websocket);

  const wajib = (role: Auth["role"]) => async (req: FastifyRequest) => {
    try {
      await req.jwtVerify();
    } catch {
      throw new HttpError(401, "Silakan masuk dulu");
    }
    if (req.user.role !== role) throw new HttpError(403, "Tidak punya akses");
  };
  app.decorate("wajibPelanggan", wajib("pelanggan"));
  app.decorate("wajibAdmin", wajib("admin"));

  app.setErrorHandler((err: unknown, req, reply) => {
    if (err instanceof HttpError) return reply.status(err.status).send({ message: err.message, detail: err.detail });
    const e = err as { statusCode?: number; message?: string; validation?: unknown };
    if (e.statusCode && e.statusCode < 500) return reply.status(e.statusCode).send({ message: e.message });
    req.log.error(err);
    return reply.status(500).send({ message: "Terjadi kesalahan di server. Coba lagi." });
  });

  app.get("/api/health", async () => ({ ok: true, waktu: new Date().toISOString() }));

  // WebSocket: /api/ws?token=JWT. Klien menerima event kecil lalu refetch (NFR-06).
  app.get("/api/ws", { websocket: true }, (socket, req) => {
    const token = (req.query as { token?: string }).token;
    try {
      const a = app.jwt.verify<Auth>(token ?? "");
      daftar({ ws: socket, role: a.role, id: a.sub, hubId: a.role === "admin" ? a.hubId : null });
      socket.send(JSON.stringify({ type: "halo" }));
    } catch {
      socket.close(4401, "token tidak valid");
    }
  });

  await app.register(ruteAuth, { prefix: "/api" });
  await app.register(rutePelanggan, { prefix: "/api" });
  await app.register(ruteKatalog, { prefix: "/api" });
  await app.register(ruteBelanja, { prefix: "/api" });
  await app.register(ruteAdmin, { prefix: "/api/admin" });
  return app;
}
