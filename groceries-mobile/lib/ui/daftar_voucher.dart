import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../deps.dart';
import '../format.dart';
import '../models.dart';
import 'theme.dart';
import 'widgets.dart';

/// Hasil GET /voucher.
class DataVoucher {
  final VoucherDipakai? dipakai;
  final List<Voucher> bisa, belum;
  const DataVoucher(this.dipakai, this.bisa, this.belum);
  factory DataVoucher.fromJson(Map<String, dynamic> j) => DataVoucher(
        j['dipakai'] == null ? null : VoucherDipakai.fromJson(j['dipakai']),
        [for (final v in j['bisaDipakai'] as List) Voucher.fromJson(v)],
        [for (final v in j['belumMemenuhi'] as List) Voucher.fromJson(v)],
      );
}

/// Kartu voucher "bisa dipakai" (tombol Pakai) dan "belum memenuhi syarat" (abu + alasan).
class DaftarVoucher extends StatelessWidget {
  const DaftarVoucher({super.key, required this.bisa, required this.belum, this.dipakai, this.setelahPakai});
  final List<Voucher> bisa, belum;
  final String? dipakai;
  final VoidCallback? setelahPakai;

  Future<void> _pakai(BuildContext c, String kode) async {
    try {
      await Deps.of(c).keranjang.pasangVoucher(kode);
      if (c.mounted) pesan(c, 'Voucher $kode dipakai');
      setelahPakai?.call();
    } catch (e) {
      if (c.mounted) pesan(c, e);
    }
  }

  Widget _kartu(BuildContext c, Voucher v, bool aktif) => Card(
        color: aktif ? Colors.white : const Color(0xFFF3F4F6),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(color: aktif ? hijauMuda : Colors.white, borderRadius: BorderRadius.circular(12)),
              child: Icon(Icons.confirmation_number_outlined, color: aktif ? hijau : abu),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(v.nama, style: TextStyle(fontWeight: FontWeight.w700, color: aktif ? null : abu)),
                Text('${v.kode} · min. ${rupiah(v.minBelanja)} · s.d. ${DateFormat('d MMM', 'id_ID').format(v.berakhir.toLocal())}',
                    style: const TextStyle(color: abu, fontSize: 12)),
                if (aktif && (v.potongan ?? 0) > 0) Text('Hemat ${rupiah(v.potongan!)}', style: const TextStyle(color: Color(0xFF00A844), fontSize: 12, fontWeight: FontWeight.w700)),
                if (!aktif && v.alasan != null) Text(v.alasan!, style: const TextStyle(color: merah, fontSize: 12)),
              ]),
            ),
            if (aktif)
              dipakai == v.kode
                  ? const Text('Dipakai', style: TextStyle(color: Color(0xFF00A844), fontWeight: FontWeight.w700))
                  : FilledButton(
                      onPressed: () => _pakai(c, v.kode),
                      style: FilledButton.styleFrom(minimumSize: const Size(64, 36)),
                      child: const Text('Pakai'),
                    ),
          ]),
        ),
      );

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (bisa.isEmpty && belum.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('Belum ada voucher aktif.', style: TextStyle(color: abu))),
        for (final v in bisa) Padding(padding: const EdgeInsets.only(bottom: 10), child: _kartu(context, v, true)),
        if (belum.isNotEmpty) const Padding(padding: EdgeInsets.fromLTRB(2, 8, 0, 8), child: Text('Belum memenuhi syarat', style: TextStyle(fontWeight: FontWeight.w700, color: abu))),
        for (final v in belum) Padding(padding: const EdgeInsets.only(bottom: 10), child: _kartu(context, v, false)),
      ]);
}
