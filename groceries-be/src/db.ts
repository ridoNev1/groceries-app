import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "./generated/prisma/client";

export function buatPrisma(url = process.env.DATABASE_URL!) {
  const u = new URL(url);
  const adapter = new PrismaMariaDb({
    host: u.hostname,
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.slice(1),
    connectionLimit: 10,
    timezone: "Z", // simpan DATETIME sebagai UTC; tampilan WIB diurus aplikasi
  });
  return new PrismaClient({ adapter });
}

export type Db = ReturnType<typeof buatPrisma>;
export type Tx = Parameters<Parameters<Db["$transaction"]>[0]>[0];
