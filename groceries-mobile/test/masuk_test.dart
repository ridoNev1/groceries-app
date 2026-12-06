import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/screens/masuk.dart';

import 'util.dart';

Map<String, dynamic> otp(DateTime berlaku) => {'noHp': '081200000009', 'kodeDemo': '123456', 'berlakuSampai': berlaku.toUtc().toIso8601String(), 'terdaftar': false};
final sukses = {
  'token': 'tok',
  'pelanggan': {'id': 9, 'nama': 'Budi', 'noHp': '081200000009', 'email': null},
  'punyaAlamat': false,
};

void main() {
  testWidgets('nomor terdaftar: otp lalu verifikasi dengan kodeDemo, token tersimpan', (t) async {
    final (d, rekam) = await buatDeps((r) => r.path == '/auth/otp' ? json(otp(DateTime.now().add(const Duration(minutes: 5)))) : json(sukses), login: false);
    await t.pumpWidget(bungkus(d, const MasukScreen()));
    await t.enterText(find.byType(TextField).first, '081200000009');
    await t.tap(find.text('Masuk'));
    await t.pumpAndSettle();
    expect(rekam.map((r) => r.path), ['/auth/otp', '/auth/verifikasi']);
    expect(rekam[1].body['kode'], '123456');
    expect(d.sesi.token, 'tok');
    expect(d.sesi.punyaAlamat, false);
  });

  testWidgets('nomor baru: perluNama memunculkan isian Nama, verifikasi ulang dengan kode sama + nama', (t) async {
    var verif = 0;
    final (d, rekam) = await buatDeps((r) {
      if (r.path == '/auth/otp') return json(otp(DateTime.now().add(const Duration(minutes: 5))));
      return ++verif == 1 ? json({'perluNama': true}) : json(sukses);
    }, login: false);
    await t.pumpWidget(bungkus(d, const MasukScreen()));
    await t.enterText(find.byType(TextField).first, '081200000009');
    await t.tap(find.text('Masuk'));
    await t.pumpAndSettle();
    expect(find.widgetWithText(TextField, 'Nama'), findsOneWidget);
    expect(d.sesi.token, isNull);
    await t.enterText(find.widgetWithText(TextField, 'Nama'), 'Budi');
    await t.tap(find.text('Lanjut'));
    await t.pumpAndSettle();
    expect(rekam.map((r) => r.path), ['/auth/otp', '/auth/verifikasi', '/auth/verifikasi']);
    expect(rekam[2].body, {'noHp': '081200000009', 'kode': '123456', 'nama': 'Budi'});
    expect(d.sesi.token, 'tok');
  });

  testWidgets('kode sudah lewat saat isi nama -> minta otp baru otomatis', (t) async {
    var verif = 0;
    final (d, rekam) = await buatDeps((r) {
      if (r.path == '/auth/otp') return json(otp(DateTime.now().subtract(const Duration(minutes: 1))));
      return ++verif == 1 ? json({'perluNama': true}) : json(sukses);
    }, login: false);
    await t.pumpWidget(bungkus(d, const MasukScreen()));
    await t.enterText(find.byType(TextField).first, '081200000009');
    await t.tap(find.text('Masuk'));
    await t.pumpAndSettle();
    await t.enterText(find.widgetWithText(TextField, 'Nama'), 'Budi');
    await t.tap(find.text('Lanjut'));
    await t.pumpAndSettle();
    expect(rekam.map((r) => r.path), ['/auth/otp', '/auth/verifikasi', '/auth/otp', '/auth/verifikasi']);
    expect(rekam[3].body['nama'], 'Budi');
  });

  testWidgets('400 dari API tampil di SnackBar', (t) async {
    final (d, _) = await buatDeps((r) => json({'message': 'Nomor HP tidak valid, contoh 081234567890'}, 400), login: false);
    await t.pumpWidget(bungkus(d, const MasukScreen()));
    await t.enterText(find.byType(TextField).first, '0812');
    await t.tap(find.text('Masuk'));
    await t.pumpAndSettle();
    expect(find.text('Nomor HP tidak valid, contoh 081234567890'), findsOneWidget);
  });
}
