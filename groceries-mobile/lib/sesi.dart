import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'models.dart';

/// Token pelanggan (90 hari) + profil singkat, disimpan di perangkat.
class Sesi extends ChangeNotifier {
  Sesi._(this._prefs);
  final SharedPreferences _prefs;

  String? token;
  Pelanggan? pelanggan;
  bool punyaAlamat = false;

  static Future<Sesi> muat() async {
    final s = Sesi._(await SharedPreferences.getInstance());
    s.token = s._prefs.getString('token');
    final p = s._prefs.getString('pelanggan');
    s.pelanggan = p == null ? null : Pelanggan.fromJson(jsonDecode(p));
    s.punyaAlamat = s._prefs.getBool('punyaAlamat') ?? false;
    return s;
  }

  Future<void> simpan({required String token, required Pelanggan pelanggan, required bool punyaAlamat}) async {
    this.token = token;
    this.pelanggan = pelanggan;
    this.punyaAlamat = punyaAlamat;
    await _prefs.setString('token', token);
    await _prefs.setString('pelanggan', jsonEncode(pelanggan.toJson()));
    await _prefs.setBool('punyaAlamat', punyaAlamat);
    notifyListeners();
  }

  Future<void> setPunyaAlamat(bool v) async {
    punyaAlamat = v;
    await _prefs.setBool('punyaAlamat', v);
    notifyListeners();
  }

  Future<void> setPelanggan(Pelanggan p) async {
    pelanggan = p;
    await _prefs.setString('pelanggan', jsonEncode(p.toJson()));
    notifyListeners();
  }

  Future<void> keluar() async {
    if (token == null) return;
    token = null;
    pelanggan = null;
    punyaAlamat = false;
    await _prefs.remove('token');
    await _prefs.remove('pelanggan');
    await _prefs.remove('punyaAlamat');
    notifyListeners();
  }
}
