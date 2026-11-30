// TZ harus di-set sebelum Date apa pun dibuat: semua aturan jam memakai WIB.
process.env.TZ = "Asia/Jakarta";

import { buatApp } from "./app";
import { buatPrisma } from "./db";
import { kedaluwarsakan } from "./services/order";
import { siapkanBucket } from "./storage";

async function main() {
  const db = buatPrisma();
  const app = await buatApp(db, { logger: true });
  await siapkanBucket().catch((e) => app.log.warn({ err: e }, "Bucket S3 belum siap; unggah foto akan gagal"));

  // ponytail: job in-process (satu instance API). Pindah ke worker/cron bila API di-scale lebih dari satu.
  const job = setInterval(() => kedaluwarsakan(db).catch((e) => app.log.error(e)), 30_000);

  const tutup = async () => {
    clearInterval(job);
    await app.close();
    await db.$disconnect();
    process.exit(0);
  };
  process.on("SIGINT", tutup);
  process.on("SIGTERM", tutup);

  await app.listen({ port: Number(process.env.PORT ?? 4000), host: "0.0.0.0" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
