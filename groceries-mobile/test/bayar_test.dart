import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:groceries_mobile/deps.dart';
import 'package:groceries_mobile/screens/bayar.dart';
import 'package:groceries_mobile/ui/theme.dart';
import 'package:intl/date_symbol_data_local.dart';

import 'fixtures.dart';
import 'util.dart';

final _sekarang = DateTime.utc(2026, 12, 6, 6, 0);

Future<List<Rekam>> _buka(WidgetTester t, DateTime batas) async {
  final (d, rekam) = await buatDeps((r) => json(fxOrderDetail(batasBayar: batas, status: r.method == 'POST' ? 'LUNAS' : 'MENUNGGU_PEMBAYARAN')));
  final router = GoRouter(initialLocation: '/bayar/GR-1', routes: [
    GoRoute(path: '/bayar/:id', builder: (c, s) => BayarScreen(orderId: s.pathParameters['id']!, now: () => _sekarang)),
    GoRoute(path: '/order/:id', builder: (c, s) => Text('detail ${s.pathParameters['id']}')),
  ]);
  await t.pumpWidget(Deps(
    api: d.api,
    sesi: d.sesi,
    auth: d.auth,
    keranjang: d.keranjang,
    realtime: d.realtime,
    modeAktif: d.modeAktif,
    slotDipilih: d.slotDipilih,
    child: MaterialApp.router(theme: temaApp(fontJaringan: false), routerConfig: router),
  ));
  for (var i = 0; i < 5; i++) {
    await t.pump(const Duration(milliseconds: 50));
  }
  return rekam;
}

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  testWidgets('hitung mundur dari batasBayar', (t) async {
    await _buka(t, _sekarang.add(const Duration(minutes: 10)));
    expect(find.text('10:00'), findsOneWidget);
    expect(find.text('Rp92.000'), findsWidgets);
  });

  testWidgets('batas lewat -> 00:00, tombol nonaktif, teks "Batas bayar sudah lewat"', (t) async {
    await _buka(t, _sekarang.subtract(const Duration(minutes: 1)));
    expect(find.text('00:00'), findsOneWidget);
    expect(find.text('Batas bayar sudah lewat'), findsOneWidget);
    expect(t.widget<FilledButton>(find.widgetWithText(FilledButton, 'Simulasikan bayar')).onPressed, isNull);
  });

  testWidgets('Simulasikan bayar -> POST simulasi {aksi:"bayar"} lalu ke /order/:id', (t) async {
    final rekam = await _buka(t, _sekarang.add(const Duration(minutes: 10)));
    await t.tap(find.text('Simulasikan bayar'));
    for (var i = 0; i < 5; i++) {
      await t.pump(const Duration(milliseconds: 50));
    }
    final p = rekam.firstWhere((r) => r.method == 'POST');
    expect(p.path, '/pembayaran/GR-1/simulasi');
    expect(p.body, {'aksi': 'bayar'});
    expect(find.text('detail GR-1'), findsOneWidget);
  });
}
