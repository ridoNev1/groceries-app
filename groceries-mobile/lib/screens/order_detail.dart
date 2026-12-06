import 'dart:async';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../deps.dart';
import '../format.dart';
import '../models.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';
import 'bayar.dart' show labelMetode;
import 'order_list.dart' show beliLagi;

const _langkahCepat = ['DITERIMA', 'DIKEMAS', 'DIANTAR', 'TIBA'];
const _langkahJadwal = ['DIJADWALKAN', 'DIKEMAS', 'DIANTAR', 'TIBA'];

/// Status pesanan (mockup 05): progres per pengiriman, ter-update lewat WebSocket.
class OrderDetailScreen extends StatefulWidget {
  const OrderDetailScreen({super.key, required this.id});
  final String id;
  @override
  State<OrderDetailScreen> createState() => _OrderDetailScreenState();
}

class _OrderDetailScreenState extends State<OrderDetailScreen> {
  OrderDetail? _o;
  Object? _galat;
  bool _sibuk = false;
  StreamSubscription<Map<String, dynamic>>? _rt;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _rt = Deps.of(context)
          .realtime
          .event
          .where((e) => e['type'] == 'tersambung' || (e['type'] == 'order' && e['orderId'] == widget.id))
          .listen((_) => _muat());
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
      _o = OrderDetail.fromJson(await Deps.of(context).api.get('/order/${widget.id}'));
      _galat = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  Future<void> _batal() async {
    final alasan = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Batalkan pesanan?'),
        content: TextField(controller: alasan, maxLength: 255, decoration: const InputDecoration(labelText: 'Alasan (opsional)')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Tidak')),
          FilledButton(onPressed: () => Navigator.pop(c, true), style: FilledButton.styleFrom(backgroundColor: merah), child: const Text('Batalkan')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() => _sibuk = true);
    try {
      final r = await Deps.of(context).api.post('/order/${widget.id}/batal', {if (alasan.text.trim().isNotEmpty) 'alasan': alasan.text.trim()});
      _o = OrderDetail.fromJson(r);
      if (mounted) pesan(context, 'Pesanan dibatalkan');
    } catch (e) {
      if (mounted) pesan(context, e);
    }
    if (mounted) setState(() => _sibuk = false);
  }

  Widget _progres(Pengiriman p) {
    if (p.status == 'MENUNGGU_PEMBAYARAN' || p.status == 'DIBATALKAN') {
      return Text(labelStatus(p.status), style: TextStyle(color: p.status == 'DIBATALKAN' ? merah : const Color(0xFFB45309), fontWeight: FontWeight.w700));
    }
    final langkah = p.mode == Mode.jadwal ? _langkahJadwal : _langkahCepat;
    final ke = langkah.indexOf(p.status);
    final waktu = {for (final r in p.riwayat) r.status: r.waktu};
    return Column(children: [
      for (var i = 0; i < langkah.length; i++)
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Column(children: [
            Icon(i <= ke ? Icons.check_circle : Icons.radio_button_unchecked, size: 20, color: i <= ke ? hijau : const Color(0xFFD1D5DB)),
            if (i < langkah.length - 1) Container(width: 2, height: 18, color: i < ke ? hijau : const Color(0xFFE5E7EB)),
          ]),
          const SizedBox(width: 10),
          Expanded(
            child: Text(labelStatus(langkah[i]), style: TextStyle(fontWeight: i == ke ? FontWeight.w800 : FontWeight.w500, color: i <= ke ? null : abu)),
          ),
          if (waktu[langkah[i]] != null) Text(jam(waktu[langkah[i]]!), style: const TextStyle(color: abu, fontSize: 12)),
        ]),
    ]);
  }

  String? _perkiraan(Pengiriman p) {
    if (p.slot != null) {
      final s = p.slot!;
      return 'Slot ${DateFormat('EEE d MMM', 'id_ID').format(s.tanggal)} · ${s.jamMulai.replaceAll(':', '.')}–${s.jamSelesai.replaceAll(':', '.')}';
    }
    if (p.eta != null && p.status != 'TIBA') return 'Perkiraan tiba ${jam(p.eta!)}${p.batch == null ? '' : ' · batch ${p.batch}'}';
    return null;
  }

  Widget _pengiriman(Pengiriman p) => Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              BadgeMode(p.mode),
              const SizedBox(width: 8),
              Text('Pengiriman ${p.noUrut}', style: const TextStyle(fontWeight: FontWeight.w700)),
            ]),
            if (_perkiraan(p) != null) Padding(padding: const EdgeInsets.only(top: 6), child: Text(_perkiraan(p)!, style: const TextStyle(color: abu, fontSize: 12))),
            const SizedBox(height: 12),
            _progres(p),
            if (p.kurir != null) ...[
              const Divider(height: 24),
              Row(children: [
                const CircleAvatar(backgroundColor: hijauMuda, child: Icon(Icons.delivery_dining, color: hijau)),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(p.kurir!.nama, style: const TextStyle(fontWeight: FontWeight.w700)),
                    Text('${p.kurir!.kendaraan} · ${p.kurir!.plat}', style: const TextStyle(color: abu, fontSize: 12)),
                  ]),
                ),
                if (p.kurir!.rating != null) Text('★ ${p.kurir!.rating!.toStringAsFixed(1)}', style: const TextStyle(fontWeight: FontWeight.w700)),
              ]),
            ],
            const Divider(height: 24),
            for (final i in p.item)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(children: [
                  FotoProduk(i.foto, size: 40, radius: 8),
                  const SizedBox(width: 10),
                  Expanded(child: Text('${i.jumlah}× ${i.nama}', style: const TextStyle(fontSize: 13))),
                  Text(rupiah(i.hargaJual * i.jumlah), style: const TextStyle(fontSize: 13)),
                ]),
              ),
          ]),
        ),
      );

  Widget _baris(String l, String v, {bool tebal = false, Color? warna}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(children: [
          Expanded(child: Text(l, style: TextStyle(color: tebal ? null : abu, fontWeight: tebal ? FontWeight.w800 : null))),
          Text(v, style: TextStyle(fontWeight: tebal ? FontWeight.w800 : FontWeight.w600, color: warna)),
        ]),
      );

  @override
  Widget build(BuildContext context) {
    if (_galat != null) return Scaffold(appBar: AppBar(), body: PesanGalat(_galat!, _muat));
    final o = _o;
    if (o == null) return Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator()));
    final r = o.rincian;
    const hijauTeks = Color(0xFF00A844);
    return Scaffold(
      appBar: AppBar(title: Text(o.id)),
      body: RefreshIndicator(
        onRefresh: _muat,
        child: ListView(padding: const EdgeInsets.all(16), children: [
          Card(
            child: ListTile(
              title: Text(labelStatus(o.status), style: const TextStyle(fontWeight: FontWeight.w800)),
              subtitle: Text(o.alasanBatal != null ? 'Alasan: ${o.alasanBatal}' : 'Dipesan ${tanggalJam(o.createdAt)}'),
              trailing: o.status == 'MENUNGGU_PEMBAYARAN'
                  ? FilledButton(onPressed: () => context.push('/bayar/${o.id}'), style: FilledButton.styleFrom(minimumSize: const Size(80, 38)), child: const Text('Bayar'))
                  : null,
            ),
          ),
          const SizedBox(height: 12),
          for (final p in o.pengiriman) Padding(padding: const EdgeInsets.only(bottom: 12), child: _pengiriman(p)),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text('Dikirim ke', style: TextStyle(fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                Text('${o.alamat.label} · ${o.alamat.namaPenerima} (${o.alamat.noHp})'),
                Text('${o.alamat.alamatLengkap}, ${o.alamat.kecamatan}', style: const TextStyle(color: abu)),
                if ((o.catatanKurir ?? '').isNotEmpty) Text('Catatan: ${o.catatanKurir}', style: const TextStyle(color: abu)),
              ]),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(children: [
                _baris('Subtotal', rupiah(r.subtotal + r.diskonProduk)),
                if (r.diskonProduk > 0) _baris('Diskon produk', '-${rupiah(r.diskonProduk)}', warna: hijauTeks),
                _baris('Ongkir', rupiah(r.ongkir)),
                if (r.potonganVoucher > 0) _baris('Voucher ${o.voucherKode ?? ''}', '-${rupiah(r.potonganVoucher)}', warna: hijauTeks),
                const Divider(height: 16),
                _baris('Total bayar', rupiah(r.totalBayar), tebal: true),
                if (r.hemat > 0) Align(alignment: Alignment.centerRight, child: Text('Kamu hemat ${rupiah(r.hemat)}', style: const TextStyle(color: hijauTeks, fontSize: 12))),
                if (o.pembayaran != null) ...[
                  const Divider(height: 16),
                  _baris('Metode', labelMetode[o.pembayaran!.metode] ?? o.pembayaran!.metode),
                  _baris('Status bayar', labelStatus(o.pembayaran!.status)),
                ],
              ]),
            ),
          ),
          const SizedBox(height: 16),
          if (o.bisaUlas)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: FilledButton(
                onPressed: () async {
                  await context.push('/ulasan/${o.id}');
                  _muat();
                },
                child: const Text('Beri ulasan'),
              ),
            ),
          if (o.status != 'MENUNGGU_PEMBAYARAN')
            OutlinedButton(onPressed: () => beliLagi(context, o.id), style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(46)), child: const Text('Beli lagi')),
          if (o.bisaBatal)
            TextButton(onPressed: _sibuk ? null : _batal, style: TextButton.styleFrom(foregroundColor: merah), child: const Text('Batalkan pesanan')),
          const SizedBox(height: 24),
        ]),
      ),
    );
  }
}
