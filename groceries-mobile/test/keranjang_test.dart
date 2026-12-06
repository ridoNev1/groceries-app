import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/screens/keranjang.dart';
import 'package:intl/date_symbol_data_local.dart';

import 'fixtures.dart';
import 'util.dart';

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  Future<List<Rekam>> buka(WidgetTester t, Map<String, dynamic> isi) async {
    await t.binding.setSurfaceSize(const Size(420, 2400));
    addTearDown(() => t.binding.setSurfaceSize(null));
    final (d, rekam) = await buatDeps((r) => json(isi));
    await t.pumpWidget(bungkus(d, const KeranjangScreen()));
    await t.pumpAndSettle();
    return rekam;
  }

  testWidgets('grup per mode dengan badge, subtotal, ongkir, total dari API', (t) async {
    await buka(t, fxKeranjang);
    expect(find.text('Instan'), findsWidgets);
    expect(find.text('Jadwal'), findsWidgets);
    expect(find.text('Rp92.000'), findsWidgets);
    expect(find.text('Rp10.000'), findsWidgets); // ongkir grup Instan
  });

  testWidgets('ringkasan: subtotal harga normal agar subtotal - diskon + ongkir - voucher = total', (t) async {
    await buka(t, fxKeranjang);
    // API: subtotal 77.000 (sudah diskon), diskonProduk 1.000 -> tampil 78.000 lalu -1.000
    expect(find.text('Rp78.000'), findsOneWidget);
    expect(find.text('-Rp1.000'), findsOneWidget);
  });

  testWidgets('item bermasalah ditandai, Checkout nonaktif', (t) async {
    await buka(t, fxKeranjang);
    expect(find.text('Stok habis'), findsOneWidget);
    final tombol = t.widget<FilledButton>(find.widgetWithText(FilledButton, 'Periksa item bermasalah'));
    expect(tombol.onPressed, isNull);
  });

  testWidgets('tombol minus -> PATCH /keranjang jumlah-1', (t) async {
    final rekam = await buka(t, fxKeranjang);
    await t.tap(find.byKey(const Key('kurang-INSTAN-1')));
    await t.pumpAndSettle();
    final p = rekam.firstWhere((r) => r.method == 'PATCH');
    expect(p.path, '/keranjang');
    expect(p.body, {'produkId': 1, 'mode': 'INSTAN', 'jumlah': 1});
  });

  testWidgets('keranjang kosong -> teks + tombol Mulai belanja', (t) async {
    await buka(t, fxKeranjangKosong);
    expect(find.text('Keranjang masih kosong'), findsOneWidget);
    expect(find.text('Mulai belanja'), findsOneWidget);
  });
}
