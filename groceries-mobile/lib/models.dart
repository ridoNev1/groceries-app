// Model hasil API. Nama field mengikuti JSON; app tidak menghitung harga sendiri.
typedef J = Map<String, dynamic>;

enum Mode {
  instan,
  sameday,
  jadwal;

  String get api => name.toUpperCase();
  static Mode dari(String s) => Mode.values.firstWhere((m) => m.api == s);
}

DateTime? _tgl(Object? v) => v == null ? null : DateTime.parse(v as String);
List<T> _list<T>(Object? v, T Function(J) f) => [for (final x in (v as List? ?? const [])) f(x as J)];

class Pelanggan {
  final int id;
  final String nama, noHp;
  final String? email;
  const Pelanggan({required this.id, required this.nama, required this.noHp, this.email});
  factory Pelanggan.fromJson(J j) => Pelanggan(id: j['id'], nama: j['nama'], noHp: j['noHp'], email: j['email']);
  J toJson() => {'id': id, 'nama': nama, 'noHp': noHp, 'email': email};
}

class Kartu {
  final int id, kategoriId, hargaJual, hargaNormal, persenDiskon, stok;
  final String nama, berat, kategoriNama;
  final String? foto;
  final bool flashSale, habis;
  final List<Mode> modes;
  final double? barTerjual;
  const Kartu({
    required this.id,
    required this.nama,
    required this.berat,
    this.foto,
    required this.kategoriId,
    required this.kategoriNama,
    required this.hargaJual,
    required this.hargaNormal,
    required this.flashSale,
    required this.persenDiskon,
    required this.modes,
    required this.stok,
    required this.habis,
    this.barTerjual,
  });
  factory Kartu.fromJson(J j) => Kartu(
        id: j['id'],
        nama: j['nama'],
        berat: j['berat'] ?? '',
        foto: j['foto'],
        kategoriId: j['kategori']['id'],
        kategoriNama: j['kategori']['nama'],
        hargaJual: j['hargaJual'],
        hargaNormal: j['hargaNormal'],
        flashSale: j['flashSale'] ?? false,
        persenDiskon: j['persenDiskon'] ?? 0,
        modes: [for (final m in j['modes'] as List) Mode.dari(m)],
        stok: j['stok'],
        habis: j['habis'],
        barTerjual: (j['barTerjual'] as num?)?.toDouble(),
      );
}

class Kategori {
  final int id;
  final String nama, ikon;
  const Kategori(this.id, this.nama, this.ikon);
  factory Kategori.fromJson(J j) => Kategori(j['id'], j['nama'], j['ikon']);
}

class StatusMode {
  final Mode mode;
  final bool buka;
  final String keterangan;
  const StatusMode(this.mode, this.buka, this.keterangan);
  factory StatusMode.fromJson(J j) => StatusMode(Mode.dari(j['mode']), j['buka'], j['keterangan']);
}

class AlamatSingkat {
  final int? id;
  final String label, alamatLengkap, kecamatan;
  const AlamatSingkat({this.id, required this.label, required this.alamatLengkap, required this.kecamatan});
  factory AlamatSingkat.fromJson(J j) => AlamatSingkat(id: j['id'], label: j['label'], alamatLengkap: j['alamatLengkap'], kecamatan: j['kecamatan']);
}

class FlashSale {
  final DateTime berakhir;
  final List<Kartu> produk;
  const FlashSale(this.berakhir, this.produk);
}

class GratisOngkir {
  final int ambang, subtotal, sisa;
  const GratisOngkir(this.ambang, this.subtotal, this.sisa);
}

class Beranda {
  final AlamatSingkat alamat;
  final List<StatusMode> statusMode;
  final Mode mode;
  final List<Kategori> kategori;
  final FlashSale? flashSale;
  final List<Kartu> rail;
  final GratisOngkir gratisOngkir;
  final int jumlahKeranjang;
  const Beranda({
    required this.alamat,
    required this.statusMode,
    required this.mode,
    required this.kategori,
    this.flashSale,
    required this.rail,
    required this.gratisOngkir,
    required this.jumlahKeranjang,
  });
  factory Beranda.fromJson(J j) {
    final f = j['flashSale'] as J?;
    final g = j['gratisOngkir'] as J;
    return Beranda(
      alamat: AlamatSingkat.fromJson(j['alamat']),
      statusMode: _list(j['statusMode'], StatusMode.fromJson),
      mode: Mode.dari(j['mode']),
      kategori: _list(j['kategori'], Kategori.fromJson),
      flashSale: f == null ? null : FlashSale(DateTime.parse(f['berakhir']), _list(f['produk'], Kartu.fromJson)),
      rail: _list(j['rail'], Kartu.fromJson),
      gratisOngkir: GratisOngkir(g['ambang'], g['subtotal'], g['sisa']),
      jumlahKeranjang: j['jumlahKeranjang'],
    );
  }
}

class ProdukDetail {
  final Kartu kartu;
  final List<String> fotoSemua;
  final String? deskripsi;
  final int terjualBulanIni;
  final DateTime? flashBerakhir;
  final AlamatSingkat kirimKe;
  final List<Kartu> seringDibeliBersama;
  const ProdukDetail({
    required this.kartu,
    required this.fotoSemua,
    this.deskripsi,
    required this.terjualBulanIni,
    this.flashBerakhir,
    required this.kirimKe,
    required this.seringDibeliBersama,
  });
  factory ProdukDetail.fromJson(J j) => ProdukDetail(
        kartu: Kartu.fromJson(j),
        fotoSemua: [for (final f in j['fotoSemua'] as List) f as String],
        deskripsi: j['deskripsi'],
        terjualBulanIni: j['terjualBulanIni'] ?? 0,
        flashBerakhir: _tgl(j['flashBerakhir']),
        kirimKe: AlamatSingkat.fromJson(j['kirimKe']),
        seringDibeliBersama: _list(j['seringDibeliBersama'], Kartu.fromJson),
      );
}

class BarisKeranjang {
  final Kartu produk;
  final Mode mode;
  final int jumlah;
  final String? masalah;
  const BarisKeranjang(this.produk, this.mode, this.jumlah, this.masalah);
  factory BarisKeranjang.fromJson(J j) => BarisKeranjang(Kartu.fromJson(j['produk']), Mode.dari(j['mode']), j['jumlah'], j['masalah']);
}

class GrupKeranjang {
  final Mode mode;
  final List<BarisKeranjang> item;
  final int subtotal, ongkir, ongkirAsli;
  final String? batch;
  final DateTime? eta;
  const GrupKeranjang({required this.mode, required this.item, required this.subtotal, required this.ongkir, required this.ongkirAsli, this.batch, this.eta});
  factory GrupKeranjang.fromJson(J j) => GrupKeranjang(
        mode: Mode.dari(j['mode']),
        item: _list(j['item'], BarisKeranjang.fromJson),
        subtotal: j['subtotal'],
        ongkir: j['ongkir'],
        ongkirAsli: j['ongkirAsli'],
        batch: j['batch'],
        eta: _tgl(j['eta']),
      );
}

class Ringkasan {
  final int subtotal, diskonProduk, totalOngkir, ongkirDigratiskan, sisaGratisOngkir, potonganVoucher, totalBayar, hemat;
  final bool gratisOngkir;
  const Ringkasan({
    required this.subtotal,
    required this.diskonProduk,
    required this.totalOngkir,
    required this.ongkirDigratiskan,
    required this.gratisOngkir,
    required this.sisaGratisOngkir,
    required this.potonganVoucher,
    required this.totalBayar,
    required this.hemat,
  });
  factory Ringkasan.fromJson(J j) => Ringkasan(
        subtotal: j['subtotal'],
        diskonProduk: j['diskonProduk'],
        totalOngkir: j['totalOngkir'],
        ongkirDigratiskan: j['ongkirDigratiskan'],
        gratisOngkir: j['gratisOngkir'],
        sisaGratisOngkir: j['sisaGratisOngkir'],
        potonganVoucher: j['potonganVoucher'],
        totalBayar: j['totalBayar'],
        hemat: j['hemat'],
      );
}

class VoucherDipakai {
  final String kode, nama;
  final bool bisa;
  final int potongan;
  final String? alasan;
  const VoucherDipakai(this.kode, this.nama, this.bisa, this.potongan, this.alasan);
  factory VoucherDipakai.fromJson(J j) => VoucherDipakai(j['kode'], j['nama'], j['bisa'], j['potongan'] ?? 0, j['alasan']);
}

class KeranjangView {
  final AlamatSingkat? alamat;
  final List<GrupKeranjang> grup;
  final Ringkasan? ringkasan;
  final VoucherDipakai? voucher;
  final int jumlahItem;
  final bool adaMasalah;
  const KeranjangView({this.alamat, required this.grup, this.ringkasan, this.voucher, required this.jumlahItem, required this.adaMasalah});
  factory KeranjangView.fromJson(J j) {
    final a = j['alamat'] as J?;
    return KeranjangView(
      alamat: a == null ? null : AlamatSingkat(id: a['id'], label: a['label'], alamatLengkap: a['alamatLengkap'], kecamatan: a['kecamatan']),
      grup: _list(j['grup'], GrupKeranjang.fromJson),
      ringkasan: j['ringkasan'] == null ? null : Ringkasan.fromJson(j['ringkasan']),
      voucher: j['voucher'] == null ? null : VoucherDipakai.fromJson(j['voucher']),
      jumlahItem: j['jumlahItem'] ?? 0,
      adaMasalah: j['adaMasalah'] ?? false,
    );
  }
}

class Voucher {
  final int id, minBelanja;
  final String kode, nama;
  final DateTime berakhir;
  final bool bisa;
  final int? potongan;
  final String? alasan;
  const Voucher({required this.id, required this.kode, required this.nama, required this.minBelanja, required this.berakhir, required this.bisa, this.potongan, this.alasan});
  factory Voucher.fromJson(J j) => Voucher(
        id: j['id'],
        kode: j['kode'],
        nama: j['nama'],
        minBelanja: j['minBelanja'] ?? 0,
        berakhir: DateTime.parse(j['berakhir']),
        bisa: j['bisa'],
        potongan: j['potongan'],
        alasan: j['alasan'],
      );
}

class Slot {
  final int? id, sisa;
  final String jamMulai, jamSelesai;
  final bool bisa;
  final String? alasan;
  final String tanggal;
  const Slot({this.id, this.sisa, required this.jamMulai, required this.jamSelesai, required this.bisa, this.alasan, required this.tanggal});
  factory Slot.fromJson(J j, String tanggal) =>
      Slot(id: j['id'], sisa: j['sisa'], jamMulai: j['jamMulai'], jamSelesai: j['jamSelesai'], bisa: j['bisa'], alasan: j['alasan'], tanggal: tanggal);
}

class HariSlot {
  final List<String> hari;
  final String tanggal;
  final List<Slot> slot;
  const HariSlot(this.hari, this.tanggal, this.slot);
  factory HariSlot.fromJson(J j) => HariSlot(
        [for (final h in j['hari'] as List) h as String],
        j['tanggal'],
        [for (final s in j['slot'] as List) Slot.fromJson(s as J, j['tanggal'])],
      );
}

class Pembayaran {
  final String metode, status, refSimulasi;
  final int jumlah;
  final DateTime batasBayar;
  const Pembayaran(this.metode, this.jumlah, this.status, this.refSimulasi, this.batasBayar);
  factory Pembayaran.fromJson(J j) => Pembayaran(j['metode'], j['jumlah'], j['status'], j['refSimulasi'], DateTime.parse(j['batasBayar']));
}

class ItemRingkas {
  final String nama;
  final String? foto;
  const ItemRingkas(this.nama, this.foto);
}

class PengirimanRingkas {
  final int id, jumlahProduk;
  final Mode mode;
  final String status;
  final DateTime? eta;
  final List<ItemRingkas> item;
  const PengirimanRingkas(this.id, this.mode, this.status, this.eta, this.jumlahProduk, this.item);
  factory PengirimanRingkas.fromJson(J j) => PengirimanRingkas(
        j['id'],
        Mode.dari(j['mode']),
        j['status'],
        _tgl(j['eta']),
        j['jumlahProduk'],
        _list(j['item'], (i) => ItemRingkas(i['nama'], i['foto'])),
      );
}

class OrderRingkas {
  final String id, status;
  final DateTime createdAt;
  final int totalBayar;
  final bool sudahDiulas;
  final List<PengirimanRingkas> pengiriman;
  const OrderRingkas(this.id, this.status, this.createdAt, this.totalBayar, this.sudahDiulas, this.pengiriman);
  factory OrderRingkas.fromJson(J j) =>
      OrderRingkas(j['id'], j['status'], DateTime.parse(j['createdAt']), j['totalBayar'], j['sudahDiulas'] ?? false, _list(j['pengiriman'], PengirimanRingkas.fromJson));
}

class Rincian {
  final int subtotal, ongkir, ongkirDigratiskan, potonganVoucher, diskonProduk, totalBayar, hemat;
  const Rincian(this.subtotal, this.ongkir, this.ongkirDigratiskan, this.potonganVoucher, this.diskonProduk, this.totalBayar, this.hemat);
  factory Rincian.fromJson(J j) =>
      Rincian(j['subtotal'], j['ongkir'], j['ongkirDigratiskan'], j['potonganVoucher'], j['diskonProduk'], j['totalBayar'], j['hemat']);
}

class Kurir {
  final String nama, kendaraan, plat;
  final double? rating;
  const Kurir(this.nama, this.kendaraan, this.plat, this.rating);
  factory Kurir.fromJson(J j) => Kurir(j['nama'], j['kendaraan'] ?? '', j['plat'] ?? '', (j['rating'] as num?)?.toDouble());
}

class Riwayat {
  final String status;
  final DateTime waktu;
  const Riwayat(this.status, this.waktu);
}

class ItemOrder {
  final int produkId, jumlah, hargaNormal, hargaJual;
  final String nama;
  final String? foto, berat;
  const ItemOrder(this.produkId, this.nama, this.foto, this.berat, this.jumlah, this.hargaNormal, this.hargaJual);
  factory ItemOrder.fromJson(J j) => ItemOrder(j['produkId'], j['nama'], j['foto'], j['berat'], j['jumlah'], j['hargaNormal'], j['hargaJual']);
}

class SlotOrder {
  final DateTime tanggal;
  final String jamMulai, jamSelesai;
  const SlotOrder(this.tanggal, this.jamMulai, this.jamSelesai);
}

class Pengiriman {
  final int id, noUrut;
  final Mode mode;
  final String status;
  final DateTime? eta;
  final String? batch;
  final SlotOrder? slot;
  final List<Riwayat> riwayat;
  final Kurir? kurir;
  final List<ItemOrder> item;
  const Pengiriman({
    required this.id,
    required this.noUrut,
    required this.mode,
    required this.status,
    this.eta,
    this.batch,
    this.slot,
    required this.riwayat,
    this.kurir,
    required this.item,
  });
  factory Pengiriman.fromJson(J j) {
    final s = j['slot'] as J?;
    return Pengiriman(
      id: j['id'],
      noUrut: j['noUrut'],
      mode: Mode.dari(j['mode']),
      status: j['status'],
      eta: _tgl(j['eta']),
      batch: j['batch'],
      slot: s == null ? null : SlotOrder(DateTime.parse(s['tanggal']), s['jamMulai'], s['jamSelesai']),
      riwayat: _list(j['riwayat'], (r) => Riwayat(r['status'], DateTime.parse(r['waktu']))),
      kurir: j['kurir'] == null ? null : Kurir.fromJson(j['kurir']),
      item: _list(j['item'], ItemOrder.fromJson),
    );
  }
}

class AlamatOrder {
  final String label, alamatLengkap, kecamatan, namaPenerima, noHp;
  const AlamatOrder(this.label, this.alamatLengkap, this.kecamatan, this.namaPenerima, this.noHp);
}

class OrderDetail {
  final String id, status;
  final DateTime createdAt;
  final AlamatOrder alamat;
  final String? catatanKurir, alasanBatal, voucherKode;
  final Pembayaran? pembayaran;
  final Rincian rincian;
  final List<Pengiriman> pengiriman;
  final bool bisaBatal, bisaUlas;
  const OrderDetail({
    required this.id,
    required this.status,
    required this.createdAt,
    required this.alamat,
    this.catatanKurir,
    this.alasanBatal,
    this.voucherKode,
    this.pembayaran,
    required this.rincian,
    required this.pengiriman,
    required this.bisaBatal,
    required this.bisaUlas,
  });
  factory OrderDetail.fromJson(J j) {
    final a = j['alamat'] as J;
    return OrderDetail(
      id: j['id'],
      status: j['status'],
      createdAt: DateTime.parse(j['createdAt']),
      alamat: AlamatOrder(a['label'], a['alamatLengkap'], a['kecamatan'], a['namaPenerima'], a['noHp']),
      catatanKurir: j['catatanKurir'],
      alasanBatal: j['alasanBatal'],
      voucherKode: (j['voucher'] as J?)?['kode'],
      pembayaran: j['pembayaran'] == null ? null : Pembayaran.fromJson(j['pembayaran']),
      rincian: Rincian.fromJson(j['rincian']),
      pengiriman: _list(j['pengiriman'], Pengiriman.fromJson),
      bisaBatal: j['bisaBatal'] ?? false,
      bisaUlas: j['bisaUlas'] ?? false,
    );
  }
}

class Alamat {
  final int id, kecamatanId;
  final String label, namaPenerima, noHp, alamatLengkap, kecamatanNama;
  final String? patokan;
  final bool isUtama;
  const Alamat({
    required this.id,
    required this.label,
    required this.namaPenerima,
    required this.noHp,
    required this.alamatLengkap,
    required this.kecamatanId,
    required this.kecamatanNama,
    this.patokan,
    required this.isUtama,
  });
  factory Alamat.fromJson(J j) => Alamat(
        id: j['id'],
        label: j['label'],
        namaPenerima: j['namaPenerima'],
        noHp: j['noHp'],
        alamatLengkap: j['alamatLengkap'],
        kecamatanId: j['kecamatanId'],
        kecamatanNama: (j['kecamatan'] as J?)?['nama'] ?? '',
        patokan: j['patokan'],
        isUtama: j['isUtama'] ?? false,
      );
}

class Kecamatan {
  final int id;
  final String nama, hubNama;
  const Kecamatan(this.id, this.nama, this.hubNama);
  factory Kecamatan.fromJson(J j) => Kecamatan(j['id'], j['nama'], j['hub']['nama']);
}

class Faq {
  final String pertanyaan, jawaban;
  const Faq(this.pertanyaan, this.jawaban);
  factory Faq.fromJson(J j) => Faq(j['pertanyaan'], j['jawaban']);
}
