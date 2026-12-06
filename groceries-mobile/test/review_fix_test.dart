import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/deps.dart';
import 'package:groceries_mobile/format.dart';
import 'package:groceries_mobile/models.dart';
import 'package:groceries_mobile/realtime.dart';
import 'package:groceries_mobile/router.dart';
import 'package:groceries_mobile/screens/alamat_form.dart';
import 'package:groceries_mobile/screens/bayar.dart';
import 'package:groceries_mobile/screens/checkout.dart';
import 'package:groceries_mobile/screens/katalog.dart';
import 'package:groceries_mobile/ui/pemilih_slot.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:stream_channel/stream_channel.dart';

import 'fixtures.dart';
import 'util.dart';

// Temuan review akhir seluruh branch.
void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  Future<void> tinggi(WidgetTester t) async {
    await t.binding.setSurfaceSize(const Size(420, 2400));
    addTearDown(() => t.binding.setSurfaceSize(null));
  }

  const slotJson = {
    'hari': ['2026-12-08'],
    'tanggal': '2026-12-08',
    'slot': [
      {'id': 1, 'jamMulai': '08:00', 'jamSelesai': '10:00', 'bisa': true, 'sisa': 20},
    ],
  };
  Slot slot(int id) => Slot(id: id, jamMulai: '08:00', jamSelesai: '10:00', bisa: true, tanggal: '2026-12-08');

  testWidgets('PemilihSlot membuang slot terpilih yang bukan milik hub/daftar saat ini', (t) async {
    final (d, _) = await buatDeps((r) => json(slotJson));
    d.slotDipilih.value = slot(99); // dipilih di hub lama
    await t.pumpWidget(bungkus(d, const Scaffold(body: PemilihSlot())));
    await t.pumpAndSettle();
    expect(d.slotDipilih.value, isNull);
  });

  testWidgets('PemilihSlot mempertahankan slot terpilih yang masih ada', (t) async {
    final (d, _) = await buatDeps((r) => json(slotJson));
    d.slotDipilih.value = slot(1);
    await t.pumpWidget(bungkus(d, const Scaffold(body: PemilihSlot())));
    await t.pumpAndSettle();
    expect(d.slotDipilih.value?.id, 1);
  });

  test('keluar membersihkan keranjang, slot, dan mode milik akun sebelumnya', () async {
    final (d, _) = await buatDeps((r) => json(fxKeranjang));
    bersihkanSaatKeluar(d.sesi, d.keranjang, d.modeAktif, d.slotDipilih);
    await d.keranjang.muat();
    d.slotDipilih.value = slot(1);
    d.modeAktif.value = Mode.jadwal;
    await d.sesi.keluar();
    expect(d.keranjang.data, isNull);
    expect(d.slotDipilih.value, isNull);
    expect(d.modeAktif.value, Mode.instan);
  });

  testWidgets('chip mode di katalog hanya filter, tidak mengubah mode beranda', (t) async {
    final (d, _) = await buatDeps((r) => json({'produk': [kartu()]}));
    d.modeAktif.value = Mode.sameday;
    await t.pumpWidget(bungkus(d, const KatalogScreen()));
    await t.pumpAndSettle();
    await t.tap(find.widgetWithText(ChoiceChip, labelMode(Mode.instan)));
    await t.pumpAndSettle();
    expect(d.modeAktif.value, Mode.sameday);
  });

  testWidgets('checkout dengan item bermasalah menjelaskan kenapa tombol bayar mati', (t) async {
    await tinggi(t);
    final (d, _) = await buatDeps((r) => r.path == '/keranjang' ? json(fxKeranjang) : json({'message': 'x'}, 404));
    await t.pumpWidget(bungkus(d, const CheckoutScreen()));
    await t.pumpAndSettle();
    expect(find.text('Ada item bermasalah. Periksa keranjang dulu.'), findsOneWidget);
  });

  testWidgets('layar alamat pertama punya jalan keluar (ganti nomor)', (t) async {
    final (d, _) = await buatDeps((r) => json([]));
    await t.pumpWidget(bungkus(d, const AlamatFormScreen(pertama: true)));
    await t.pumpAndSettle();
    await t.tap(find.text('Ganti nomor'));
    await t.pumpAndSettle();
    expect(d.sesi.token, isNull);
  });

  testWidgets('setelah checkout, layar Bayar bisa kembali (back Android tidak menutup app)', (t) async {
    await tinggi(t);
    final g = (fxKeranjang['grup'] as List).first as Map<String, dynamic>;
    final instan = {
      ...fxKeranjang,
      'grup': [
        {...g, 'item': [(g['item'] as List).first]},
      ],
      'adaMasalah': false,
    };
    final (d, _) = await buatDeps((r) => switch ((r.method, r.path)) {
          ('GET', '/keranjang') => json(instan),
          ('POST', '/order') => json({'id': 'ORD-1'}),
          _ => json({'message': 'x'}, 404),
        });
    final router = buatRouter(d.sesi);
    await t.pumpWidget(Deps(
      api: d.api,
      sesi: d.sesi,
      auth: d.auth,
      keranjang: d.keranjang,
      realtime: Realtime(d.sesi, connect: (_) => Completer<StreamChannel<dynamic>>().future),
      modeAktif: d.modeAktif,
      slotDipilih: d.slotDipilih,
      child: MaterialApp.router(routerConfig: router),
    ));
    router.go('/keranjang');
    await t.pumpAndSettle();
    router.push('/checkout');
    await t.pumpAndSettle();
    await t.tap(find.textContaining('Bayar sekarang'));
    await t.pumpAndSettle();
    expect(find.byType(BayarScreen), findsOneWidget);
    expect(router.canPop(), isTrue);
    router.pop();
    await t.pumpAndSettle();
    expect(find.byType(CheckoutScreen), findsNothing, reason: 'checkout diganti, tidak bisa bayar dua kali');
  });
}
