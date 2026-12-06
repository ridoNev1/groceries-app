import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../deps.dart';
import '../format.dart';
import '../models.dart';
import '../ui/pemilih_slot.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';
import 'bayar.dart' show labelMetode;

/// Checkout (mockup 04): satu order untuk seluruh keranjang; satu slot untuk grup Jadwal.
class CheckoutScreen extends StatefulWidget {
  const CheckoutScreen({super.key});
  @override
  State<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends State<CheckoutScreen> {
  final _catatan = TextEditingController();
  String _metode = 'QRIS';
  bool _sibuk = false;
  Object? _galat;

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
    if (mounted) setState(() {});
  }

  Future<void> _gantiAlamat(int? sekarang) async {
    final d = Deps.of(context);
    try {
      final daftar = [for (final x in await d.api.get('/alamat') as List) Alamat.fromJson(x)];
      if (!mounted) return;
      final a = await showModalBottomSheet<Alamat>(
        context: context,
        showDragHandle: true,
        builder: (c) => SafeArea(
          child: ListView(shrinkWrap: true, children: [
            for (final a in daftar)
              ListTile(
                leading: Icon(a.id == sekarang ? Icons.radio_button_checked : Icons.radio_button_off, color: hijau),
                title: Text(a.label),
                subtitle: Text('${a.namaPenerima} · ${a.alamatLengkap}, ${a.kecamatanNama}'),
                onTap: () => Navigator.pop(c, a),
              ),
          ]),
        ),
      );
      if (a == null || a.id == sekarang) return;
      await d.api.put('/keranjang/alamat', {'alamatId': a.id});
      d.slotDipilih.value = null; // slot milik hub lama
      await _muat();
    } catch (e) {
      if (mounted) pesan(context, e);
    }
  }

  Future<void> _bayar() async {
    final d = Deps.of(context);
    setState(() => _sibuk = true);
    try {
      final r = await d.api.post('/order', {
        'metode': _metode,
        'slotId': d.slotDipilih.value?.id,
        if (_catatan.text.trim().isNotEmpty) 'catatanKurir': _catatan.text.trim(),
      });
      d.slotDipilih.value = null;
      d.keranjang.muat().catchError((_) {});
      if (mounted) context.pushReplacement('/bayar/${r['id']}');
    } catch (e) {
      if (mounted) {
        pesan(context, e);
        setState(() => _sibuk = false);
      }
    }
  }

  Widget _baris(String l, String v, {bool tebal = false, Color? warna}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(children: [
          Expanded(child: Text(l, style: TextStyle(color: tebal ? null : abu, fontWeight: tebal ? FontWeight.w800 : null))),
          Text(v, style: TextStyle(fontWeight: tebal ? FontWeight.w800 : FontWeight.w600, color: warna, fontSize: tebal ? 16 : null)),
        ]),
      );

  String _waktu(GrupKeranjang g) => switch (g.mode) {
        Mode.instan => g.eta == null ? 'Tiba ±30 menit' : 'Tiba sekitar ${jam(g.eta!)}',
        Mode.sameday => 'Batch ${g.batch ?? '-'}${g.eta == null ? '' : ' · tiba ${jam(g.eta!)}'}',
        Mode.jadwal => 'Sesuai slot yang dipilih',
      };

  @override
  Widget build(BuildContext context) {
    final d = Deps.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Checkout')),
      body: ListenableBuilder(
        listenable: Listenable.merge([d.keranjang, d.slotDipilih]),
        builder: (c, _) {
          final k = d.keranjang.data;
          if (_galat != null && k == null) return PesanGalat(_galat!, _muat);
          if (k == null) return const Center(child: CircularProgressIndicator());
          if (k.grup.isEmpty) return const Center(child: Text('Keranjang masih kosong'));
          final r = k.ringkasan!;
          final adaJadwal = k.grup.any((g) => g.mode == Mode.jadwal);
          return ListView(padding: const EdgeInsets.all(16), children: [
            Card(
              child: ListTile(
                leading: const Icon(Icons.location_on, color: hijau),
                title: Text(k.alamat?.label ?? '-', style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text('${k.alamat?.alamatLengkap ?? ''}, ${k.alamat?.kecamatan ?? ''}'),
                trailing: TextButton(onPressed: () => _gantiAlamat(k.alamat?.id), child: const Text('Ubah')),
              ),
            ),
            const SizedBox(height: 12),
            for (final g in k.grup)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        child: Row(children: [
                          BadgeMode(g.mode),
                          const SizedBox(width: 8),
                          Expanded(child: Text(_waktu(g), style: const TextStyle(color: abu, fontSize: 12))),
                          Text(g.ongkir == 0 ? 'Gratis ongkir' : rupiah(g.ongkir), style: const TextStyle(fontWeight: FontWeight.w600)),
                        ]),
                      ),
                      const SizedBox(height: 8),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        child: Text(g.item.map((b) => '${b.jumlah}× ${b.produk.nama}').join(', '), style: const TextStyle(fontSize: 13)),
                      ),
                      if (g.mode == Mode.jadwal) ...[
                        const SizedBox(height: 12),
                        const Padding(padding: EdgeInsets.symmetric(horizontal: 14), child: Text('Pilih slot', style: TextStyle(fontWeight: FontWeight.w700))),
                        const SizedBox(height: 8),
                        PemilihSlot(key: ValueKey(k.alamat?.id)),
                      ],
                    ]),
                  ),
                ),
              ),
            TextField(controller: _catatan, maxLength: 255, decoration: const InputDecoration(labelText: 'Catatan untuk kurir (opsional)', hintText: 'Contoh: pagar hijau')),
            const SizedBox(height: 4),
            const Text('Metode pembayaran', style: TextStyle(fontWeight: FontWeight.w800)),
            RadioGroup<String>(
              groupValue: _metode,
              onChanged: (v) => setState(() => _metode = v!),
              child: Column(children: [
                for (final m in labelMetode.entries) RadioListTile<String>(value: m.key, title: Text(m.value), contentPadding: EdgeInsets.zero),
              ]),
            ),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(children: [
                  _baris('Subtotal', rupiah(r.subtotal + r.diskonProduk)),
                  if (r.diskonProduk > 0) _baris('Diskon produk', '-${rupiah(r.diskonProduk)}', warna: const Color(0xFF00A844)),
                  _baris('Ongkir', rupiah(r.totalOngkir)),
                  if (r.potonganVoucher > 0) _baris('Voucher ${k.voucher?.kode ?? ''}', '-${rupiah(r.potonganVoucher)}', warna: const Color(0xFF00A844)),
                  const Divider(height: 16),
                  _baris('Total bayar', rupiah(r.totalBayar), tebal: true),
                ]),
              ),
            ),
            if (k.adaMasalah)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: InkWell(
                  onTap: () => context.go('/keranjang'),
                  child: const Text('Ada item bermasalah. Periksa keranjang dulu.', style: TextStyle(color: merah)),
                ),
              ),
            if (adaJadwal && d.slotDipilih.value == null)
              const Padding(padding: EdgeInsets.only(top: 12), child: Text('Pilih slot untuk pengiriman Jadwal dulu.', style: TextStyle(color: merah))),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: _sibuk || k.adaMasalah || (adaJadwal && d.slotDipilih.value == null) ? null : _bayar,
              child: Text('Bayar sekarang · ${rupiah(r.totalBayar)}'),
            ),
            const SizedBox(height: 24),
          ]);
        },
      ),
    );
  }
}
