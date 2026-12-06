import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:groceries_mobile/api.dart';
import 'package:groceries_mobile/auth.dart';
import 'package:groceries_mobile/deps.dart';
import 'package:groceries_mobile/keranjang_state.dart';
import 'package:groceries_mobile/models.dart';
import 'package:groceries_mobile/realtime.dart';
import 'package:groceries_mobile/sesi.dart';
import 'package:groceries_mobile/ui/theme.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Request yang diterima server palsu.
class Rekam {
  final String method, path;
  final Map<String, String> query;
  final dynamic body;
  Rekam(this.method, this.path, this.query, this.body);
  @override
  String toString() => '$method $path';
}

typedef Jawab = http.Response Function(Rekam r);

http.Response json(Object? isi, [int status = 200]) => http.Response.bytes(utf8.encode(jsonEncode(isi)), status, headers: {'content-type': 'application/json'});

Future<(Deps, List<Rekam>)> buatDeps(Jawab jawab, {bool login = true}) async {
  SharedPreferences.setMockInitialValues({});
  final sesi = await Sesi.muat();
  if (login) await sesi.simpan(token: 't', pelanggan: const Pelanggan(id: 1, nama: 'Budi', noHp: '081200000002'), punyaAlamat: true);
  final rekam = <Rekam>[];
  final api = ApiClient(
    baseUrl: 'http://x/api',
    sesi: sesi,
    client: MockClient((req) async {
      final r = Rekam(req.method, req.url.path.replaceFirst('/api', ''), req.url.queryParameters, req.body.isEmpty ? null : jsonDecode(req.body));
      rekam.add(r);
      return jawab(r);
    }),
  );
  final deps = Deps(
    api: api,
    sesi: sesi,
    auth: Auth(api, sesi),
    keranjang: KeranjangState(api),
    realtime: Realtime(sesi),
    modeAktif: ValueNotifier(Mode.instan),
    slotDipilih: ValueNotifier(null),
    child: const SizedBox(),
  );
  return (deps, rekam);
}

Widget bungkus(Deps d, Widget layar) => Deps(
      api: d.api,
      sesi: d.sesi,
      auth: d.auth,
      keranjang: d.keranjang,
      realtime: d.realtime,
      modeAktif: d.modeAktif,
      slotDipilih: d.slotDipilih,
      child: MaterialApp(theme: temaApp(fontJaringan: false), home: layar),
    );
