import 'dart:async';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../deps.dart';
import '../format.dart';
import '../models.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

const labelMetode = {'QRIS': 'QRIS', 'EWALLET': 'E-Wallet', 'VIRTUAL_ACCOUNT': 'Virtual Account'};

/// Pembayaran simulasi: hitung mundur dari batasBayar (15 menit), lalu "Simulasikan bayar".
class BayarScreen extends StatefulWidget {
  const BayarScreen({super.key, required this.orderId, this.now = DateTime.now});
  final String orderId;
  final DateTime Function() now;
  @override
  State<BayarScreen> createState() => _BayarScreenState();
}

class _BayarScreenState extends State<BayarScreen> {
  OrderDetail? _o;
  Object? _galat;
  bool _sibuk = false;
  Timer? _detak;

  @override
  void initState() {
    super.initState();
    _detak = Timer.periodic(const Duration(seconds: 1), (_) => setState(() {}));
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  @override
  void dispose() {
    _detak?.cancel();
    super.dispose();
  }

  Future<void> _muat() async {
    try {
      final o = OrderDetail.fromJson(await Deps.of(context).api.get('/order/${widget.orderId}'));
      if (o.status != 'MENUNGGU_PEMBAYARAN') {
        if (mounted) context.go('/order/${widget.orderId}');
        return;
      }
      _o = o;
      _galat = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  Future<void> _simulasi(String aksi) async {
    if (aksi == 'batal' && !await konfirmasi(context, 'Batalkan pesanan?', 'Pesanan ini akan dibatalkan.', ya: 'Batalkan')) return;
    if (!mounted) return;
    final d = Deps.of(context);
    setState(() => _sibuk = true);
    try {
      await d.api.post('/pembayaran/${widget.orderId}/simulasi', {'aksi': aksi});
      d.keranjang.muat().catchError((_) {});
      if (mounted) context.go('/order/${widget.orderId}');
    } catch (e) {
      if (mounted) {
        pesan(context, e);
        setState(() => _sibuk = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_galat != null) return Scaffold(appBar: AppBar(), body: PesanGalat(_galat!, _muat));
    final o = _o;
    if (o == null || o.pembayaran == null) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    final p = o.pembayaran!;
    final sisa = p.batasBayar.difference(widget.now());
    final lewat = sisa.inSeconds <= 0;
    return Scaffold(
      appBar: AppBar(title: const Text('Pembayaran'), leading: IconButton(icon: const Icon(Icons.close), onPressed: () => context.go('/order/${o.id}'))),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(children: [
              Text(lewat ? 'Batas bayar sudah lewat' : 'Selesaikan pembayaran dalam', style: TextStyle(color: lewat ? merah : abu)),
              const SizedBox(height: 6),
              Text(hitungMundur(sisa), style: TextStyle(fontSize: 40, fontWeight: FontWeight.w800, color: lewat ? merah : null)),
              const SizedBox(height: 4),
              Text('Batas ${tanggalJam(p.batasBayar)}', style: const TextStyle(color: abu, fontSize: 12)),
            ]),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                const Icon(Icons.qr_code_2, size: 28, color: hijau),
                const SizedBox(width: 10),
                Text(labelMetode[p.metode] ?? p.metode, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
              ]),
              const Divider(height: 24),
              _info('No. pesanan', o.id),
              _info('Kode simulasi', p.refSimulasi),
              _info('Total bayar', rupiah(p.jumlah), tebal: true),
              const SizedBox(height: 8),
              const Text('Mode demo: tidak ada uang yang ditarik. Tekan tombol di bawah untuk menandai pesanan lunas.', style: TextStyle(color: abu, fontSize: 12)),
            ]),
          ),
        ),
        const SizedBox(height: 20),
        FilledButton(onPressed: lewat || _sibuk ? null : () => _simulasi('bayar'), child: const Text('Simulasikan bayar')),
        const SizedBox(height: 8),
        TextButton(
          onPressed: _sibuk ? null : () => _simulasi('batal'),
          style: TextButton.styleFrom(foregroundColor: merah),
          child: const Text('Batalkan pesanan'),
        ),
      ]),
    );
  }

  Widget _info(String l, String v, {bool tebal = false}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(children: [
          Expanded(child: Text(l, style: const TextStyle(color: abu))),
          Text(v, style: TextStyle(fontWeight: tebal ? FontWeight.w800 : FontWeight.w600, fontSize: tebal ? 16 : null)),
        ]),
      );
}
