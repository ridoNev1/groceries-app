import 'api.dart';
import 'models.dart';
import 'sesi.dart';

enum HasilMasuk { berhasil, perluNama }

/// Login tanpa OTP terlihat (Keputusan 1): minta kode lalu langsung verifikasi dengan kodeDemo.
class Auth {
  Auth(this.api, this.sesi);
  final ApiClient api;
  final Sesi sesi;

  String? _noHp, _kode;
  DateTime? _berlaku;

  Future<HasilMasuk> masuk(String noHp, {String? nama}) async {
    final pakaiUlang = nama != null && _noHp == noHp && _kode != null && _berlaku!.isAfter(DateTime.now());
    if (!pakaiUlang) {
      final o = await api.post('/auth/otp', {'noHp': noHp});
      _noHp = noHp;
      _kode = o['kodeDemo'];
      _berlaku = DateTime.parse(o['berlakuSampai']);
    }
    final v = await api.post('/auth/verifikasi', {'noHp': noHp, 'kode': _kode, 'nama': ?nama});
    if (v['perluNama'] == true) return HasilMasuk.perluNama;
    _kode = null;
    await sesi.simpan(token: v['token'], pelanggan: Pelanggan.fromJson(v['pelanggan']), punyaAlamat: v['punyaAlamat']);
    return HasilMasuk.berhasil;
  }
}
