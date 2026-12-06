import 'package:flutter/material.dart';

import '../api.dart';
import 'theme.dart';

/// Tampilkan pesan galat API (atau teks) sebagai SnackBar.
void pesan(BuildContext c, Object e) {
  final teks = e is ApiException ? e.message : e is String ? e : 'Terjadi kesalahan. Coba lagi.';
  ScaffoldMessenger.of(c)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(teks), behavior: SnackBarBehavior.floating));
}

/// Layar gagal muat: pesan + "Coba lagi".
class PesanGalat extends StatelessWidget {
  const PesanGalat(this.galat, this.coba, {super.key});
  final Object galat;
  final VoidCallback coba;
  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.cloud_off_rounded, size: 48, color: abu),
              const SizedBox(height: 12),
              Text(galat is ApiException ? (galat as ApiException).message : 'Terjadi kesalahan. Coba lagi.', textAlign: TextAlign.center),
              const SizedBox(height: 12),
              OutlinedButton(onPressed: coba, child: const Text('Coba lagi')),
            ],
          ),
        ),
      );
}

/// Dialog ya/tidak.
Future<bool> konfirmasi(BuildContext c, String judul, String isi, {String ya = 'Ya'}) async =>
    await showDialog<bool>(
      context: c,
      builder: (c) => AlertDialog(
        title: Text(judul),
        content: Text(isi),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Batal')),
          FilledButton(onPressed: () => Navigator.pop(c, true), child: Text(ya)),
        ],
      ),
    ) ??
    false;
