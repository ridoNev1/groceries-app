import 'dart:async';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../deps.dart';
import '../format.dart';
import '../models.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

const _tab = [('berlangsung', 'Berlangsung'), ('selesai', 'Selesai'), ('dibatalkan', 'Dibatalkan')];

/// Beli lagi: isi keranjang dengan harga & stok saat ini, lalu buka keranjang (BR-21).
Future<void> beliLagi(BuildContext c, String orderId) async {
  final d = Deps.of(c);
  try {
    final r = await d.api.post('/order/$orderId/beli-lagi');
    final dilewati = (r['dilewati'] as List).cast<String>();
    await d.keranjang.muat();
    if (!c.mounted) return;
    pesan(c, '${r['ditambah']} produk masuk keranjang${dilewati.isEmpty ? '' : ' · ${dilewati.join(', ')} tidak tersedia'}');
    c.go('/keranjang');
  } catch (e) {
    if (c.mounted) pesan(c, e);
  }
}

/// Daftar order 3 tab (mockup 07), ikut berubah saat event real-time datang.
class OrderListScreen extends StatelessWidget {
  const OrderListScreen({super.key});
  @override
  Widget build(BuildContext context) => DefaultTabController(
        length: 3,
        child: Scaffold(
          appBar: AppBar(
            title: const Text('Order'),
            bottom: TabBar(tabs: [for (final (_, l) in _tab) Tab(text: l)]),
          ),
          body: TabBarView(children: [for (final (k, _) in _tab) _DaftarOrder(k)]),
        ),
      );
}

class _DaftarOrder extends StatefulWidget {
  const _DaftarOrder(this.tab);
  final String tab;
  @override
  State<_DaftarOrder> createState() => _DaftarOrderState();
}

class _DaftarOrderState extends State<_DaftarOrder> {
  List<OrderRingkas>? _data;
  Object? _galat;
  StreamSubscription<Map<String, dynamic>>? _rt;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _rt = Deps.of(context).realtime.event.where((e) => e['type'] == 'order' || e['type'] == 'tersambung').listen((_) => _muat());
      _muat();
    });
  }

  @override
  void dispose() {
    _rt?.cancel();
    super.dispose();
  }

  Future<void> _muat() async {
    try {
      final r = await Deps.of(context).api.get('/order', {'tab': widget.tab});
      _data = [for (final x in r as List) OrderRingkas.fromJson(x)];
      _galat = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  Widget _kartu(OrderRingkas o) {
    final foto = [for (final p in o.pengiriman) ...p.item.map((i) => i.foto)].take(3).toList();
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () async {
          await context.push('/order/${o.id}');
          _muat();
        },
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Expanded(child: Text(o.id, style: const TextStyle(fontWeight: FontWeight.w700))),
              Text(tanggalJam(o.createdAt), style: const TextStyle(color: abu, fontSize: 12)),
            ]),
            if (o.status == 'MENUNGGU_PEMBAYARAN' || o.status == 'KEDALUWARSA')
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text(labelStatus(o.status), style: TextStyle(color: o.status == 'KEDALUWARSA' ? merah : const Color(0xFFB45309), fontWeight: FontWeight.w600)),
              ),
            const SizedBox(height: 10),
            for (final p in o.pengiriman)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Row(children: [
                  BadgeMode(p.mode),
                  const SizedBox(width: 8),
                  Expanded(child: Text('${labelStatus(p.status)} · ${p.jumlahProduk} produk', style: const TextStyle(fontSize: 13))),
                ]),
              ),
            const SizedBox(height: 4),
            Row(children: [
              for (final f in foto) Padding(padding: const EdgeInsets.only(right: 6), child: FotoProduk(f, size: 40, radius: 8)),
              const Spacer(),
              Text(rupiah(o.totalBayar), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
            ]),
            if (widget.tab != 'berlangsung') ...[
              const SizedBox(height: 10),
              Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                if (widget.tab == 'selesai' && !o.sudahDiulas)
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: OutlinedButton(
                      onPressed: () async {
                        await context.push('/ulasan/${o.id}');
                        _muat();
                      },
                      child: const Text('Beri ulasan'),
                    ),
                  ),
                FilledButton(
                  onPressed: () => beliLagi(context, o.id),
                  style: FilledButton.styleFrom(minimumSize: const Size(96, 38)),
                  child: const Text('Beli lagi'),
                ),
              ]),
            ],
          ]),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_galat != null) return PesanGalat(_galat!, _muat);
    if (_data == null) return const Center(child: CircularProgressIndicator());
    if (_data!.isEmpty) {
      return RefreshIndicator(
        onRefresh: _muat,
        child: ListView(children: const [SizedBox(height: 160), Center(child: Text('Belum ada order di sini', style: TextStyle(color: abu)))]),
      );
    }
    return RefreshIndicator(
      onRefresh: _muat,
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: _data!.length,
        separatorBuilder: (_, _) => const SizedBox(height: 12),
        itemBuilder: (_, i) => _kartu(_data![i]),
      ),
    );
  }
}
