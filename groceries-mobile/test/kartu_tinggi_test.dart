import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/models.dart';
import 'package:groceries_mobile/ui/widgets.dart';

import 'fixtures.dart';
import 'util.dart';

// Tinggi kartu produk mengikuti isinya: tidak ada ruang kosong besar di atas harga.
void main() {
  // Harga pendek: huruf font tes selebar ukurannya, harga panjang akan dikecilkan FittedBox.
  final produk = [Kartu.fromJson(kartu(id: 1, hargaJual: 5, hargaNormal: 6)), Kartu.fromJson(kartu(id: 2, hargaJual: 5, hargaNormal: 5))];

  Future<void> pasang(WidgetTester t, Widget w) async {
    final (d, _) = await buatDeps((r) => json({}));
    await t.pumpWidget(bungkus(d, Scaffold(body: ListView(children: [w]))));
    await t.pump();
  }

  // Jarak teks berat ke baris harga (harga atau tombol +, mana yang lebih tinggi) di kartu tertinggi.
  double celah(WidgetTester t) {
    final atas = [t.getRect(find.byType(HargaProduk).first).top, t.getRect(find.byKey(const Key('tambah-1'))).top].reduce((a, b) => a < b ? a : b);
    return atas - t.getRect(find.text('85 g').first).bottom;
  }

  testWidgets('rail: kartu setinggi isinya dan sama tinggi', (t) async {
    await pasang(t, RailProduk(produk));
    expect(celah(t), lessThanOrEqualTo(12));
    expect(t.getSize(find.byType(Card).at(0)).height, t.getSize(find.byType(Card).at(1)).height);
  });

  testWidgets('grid: kartu setinggi isinya dan sama tinggi per baris', (t) async {
    await pasang(t, GridProduk(produk));
    expect(celah(t), lessThanOrEqualTo(12));
    expect(t.getSize(find.byType(Card).at(0)).height, t.getSize(find.byType(Card).at(1)).height);
  });

  testWidgets('teks besar (aksesibilitas) tidak membuat kartu overflow', (t) async {
    final (d, _) = await buatDeps((r) => json({}));
    await t.pumpWidget(MediaQuery(
      data: const MediaQueryData(textScaler: TextScaler.linear(1.6)),
      child: bungkus(d, Scaffold(body: ListView(children: [RailProduk(produk), GridProduk(produk)]))),
    ));
    await t.pump();
    expect(t.takeException(), isNull);
  });
}
