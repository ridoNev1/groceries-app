import 'package:flutter/foundation.dart';

import 'api.dart';
import 'models.dart';

/// Keranjang bersama untuk badge tab, kartu produk, dan layar keranjang.
class KeranjangState extends ChangeNotifier {
  KeranjangState(this.api);
  final ApiClient api;

  KeranjangView? data;
  int get jumlah => data?.jumlahItem ?? 0;
}
