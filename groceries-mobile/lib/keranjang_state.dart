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

  Future<void> muat() async => _set(await api.get('/keranjang'));
}
