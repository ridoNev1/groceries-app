import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/models.dart';

import 'fixtures.dart';

void main() {
  test('Beranda.fromJson', () {
    final b = Beranda.fromJson(fxBeranda());
    expect(b.mode, Mode.sameday);
    expect(b.statusMode.first.buka, false);
    expect(b.statusMode.first.keterangan, 'Buka pukul 07.00');
    expect(b.rail.first.modes, contains(Mode.instan));
    expect(b.flashSale!.berakhir.isUtc, true);
    expect(b.flashSale!.produk.first.barTerjual, 0.4);
    expect(b.gratisOngkir.sisa, 80000);
    expect(b.alamat.kecamatan, 'Mampang Prapatan');
  });

  test('KeranjangView.fromJson', () {
    final k = KeranjangView.fromJson(fxKeranjang);
    expect(k.grup.map((g) => g.mode), [Mode.instan, Mode.jadwal]);
    expect(k.grup.first.item[1].masalah, 'Stok habis');
    expect(k.grup.first.eta, isNotNull);
    expect(k.ringkasan!.totalBayar, 92000);
    expect(k.adaMasalah, true);
    expect(k.jumlahItem, 4);
  });

  test('KeranjangView kosong tanpa alamat', () {
    final k = KeranjangView.fromJson({'alamat': null, 'grup': [], 'ringkasan': null, 'voucher': null, 'jumlahItem': 0});
    expect(k.ringkasan, isNull);
    expect(k.alamat, isNull);
    expect(k.adaMasalah, false);
  });

  test('OrderDetail.fromJson', () {
    final o = OrderDetail.fromJson(fxOrderDetail());
    expect(o.pengiriman.first.kurir?.nama, 'Andi');
    expect(o.pengiriman.first.riwayat.length, 3);
    expect(o.pembayaran!.batasBayar, isA<DateTime>());
    expect(o.rincian.totalBayar, 92000);
  });

  test('OrderRingkas.fromJson', () {
    final o = OrderRingkas.fromJson(fxOrderList.first);
    expect(o.pengiriman.first.mode, Mode.instan);
    expect(o.pengiriman.first.item.first.nama, 'Indomie Goreng');
    expect(o.sudahDiulas, false);
  });
}
