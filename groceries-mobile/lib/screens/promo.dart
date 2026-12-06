import 'package:flutter/material.dart';

import '../deps.dart';
import '../format.dart';
import '../models.dart';
import '../ui/daftar_voucher.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

/// Tab Promo (mockup 02): produk diskon/flash di mode aktif + voucher.
class PromoScreen extends StatefulWidget {
  const PromoScreen({super.key});
  @override
  State<PromoScreen> createState() => _PromoScreenState();
}

class _PromoScreenState extends State<PromoScreen> {
  DateTime? _flash;
  List<Kartu>? _produk;
  DataVoucher? _voucher;
  Object? _galat;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  Future<void> _muat() async {
    final d = Deps.of(context);
    try {
      final [p, v] = await Future.wait([d.api.get('/promo', {'mode': d.modeAktif.value.api}), d.api.get('/voucher')]);
      _flash = p['flashBerakhir'] == null ? null : DateTime.parse(p['flashBerakhir']);
      _produk = [for (final x in p['produk'] as List) Kartu.fromJson(x)];
      _voucher = DataVoucher.fromJson(v);
      _galat = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final mode = Deps.of(context).modeAktif.value;
    return Scaffold(
      appBar: AppBar(title: Text('Promo · ${labelMode(mode)}')),
      body: _galat != null
          ? PesanGalat(_galat!, _muat)
          : _produk == null
              ? const Center(child: CircularProgressIndicator())
              : RefreshIndicator(
                  onRefresh: _muat,
                  child: ListView(padding: const EdgeInsets.only(bottom: 24), children: [
                    if (_flash != null && _flash!.isAfter(DateTime.now()))
                      Container(
                        margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(color: merah, borderRadius: BorderRadius.circular(16)),
                        child: Row(children: [
                          const Icon(Icons.bolt, color: Colors.white),
                          const SizedBox(width: 6),
                          const Expanded(child: Text('Flash Sale sedang berlangsung', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800))),
                          TimerSampai(_flash!, gaya: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 16)),
                        ]),
                      ),
                    const JudulBagian('Voucher untukmu'),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: DaftarVoucher(bisa: _voucher!.bisa, belum: _voucher!.belum, dipakai: _voucher!.dipakai?.kode, setelahPakai: _muat),
                    ),
                    const JudulBagian('Produk diskon'),
                    if (_produk!.isEmpty)
                      const Padding(padding: EdgeInsets.all(16), child: Text('Belum ada produk diskon di mode ini.', style: TextStyle(color: abu)))
                    else
                      GridProduk(_produk!),
                  ]),
                ),
    );
  }
}
