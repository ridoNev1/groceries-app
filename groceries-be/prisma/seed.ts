// Seeder PRD 5.2: satu perintah, data siap demo. Idempoten: semua tabel dikosongkan dulu.
// Jalankan: pnpm --filter api db:seed
process.env.TZ = "Asia/Jakarta";

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { buatPrisma } from "../src/db";
import type { Mode, StatusPengiriman } from "../src/generated/prisma/client";
import { hashPassword } from "../src/routes/auth";
import { hargaProduk, hitungTotal } from "../src/rules/harga";
import { awalHari, BATCH_SAMEDAY, padaJam, SLOT_JADWAL, tambahHari, HARI_JADWAL } from "../src/rules/waktu";
import { siapkanBucket } from "../src/storage";

const db = buatPrisma();
const now = new Date();
const hariIni = awalHari(now);

// Acak deterministik supaya seed bisa diulang dengan hasil sama.
let s = 42;
const rnd = () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pilih = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
const antara = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));

// ---------- Foto ke MinIO ----------
const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT,
  region: "us-east-1",
  forcePathStyle: true,
  credentials: { accessKeyId: process.env.S3_ACCESS_KEY!, secretAccessKey: process.env.S3_SECRET_KEY! },
});
async function unggahAset() {
  await siapkanBucket();
  const dir = join(__dirname, "seed-assets");
  const url: Record<string, string> = {};
  for (const f of readdirSync(dir)) {
    const key = `produk/seed/${f}`;
    await s3.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, Body: readFileSync(join(dir, f)), ContentType: f.endsWith(".png") ? "image/png" : "image/jpeg" }));
    url[f.replace(/\.\w+$/, "")] = `${process.env.MEDIA_PUBLIC_URL}/${key}`;
  }
  return url;
}

// ---------- Data master ----------
const HUB = [
  { nama: "Hub Kemang", alamat: "Jl. Kemang Raya No. 12, Bangka, Mampang Prapatan, Jakarta Selatan", kecamatan: ["Mampang Prapatan", "Kebayoran Baru", "Pancoran", "Setiabudi", "Tebet"] },
  { nama: "Hub Cilandak", alamat: "Jl. RA Kartini No. 8, Cilandak Barat, Cilandak, Jakarta Selatan", kecamatan: ["Cilandak", "Pasar Minggu", "Jagakarsa", "Pesanggrahan"] },
];

const KATEGORI = [
  ["Kebutuhan Pokok", "cat-pokok"],
  ["Mi Instan", "cat-mi"],
  ["Snack", "cat-snack"],
  ["Minuman", "cat-minuman"],
  ["Frozen Food", "cat-frozen"],
  ["Daging & Ayam", "cat-daging"],
  ["Bumbu & Sambal", "cat-bumbu"],
  ["Perawatan Diri", "cat-perawatan"],
] as const;

// [sku, nama, kategori, berat, harga, coret, mode "ISJ", besar/beku, foto, stokKemang, flash]
type P = [string, string, string, string, number, number | null, string, boolean, string | null, number, number | null];
const PRODUK: P[] = [
  ["IDM-ACH-05", "Indomie Mi Goreng Aceh isi 5", "Mi Instan", "5 × 90 g", 15900, 18500, "ISJ", false, "p-indomie-aceh", 240, 13900],
  ["IDM-ACH-40", "Indomie Mi Goreng Aceh 1 dus isi 40", "Mi Instan", "40 × 90 g", 125000, null, "J", true, "p-indomie-aceh", 32, null],
  ["IDM-GRG-05", "Indomie Goreng Original isi 5", "Mi Instan", "5 × 85 g", 14500, null, "ISJ", false, null, 180, null],
  ["IDM-SOTO-05", "Indomie Soto Mie isi 5", "Mi Instan", "5 × 70 g", 13900, null, "ISJ", false, null, 96, null],
  ["SDP-GRG-05", "Mie Sedaap Goreng isi 5", "Mi Instan", "5 × 90 g", 14200, 15500, "ISJ", false, null, 64, null],
  ["POP-AYM", "Pop Mie Ayam Bawang", "Mi Instan", "75 g", 6500, null, "ISJ", false, null, 3, null],
  ["TBS-350", "Teh Botol Sosro 350ml", "Minuman", "350 ml", 4500, null, "ISJ", false, "p-tehbotol", 14, 3900],
  ["TBS-KRT24", "Teh Botol Sosro 1 krat isi 24", "Minuman", "24 × 350 ml", 98000, null, "SJ", true, "p-tehbotol", 18, null],
  ["KPG-250", "Kopi Aceh Gayo 250g", "Minuman", "250 g", 55000, null, "SJ", false, "p-kopi-gayo", 4, null],
  ["AQA-600", "Aqua Air Mineral 600ml", "Minuman", "600 ml", 4000, null, "ISJ", false, null, 150, null],
  ["AQA-GLN19", "Aqua Galon 19L (isi ulang)", "Minuman", "19 L", 22000, null, "SJ", true, null, 40, null],
  ["ULT-1L", "Ultra Milk Full Cream 1L", "Minuman", "1 L", 19900, 21500, "ISJ", false, null, 48, null],
  ["GDY-CAP10", "Good Day Cappuccino isi 10", "Minuman", "10 × 25 g", 16500, null, "ISJ", false, null, 70, null],
  ["CHT-LT68", "Chitato Lite Ayam Bawang 68g", "Snack", "68 g", 9900, 12000, "ISJ", false, "p-chitato-lite", 9, 8500],
  ["QTL-BLD10", "Qtela Singkong Balado isi 10", "Snack", "10 × 60 g", 99000, null, "SJ", false, "p-qtela", 25, null],
  ["KRT-200", "Keripik Tempe Malang 200g", "Snack", "200 g", 18000, null, "ISJ", false, "p-keripik-tempe", 48, 15500],
  ["BBG-20", "Beng-Beng Wafer 20g", "Snack", "20 g", 2000, 2500, "ISJ", false, "p-bengbeng", 22, null],
  ["TRN-65", "Taro Net Seaweed 65g", "Snack", "65 g", 8900, null, "ISJ", false, null, 60, null],
  ["ORE-133", "Oreo Vanilla 133g", "Snack", "133 g", 10500, 11900, "ISJ", false, null, 2, null],
  ["BRS-PW5", "Beras Pandan Wangi 5kg", "Kebutuhan Pokok", "5 kg", 78000, 82000, "SJ", true, null, 30, null],
  ["MYK-BML2", "Minyak Goreng Bimoli 2L", "Kebutuhan Pokok", "2 L", 39900, null, "ISJ", false, null, 44, null],
  ["GLA-GLK1", "Gula Pasir Gulaku 1kg", "Kebutuhan Pokok", "1 kg", 18500, null, "ISJ", false, null, 52, null],
  ["TLR-10", "Telur Ayam Negeri isi 10", "Kebutuhan Pokok", "± 600 g", 28000, null, "ISJ", false, null, 5, null],
  ["TPG-SGB1", "Tepung Terigu Segitiga Biru 1kg", "Kebutuhan Pokok", "1 kg", 13500, null, "ISJ", false, null, 38, null],
  ["TMP-400", "Tempe Kedelai 400g", "Kebutuhan Pokok", "400 g", 9800, null, "ISJ", false, "p-tempe", 26, null],
  ["MTB-500", "Bakso Sapi Meatball 500g", "Frozen Food", "500 g", 42000, 46000, "SJ", true, "p-meatbal", 20, null],
  ["FST-NGT500", "Fiesta Chicken Nugget 500g", "Frozen Food", "500 g", 48500, null, "SJ", true, null, 15, null],
  ["SGD-SSS375", "So Good Sosis Ayam 375g", "Frozen Food", "375 g", 32000, null, "SJ", true, null, 6, null],
  ["WLS-700", "Wall's Es Krim Neapolitan 700ml", "Frozen Food", "700 ml", 45000, null, "SJ", true, null, 12, null],
  ["DMS-12", "Dimsum Ayam isi 12", "Frozen Food", "360 g", 36000, null, "SJ", true, null, 18, null],
  ["AYM-PTG1", "Ayam Potong Segar 1kg", "Daging & Ayam", "1 kg", 38000, null, "SJ", true, null, 22, null],
  ["SPI-HAS500", "Daging Sapi Has Dalam 500g", "Daging & Ayam", "500 g", 89000, 95000, "SJ", true, null, 8, null],
  ["AYM-FLT500", "Ayam Fillet Dada 500g", "Daging & Ayam", "500 g", 34500, null, "SJ", true, null, 4, null],
  ["ABC-KCP275", "Kecap Manis ABC 275ml", "Bumbu & Sambal", "275 ml", 11900, null, "ISJ", false, "p-kecap-abc", 86, 9900],
  ["SMB-PCL200", "Sambal Pecel Madiun 200g", "Bumbu & Sambal", "200 g", 15000, null, "ISJ", false, "p-sambal-pecel", 36, 12500],
  ["ABC-SMB335", "Saus Sambal ABC 335ml", "Bumbu & Sambal", "335 ml", 14500, null, "ISJ", false, null, 40, null],
  ["RYC-AYM", "Royco Kaldu Ayam 100g", "Bumbu & Sambal", "100 g", 6200, null, "ISJ", false, null, 70, null],
  ["LFB-SBN", "Lifebuoy Sabun Batang isi 3", "Perawatan Diri", "3 × 75 g", 12500, null, "ISJ", false, null, 55, null],
  ["PNT-SHP170", "Pantene Shampoo 170ml", "Perawatan Diri", "170 ml", 27500, 31000, "ISJ", false, null, 24, null],
  ["PSD-190", "Pepsodent Pasta Gigi 190g", "Perawatan Diri", "190 g", 14900, null, "ISJ", false, null, 33, null],
];
// Produk yang dibiarkan Draft (seperti Beng-Beng di mockup admin 05).
const DRAFT = new Set(["BBG-20"]);

const DESKRIPSI: Record<string, string> = {
  "IDM-ACH-05": "Mi goreng rasa khas Aceh dengan bumbu rempah kari yang kaya. Paket hemat isi 5 bungkus.",
  "TBS-350": "Teh melati manis siap minum dalam botol 350 ml. Paling nikmat disajikan dingin.",
  "KRT-200": "Keripik tempe tipis renyah khas Malang dengan bumbu bawang gurih.",
  "SMB-PCL200": "Sambal pecel kacang khas Madiun. Tinggal seduh air panas untuk siraman sayur.",
};

const FAQ = [
  ["Metode pembayaran apa saja yang tersedia?", "Kamu bisa membayar dengan QRIS, e-wallet, atau Virtual Account. Batas bayar 15 menit setelah pesanan dibuat. Tidak ada bayar di tempat (COD)."],
  ["Jam berapa pesanan dikirim?", "Instan bisa dipesan pukul 07.00–21.30 dan tiba sekitar 30 menit. Same-day bisa dipesan sampai 18.00 dan dikirim per batch 12.00, 15.00, 18.00. Jadwal bisa dipilih sampai 7 hari ke depan. Semua pengiriman tiba paling lambat 22.00."],
  ["Bagaimana cara dapat gratis ongkir?", "Ongkir semua pengiriman gratis otomatis bila total belanja dalam satu pesanan minimal Rp75.000."],
  ["Bisakah saya membatalkan pesanan?", "Bisa, selama belum ada pengiriman yang dikemas. Buka Order, pilih pesanan, lalu ketuk Batalkan pesanan. Dana yang sudah dibayar dikembalikan."],
  ["Bagaimana cara memakai voucher?", "Di keranjang, ketuk baris Voucher lalu masukkan kode atau pilih dari daftar. Satu pesanan hanya bisa memakai satu voucher."],
  ["Kenapa produk tertentu tidak bisa dikirim Instan?", "Produk besar atau beku (misalnya 1 dus, 1 krat, frozen food) tidak bisa dibawa motor dalam 30 menit, jadi hanya tersedia Same-day atau Jadwal."],
  ["Bagaimana menghubungi kurir?", "Setelah pesanan diantar, kartu kurir muncul di halaman status pesanan. Ketuk tombol telepon untuk menghubungi kurir."],
  ["Bagaimana menghubungi layanan pelanggan?", "Ketuk Chat CS di beranda atau Bantuan di halaman pesanan. Kamu juga bisa email ke halo@grocery.demo."],
];

const NAMA = ["Bima Santoso", "Laras Prameswari", "Sinta Amelia", "Gilang Pratama", "Ayu Setiawati", "Tari Maharani", "Dimas Rahman", "Fajar Nugroho", "Eka Wulandari", "Rani Kusuma", "Bayu Kurniawan", "Maya Dewi", "Andi Rahmat", "Putri Anggraini", "Reza Firmansyah", "Nadia Lestari"];
const KURIR = {
  "Hub Kemang": ["Agus Setiadi", "Budi Hartono", "Cahyo Wibowo", "Deni Saputra", "Eko Prasetyo"],
  "Hub Cilandak": ["Fikri Hidayat", "Galih Permana", "Hendra Gunawan", "Imam Syafii", "Joko Susanto"],
} as Record<string, string[]>;

async function kosongkan() {
  const tabel = await db.$queryRawUnsafe<{ t: string }[]>("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name <> '_prisma_migrations'");
  // Satu transaksi = satu koneksi, supaya SET FOREIGN_KEY_CHECKS berlaku untuk semua DELETE.
  await db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 0");
    for (const { t } of tabel) await tx.$executeRawUnsafe(`DELETE FROM \`${t}\``);
    for (const { t } of tabel) await tx.$executeRawUnsafe(`ALTER TABLE \`${t}\` AUTO_INCREMENT = 1`);
    await tx.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 1");
  }, { timeout: 60_000 });
}

const buatHub = (h: (typeof HUB)[number]) =>
  db.hub.create({ data: { nama: h.nama, alamat: h.alamat, kecamatan: { create: h.kecamatan.map((nama) => ({ nama })) } }, include: { kecamatan: true } });

async function main() {
  console.log("Mengosongkan database…");
  await kosongkan();
  console.log("Mengunggah foto ke MinIO…");
  const foto = await unggahAset();

  // Hub & kecamatan
  const hubs: Awaited<ReturnType<typeof buatHub>>[] = [];
  for (const h of HUB) hubs.push(await buatHub(h));
  const [kemang, cilandak] = hubs;

  // Kategori
  const kat = new Map<string, number>();
  for (const [i, [nama, ikon]] of KATEGORI.entries()) kat.set(nama, (await db.kategori.create({ data: { nama, ikon: foto[ikon], urutanPrioritas: i + 1 } })).id);
  const fotoKategori = Object.fromEntries(KATEGORI.map(([n, ikon]) => [n, foto[ikon]]));

  // Admin (password demo: demo1234)
  const pw = hashPassword("demo1234");
  const adminPusat = await db.admin.create({ data: { nama: "Dewi Wulandari", email: "admin@demo.id", passwordHash: pw } });
  const adminKemang = await db.admin.create({ data: { nama: "Rizky Ananda", email: "admin.kemang@demo.id", passwordHash: pw, hubId: kemang.id } });
  await db.admin.create({ data: { nama: "Sari Puspita", email: "admin.cilandak@demo.id", passwordHash: pw, hubId: cilandak.id } });

  // Produk + stok per hub (sebagian di bawah min. stok)
  const produk: Awaited<ReturnType<typeof db.produk.create>>[] = [];
  for (const [i, [sku, nama, kategori, berat, harga, coret, mode, besar, f, stokK, flash]] of PRODUK.entries()) {
    const p = await db.produk.create({
      data: {
        sku,
        nama,
        kategoriId: kat.get(kategori)!,
        berat,
        deskripsi: DESKRIPSI[sku] ?? `${nama}. Dikirim dari hub terdekat sesuai mode pengiriman yang dipilih.`,
        foto: [f ? foto[f] : fotoKategori[kategori]],
        harga,
        hargaCoret: coret,
        isBesarBeku: besar,
        minStok: harga > 50000 ? 3 : 5,
        modeInstan: mode.includes("I"),
        modeSameday: mode.includes("S"),
        modeJadwal: mode.includes("J"),
        isFlashSale: flash != null,
        hargaFlashSale: flash,
        status: DRAFT.has(sku) ? "DRAFT" : "AKTIF",
        createdAt: tambahHari(now, -60 + i), // produk terakhir = terbaru (tab Baru)
      },
    });
    produk.push(p);
    await db.stokHub.createMany({ data: [{ produkId: p.id, hubId: kemang.id, stok: stokK }, { produkId: p.id, hubId: cilandak.id, stok: antara(0, 1) === 0 && i % 7 === 3 ? 2 : antara(15, 120) }] });
  }
  const aktif = produk.filter((p) => p.status === "AKTIF");

  // Kurir: 5 per hub
  const kurir = new Map<number, { id: number }[]>();
  for (const h of hubs) {
    const list = [];
    for (const [i, nama] of KURIR[h.nama].entries())
      list.push(await db.kurir.create({ data: { hubId: h.id, nama, noHp: `0812${String(h.id)}${String(1000000 + i * 7311).slice(0, 7)}`, kendaraan: pilih(["Honda Vario 125", "Yamaha NMAX", "Honda Beat", "Suzuki Nex II"]), plat: `B ${antara(3000, 6999)} ${pilih(["SJA", "TKP", "UYZ", "PRT", "KLM"])}` } }));
    kurir.set(h.id, list);
  }

  // FAQ
  await db.faq.createMany({ data: FAQ.map(([pertanyaan, jawaban], i) => ({ pertanyaan, jawaban, urutan: i + 1 })) });

  // Voucher
  const jam0 = (d: Date) => awalHari(d);
  const vData = [
    { nama: "Diskon pengguna baru", kode: "BARU10", tipe: "POTONGAN", nilai: 10000, maksPotongan: null, minBelanja: 50000, kuota: 500, modeBerlaku: ["INSTAN", "SAMEDAY", "JADWAL"], khususPenggunaBaru: true, mulai: jam0(tambahHari(now, -30)), berakhir: tambahHari(jam0(now), 60), status: "TERBIT" },
    { nama: "Akhir pekan hemat 15%", kode: "WEEKEND15", tipe: "PERSEN", nilai: 15, maksPotongan: 15000, minBelanja: 60000, kuota: 300, modeBerlaku: ["INSTAN", "SAMEDAY", "JADWAL"], khususPenggunaBaru: false, mulai: jam0(tambahHari(now, -7)), berakhir: tambahHari(jam0(now), 30), status: "TERBIT" },
    { nama: "Hemat kirim terjadwal", kode: "JADWALHEMAT", tipe: "POTONGAN", nilai: 20000, maksPotongan: null, minBelanja: 100000, kuota: 200, modeBerlaku: ["JADWAL"], khususPenggunaBaru: false, mulai: jam0(tambahHari(now, -14)), berakhir: tambahHari(jam0(now), 45), status: "TERBIT" },
    { nama: "Gajian diskon 25%", kode: "GAJIAN25", tipe: "PERSEN", nilai: 25, maksPotongan: 25000, minBelanja: 100000, kuota: 300, modeBerlaku: ["INSTAN", "SAMEDAY", "JADWAL"], khususPenggunaBaru: false, mulai: tambahHari(jam0(now), 4), berakhir: tambahHari(jam0(now), 7), status: "TERBIT" },
    { nama: "Merdeka 17%", kode: "MERDEKA17", tipe: "PERSEN", nilai: 17, maksPotongan: 17000, minBelanja: 50000, kuota: 1000, modeBerlaku: ["INSTAN", "SAMEDAY", "JADWAL"], khususPenggunaBaru: false, mulai: new Date(now.getFullYear(), 7, 15), berakhir: new Date(now.getFullYear(), 7, 18), status: "TERBIT" },
    { nama: "Draft Ramadan", kode: "RAMADAN20", tipe: "POTONGAN", nilai: 20000, maksPotongan: null, minBelanja: 150000, kuota: 100, modeBerlaku: ["SAMEDAY", "JADWAL"], khususPenggunaBaru: false, mulai: tambahHari(jam0(now), 20), berakhir: tambahHari(jam0(now), 50), status: "DRAFT" },
  ] as const;
  const voucher = [];
  for (const v of vData) voucher.push(await db.voucher.create({ data: { ...v, modeBerlaku: [...v.modeBerlaku] } }));

  // Sesi flash sale: aktif 3 jam sejak seeder dijalankan
  await db.sesiFlashSale.create({ data: { mulai: new Date(now.getTime() - 60_000), berakhir: new Date(now.getTime() + 3 * 3_600_000) } });

  // Slot Jadwal 7 hari ke depan per hub, kuota 20
  for (const h of hubs)
    for (let d = 0; d <= HARI_JADWAL; d++) {
      const tgl = tambahHari(hariIni, d);
      const iso = `${tgl.getFullYear()}-${String(tgl.getMonth() + 1).padStart(2, "0")}-${String(tgl.getDate()).padStart(2, "0")}`;
      await db.slotJadwal.createMany({ data: SLOT_JADWAL.map(([mulai, selesai]) => ({ hubId: h.id, tanggal: new Date(`${iso}T00:00:00Z`), jamMulai: mulai, jamSelesai: selesai, kuota: 20 })) });
    }

  // Pelanggan demo: satu baru (tanpa order), satu dengan riwayat, plus pelanggan fiktif untuk order contoh.
  const kec = (h: (typeof hubs)[number], n: string) => h.kecamatan.find((k) => k.nama === n)!.id;
  const demoBaru = await db.pelanggan.create({ data: { nama: "Nadia Putri", noHp: "081200000001", alamat: { create: { label: "Rumah", namaPenerima: "Nadia Putri", noHp: "081200000001", alamatLengkap: "Jl. Bangka Raya No. 21, RT 04/RW 02", kecamatanId: kec(kemang, "Mampang Prapatan"), patokan: "Pagar hijau dekat masjid", isUtama: true } } }, include: { alamat: true } });
  const demoLama = await db.pelanggan.create({ data: { nama: "Raka Pradipta", noHp: "081200000002", email: "raka@demo.id", alamat: { create: [{ label: "Kantor", namaPenerima: "Raka Pradipta", noHp: "081200000002", alamatLengkap: "Menara Kemang Lt. 8, Jl. Kemang Raya No. 8", kecamatanId: kec(kemang, "Mampang Prapatan"), isUtama: true }, { label: "Rumah", namaPenerima: "Raka Pradipta", noHp: "081200000002", alamatLengkap: "Jl. Ampera Raya No. 5", kecamatanId: kec(cilandak, "Cilandak") }] } }, include: { alamat: true } });
  for (const p of [demoBaru, demoLama]) await db.keranjang.create({ data: { pelangganId: p.id, alamatId: p.alamat[0].id } });

  const fiktif = [];
  for (const [i, nama] of NAMA.entries()) {
    const h = i % 3 === 2 ? cilandak : kemang;
    fiktif.push(await db.pelanggan.create({
      data: { nama, noHp: `0813${String(10000000 + i * 104729).slice(0, 8)}`, createdAt: tambahHari(now, -90), alamat: { create: { label: "Rumah", namaPenerima: nama, noHp: `0813${String(10000000 + i * 104729).slice(0, 8)}`, alamatLengkap: `Jl. Contoh No. ${i + 3}`, kecamatanId: pilih(h.kecamatan).id, isUtama: true } } },
      include: { alamat: true },
    }));
  }

  // ---------- Order contoh ----------
  let seq = 0;
  const modeProduk = (p: (typeof produk)[number]): Mode[] => [p.modeInstan && "INSTAN", p.modeSameday && "SAMEDAY", p.modeJadwal && "JADWAL"].filter(Boolean) as Mode[];

  async function buatOrderContoh(opt: {
    pelanggan: { id: number; alamat: { id: number; kecamatanId: number }[] };
    hubId: number;
    lunasAt: Date | null; // null = menunggu pembayaran
    modes: Mode[];
    status: StatusPengiriman | "SELESAI_SEMUA";
    menitSelesai?: number;
    batal?: { oleh: "PELANGGAN" | "ADMIN"; alasan: string };
  }) {
    seq++;
    const id = `ORD-${24900 + seq}`;
    await db.orderSeq.create({ data: {} });
    const createdAt = new Date((opt.lunasAt ?? now).getTime() - antara(1, 4) * 60_000);
    const items = opt.modes.flatMap((mode) => {
      const kandidat = aktif.filter((p) => modeProduk(p).includes(mode));
      const n = antara(1, 4);
      const dipilih = new Set<(typeof produk)[number]>();
      while (dipilih.size < n) dipilih.add(pilih(kandidat));
      return [...dipilih].map((p) => ({ mode, p, jumlah: antara(1, 3), ...hargaProduk(p, false) }));
    });
    const t = hitungTotal(items.map((i) => ({ mode: i.mode, jumlah: i.jumlah, hargaJual: i.hargaJual, hargaNormal: i.hargaNormal })));
    const kurirHub = kurir.get(opt.hubId)!;
    const statusOrder = opt.batal ? "DIBATALKAN" : opt.lunasAt ? "LUNAS" : "MENUNGGU_PEMBAYARAN";
    const status = (mode: Mode): StatusPengiriman => {
      if (opt.batal) return "DIBATALKAN";
      if (!opt.lunasAt) return "MENUNGGU_PEMBAYARAN";
      if (opt.status === "SELESAI_SEMUA") return "SELESAI";
      if (mode === "JADWAL" && opt.status === "BARU") return "DIJADWALKAN";
      return opt.status;
    };
    const slotJadwal = opt.modes.includes("JADWAL")
      ? await db.slotJadwal.findFirst({ where: { hubId: opt.hubId, tanggal: { gt: new Date(`${hariIni.toISOString().slice(0, 10)}T00:00:00Z`) } }, orderBy: [{ tanggal: "asc" }, { jamMulai: "asc" }], skip: antara(0, 6) })
      : null;
    const alamat = opt.pelanggan.alamat[0];
    await db.order.create({
      data: {
        id,
        pelangganId: opt.pelanggan.id,
        alamatId: alamat.id,
        hubId: opt.hubId,
        subtotal: t.subtotal,
        totalDiskon: t.diskonProduk,
        totalOngkir: t.totalOngkir,
        ongkirDigratiskan: t.ongkirDigratiskan,
        totalBayar: t.totalBayar,
        status: statusOrder,
        alasanBatal: opt.batal?.alasan,
        dibatalkanOleh: opt.batal?.oleh,
        createdAt,
        lunasAt: opt.lunasAt,
        pembayaran: {
          create: {
            metode: pilih(["QRIS", "EWALLET", "VIRTUAL_ACCOUNT"] as const),
            jumlah: t.totalBayar,
            status: opt.batal ? "DIKEMBALIKAN" : opt.lunasAt ? "LUNAS" : "MENUNGGU",
            refSimulasi: `SIM-SEED${String(seq).padStart(5, "0")}`,
            batasBayar: new Date(createdAt.getTime() + 15 * 60_000),
            dibayarAt: opt.lunasAt,
          },
        },
        pengiriman: {
          create: opt.modes.map((mode, i) => {
            const st = status(mode);
            const kirim = st === "DIANTAR" || st === "SELESAI";
            const base = opt.lunasAt ?? createdAt;
            const batch = mode === "SAMEDAY" ? (BATCH_SAMEDAY.find((b) => padaJam(base, b) >= base) ?? "18:00") : null;
            const eta = mode === "INSTAN" ? new Date(base.getTime() + 30 * 60_000) : mode === "SAMEDAY" ? new Date(padaJam(base, batch!).getTime() + 3 * 3_600_000) : slotJadwal ? padaJam(new Date(slotJadwal.tanggal.getTime()), slotJadwal.jamSelesai) : null;
            const selesaiAt = st === "SELESAI" ? new Date(base.getTime() + (opt.menitSelesai ?? antara(18, 38)) * 60_000) : null;
            const riwayat: { status: StatusPengiriman; waktu: Date }[] = [];
            if (opt.lunasAt) {
              const alur: StatusPengiriman[] = [mode === "JADWAL" ? "DIJADWALKAN" : "BARU", "DIKEMAS", "SIAP_DIAMBIL", "DIANTAR", "SELESAI"];
              const sampai = st === "DIBATALKAN" || st === alur[0] ? 0 : alur.indexOf(st);
              for (let k = 0; k <= sampai; k++) riwayat.push({ status: alur[k], waktu: new Date(base.getTime() + k * 4 * 60_000) });
              if (st === "DIBATALKAN") riwayat.push({ status: "DIBATALKAN", waktu: new Date(base.getTime() + 5 * 60_000) });
            }
            return {
              noUrut: i + 1,
              mode,
              status: st,
              ongkir: t.pengiriman.find((p) => p.mode === mode)!.ongkir,
              batch,
              eta,
              slotId: mode === "JADWAL" ? slotJadwal?.id : null,
              kurirId: kirim ? pilih(kurirHub).id : null,
              selesaiAt,
              item: { create: items.filter((it) => it.mode === mode).map((it) => ({ produkId: it.p.id, jumlah: it.jumlah, hargaNormal: it.hargaNormal, hargaJual: it.hargaJual })) },
              riwayat: { create: riwayat },
            };
          }),
        },
      },
    });
    if (slotJadwal && !opt.batal) await db.slotJadwal.update({ where: { id: slotJadwal.id }, data: { terisi: { increment: 1 } } });
    if (!opt.lunasAt && !opt.batal)
      for (const it of items) await db.stokHub.update({ where: { produkId_hubId: { produkId: it.p.id, hubId: opt.hubId } }, data: { reservasi: { increment: it.jumlah } } });
    return id;
  }

  // Riwayat 14 hari: order selesai (untuk KPI pembanding, terlaris 30 hari, tab Beli Lagi).
  console.log("Membuat riwayat order…");
  for (let d = 14; d >= 1; d--) {
    const hari = tambahHari(hariIni, -d);
    for (let n = 0; n < antara(8, 14); n++) {
      const h = rnd() < 0.75 ? kemang : cilandak;
      const plg = rnd() < 0.15 ? demoLama : pilih(fiktif);
      const lunas = padaJam(hari, `${String(antara(7, 20)).padStart(2, "0")}:${String(antara(0, 59)).padStart(2, "0")}`);
      const modes: Mode[] = rnd() < 0.7 ? ["INSTAN"] : rnd() < 0.5 ? ["SAMEDAY"] : ["INSTAN", "JADWAL"];
      await buatOrderContoh({ pelanggan: plg, hubId: h.id, lunasAt: lunas, modes, status: "SELESAI_SEMUA", menitSelesai: antara(17, 36) });
    }
  }

  // Hari ini (~30 order, Hub Kemang): mengisi dashboard dan papan pemenuhan.
  console.log("Membuat order hari ini…");
  const lalu = (menit: number) => new Date(now.getTime() - menit * 60_000);
  const awalOps = Math.max(hariIni.getTime(), now.getTime() - 10 * 3_600_000);
  const sebaran = (i: number, n: number) => new Date(awalOps + ((now.getTime() - 60 * 60_000 - awalOps) * i) / n);
  for (let i = 0; i < 12; i++) await buatOrderContoh({ pelanggan: pilih(fiktif), hubId: kemang.id, lunasAt: sebaran(i, 12), modes: rnd() < 0.8 ? ["INSTAN"] : ["SAMEDAY"], status: "SELESAI_SEMUA" });
  const papan: [StatusPengiriman, number, Mode[]][] = [
    ["BARU", 1, ["INSTAN"]],
    ["BARU", 3, ["INSTAN"]],
    ["BARU", 6, ["SAMEDAY"]],
    ["BARU", 2, ["INSTAN", "JADWAL"]],
    ["DIKEMAS", 24, ["INSTAN"]],
    ["DIKEMAS", 12, ["INSTAN"]],
    ["DIKEMAS", 40, ["SAMEDAY"]],
    ["SIAP_DIAMBIL", 15, ["INSTAN"]],
    ["SIAP_DIAMBIL", 50, ["SAMEDAY"]],
    ["DIANTAR", 36, ["INSTAN"]],
    ["DIANTAR", 8, ["INSTAN"]],
    ["DIANTAR", 21, ["INSTAN"]],
  ];
  for (const [st, menit, modes] of papan) await buatOrderContoh({ pelanggan: pilih(fiktif), hubId: kemang.id, lunasAt: lalu(menit), modes, status: st });
  await buatOrderContoh({ pelanggan: demoLama, hubId: kemang.id, lunasAt: lalu(5), modes: ["INSTAN", "JADWAL"], status: "BARU" });
  await buatOrderContoh({ pelanggan: pilih(fiktif), hubId: kemang.id, lunasAt: null, modes: ["INSTAN"], status: "BARU" });
  await buatOrderContoh({ pelanggan: pilih(fiktif), hubId: kemang.id, lunasAt: lalu(90), modes: ["INSTAN"], status: "BARU", batal: { oleh: "ADMIN", alasan: "Stok habis" } });
  await buatOrderContoh({ pelanggan: pilih(fiktif), hubId: kemang.id, lunasAt: lalu(120), modes: ["SAMEDAY"], status: "BARU", batal: { oleh: "PELANGGAN", alasan: "Dibatalkan pelanggan" } });
  for (let i = 0; i < 4; i++) await buatOrderContoh({ pelanggan: pilih(fiktif), hubId: cilandak.id, lunasAt: lalu(antara(3, 25)), modes: ["INSTAN"], status: pilih(["BARU", "DIKEMAS", "DIANTAR"] as StatusPengiriman[]) });

  // Kurir yang sedang membawa pengiriman Diantar → Sedang antar.
  const sibuk = await db.pengiriman.findMany({ where: { status: "DIANTAR" }, select: { kurirId: true }, distinct: ["kurirId"] });
  await db.kurir.updateMany({ where: { id: { in: sibuk.map((x) => x.kurirId!) } }, data: { status: "SEDANG_ANTAR" } });

  // Ulasan untuk sebagian order selesai (rating kurir).
  const selesai = await db.order.findMany({ where: { status: "LUNAS", pengiriman: { every: { status: "SELESAI" } } }, include: { pengiriman: true }, take: 60 });
  for (const o of selesai.filter((_, i) => i % 2 === 0))
    await db.ulasan.create({ data: { orderId: o.id, ratingPesanan: antara(4, 5), komentar: pilih([null, "Cepat sampai, barang aman.", "Kurir ramah.", "Mantap, sesuai pesanan."]), createdAt: o.lunasAt!, ratingKurir: { create: o.pengiriman.filter((p) => p.kurirId).map((p) => ({ pengirimanId: p.id, kurirId: p.kurirId!, rating: antara(4, 5) })) } } });

  void adminPusat;
  void adminKemang;
  void voucher;
  const jumlah = await db.order.count();
  console.log(`Selesai: ${hubs.length} hub, ${produk.length} produk, ${jumlah} order.`);
  console.log("Login admin: admin@demo.id / admin.kemang@demo.id / admin.cilandak@demo.id — password demo1234");
  console.log("Pelanggan demo: 081200000001 (baru), 081200000002 (punya riwayat) — OTP mode demo");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
