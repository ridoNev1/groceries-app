import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/models.dart';
import 'package:groceries_mobile/router.dart';
import 'package:groceries_mobile/sesi.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  late Sesi sesi;
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    sesi = await Sesi.muat();
  });
  Future<void> login({required bool alamat}) =>
      sesi.simpan(token: 't', pelanggan: const Pelanggan(id: 1, nama: 'B', noHp: '0812'), punyaAlamat: alamat);

  test('tanpa token ke /masuk, dan tetap di /masuk (tanpa loop)', () {
    expect(arahkan(sesi, '/order/X'), '/masuk');
    expect(arahkan(sesi, '/masuk'), isNull);
  });

  test('token dicabut (keluar) dari layar mana pun kembali ke /masuk', () async {
    await login(alamat: true);
    expect(arahkan(sesi, '/checkout'), isNull);
    await sesi.keluar();
    expect(arahkan(sesi, '/checkout'), '/masuk');
  });

  test('belum punya alamat diarahkan ke form alamat pertama', () async {
    await login(alamat: false);
    expect(arahkan(sesi, '/home'), '/alamat/baru?pertama=1');
    expect(arahkan(sesi, '/alamat/baru', pertama: true), isNull);
  });

  test('alamat pertama tersimpan -> beranda; /masuk saat login -> beranda', () async {
    await login(alamat: true);
    expect(arahkan(sesi, '/alamat/baru', pertama: true), '/home');
    expect(arahkan(sesi, '/alamat/baru'), isNull);
    expect(arahkan(sesi, '/masuk'), '/home');
  });
}
