import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/models.dart';
import 'package:groceries_mobile/ui/widgets.dart';

import 'fixtures.dart';
import 'util.dart';

// Kartu produk mengikuti mockup 02/03: [14%] Rp coret, harga, nama, badge mode tercepat.
void main() {
  Future<void> pasang(WidgetTester t, Map<String, dynamic> k) async {
    final (d, _) = await buatDeps((r) => json({}));
    await t.pumpWidget(bungkus(d, Scaffold(body: ListView(children: [RailProduk([Kartu.fromJson(k)])]))));
    await t.pump();
  }

  testWidgets('diskon: label persen tanpa minus, harga coret, harga jual, nama; tanpa berat', (t) async {
    await pasang(t, kartu(hargaJual: 15900, hargaNormal: 18500));
    expect(find.text('14%'), findsOneWidget);
    expect(find.text('Rp18.500'), findsOneWidget);
    expect(find.text('Rp15.900'), findsOneWidget);
    expect(find.text('Indomie Goreng'), findsOneWidget);
    expect(find.text('85 g'), findsNothing);
    // urutan mockup: label diskon di atas harga, harga di atas nama
    expect(t.getRect(find.text('14%')).top, lessThan(t.getRect(find.text('Rp15.900')).top));
    expect(t.getRect(find.text('Rp15.900')).top, lessThan(t.getRect(find.text('Indomie Goreng')).top));
  });

  testWidgets('badge memakai mode tercepat yang tersedia', (t) async {
    await pasang(t, kartu());
    expect(find.text("Instan 30'"), findsOneWidget);
    await pasang(t, kartu(modes: ['JADWAL', 'SAMEDAY']));
    expect(find.text('Same-day'), findsOneWidget);
    await pasang(t, kartu(modes: ['JADWAL']));
    expect(find.text('Jadwal'), findsOneWidget);
  });

  testWidgets('tombol + ada di atas foto, pojok kanan', (t) async {
    await pasang(t, kartu());
    final foto = t.getRect(find.byType(FotoProduk));
    final tombol = t.getRect(find.byKey(const Key('tambah-1')));
    expect(foto.contains(tombol.center), isTrue);
    expect(tombol.center.dx, greaterThan(foto.center.dx));
  });
}
