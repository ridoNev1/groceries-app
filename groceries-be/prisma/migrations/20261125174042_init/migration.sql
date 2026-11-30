-- CreateTable
CREATE TABLE `hub` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `alamat` TEXT NOT NULL,
    `jam_buka` VARCHAR(5) NOT NULL DEFAULT '07:00',
    `jam_tutup` VARCHAR(5) NOT NULL DEFAULT '22:00',

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kecamatan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `hub_id` INTEGER NOT NULL,
    `nama` VARCHAR(100) NOT NULL,

    UNIQUE INDEX `kecamatan_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kategori` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `ikon` VARCHAR(255) NOT NULL,
    `urutan_prioritas` INTEGER NOT NULL,

    UNIQUE INDEX `kategori_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `produk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kategori_id` INTEGER NOT NULL,
    `sku` VARCHAR(50) NOT NULL,
    `nama` VARCHAR(150) NOT NULL,
    `deskripsi` TEXT NOT NULL DEFAULT '',
    `berat` VARCHAR(50) NOT NULL DEFAULT '',
    `foto` JSON NOT NULL,
    `harga` INTEGER NOT NULL,
    `harga_coret` INTEGER NULL,
    `is_besar_beku` BOOLEAN NOT NULL DEFAULT false,
    `min_stok` INTEGER NOT NULL DEFAULT 5,
    `mode_instan` BOOLEAN NOT NULL DEFAULT false,
    `mode_sameday` BOOLEAN NOT NULL DEFAULT false,
    `mode_jadwal` BOOLEAN NOT NULL DEFAULT false,
    `is_flash_sale` BOOLEAN NOT NULL DEFAULT false,
    `harga_flash_sale` INTEGER NULL,
    `status` ENUM('AKTIF', 'DRAFT') NOT NULL DEFAULT 'DRAFT',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `produk_sku_key`(`sku`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stok_hub` (
    `produk_id` INTEGER NOT NULL,
    `hub_id` INTEGER NOT NULL,
    `stok` INTEGER NOT NULL DEFAULT 0,
    `reservasi` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`produk_id`, `hub_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `mutasi_stok` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `produk_id` INTEGER NOT NULL,
    `hub_id` INTEGER NOT NULL,
    `jumlah` INTEGER NOT NULL,
    `alasan` ENUM('ORDER', 'BATAL', 'MANUAL') NOT NULL,
    `catatan` VARCHAR(255) NOT NULL DEFAULT '',
    `admin_id` INTEGER NULL,
    `order_id` VARCHAR(20) NULL,
    `waktu` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `mutasi_stok_produk_id_hub_id_waktu_idx`(`produk_id`, `hub_id`, `waktu`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `log_mode_produk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `produk_id` INTEGER NOT NULL,
    `admin_id` INTEGER NOT NULL,
    `mode` ENUM('INSTAN', 'SAMEDAY', 'JADWAL') NOT NULL,
    `nilai_lama` BOOLEAN NOT NULL,
    `nilai_baru` BOOLEAN NOT NULL,
    `waktu` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `hub_id` INTEGER NULL,
    `nama` VARCHAR(100) NOT NULL,
    `email` VARCHAR(150) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,

    UNIQUE INDEX `admin_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pelanggan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `no_hp` VARCHAR(20) NOT NULL,
    `email` VARCHAR(150) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `pelanggan_no_hp_key`(`no_hp`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `otp` (
    `no_hp` VARCHAR(20) NOT NULL,
    `kode_hash` VARCHAR(255) NOT NULL,
    `kedaluwarsa` DATETIME(3) NOT NULL,
    `percobaan` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`no_hp`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `alamat` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pelanggan_id` INTEGER NOT NULL,
    `kecamatan_id` INTEGER NOT NULL,
    `label` VARCHAR(50) NOT NULL,
    `alamat_lengkap` TEXT NOT NULL,
    `nama_penerima` VARCHAR(100) NOT NULL,
    `no_hp` VARCHAR(20) NOT NULL,
    `patokan` VARCHAR(255) NULL,
    `is_utama` BOOLEAN NOT NULL DEFAULT false,
    `dihapus` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `keranjang` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pelanggan_id` INTEGER NOT NULL,
    `alamat_id` INTEGER NULL,
    `voucher_id` INTEGER NULL,

    UNIQUE INDEX `keranjang_pelanggan_id_key`(`pelanggan_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `item_keranjang` (
    `keranjang_id` INTEGER NOT NULL,
    `produk_id` INTEGER NOT NULL,
    `mode` ENUM('INSTAN', 'SAMEDAY', 'JADWAL') NOT NULL,
    `jumlah` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`keranjang_id`, `produk_id`, `mode`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `faq` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pertanyaan` VARCHAR(255) NOT NULL,
    `jawaban` TEXT NOT NULL,
    `urutan` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_seq` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `orders` (
    `id` VARCHAR(20) NOT NULL,
    `pelanggan_id` INTEGER NOT NULL,
    `alamat_id` INTEGER NOT NULL,
    `hub_id` INTEGER NOT NULL,
    `subtotal` INTEGER NOT NULL,
    `total_diskon` INTEGER NOT NULL,
    `potongan_voucher` INTEGER NOT NULL DEFAULT 0,
    `total_ongkir` INTEGER NOT NULL,
    `ongkir_digratiskan` INTEGER NOT NULL DEFAULT 0,
    `total_bayar` INTEGER NOT NULL,
    `voucher_id` INTEGER NULL,
    `catatan_kurir` TEXT NOT NULL DEFAULT '',
    `status` ENUM('MENUNGGU_PEMBAYARAN', 'KEDALUWARSA', 'LUNAS', 'DIBATALKAN') NOT NULL DEFAULT 'MENUNGGU_PEMBAYARAN',
    `alasan_batal` VARCHAR(255) NULL,
    `dibatalkan_oleh` ENUM('PELANGGAN', 'ADMIN', 'SISTEM') NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lunas_at` DATETIME(3) NULL,

    INDEX `orders_hub_id_created_at_idx`(`hub_id`, `created_at`),
    INDEX `orders_pelanggan_id_created_at_idx`(`pelanggan_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pengiriman` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `order_id` VARCHAR(20) NOT NULL,
    `no_urut` INTEGER NOT NULL,
    `mode` ENUM('INSTAN', 'SAMEDAY', 'JADWAL') NOT NULL,
    `status` ENUM('MENUNGGU_PEMBAYARAN', 'BARU', 'DIJADWALKAN', 'DIKEMAS', 'SIAP_DIAMBIL', 'DIANTAR', 'SELESAI', 'DIBATALKAN') NOT NULL DEFAULT 'MENUNGGU_PEMBAYARAN',
    `eta` DATETIME(3) NULL,
    `slot_id` INTEGER NULL,
    `batch` VARCHAR(5) NULL,
    `ongkir` INTEGER NOT NULL,
    `kurir_id` INTEGER NULL,
    `selesai_at` DATETIME(3) NULL,

    INDEX `pengiriman_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `item_order` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pengiriman_id` INTEGER NOT NULL,
    `produk_id` INTEGER NOT NULL,
    `jumlah` INTEGER NOT NULL,
    `harga_normal` INTEGER NOT NULL,
    `harga_jual` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `riwayat_status` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pengiriman_id` INTEGER NOT NULL,
    `status` ENUM('MENUNGGU_PEMBAYARAN', 'BARU', 'DIJADWALKAN', 'DIKEMAS', 'SIAP_DIAMBIL', 'DIANTAR', 'SELESAI', 'DIBATALKAN') NOT NULL,
    `waktu` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `admin_id` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `slot_jadwal` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `hub_id` INTEGER NOT NULL,
    `tanggal` DATE NOT NULL,
    `jam_mulai` VARCHAR(5) NOT NULL,
    `jam_selesai` VARCHAR(5) NOT NULL,
    `kuota` INTEGER NOT NULL DEFAULT 20,
    `terisi` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `slot_jadwal_hub_id_tanggal_jam_mulai_key`(`hub_id`, `tanggal`, `jam_mulai`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kurir` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `hub_id` INTEGER NOT NULL,
    `nama` VARCHAR(100) NOT NULL,
    `no_hp` VARCHAR(20) NOT NULL,
    `kendaraan` VARCHAR(50) NOT NULL,
    `plat` VARCHAR(20) NOT NULL,
    `status` ENUM('TERSEDIA', 'SEDANG_ANTAR', 'NONAKTIF') NOT NULL DEFAULT 'TERSEDIA',

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ulasan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `order_id` VARCHAR(20) NOT NULL,
    `rating_pesanan` TINYINT NOT NULL,
    `komentar` VARCHAR(300) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ulasan_order_id_key`(`order_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rating_kurir` (
    `ulasan_id` INTEGER NOT NULL,
    `pengiriman_id` INTEGER NOT NULL,
    `kurir_id` INTEGER NOT NULL,
    `rating` TINYINT NOT NULL,

    UNIQUE INDEX `rating_kurir_pengiriman_id_key`(`pengiriman_id`),
    PRIMARY KEY (`ulasan_id`, `pengiriman_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pembayaran` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `order_id` VARCHAR(20) NOT NULL,
    `metode` ENUM('QRIS', 'EWALLET', 'VIRTUAL_ACCOUNT') NOT NULL,
    `jumlah` INTEGER NOT NULL,
    `status` ENUM('MENUNGGU', 'LUNAS', 'KEDALUWARSA', 'DIKEMBALIKAN') NOT NULL DEFAULT 'MENUNGGU',
    `ref_simulasi` VARCHAR(30) NOT NULL,
    `batas_bayar` DATETIME(3) NOT NULL,
    `dibayar_at` DATETIME(3) NULL,

    UNIQUE INDEX `pembayaran_order_id_key`(`order_id`),
    UNIQUE INDEX `pembayaran_ref_simulasi_key`(`ref_simulasi`),
    INDEX `pembayaran_status_batas_bayar_idx`(`status`, `batas_bayar`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `voucher` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `kode` VARCHAR(30) NOT NULL,
    `tipe` ENUM('POTONGAN', 'PERSEN') NOT NULL,
    `nilai` INTEGER NOT NULL,
    `maks_potongan` INTEGER NULL,
    `min_belanja` INTEGER NOT NULL DEFAULT 0,
    `kuota` INTEGER NOT NULL,
    `terpakai` INTEGER NOT NULL DEFAULT 0,
    `mode_berlaku` JSON NOT NULL,
    `khusus_pengguna_baru` BOOLEAN NOT NULL DEFAULT false,
    `mulai` DATETIME(3) NOT NULL,
    `berakhir` DATETIME(3) NOT NULL,
    `status` ENUM('DRAFT', 'TERBIT') NOT NULL DEFAULT 'DRAFT',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `voucher_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pemakaian_voucher` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `voucher_id` INTEGER NOT NULL,
    `order_id` VARCHAR(20) NOT NULL,
    `pelanggan_id` INTEGER NOT NULL,
    `nilai_potongan` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `pemakaian_voucher_order_id_key`(`order_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sesi_flash_sale` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `mulai` DATETIME(3) NOT NULL,
    `berakhir` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `kecamatan` ADD CONSTRAINT `kecamatan_hub_id_fkey` FOREIGN KEY (`hub_id`) REFERENCES `hub`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `produk` ADD CONSTRAINT `produk_kategori_id_fkey` FOREIGN KEY (`kategori_id`) REFERENCES `kategori`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stok_hub` ADD CONSTRAINT `stok_hub_produk_id_fkey` FOREIGN KEY (`produk_id`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stok_hub` ADD CONSTRAINT `stok_hub_hub_id_fkey` FOREIGN KEY (`hub_id`) REFERENCES `hub`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `mutasi_stok` ADD CONSTRAINT `mutasi_stok_produk_id_fkey` FOREIGN KEY (`produk_id`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `mutasi_stok` ADD CONSTRAINT `mutasi_stok_hub_id_fkey` FOREIGN KEY (`hub_id`) REFERENCES `hub`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `mutasi_stok` ADD CONSTRAINT `mutasi_stok_admin_id_fkey` FOREIGN KEY (`admin_id`) REFERENCES `admin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `log_mode_produk` ADD CONSTRAINT `log_mode_produk_produk_id_fkey` FOREIGN KEY (`produk_id`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `log_mode_produk` ADD CONSTRAINT `log_mode_produk_admin_id_fkey` FOREIGN KEY (`admin_id`) REFERENCES `admin`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admin` ADD CONSTRAINT `admin_hub_id_fkey` FOREIGN KEY (`hub_id`) REFERENCES `hub`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `alamat` ADD CONSTRAINT `alamat_pelanggan_id_fkey` FOREIGN KEY (`pelanggan_id`) REFERENCES `pelanggan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `alamat` ADD CONSTRAINT `alamat_kecamatan_id_fkey` FOREIGN KEY (`kecamatan_id`) REFERENCES `kecamatan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `keranjang` ADD CONSTRAINT `keranjang_pelanggan_id_fkey` FOREIGN KEY (`pelanggan_id`) REFERENCES `pelanggan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `keranjang` ADD CONSTRAINT `keranjang_alamat_id_fkey` FOREIGN KEY (`alamat_id`) REFERENCES `alamat`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `keranjang` ADD CONSTRAINT `keranjang_voucher_id_fkey` FOREIGN KEY (`voucher_id`) REFERENCES `voucher`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `item_keranjang` ADD CONSTRAINT `item_keranjang_keranjang_id_fkey` FOREIGN KEY (`keranjang_id`) REFERENCES `keranjang`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `item_keranjang` ADD CONSTRAINT `item_keranjang_produk_id_fkey` FOREIGN KEY (`produk_id`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_pelanggan_id_fkey` FOREIGN KEY (`pelanggan_id`) REFERENCES `pelanggan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_alamat_id_fkey` FOREIGN KEY (`alamat_id`) REFERENCES `alamat`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_hub_id_fkey` FOREIGN KEY (`hub_id`) REFERENCES `hub`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_voucher_id_fkey` FOREIGN KEY (`voucher_id`) REFERENCES `voucher`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman` ADD CONSTRAINT `pengiriman_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman` ADD CONSTRAINT `pengiriman_slot_id_fkey` FOREIGN KEY (`slot_id`) REFERENCES `slot_jadwal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengiriman` ADD CONSTRAINT `pengiriman_kurir_id_fkey` FOREIGN KEY (`kurir_id`) REFERENCES `kurir`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `item_order` ADD CONSTRAINT `item_order_pengiriman_id_fkey` FOREIGN KEY (`pengiriman_id`) REFERENCES `pengiriman`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `item_order` ADD CONSTRAINT `item_order_produk_id_fkey` FOREIGN KEY (`produk_id`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_status` ADD CONSTRAINT `riwayat_status_pengiriman_id_fkey` FOREIGN KEY (`pengiriman_id`) REFERENCES `pengiriman`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_status` ADD CONSTRAINT `riwayat_status_admin_id_fkey` FOREIGN KEY (`admin_id`) REFERENCES `admin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `slot_jadwal` ADD CONSTRAINT `slot_jadwal_hub_id_fkey` FOREIGN KEY (`hub_id`) REFERENCES `hub`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kurir` ADD CONSTRAINT `kurir_hub_id_fkey` FOREIGN KEY (`hub_id`) REFERENCES `hub`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ulasan` ADD CONSTRAINT `ulasan_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rating_kurir` ADD CONSTRAINT `rating_kurir_ulasan_id_fkey` FOREIGN KEY (`ulasan_id`) REFERENCES `ulasan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rating_kurir` ADD CONSTRAINT `rating_kurir_pengiriman_id_fkey` FOREIGN KEY (`pengiriman_id`) REFERENCES `pengiriman`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rating_kurir` ADD CONSTRAINT `rating_kurir_kurir_id_fkey` FOREIGN KEY (`kurir_id`) REFERENCES `kurir`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pembayaran` ADD CONSTRAINT `pembayaran_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pemakaian_voucher` ADD CONSTRAINT `pemakaian_voucher_voucher_id_fkey` FOREIGN KEY (`voucher_id`) REFERENCES `voucher`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pemakaian_voucher` ADD CONSTRAINT `pemakaian_voucher_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pemakaian_voucher` ADD CONSTRAINT `pemakaian_voucher_pelanggan_id_fkey` FOREIGN KEY (`pelanggan_id`) REFERENCES `pelanggan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
