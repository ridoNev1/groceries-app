import 'dart:async';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../api.dart';
import '../deps.dart';
import '../format.dart';
import '../models.dart';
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

class BadgeMode extends StatelessWidget {
  const BadgeMode(this.mode, {super.key});
  final Mode mode;
  @override
  Widget build(BuildContext context) {
    final w = warnaMode(mode);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(color: w.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(999)),
      child: Text(labelMode(mode), style: TextStyle(color: w, fontSize: 11, fontWeight: FontWeight.w700)),
    );
  }
}

/// Foto dari URL; gagal muat → kotak abu.
class FotoProduk extends StatelessWidget {
  const FotoProduk(this.url, {super.key, this.size, this.radius = 12, this.fit = BoxFit.cover});
  final String? url;
  final double? size, radius;
  final BoxFit fit;
  @override
  Widget build(BuildContext context) {
    final kosong = Container(
      width: size,
      height: size,
      color: const Color(0xFFEFF1F4),
      child: const Icon(Icons.image_outlined, color: abu),
    );
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius ?? 0),
      child: url == null ? kosong : Image.network(url!, width: size, height: size, fit: fit, errorBuilder: (_, _, _) => kosong),
    );
  }
}

/// Harga jual, harga coret, persen diskon.
class HargaProduk extends StatelessWidget {
  const HargaProduk(this.k, {super.key, this.besar = false});
  final Kartu k;
  final bool besar;
  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          // Harga tidak boleh patah per karakter di kartu sempit; kecilkan bila perlu.
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(rupiah(k.hargaJual), style: TextStyle(fontWeight: FontWeight.w800, fontSize: besar ? 22 : 15)),
          ),
          if (k.hargaNormal > k.hargaJual)
            Wrap(spacing: 4, children: [
              Text(rupiah(k.hargaNormal), style: const TextStyle(color: abu, fontSize: 12, decoration: TextDecoration.lineThrough)),
              Text('-${k.persenDiskon}%', style: const TextStyle(color: merah, fontSize: 12, fontWeight: FontWeight.w700)),
            ]),
        ],
      );
}

/// Hitung mundur yang berdetak tiap detik.
class TimerSampai extends StatefulWidget {
  const TimerSampai(this.sampai, {super.key, this.prefix = '', this.gaya});
  final DateTime sampai;
  final String prefix;
  final TextStyle? gaya;
  @override
  State<TimerSampai> createState() => _TimerSampaiState();
}

class _TimerSampaiState extends State<TimerSampai> {
  late final Timer _t;
  @override
  void initState() {
    super.initState();
    _t = Timer.periodic(const Duration(seconds: 1), (_) => setState(() {}));
  }

  @override
  void dispose() {
    _t.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) =>
      Text('${widget.prefix}${hitungMundur(widget.sampai.difference(DateTime.now()))}', style: widget.gaya ?? const TextStyle(fontWeight: FontWeight.w700));
}

/// − jumlah +.
class PengaturJumlah extends StatelessWidget {
  const PengaturJumlah({super.key, required this.jumlah, this.min = 0, required this.max, required this.onChanged, this.kunci = ''});
  final int jumlah, min, max;
  final ValueChanged<int>? onChanged;
  final String kunci;
  @override
  Widget build(BuildContext context) {
    Widget tombol(IconData i, int ke, String k) => InkWell(
          key: Key('$k$kunci'),
          onTap: onChanged == null || ke < min || ke > max ? null : () => onChanged!(ke),
          borderRadius: BorderRadius.circular(8),
          child: Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(border: Border.all(color: const Color(0xFFDDE1E6)), borderRadius: BorderRadius.circular(8)),
            child: Icon(i, size: 16, color: ke < min || ke > max ? abu.withValues(alpha: .4) : Colors.black87),
          ),
        );
    return Row(mainAxisSize: MainAxisSize.min, children: [
      tombol(Icons.remove, jumlah - 1, 'kurang'),
      SizedBox(width: 36, child: Text('$jumlah', textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700))),
      tombol(Icons.add, jumlah + 1, 'tambahi'),
    ]);
  }
}

/// Tambah ke keranjang di mode aktif; SnackBar memakai mode hasil API (BR-12).
Future<void> tambahKeKeranjang(BuildContext c, int produkId, {int jumlah = 1}) async {
  final d = Deps.of(c);
  try {
    final m = await d.keranjang.tambah(produkId, d.modeAktif.value, jumlah: jumlah);
    if (c.mounted) pesan(c, 'Masuk keranjang ${labelMode(m)}');
  } catch (e) {
    if (c.mounted) pesan(c, e);
  }
}

class KartuProduk extends StatelessWidget {
  const KartuProduk(this.k, {super.key, this.lebar});
  final Kartu k;
  final double? lebar;
  @override
  Widget build(BuildContext context) => SizedBox(
        width: lebar,
        child: Card(
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: () => context.push('/produk/${k.id}'),
            child: Padding(
              padding: const EdgeInsets.all(10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  AspectRatio(
                    aspectRatio: 1,
                    child: Stack(fit: StackFit.expand, children: [
                      FotoProduk(k.foto),
                      if (k.flashSale)
                        const Positioned(
                          left: 4,
                          top: 4,
                          child: DecoratedBox(
                            decoration: BoxDecoration(color: merah, borderRadius: BorderRadius.all(Radius.circular(6))),
                            child: Padding(padding: EdgeInsets.symmetric(horizontal: 6, vertical: 2), child: Text('Flash', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700))),
                          ),
                        ),
                      if (k.habis)
                        Container(
                          color: Colors.white70,
                          alignment: Alignment.center,
                          child: const Text('Habis', style: TextStyle(fontWeight: FontWeight.w800)),
                        ),
                    ]),
                  ),
                  const SizedBox(height: 8),
                  Text(k.nama, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600, height: 1.2)),
                  Text(k.berat, style: const TextStyle(color: abu, fontSize: 12)),
                  const SizedBox(height: 6),
                  const Spacer(),
                  if (k.barTerjual != null) ...[
                    ClipRRect(
                      borderRadius: BorderRadius.circular(4),
                      child: LinearProgressIndicator(value: k.barTerjual, minHeight: 5, color: merah, backgroundColor: const Color(0xFFFDE2E2)),
                    ),
                    const SizedBox(height: 4),
                  ],
                  Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                    Expanded(child: HargaProduk(k)),
                    IconButton.filled(
                      key: Key('tambah-${k.id}'),
                      onPressed: k.habis ? null : () => tambahKeKeranjang(context, k.id),
                      style: IconButton.styleFrom(backgroundColor: hijau, minimumSize: const Size(32, 32), fixedSize: const Size(32, 32), padding: EdgeInsets.zero),
                      icon: const Icon(Icons.add, size: 18, color: Colors.white),
                    ),
                  ]),
                ],
              ),
            ),
          ),
        ),
      );
}

/// Kartu sebaris setinggi kartu paling tinggi (harga sejajar), tanpa tinggi tetap:
/// tinggi tetap menyisakan ruang kosong atau overflow saat ukuran font HP diperbesar.
Widget _barisKartu(List<Widget> kartu) => IntrinsicHeight(
      child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final (i, k) in kartu.indexed) ...[if (i > 0) const SizedBox(width: 10), k],
      ]),
    );

/// Baris kartu horizontal.
class RailProduk extends StatelessWidget {
  const RailProduk(this.produk, {super.key});
  final List<Kartu> produk;
  @override
  Widget build(BuildContext context) => SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: _barisKartu([for (final k in produk) KartuProduk(k, lebar: 150)]),
      );
}

/// Grid kartu (2 kolom di HP) di dalam ListView.
class GridProduk extends StatelessWidget {
  const GridProduk(this.produk, {super.key, this.padding = const EdgeInsets.symmetric(horizontal: 16)});
  final List<Kartu> produk;
  final EdgeInsets padding;
  @override
  Widget build(BuildContext context) => Padding(
        padding: padding,
        child: LayoutBuilder(builder: (c, box) {
          final kolom = (box.maxWidth / 230).ceil().clamp(2, 6); // lebar kartu maks ±220
          return Column(children: [
            for (var i = 0; i < produk.length; i += kolom)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _barisKartu([
                  for (var j = i; j < i + kolom; j++) Expanded(child: j < produk.length ? KartuProduk(produk[j]) : const SizedBox()),
                ]),
              ),
          ]);
        }),
      );
}

class JudulBagian extends StatelessWidget {
  const JudulBagian(this.teks, {super.key, this.kanan});
  final String teks;
  final Widget? kanan;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 20, 16, 10),
        child: Row(children: [
          Expanded(child: Text(teks, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800))),
          ?kanan,
        ]),
      );
}
