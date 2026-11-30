// Siaran perubahan lewat WebSocket (NFR-06: sampai ke app & papan <= 10 detik).
// Klien cukup refetch saat menerima event; payload sengaja kecil.
import type { WebSocket } from "ws";

type Klien = { ws: WebSocket; role: "admin" | "pelanggan"; id: number; hubId: number | null };
const klien = new Set<Klien>();

export function daftar(k: Klien) {
  klien.add(k);
  k.ws.on("close", () => klien.delete(k));
}

export type Event =
  | { type: "papan"; hubId: number; orderId: string }
  | { type: "order"; orderId: string; status?: string }
  | { type: "stok"; hubId: number };

function kirim(k: Klien, e: Event) {
  if (k.ws.readyState === 1) k.ws.send(JSON.stringify(e));
}

export function keAdmin(hubId: number, e: Event) {
  for (const k of klien) if (k.role === "admin" && (k.hubId == null || k.hubId === hubId)) kirim(k, e);
}

export function kePelanggan(pelangganId: number, e: Event) {
  for (const k of klien) if (k.role === "pelanggan" && k.id === pelangganId) kirim(k, e);
}

/** Satu perubahan order: papan admin hub + pelanggan pemilik. */
export function siarkanOrder(o: { id: string; hubId: number; pelangganId: number; status?: string }) {
  keAdmin(o.hubId, { type: "papan", hubId: o.hubId, orderId: o.id });
  kePelanggan(o.pelangganId, { type: "order", orderId: o.id, status: o.status });
}
