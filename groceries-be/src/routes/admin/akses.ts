import type { FastifyRequest } from "fastify";
import { z } from "zod";
import { auth, HttpError, parse, zInt } from "../../http";

/** null = admin pusat (semua hub). */
export function hubIds(req: FastifyRequest): number[] | null {
  const a = auth(req);
  return a.role === "admin" && a.hubId != null ? [a.hubId] : null;
}

/** Hub yang dipilih di pemilih hub; admin hub hanya boleh hubnya sendiri (NFR-07). */
export function pilihHub(req: FastifyRequest): number {
  const a = auth(req);
  const { hub } = parse(z.object({ hub: zInt.optional() }), req.query);
  if (a.role === "admin" && a.hubId != null) {
    if (hub && hub !== a.hubId) throw new HttpError(403, "Tidak punya akses ke hub ini");
    return a.hubId;
  }
  if (!hub) throw new HttpError(400, "Pilih hub dulu");
  return hub;
}

export function cekHub(req: FastifyRequest, hubId: number) {
  const ids = hubIds(req);
  if (ids && !ids.includes(hubId)) throw new HttpError(403, "Tidak punya akses ke hub ini");
}

