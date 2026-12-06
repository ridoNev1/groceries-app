import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../deps.dart';
import '../models.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

class Bintang extends StatelessWidget {
  const Bintang({super.key, required this.nilai, required this.onChanged, this.kunci = ''});
  final int nilai;
  final ValueChanged<int> onChanged;
  final String kunci;
  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        for (var i = 1; i <= 5; i++)
          IconButton(
            key: Key('bintang$kunci-$i'),
            onPressed: () => onChanged(i),
            icon: Icon(i <= nilai ? Icons.star_rounded : Icons.star_outline_rounded, color: const Color(0xFFF59E0B), size: 34),
          ),
      ]);
}

/// Ulasan pesanan + rating tiap kurir (FC-12). Semua bintang wajib.
class UlasanScreen extends StatefulWidget {
  const UlasanScreen({super.key, required this.orderId});
  final String orderId;
  @override
  State<UlasanScreen> createState() => _UlasanScreenState();
}

class _UlasanScreenState extends State<UlasanScreen> {
  OrderDetail? _o;
  Object? _galat;
  int _pesanan = 0;
  final _kurir = <int, int>{};
  final _komentar = TextEditingController();
  bool _sibuk = false;

  @override
  void initState() {
    super.initState();
    _komentar.addListener(() => setState(() {}));
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  Future<void> _muat() async {
    try {
      _o = OrderDetail.fromJson(await Deps.of(context).api.get('/order/${widget.orderId}'));
      _galat = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  List<Pengiriman> get _berKurir => _o!.pengiriman.where((p) => p.kurir != null).toList();

  Future<void> _kirim() async {
    setState(() => _sibuk = true);
    try {
      await Deps.of(context).api.post('/ulasan', {
        'orderId': widget.orderId,
        'ratingPesanan': _pesanan,
        if (_komentar.text.trim().isNotEmpty) 'komentar': _komentar.text.trim(),
        'kurir': [for (final p in _berKurir) {'pengirimanId': p.id, 'rating': _kurir[p.id]}],
      });
      if (!mounted) return;
      pesan(context, 'Terima kasih atas ulasannya');
      context.pop(true);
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
    if (_o == null) return Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator()));
    final lengkap = _pesanan > 0 && _berKurir.every((p) => (_kurir[p.id] ?? 0) > 0);
    return Scaffold(
      appBar: AppBar(title: const Text('Beri ulasan')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(children: [
              Text('Bagaimana pesanan ${_o!.id}?', style: const TextStyle(fontWeight: FontWeight.w800)),
              Bintang(nilai: _pesanan, onChanged: (v) => setState(() => _pesanan = v), kunci: '-pesanan'),
              TextField(
                controller: _komentar,
                maxLength: 300,
                maxLines: 3,
                decoration: const InputDecoration(hintText: 'Ceritakan pengalamanmu (opsional)'),
              ),
            ]),
          ),
        ),
        for (final p in _berKurir) ...[
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(children: [
                Text('Kurir ${p.kurir!.nama} · Pengiriman ${p.noUrut}', style: const TextStyle(fontWeight: FontWeight.w700)),
                Bintang(nilai: _kurir[p.id] ?? 0, onChanged: (v) => setState(() => _kurir[p.id] = v), kunci: '-${p.id}'),
              ]),
            ),
          ),
        ],
        const SizedBox(height: 20),
        if (!lengkap) const Padding(padding: EdgeInsets.only(bottom: 8), child: Text('Isi semua bintang untuk mengirim.', textAlign: TextAlign.center, style: TextStyle(color: abu))),
        FilledButton(onPressed: lengkap && !_sibuk ? _kirim : null, child: const Text('Kirim ulasan')),
      ]),
    );
  }
}
