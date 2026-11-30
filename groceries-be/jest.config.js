// Semua aturan jam memakai WIB.
process.env.TZ = "Asia/Jakarta";
// Muat .env di proses utama; worker Jest mewarisi env ini (process.env di dalam test adalah salinan).
try {
  process.loadEnvFile(".env");
} catch {}

/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/src", "<rootDir>/test"],
  transform: { "^.+\\.(t|j)s$": ["@swc/jest"] },
  // cookie@2 (dipakai light-my-request) hanya ESM; ikut ditranspilasi.
  transformIgnorePatterns: ["/node_modules/(?!(\\.pnpm/)?cookie)"],
  // Prisma client hasil generate mengimpor "./x.js"; Jest perlu nama file .ts-nya.
  moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1" },
  testTimeout: 30000,
};
