import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../deps.dart';
import '../format.dart';
import '../models.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

/// Keranjang terpisah per mode. Semua angka dari API (ringkasan), app tidak menghitung.
class KeranjangScreen extends StatefulWidget {
  const KeranjangScreen({super.key});
  @override
  State<KeranjangScreen> createState() => _KeranjangScreenState();
}

class _KeranjangScreenState extends State<KeranjangScreen> {
  Object? _galat;
  bool _dimuat = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  Future<void> _muat() async {
    try {
      await Deps.of(context).keranjang.muat();
      _galat = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() => _dimuat = true);
  }

  Future<void> _ubah(BarisKeranjang b, int jumlah) async {
    try {
      await Deps.of(context).keranjang.ubah(b.produk.id, b.mode, jumlah);
    } catch (e) {
      if (mounted) pesan(context, e);
    }
  }

  String _infoWaktu(GrupKeranjang g) => switch (g.mode) {
        Mode.instan => g.eta == null ? 'Instan 30 menit' : 'Tiba sekitar ${jam(g.eta!)}',
        Mode.sameday => 'Batch ${g.batch ?? '-'}${g.eta == null ? '' : ' · tiba ${jam(g.eta!)}'}',
        Mode.jadwal => 'Pilih slot saat checkout',
      };

  Widget _baris(String label, String nilai, {bool tebal = false, Color? warna, String? coret}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(children: [
          Expanded(child: Text(label, style: TextStyle(fontWeight: tebal ? FontWeight.w800 : null, color: tebal ? null : abu))),
          if (coret != null) Text(coret, style: const TextStyle(color: abu, decoration: TextDecoration.lineThrough, fontSize: 12)),
          if (coret != null) const SizedBox(width: 6),
          Text(nilai, style: TextStyle(fontWeight: tebal ? FontWeight.w800 : FontWeight.w600, color: warna, fontSize: tebal ? 16 : null)),
        ]),
      );

  Widget _grup(GrupKeranjang g) => Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              BadgeMode(g.mode),
              const SizedBox(width: 8),
              Expanded(child: Text(_infoWaktu(g), style: const TextStyle(color: abu, fontSize: 12))),
            ]),
            const Divider(height: 20),
            for (final b in g.item)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Opacity(opacity: b.masalah == null ? 1 : .5, child: FotoProduk(b.produk.foto, size: 56)),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(b.produk.nama, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600)),
                      Text(b.produk.berat, style: const TextStyle(color: abu, fontSize: 12)),
                      HargaProduk(b.produk),
                      if (b.masalah != null)
                        Padding(
                          padding: const EdgeInsets.only(top: 2),
                          child: Text(b.masalah!, style: const TextStyle(color: merah, fontSize: 12, fontWeight: FontWeight.w600)),
                        ),
                    ]),
                  ),
                  PengaturJumlah(
                    jumlah: b.jumlah,
                    max: b.produk.stok < b.jumlah ? b.jumlah : b.produk.stok,
                    onChanged: (v) => _ubah(b, v),
                    kunci: '-${b.mode.api}-${b.produk.id}',
                  ),
                ]),
              ),
            const Divider(height: 8),
            _baris('Subtotal', rupiah(g.subtotal)),
            g.ongkir == 0 && g.ongkirAsli > 0
                ? _baris('Ongkir', 'Gratis', warna: const Color(0xFF00A844), coret: rupiah(g.ongkirAsli))
                : _baris('Ongkir', rupiah(g.ongkir)),
          ]),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final keranjang = Deps.of(context).keranjang;
    return Scaffold(
      appBar: AppBar(title: const Text('Keranjang')),
      body: ListenableBuilder(
        listenable: keranjang,
        builder: (c, _) {
          final k = keranjang.data;
          if (_galat != null && k == null) return PesanGalat(_galat!, _muat);
          if (k == null || !_dimuat) return const Center(child: CircularProgressIndicator());
          if (k.grup.isEmpty) {
            return Center(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                const Icon(Icons.shopping_cart_outlined, size: 56, color: abu),
                const SizedBox(height: 12),
                const Text('Keranjang masih kosong', style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 12),
                OutlinedButton(onPressed: () => context.go('/home'), child: const Text('Mulai belanja')),
              ]),
            );
          }
          final r = k.ringkasan!;
          final v = k.voucher;
          return RefreshIndicator(
            onRefresh: _muat,
            child: ListView(padding: const EdgeInsets.all(16), children: [
              if (k.alamat != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Row(children: [
                    const Icon(Icons.location_on_outlined, size: 18, color: hijau),
                    const SizedBox(width: 6),
                    Expanded(child: Text('Kirim ke ${k.alamat!.label} · ${k.alamat!.kecamatan}', style: const TextStyle(fontWeight: FontWeight.w600))),
                  ]),
                ),
              if (k.adaMasalah)
                Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: const Color(0xFFFDECEC), borderRadius: BorderRadius.circular(12)),
                  child: const Text('Ada item yang tidak tersedia. Ubah jumlah atau hapus item bertanda merah.', style: TextStyle(color: merah)),
                ),
              for (final g in k.grup) Padding(padding: const EdgeInsets.only(bottom: 12), child: _grup(g)),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: hijauMuda, borderRadius: BorderRadius.circular(12)),
                child: Text(
                  r.gratisOngkir ? 'Kamu dapat gratis ongkir' : 'Belanja ${rupiah(r.sisaGratisOngkir)} lagi untuk gratis ongkir',
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
              ),
              const SizedBox(height: 12),
              Card(
                child: ListTile(
                  leading: const Icon(Icons.confirmation_number_outlined, color: hijau),
                  title: Text(v == null ? 'Pakai voucher' : v.kode),
                  subtitle: v == null
                      ? null
                      : Text(v.bisa ? 'Hemat ${rupiah(v.potongan)}' : (v.alasan ?? ''), style: TextStyle(color: v.bisa ? const Color(0xFF00A844) : merah)),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push('/voucher'),
                ),
              ),
              const SizedBox(height: 12),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(children: [
                    _baris('Subtotal', rupiah(r.subtotal + r.diskonProduk)),
                    if (r.diskonProduk > 0) _baris('Diskon produk', '-${rupiah(r.diskonProduk)}', warna: const Color(0xFF00A844)),
                    _baris('Ongkir', rupiah(r.totalOngkir)),
                    if (r.potonganVoucher > 0) _baris('Voucher', '-${rupiah(r.potonganVoucher)}', warna: const Color(0xFF00A844)),
                    const Divider(height: 16),
                    _baris('Total', rupiah(r.totalBayar), tebal: true),
                    if (r.hemat > 0)
                      Align(alignment: Alignment.centerRight, child: Text('Kamu hemat ${rupiah(r.hemat)}', style: const TextStyle(color: Color(0xFF00A844), fontSize: 12))),
                  ]),
                ),
              ),
              const SizedBox(height: 80),
            ]),
          );
        },
      ),
      bottomNavigationBar: ListenableBuilder(
        listenable: keranjang,
        builder: (c, _) {
          final k = keranjang.data;
          if (k == null || k.grup.isEmpty || !_dimuat) return const SizedBox.shrink();
          return SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
              child: FilledButton(
                onPressed: k.adaMasalah ? null : () => context.push('/checkout'),
                child: Text(k.adaMasalah ? 'Periksa item bermasalah' : 'Checkout · ${rupiah(k.ringkasan!.totalBayar)}'),
              ),
            ),
          );
        },
      ),
    );
  }
}
