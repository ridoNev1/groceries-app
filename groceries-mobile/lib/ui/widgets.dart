import 'package:flutter/material.dart';

import '../api.dart';

/// Tampilkan pesan galat API (atau teks) sebagai SnackBar.
void pesan(BuildContext c, Object e) {
  final teks = e is ApiException ? e.message : e is String ? e : 'Terjadi kesalahan. Coba lagi.';
  ScaffoldMessenger.of(c)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(teks), behavior: SnackBarBehavior.floating));
}
