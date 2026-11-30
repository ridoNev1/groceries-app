import { defineConfig } from "prisma/config";

// .env dimuat lewat `node --env-file` / tsx; prisma CLI memuatnya sendiri di bawah.
// Di container tidak ada .env (variabel dari env_file compose), jadi boleh tidak ada.
try {
  process.loadEnvFile(".env");
} catch {}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx --env-file=.env prisma/seed.ts" },
  datasource: { url: process.env.DATABASE_URL!, shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL },
});
