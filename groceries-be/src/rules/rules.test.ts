import { statusMode, batchBerikutnya, hitungEta, slotBisaDipilih, jadwalMasukPapan, modeDefault } from "./waktu";
import { hargaProduk, hitungTotal, cekVoucher, potonganVoucher, statusVoucher, type VoucherData } from "./harga";
import { cekPindahStatus, statusUntukPelanggan, pelangganBolehBatal, adminBolehBatal, kurirBisaDitugaskan } from "./status";
import { validasiProduk, modeUntukKeranjang, statusStok } from "./produk";

const jam = (hhmm: string, tgl = "2026-11-26") => new Date(`${tgl}T${hhmm}:00`);
const buka = (now: Date) => Object.fromEntries(statusMode(now).map((s) => [s.mode, s.buka]));

describe("BR-38 batas jam mode", () => {
  test("siang semua mode buka", () => expect(buka(jam("10:00"))).toEqual({ INSTAN: true, SAMEDAY: true, JADWAL: true }));
  test("setelah 18.00 Same-day tutup", () => expect(buka(jam("18:01"))).toMatchObject({ INSTAN: true, SAMEDAY: false }));
  test("setelah 21.30 Instan tutup dan beranda pindah ke Jadwal", () => {
    expect(buka(jam("21:31"))).toMatchObject({ INSTAN: false, SAMEDAY: false, JADWAL: true });
    expect(modeDefault(jam("21:31"))).toBe("JADWAL");
  });
  test("21.30 tepat masih bisa Instan", () => expect(buka(jam("21:30")).INSTAN).toBe(true));
  test("sebelum 07.00 Instan tutup", () => expect(buka(jam("06:59")).INSTAN).toBe(false));
});

describe("Same-day batch & ETA", () => {
  test("ikut batch berikutnya", () => {
    expect(batchBerikutnya(jam("09:10"))).toBe("12:00");
    expect(batchBerikutnya(jam("12:00"))).toBe("12:00");
    expect(batchBerikutnya(jam("12:01"))).toBe("15:00");
    expect(batchBerikutnya(jam("18:01"))).toBeNull();
  });
  test("tiba 3 jam setelah batch", () => expect(hitungEta("SAMEDAY", jam("16:00"))).toEqual(jam("21:00")));
  test("Instan +30 menit", () => expect(hitungEta("INSTAN", jam("10:00"))).toEqual(jam("10:30")));
});

describe("BR-09 slot Jadwal", () => {
  const slot = (mulai: string, terisi = 0) => ({ tanggal: jam("00:00"), jamMulai: mulai, kuota: 20, terisi });
  test("mulai < 1 jam lagi dicoret", () => expect(slotBisaDipilih(slot("10:00"), jam("09:30")).bisa).toBe(false));
  test("tepat 1 jam lagi boleh", () => expect(slotBisaDipilih(slot("10:00"), jam("09:00")).bisa).toBe(true));
  test("penuh dicoret", () => expect(slotBisaDipilih(slot("13:00", 20), jam("09:00"))).toEqual({ bisa: false, alasan: "Penuh" }));
  test("BR-30 masuk papan 1 jam sebelum slot", () => {
    expect(jadwalMasukPapan(slot("13:00"), jam("11:59"))).toBe(false);
    expect(jadwalMasukPapan(slot("13:00"), jam("12:00"))).toBe(true);
  });
});

describe("harga & flash sale", () => {
  const p = { harga: 15900, hargaCoret: 18500, isFlashSale: true, hargaFlashSale: 13900 };
  test("di luar sesi pakai harga coret", () =>
    expect(hargaProduk(p, false)).toEqual({ hargaJual: 15900, hargaNormal: 18500, flashSale: false, persenDiskon: 14 }));
  test("BR-08 persen flash = (normal - flash)/normal", () =>
    expect(hargaProduk(p, true)).toEqual({ hargaJual: 13900, hargaNormal: 15900, flashSale: true, persenDiskon: 13 }));
  test("produk tanpa diskon", () => expect(hargaProduk({ harga: 4500, hargaCoret: null, isFlashSale: false, hargaFlashSale: null }, true).persenDiskon).toBe(0));
});

describe("BR-13/BR-37 total", () => {
  test("contoh PRD: Instan 55.200 + Jadwal 98.000, voucher 10.000 = 143.200", () => {
    const t = hitungTotal(
      [
        { mode: "INSTAN", jumlah: 1, hargaJual: 55200, hargaNormal: 55200 },
        { mode: "JADWAL", jumlah: 1, hargaJual: 98000, hargaNormal: 98000 },
      ],
      10000,
    );
    expect(t.subtotal).toBe(153200);
    expect(t.totalOngkir).toBe(0);
    expect(t.ongkirDigratiskan).toBe(9000 + 12000);
    expect(t.totalBayar).toBe(143200);
    expect(t.hemat).toBe(21000 + 10000);
  });
  test("di bawah ambang: ongkir per pengiriman, sisa gratis ongkir", () => {
    const t = hitungTotal([
      { mode: "INSTAN", jumlah: 2, hargaJual: 15900, hargaNormal: 18500 },
      { mode: "SAMEDAY", jumlah: 1, hargaJual: 4500, hargaNormal: 4500 },
    ]);
    expect(t.subtotal).toBe(36300);
    expect(t.totalOngkir).toBe(19000);
    expect(t.sisaGratisOngkir).toBe(75000 - 36300);
    expect(t.diskonProduk).toBe(5200);
    expect(t.totalBayar).toBe(55300);
  });
  test("tepat 75.000 gratis", () => expect(hitungTotal([{ mode: "INSTAN", jumlah: 1, hargaJual: 75000, hargaNormal: 75000 }]).gratisOngkir).toBe(true));
});

describe("BR-16–18 voucher", () => {
  const now = jam("10:00");
  const base: VoucherData = {
    kode: "BARU10",
    tipe: "POTONGAN",
    nilai: 10000,
    maksPotongan: null,
    minBelanja: 50000,
    kuota: 100,
    terpakai: 0,
    modeBerlaku: ["INSTAN", "SAMEDAY", "JADWAL"],
    khususPenggunaBaru: true,
    mulai: jam("00:00", "2026-11-01"),
    berakhir: jam("23:59", "2026-12-31"),
    status: "TERBIT",
  };
  test("lolos", () => expect(cekVoucher(base, { subtotalPerMode: { INSTAN: 60000 }, penggunaBaru: true, now })).toMatchObject({ bisa: true, potongan: 10000 }));
  test("bukan pengguna baru", () =>
    expect(cekVoucher(base, { subtotalPerMode: { INSTAN: 60000 }, penggunaBaru: false, now })).toEqual({ bisa: false, alasan: "Khusus pengguna baru" }));
  test("min belanja kurang menyebut sisa", () =>
    expect(cekVoucher(base, { subtotalPerMode: { INSTAN: 45000 }, penggunaBaru: true, now })).toMatchObject({ bisa: false, kurang: 5000 }));
  test("mode tidak berlaku", () =>
    expect(cekVoucher({ ...base, modeBerlaku: ["JADWAL"], khususPenggunaBaru: false }, { subtotalPerMode: { INSTAN: 90000 }, penggunaBaru: true, now }).bisa).toBe(false));
  test("kuota habis", () =>
    expect(cekVoucher({ ...base, terpakai: 100 }, { subtotalPerMode: { INSTAN: 90000 }, penggunaBaru: true, now })).toEqual({ bisa: false, alasan: "Kuota voucher habis" }));
  test("persen dengan maks potongan", () => expect(potonganVoucher({ tipe: "PERSEN", nilai: 15, maksPotongan: 15000 }, 200000)).toBe(15000));
  test("persen di bawah maks", () => expect(potonganVoucher({ tipe: "PERSEN", nilai: 15, maksPotongan: 15000 }, 60000)).toBe(9000));
  test("BR-34 status", () => {
    expect(statusVoucher({ ...base, status: "DRAFT" }, now)).toBe("DRAFT");
    expect(statusVoucher({ ...base, mulai: jam("12:00") }, now)).toBe("TERJADWAL");
    expect(statusVoucher({ ...base, berakhir: jam("09:00") }, now)).toBe("BERAKHIR");
    expect(statusVoucher(base, now)).toBe("AKTIF");
  });
});

describe("BR-29 papan & BR-19 pemetaan", () => {
  test("maju satu kolom", () => expect(cekPindahStatus("BARU", "DIKEMAS", false)).toEqual({ boleh: true, mundur: false }));
  test("Dijadwalkan dihitung kolom Baru", () => expect(cekPindahStatus("DIJADWALKAN", "DIKEMAS", false).boleh).toBe(true));
  test("lompat kolom ditolak", () => expect(cekPindahStatus("BARU", "DIANTAR", false).boleh).toBe(false));
  test("mundur perlu konfirmasi", () => {
    expect(cekPindahStatus("DIKEMAS", "BARU", false).boleh).toBe(false);
    expect(cekPindahStatus("DIKEMAS", "BARU", true)).toEqual({ boleh: true, mundur: true });
  });
  test("selesai final", () => expect(cekPindahStatus("SELESAI", "DIANTAR", true).boleh).toBe(false));
  test("pemetaan pelanggan", () => {
    expect(statusUntukPelanggan("SIAP_DIAMBIL")).toBe("DIKEMAS");
    expect(statusUntukPelanggan("SELESAI")).toBe("TIBA");
    expect(statusUntukPelanggan("BARU")).toBe("DITERIMA");
  });
});

describe("BR-26/BR-41 pembatalan", () => {
  const lunas = { status: "LUNAS" as const };
  test("pelanggan boleh sebelum Dikemas", () => expect(pelangganBolehBatal(lunas, [{ status: "BARU" }, { status: "DIJADWALKAN" }])).toBe(true));
  test("pelanggan tidak boleh setelah Dikemas", () => expect(pelangganBolehBatal(lunas, [{ status: "DIKEMAS" }])).toBe(false));
  test("admin boleh sampai sebelum Selesai", () => expect(adminBolehBatal(lunas, [{ status: "DIANTAR" }])).toBe(true));
  test("admin tidak boleh bila ada Selesai", () => expect(adminBolehBatal(lunas, [{ status: "SELESAI" }, { status: "BARU" }])).toBe(false));
  test("order kedaluwarsa tidak bisa dibatalkan", () => expect(adminBolehBatal({ status: "KEDALUWARSA" }, [])).toBe(false));
});

describe("FA-03 kapasitas kurir", () => {
  test("kurir kosong bisa apa saja", () => expect(kurirBisaDitugaskan({ mode: "INSTAN", batch: null }, [])).toBe(true));
  test("hanya satu Instan", () => expect(kurirBisaDitugaskan({ mode: "INSTAN", batch: null }, [{ mode: "INSTAN", batch: null }])).toBe(false));
  test("Same-day satu batch boleh digabung", () =>
    expect(kurirBisaDitugaskan({ mode: "SAMEDAY", batch: "15:00" }, [{ mode: "SAMEDAY", batch: "15:00" }])).toBe(true));
  test("Same-day beda batch ditolak", () =>
    expect(kurirBisaDitugaskan({ mode: "SAMEDAY", batch: "18:00" }, [{ mode: "SAMEDAY", batch: "15:00" }])).toBe(false));
});

describe("BR-02/03 produk, BR-12 keranjang, BR-24 stok", () => {
  const p = { status: "AKTIF" as const, isBesarBeku: false, harga: 10000, isFlashSale: false, hargaFlashSale: null, modeInstan: true, modeSameday: true, modeJadwal: true };
  test("besar/beku menolak Instan", () => expect(validasiProduk({ ...p, isBesarBeku: true })).toMatch(/besar\/beku/));
  test("aktif tanpa mode ditolak", () => expect(validasiProduk({ ...p, modeInstan: false, modeSameday: false, modeJadwal: false })).toMatch(/minimal satu/));
  test("draft tanpa mode boleh", () => expect(validasiProduk({ ...p, status: "DRAFT", modeInstan: false, modeSameday: false, modeJadwal: false })).toBeNull());
  test("harga flash harus < harga", () => expect(validasiProduk({ ...p, isFlashSale: true, hargaFlashSale: 10000 })).toMatch(/lebih rendah/));
  test("masuk mode tab bila tersedia, kalau tidak mode tercepat", () => {
    expect(modeUntukKeranjang(p, "SAMEDAY")).toBe("SAMEDAY");
    expect(modeUntukKeranjang({ modeInstan: false, modeSameday: false, modeJadwal: true }, "INSTAN")).toBe("JADWAL");
  });
  test("status stok", () => {
    expect(statusStok(0, 5)).toBe("HABIS");
    expect(statusStok(5, 5)).toBe("MENIPIS");
    expect(statusStok(6, 5)).toBe("AMAN");
  });
});
