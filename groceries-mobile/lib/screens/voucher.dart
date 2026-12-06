import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../deps.dart';
import '../format.dart';
import '../ui/daftar_voucher.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

/// Pilih voucher untuk keranjang (mockup 06).
class VoucherScreen extends StatefulWidget {
  const VoucherScreen({super.key});
  @override
  State<VoucherScreen> createState() => _VoucherScreenState();
}

class _VoucherScreenState extends State<VoucherScreen> {
  final _kode = TextEditingController();
  DataVoucher? _data;
  Object? _galat;
  Map<String, dynamic>? _cek;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  Future<void> _muat() async {
    try {
      _data = DataVoucher.fromJson(await Deps.of(context).api.get('/voucher'));
      _galat = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  Future<void> _cekKode() async {
    if (_kode.text.trim().isEmpty) return;
    try {
      final r = await Deps.of(context).api.post('/voucher/validasi', {'kode': _kode.text.trim()});
      setState(() => _cek = Map<String, dynamic>.from(r));
    } catch (e) {
      setState(() => _cek = null);
      if (mounted) pesan(context, e);
    }
  }

  Future<void> _pasang(String? kode) async {
    try {
      await Deps.of(context).keranjang.pasangVoucher(kode);
      if (mounted) {
        pesan(context, kode == null ? 'Voucher dilepas' : 'Voucher $kode dipakai');
        context.pop();
      }
    } catch (e) {
      if (mounted) pesan(context, e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _cek;
    return Scaffold(
      appBar: AppBar(title: const Text('Voucher')),
      body: _galat != null
          ? PesanGalat(_galat!, _muat)
          : _data == null
              ? const Center(child: CircularProgressIndicator())
              : ListView(padding: const EdgeInsets.all(16), children: [
                  Row(children: [
                    Expanded(
                      child: TextField(
                        controller: _kode,
                        textCapitalization: TextCapitalization.characters,
                        decoration: const InputDecoration(hintText: 'Masukkan kode voucher', isDense: true),
                        onSubmitted: (_) => _cekKode(),
                      ),
                    ),
                    const SizedBox(width: 8),
                    FilledButton(onPressed: _cekKode, style: FilledButton.styleFrom(minimumSize: const Size(72, 44)), child: const Text('Cek')),
                  ]),
                  if (c != null)
                    Card(
                      margin: const EdgeInsets.only(top: 12),
                      child: ListTile(
                        title: Text('${c['kode']} · ${c['nama']}'),
                        subtitle: Text(c['bisa'] == true ? 'Bisa dipakai · hemat ${rupiah(c['potongan'] ?? 0)}' : '${c['alasan']}',
                            style: TextStyle(color: c['bisa'] == true ? const Color(0xFF00A844) : merah)),
                        trailing: c['bisa'] == true ? FilledButton(onPressed: () => _pasang(c['kode']), style: FilledButton.styleFrom(minimumSize: const Size(64, 36)), child: const Text('Pakai')) : null,
                      ),
                    ),
                  if (_data!.dipakai != null) ...[
                    const SizedBox(height: 16),
                    Card(
                      color: hijauMuda,
                      child: ListTile(
                        leading: const Icon(Icons.check_circle, color: hijau),
                        title: Text('Dipakai: ${_data!.dipakai!.kode}'),
                        subtitle: Text(_data!.dipakai!.bisa ? 'Potongan ${rupiah(_data!.dipakai!.potongan)}' : (_data!.dipakai!.alasan ?? '')),
                        trailing: TextButton(onPressed: () => _pasang(null), child: const Text('Lepas voucher')),
                      ),
                    ),
                  ],
                  const SizedBox(height: 16),
                  DaftarVoucher(
                    bisa: _data!.bisa,
                    belum: _data!.belum,
                    dipakai: _data!.dipakai?.kode,
                    setelahPakai: () {
                      if (mounted) context.pop();
                    },
                  ),
                ]),
    );
  }
}
