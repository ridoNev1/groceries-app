import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../deps.dart';
import '../models.dart';
import 'theme.dart';
import 'widgets.dart';

/// Pilih tanggal (hari ini s.d. 7 hari) dan slot Jadwal. Pilihan disimpan di Deps.slotDipilih
/// supaya pilihan di beranda terbawa ke checkout.
class PemilihSlot extends StatefulWidget {
  const PemilihSlot({super.key});
  @override
  State<PemilihSlot> createState() => _PemilihSlotState();
}

class _PemilihSlotState extends State<PemilihSlot> {
  HariSlot? _data;
  Object? _galat;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat(Deps.of(context).slotDipilih.value?.tanggal));
  }

  Future<void> _muat(String? tanggal) async {
    final d = Deps.of(context);
    try {
      final r = await d.api.get('/slot', {'tanggal': ?tanggal});
      final h = _data = HariSlot.fromJson(r);
      _galat = null;
      final pilih = d.slotDipilih;
      final p = pilih.value;
      if (p != null && p.tanggal == h.tanggal && !h.slot.any((s) => s.id == p.id && s.bisa)) pilih.value = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  String _hari(String iso) {
    final t = DateTime.parse(iso);
    return DateFormat('EEE d', 'id_ID').format(t);
  }

  String _jam(String s) => s.replaceAll(':', '.');

  @override
  Widget build(BuildContext context) {
    final pilih = Deps.of(context).slotDipilih;
    if (_galat != null) return PesanGalat(_galat!, () => _muat(null));
    if (_data == null) return const Padding(padding: EdgeInsets.all(16), child: LinearProgressIndicator());
    final d = _data!;
    return ValueListenableBuilder(
      valueListenable: pilih,
      builder: (c, terpilih, _) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            height: 40,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                for (final h in d.hari)
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(label: Text(_hari(h)), selected: h == d.tanggal, onSelected: (_) => _muat(h)),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final s in d.slot)
                  ChoiceChip(
                    key: Key('slot-${s.jamMulai}'),
                    selectedColor: hijauMuda,
                    label: Column(mainAxisSize: MainAxisSize.min, children: [
                      Text('${_jam(s.jamMulai)}–${_jam(s.jamSelesai)}', style: const TextStyle(fontWeight: FontWeight.w700)),
                      Text(s.bisa ? 'Sisa ${s.sisa ?? 0}' : (s.alasan ?? 'Tidak tersedia'), style: TextStyle(fontSize: 11, color: s.bisa ? abu : merah)),
                    ]),
                    selected: terpilih?.id != null && terpilih!.id == s.id,
                    onSelected: s.bisa && s.id != null ? (_) => pilih.value = s : null,
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
