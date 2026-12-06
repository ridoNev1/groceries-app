// Bentuk JSON disalin dari route API (groceries-be/src/routes, services/keranjang.ts).
Map<String, dynamic> kartu({int id = 1, String nama = 'Indomie Goreng', List<String> modes = const ['INSTAN', 'SAMEDAY', 'JADWAL'], int stok = 10, int hargaJual = 3500, int hargaNormal = 4000}) => {
      'id': id,
      'sku': 'SKU$id',
      'nama': nama,
      'berat': '85 g',
      'foto': 'https://contoh.test/p$id.jpg',
      'kategori': {'id': 2, 'nama': 'Mi Instan'},
      'hargaJual': hargaJual,
      'hargaNormal': hargaNormal,
      'flashSale': false,
      'persenDiskon': hargaNormal > hargaJual ? ((hargaNormal - hargaJual) * 100 ~/ hargaNormal) : 0,
      'modes': modes,
      'isBesarBeku': false,
      'stok': stok,
      'habis': stok == 0,
    };

final fxAlamatSingkat = {'id': 7, 'label': 'Rumah', 'alamatLengkap': 'Jl. Kemang Raya 1', 'kecamatan': 'Mampang Prapatan', 'hub': 'Hub Kemang'};

Map<String, dynamic> fxBeranda({bool instanBuka = false, String mode = 'SAMEDAY'}) => {
      'alamat': fxAlamatSingkat,
      'statusMode': [
        {'mode': 'INSTAN', 'buka': instanBuka, 'keterangan': instanBuka ? 'Sampai 22.00' : 'Buka pukul 07.00'},
        {'mode': 'SAMEDAY', 'buka': true, 'keterangan': 'Sampai 15.00'},
        {'mode': 'JADWAL', 'buka': true, 'keterangan': 'Pilih tanggal dan slot'},
      ],
      'mode': mode,
      'kategori': [
        {'id': 2, 'nama': 'Mi Instan', 'ikon': 'https://contoh.test/k2.jpg', 'urutanPrioritas': 2},
      ],
      'flashSale': {
        'berakhir': '2026-12-06T10:00:00.000Z',
        'produk': [
          {...kartu(id: 3, nama: 'Teh Botol'), 'flashSale': true, 'terjualSesi': 4, 'barTerjual': 0.4},
        ],
      },
      'rail': [kartu()],
      'gratisOngkir': {'ambang': 100000, 'subtotal': 20000, 'sisa': 80000},
      'jumlahKeranjang': 3,
    };

final fxKeranjang = <String, dynamic>{
  'alamat': {'id': 7, 'label': 'Rumah', 'alamatLengkap': 'Jl. Kemang Raya 1', 'kecamatan': 'Mampang Prapatan', 'hub': {'id': 1, 'nama': 'Hub Kemang'}},
  'grup': [
    {
      'mode': 'INSTAN',
      'item': [
        {'produk': kartu(id: 1), 'mode': 'INSTAN', 'jumlah': 2, 'masalah': null},
        {'produk': kartu(id: 2, nama: 'Kecap ABC', stok: 0), 'mode': 'INSTAN', 'jumlah': 1, 'masalah': 'Stok habis'},
      ],
      'subtotal': 7000,
      'ongkir': 10000,
      'ongkirAsli': 10000,
      'batch': null,
      'eta': '2026-12-06T07:30:00.000Z',
    },
    {
      'mode': 'JADWAL',
      'item': [
        {'produk': kartu(id: 4, nama: 'Beras 5 kg', hargaJual: 70000, hargaNormal: 70000), 'mode': 'JADWAL', 'jumlah': 1, 'masalah': null},
      ],
      'subtotal': 70000,
      'ongkir': 5000,
      'ongkirAsli': 5000,
      'batch': null,
      'eta': null,
    },
  ],
  'ringkasan': {
    'subtotal': 77000,
    'subtotalPerMode': {'INSTAN': 7000, 'JADWAL': 70000},
    'diskonProduk': 1000,
    'pengiriman': [],
    'totalOngkir': 15000,
    'ongkirDigratiskan': 0,
    'gratisOngkir': false,
    'sisaGratisOngkir': 23000,
    'potonganVoucher': 0,
    'totalBayar': 92000,
    'hemat': 1000,
  },
  'voucher': null,
  'jumlahItem': 4,
  'adaMasalah': true,
};

final fxKeranjangKosong = <String, dynamic>{'alamat': fxKeranjang['alamat'], 'grup': [], 'ringkasan': {...fxKeranjang['ringkasan'], 'subtotal': 0, 'totalBayar': 0}, 'voucher': null, 'jumlahItem': 0, 'adaMasalah': false};

Map<String, dynamic> fxOrderDetail({String status = 'MENUNGGU_PEMBAYARAN', String statusKirim = 'DIANTAR', DateTime? batasBayar}) => {
      'id': 'GR-20261206-0001',
      'status': status,
      'createdAt': '2026-12-06T06:00:00.000Z',
      'lunasAt': null,
      'alasanBatal': null,
      'dibatalkanOleh': null,
      'alamat': {'label': 'Rumah', 'alamatLengkap': 'Jl. Kemang Raya 1', 'kecamatan': 'Mampang Prapatan', 'namaPenerima': 'Budi', 'noHp': '081200000002'},
      'hub': {'id': 1, 'nama': 'Hub Kemang'},
      'catatanKurir': 'Pagar hijau',
      'pembayaran': {
        'id': 1,
        'orderId': 'GR-20261206-0001',
        'metode': 'QRIS',
        'jumlah': 92000,
        'status': status == 'MENUNGGU_PEMBAYARAN' ? 'MENUNGGU' : 'LUNAS',
        'refSimulasi': 'SIM-123',
        'batasBayar': (batasBayar ?? DateTime.utc(2026, 12, 6, 6, 15)).toUtc().toIso8601String(),
        'dibayarAt': null,
      },
      'voucher': null,
      'rincian': {'subtotal': 77000, 'ongkir': 15000, 'ongkirDigratiskan': 0, 'potonganVoucher': 0, 'diskonProduk': 1000, 'totalBayar': 92000, 'hemat': 1000},
      'pengiriman': [
        {
          'id': 11,
          'noUrut': 1,
          'mode': 'INSTAN',
          'status': statusKirim,
          'eta': '2026-12-06T06:30:00.000Z',
          'batch': null,
          'slot': null,
          'ongkir': 10000,
          'riwayat': [
            {'status': 'DITERIMA', 'waktu': '2026-12-06T06:01:00.000Z'},
            {'status': 'DIKEMAS', 'waktu': '2026-12-06T06:05:00.000Z'},
            {'status': 'DIANTAR', 'waktu': '2026-12-06T06:10:00.000Z'},
          ],
          'kurir': {'nama': 'Andi', 'noHp': '0811', 'kendaraan': 'Motor', 'plat': 'B 1234 XY', 'rating': 4.8},
          'item': [
            {'produkId': 1, 'nama': 'Indomie Goreng', 'foto': null, 'berat': '85 g', 'jumlah': 2, 'hargaNormal': 4000, 'hargaJual': 3500},
          ],
        },
      ],
      'bisaBatal': false,
      'bisaUlas': false,
      'ulasan': null,
    };

final fxOrderList = [
  {
    'id': 'GR-20261206-0001',
    'status': 'LUNAS',
    'createdAt': '2026-12-06T06:00:00.000Z',
    'totalBayar': 92000,
    'sudahDiulas': false,
    'pengiriman': [
      {'id': 11, 'mode': 'INSTAN', 'status': 'TIBA', 'eta': null, 'jumlahProduk': 2, 'item': [{'nama': 'Indomie Goreng', 'foto': null}]},
    ],
  },
];
