import 'package:flutter/foundation.dart';

import 'api.dart';
import 'models.dart';

/// Keranjang bersama untuk badge tab, kartu produk, dan layar keranjang.
class KeranjangState extends ChangeNotifier {
  KeranjangState(this.api);
  final ApiClient api;

  KeranjangView? data;
  int get jumlah => data?.jumlahItem ?? 0;

  void _set(Object? j) {
    data = KeranjangView.fromJson(j as Map<String, dynamic>);
    notifyListeners();
  }

  void kosongkan() {
    data = null;
    notifyListeners();
  }

  Future<void> muat() async => _set(await api.get('/keranjang'));

  /// Masuk ke mode tab aktif atau mode tercepat yang tersedia (BR-12): kembalikan mode hasil API.
  Future<Mode> tambah(int produkId, Mode modeTab, {int jumlah = 1}) async {
    final r = await api.post('/keranjang', {'produkId': produkId, 'modeTab': modeTab.api, 'jumlah': jumlah});
    _set(r['keranjang']);
    return Mode.dari(r['mode']);
  }

  /// 0 = hapus.
  Future<void> ubah(int produkId, Mode mode, int jumlah) async =>
      _set(await api.patch('/keranjang', {'produkId': produkId, 'mode': mode.api, 'jumlah': jumlah}));

  Future<void> pasangVoucher(String? kode) async => _set(await api.put('/keranjang/voucher', {'kode': kode}));
}
