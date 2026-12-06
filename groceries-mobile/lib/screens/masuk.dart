import 'package:flutter/material.dart';

import '../auth.dart';
import '../deps.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

/// Masuk dengan nomor HP. Nomor baru diminta nama sekali. Router pindah sendiri setelah sesi tersimpan.
class MasukScreen extends StatefulWidget {
  const MasukScreen({super.key});
  @override
  State<MasukScreen> createState() => _MasukScreenState();
}

class _MasukScreenState extends State<MasukScreen> {
  final _hp = TextEditingController();
  final _nama = TextEditingController();
  bool _perluNama = false, _sibuk = false;

  Future<void> _kirim() async {
    final noHp = _hp.text.trim();
    if (noHp.isEmpty || (_perluNama && _nama.text.trim().length < 2)) {
      pesan(context, _perluNama ? 'Isi nama minimal 2 huruf' : 'Isi nomor HP dulu');
      return;
    }
    setState(() => _sibuk = true);
    try {
      final h = await Deps.of(context).auth.masuk(noHp, nama: _perluNama ? _nama.text.trim() : null);
      if (mounted && h == HasilMasuk.perluNama) setState(() => _perluNama = true);
    } catch (e) {
      if (mounted) pesan(context, e);
    } finally {
      if (mounted) setState(() => _sibuk = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            const SizedBox(height: 32),
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(color: hijau, borderRadius: BorderRadius.circular(16)),
              child: const Icon(Icons.shopping_basket_rounded, color: Colors.white, size: 30),
            ),
            const SizedBox(height: 24),
            Text(_perluNama ? 'Kenalan dulu, yuk' : 'Belanja harian, tiba 30 menit', style: t.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            Text(
              _perluNama ? 'Nomor ini belum terdaftar. Isi nama untuk membuat akun.' : 'Masuk atau daftar dengan nomor HP.',
              style: t.bodyMedium?.copyWith(color: abu),
            ),
            const SizedBox(height: 28),
            TextField(
              controller: _hp,
              enabled: !_perluNama && !_sibuk,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(labelText: 'Nomor HP', hintText: '081234567890', prefixIcon: Icon(Icons.phone_iphone)),
              onSubmitted: (_) => _kirim(),
            ),
            if (_perluNama) ...[
              const SizedBox(height: 16),
              TextField(
                controller: _nama,
                autofocus: true,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(labelText: 'Nama', prefixIcon: Icon(Icons.person_outline)),
                onSubmitted: (_) => _kirim(),
              ),
            ],
            const SizedBox(height: 24),
            FilledButton(
              onPressed: _sibuk ? null : _kirim,
              child: _sibuk
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : Text(_perluNama ? 'Lanjut' : 'Masuk'),
            ),
            if (_perluNama)
              TextButton(
                onPressed: _sibuk ? null : () => setState(() => _perluNama = false),
                child: const Text('Ganti nomor'),
              ),
          ],
        ),
      ),
    );
  }
}
