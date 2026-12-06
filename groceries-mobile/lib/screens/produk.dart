import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../deps.dart';
import '../format.dart';
import '../models.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

/// Detail produk (mockup 13).
class ProdukScreen extends StatefulWidget {
  const ProdukScreen({super.key, required this.id});
  final int id;
  @override
  State<ProdukScreen> createState() => _ProdukScreenState();
}

class _ProdukScreenState extends State<ProdukScreen> {
  ProdukDetail? _p;
  Object? _galat;
  int _jumlah = 1, _foto = 0;
  bool _sibuk = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  Future<void> _muat() async {
    try {
      _p = ProdukDetail.fromJson(await Deps.of(context).api.get('/produk/${widget.id}'));
      _galat = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  Future<void> _tambah() async {
    setState(() => _sibuk = true);
    await tambahKeKeranjang(context, widget.id, jumlah: _jumlah);
    if (mounted) setState(() => _sibuk = false);
  }

  @override
  Widget build(BuildContext context) {
    if (_galat != null) return Scaffold(appBar: AppBar(), body: PesanGalat(_galat!, _muat));
    final p = _p;
    if (p == null) return Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator()));
    final k = p.kartu;
    final foto = p.fotoSemua.isEmpty ? <String?>[k.foto] : p.fotoSemua;
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(actions: [
        IconButton(onPressed: () => context.go('/keranjang'), icon: const Icon(Icons.shopping_cart_outlined)),
      ]),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 24),
        children: [
          AspectRatio(
            aspectRatio: 1.2,
            child: Stack(children: [
              PageView(
                onPageChanged: (i) => setState(() => _foto = i),
                children: [for (final f in foto) FotoProduk(f, radius: 0, fit: BoxFit.contain)],
              ),
              if (foto.length > 1)
                Positioned(
                  right: 12,
                  bottom: 12,
                  child: Chip(label: Text('${_foto + 1}/${foto.length}'), visualDensity: VisualDensity.compact),
                ),
            ]),
          ),
          if (k.flashSale && p.flashBerakhir != null)
            Container(
              color: merah,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              child: Row(children: [
                const Icon(Icons.bolt, color: Colors.white),
                const Text('Flash Sale', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800)),
                const Spacer(),
                TimerSampai(p.flashBerakhir!, prefix: 'Berakhir ', gaya: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
              ]),
            ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              HargaProduk(k, besar: true),
              const SizedBox(height: 8),
              Text(k.nama, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
              Text('${k.berat} · Terjual ${p.terjualBulanIni} bulan ini', style: const TextStyle(color: abu)),
              const SizedBox(height: 12),
              Wrap(spacing: 6, children: [for (final m in k.modes) BadgeMode(m)]),
              const SizedBox(height: 4),
              Text(k.habis ? 'Stok habis' : 'Stok ${k.stok}', style: TextStyle(color: k.habis ? merah : abu, fontSize: 12)),
              const Divider(height: 28),
              Row(children: [
                const Icon(Icons.location_on_outlined, color: hijau),
                const SizedBox(width: 8),
                Expanded(child: Text('Kirim ke ${p.kirimKe.label} · ${p.kirimKe.kecamatan}', style: const TextStyle(fontWeight: FontWeight.w600))),
              ]),
              if ((p.deskripsi ?? '').isNotEmpty) ...[
                const Divider(height: 28),
                const Text('Deskripsi', style: TextStyle(fontWeight: FontWeight.w800)),
                const SizedBox(height: 6),
                Text(p.deskripsi!),
              ],
            ]),
          ),
          if (p.seringDibeliBersama.isNotEmpty) ...[
            const JudulBagian('Sering dibeli bersama'),
            RailProduk(p.seringDibeliBersama),
          ],
        ],
      ),
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
          decoration: const BoxDecoration(color: Colors.white, border: Border(top: BorderSide(color: Color(0xFFEDEFF2)))),
          child: k.habis
              ? const FilledButton(onPressed: null, child: Text('Stok habis'))
              : Row(children: [
                  PengaturJumlah(jumlah: _jumlah, min: 1, max: k.stok, onChanged: (v) => setState(() => _jumlah = v)),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton(
                      onPressed: _sibuk ? null : _tambah,
                      // Satu-satunya perkalian di app: label tombol (spec).
                      child: Text('Tambah · ${rupiah(k.hargaJual * _jumlah)}'),
                    ),
                  ),
                ]),
        ),
      ),
    );
  }
}
