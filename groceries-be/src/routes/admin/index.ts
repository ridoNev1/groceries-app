import type { FastifyPluginAsync } from "fastify";
import { auth } from "../../http";
import { ruteAdminDashboard } from "./dashboard";
import { ruteAdminOrder } from "./order";
import { ruteAdminProduk } from "./produk";
import { ruteAdminStok } from "./stok";
import { ruteAdminPromo } from "./promo";
import { ruteAdminHubKurir } from "./hub-kurir";

export const ruteAdmin: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", app.wajibAdmin);

  app.get("/me", async (req) => {
    const a = await app.db.admin.findUniqueOrThrow({ where: { id: auth(req).sub }, include: { hub: true } });
    const hubs = await app.db.hub.findMany({ where: a.hubId ? { id: a.hubId } : {}, include: { kecamatan: { orderBy: { nama: "asc" } } }, orderBy: { id: "asc" } });
    return { id: a.id, nama: a.nama, email: a.email, hubId: a.hubId, hubs };
  });

  await app.register(ruteAdminDashboard);
  await app.register(ruteAdminOrder);
  await app.register(ruteAdminProduk);
  await app.register(ruteAdminStok);
  await app.register(ruteAdminPromo);
  await app.register(ruteAdminHubKurir);
};
