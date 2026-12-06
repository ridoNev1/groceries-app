import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/api.dart';
import 'package:groceries_mobile/models.dart';
import 'package:groceries_mobile/sesi.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

const _pelanggan = Pelanggan(id: 1, nama: 'Budi', noHp: '081200000002', email: null);

Future<Sesi> _sesiLogin() async {
  SharedPreferences.setMockInitialValues({});
  final s = await Sesi.muat();
  await s.simpan(token: 't1', pelanggan: _pelanggan, punyaAlamat: true);
  return s;
}

void main() {
  test('kirim Bearer token & decode JSON', () async {
    final sesi = await _sesiLogin();
    late http.Request diterima;
    final api = ApiClient(
      baseUrl: 'http://x/api',
      sesi: sesi,
      client: MockClient((r) async {
        diterima = r;
        return http.Response(jsonEncode({'ok': true}), 200);
      }),
    );
    final r = await api.get('/profil', {'a': 'b'});
    expect(diterima.headers['Authorization'], 'Bearer t1');
    expect(diterima.url.toString(), 'http://x/api/profil?a=b');
    expect(r, {'ok': true});
  });

  test('POST mengirim body JSON', () async {
    final sesi = await _sesiLogin();
    late http.Request diterima;
    final api = ApiClient(baseUrl: 'http://x/api', sesi: sesi, client: MockClient((r) async {
      diterima = r;
      return http.Response('', 200);
    }));
    final r = await api.post('/keranjang', {'produkId': 1});
    expect(diterima.headers['content-type'], startsWith('application/json'));
    expect(jsonDecode(diterima.body), {'produkId': 1});
    expect(r, isNull);
  });

  test('4xx -> ApiException dengan message API', () async {
    final sesi = await _sesiLogin();
    final api = ApiClient(baseUrl: 'http://x/api', sesi: sesi, client: MockClient((r) async => http.Response(jsonEncode({'message': 'Stok tersisa 2'}), 400)));
    await expectLater(
      api.post('/keranjang', {}),
      throwsA(isA<ApiException>().having((e) => e.status, 'status', 400).having((e) => e.message, 'message', 'Stok tersisa 2')),
    );
    expect(sesi.token, 't1');
  });

  test('401 -> sesi.keluar() lalu ApiException(401)', () async {
    final sesi = await _sesiLogin();
    final api = ApiClient(baseUrl: 'http://x/api', sesi: sesi, client: MockClient((r) async => http.Response(jsonEncode({'message': 'Unauthorized'}), 401)));
    await expectLater(api.get('/profil'), throwsA(isA<ApiException>().having((e) => e.status, 'status', 401)));
    expect(sesi.token, isNull);
    expect((await SharedPreferences.getInstance()).getString('token'), isNull);
  });

  test('gagal jaringan -> ApiException(0)', () async {
    final sesi = await _sesiLogin();
    final api = ApiClient(baseUrl: 'http://x/api', sesi: sesi, client: MockClient((r) async => throw http.ClientException('putus')));
    await expectLater(api.get('/profil'), throwsA(isA<ApiException>().having((e) => e.status, 'status', 0).having((e) => e.message, 'message', 'Tidak ada koneksi. Coba lagi.')));
  });

  test('Sesi.simpan lalu Sesi.muat memulihkan token, pelanggan, punyaAlamat', () async {
    await _sesiLogin();
    final s2 = await Sesi.muat();
    expect(s2.token, 't1');
    expect(s2.pelanggan!.nama, 'Budi');
    expect(s2.punyaAlamat, true);
  });
}
