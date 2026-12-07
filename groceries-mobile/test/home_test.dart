import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/deps.dart';
import 'package:groceries_mobile/models.dart';
import 'package:http/http.dart' as http;
import 'package:groceries_mobile/screens/home.dart';
import 'package:intl/date_symbol_data_local.dart';

import 'fixtures.dart';
import 'util.dart';

/// Pump beberapa frame tanpa pumpAndSettle (timer flash sale berdetak tiap detik).
Future<void> tunggu(WidgetTester t) async {
  for (var i = 0; i < 5; i++) {
    await t.pump(const Duration(milliseconds: 50));
  }
}

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  Future<List<Rekam>> buka(WidgetTester t, {http.Response? Function(Rekam)? lain}) async {
    await t.binding.setSurfaceSize(const Size(420, 2600));
    addTearDown(() => t.binding.setSurfaceSize(null));
    final (d, rekam) = await buatDeps((r) {
      final x = lain?.call(r);
      if (x != null) return x;
      if (r.path == '/beranda') return json(fxBeranda());
      if (r.path == '/rekomendasi') return json({'tab': 'untukmu', 'produk': []});
      return json({});
    });
    await t.pumpWidget(bungkus(d, const HomeScreen()));
    await tunggu(t);
    _deps = d;
    return rekam;
  }

  testWidgets('mode tutup abu + keterangan, tab aktif = mode dari API', (t) async {
    final rekam = await buka(t);
    expect(find.text('Buka pukul 07.00'), findsOneWidget);
    expect(_deps.modeAktif.value, Mode.sameday);
    rekam.clear();
    await t.tap(find.text('Instan 30 mnt'));
    await tunggu(t);
    expect(rekam.where((r) => r.path == '/beranda' && r.query['mode'] == 'INSTAN'), isEmpty);
    expect(_deps.modeAktif.value, Mode.sameday);
  });

  testWidgets('tap + pada kartu -> POST /keranjang dengan modeTab aktif, SnackBar pakai mode respons', (t) async {
    final rekam = await buka(t, lain: (r) => r.method == 'POST' && r.path == '/keranjang' ? json({'mode': 'JADWAL', 'keranjang': fxKeranjang}) : null);
    await t.tap(find.byKey(const Key('tambah-1')).first);
    await tunggu(t);
    final post = rekam.firstWhere((r) => r.method == 'POST' && r.path == '/keranjang');
    expect(post.body, {'produkId': 1, 'modeTab': 'SAMEDAY', 'jumlah': 1});
    expect(find.text('Masuk keranjang Jadwal'), findsOneWidget);
    expect(_deps.keranjang.jumlah, 4);
  });

  testWidgets('GET /beranda 400 "Tambahkan alamat pengiriman dulu" -> PesanGalat + Coba lagi', (t) async {
    await buka(t, lain: (r) => r.path == '/beranda' ? json({'message': 'Tambahkan alamat pengiriman dulu'}, 400) : null);
    expect(find.text('Tambahkan alamat pengiriman dulu'), findsOneWidget);
    expect(find.text('Coba lagi'), findsOneWidget);
  });

  testWidgets('bar gratis ongkir melayang di atas bottom bar, tidak ikut scroll (mockup 02)', (t) async {
    final (d, _) = await buatDeps((r) => r.path == '/beranda' ? json(fxBeranda()) : json({'tab': 'untukmu', 'produk': []}));
    await t.binding.setSurfaceSize(const Size(420, 800));
    addTearDown(() => t.binding.setSurfaceSize(null));
    await t.pumpWidget(bungkus(d, const HomeScreen()));
    await tunggu(t);
    final bar = find.text('Belanja Rp80.000 lagi, gratis ongkir!');
    expect(bar, findsOneWidget);
    expect(find.descendant(of: find.byType(Scrollable), matching: bar), findsNothing);
    expect(t.getRect(bar).bottom, greaterThan(800 - 100));
  });
}

late Deps _deps;
