import 'package:flutter/material.dart';

import '../deps.dart';
import '../format.dart';
import '../models.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

/// Grid katalog / hasil cari / kategori, terfilter mode.
class KatalogScreen extends StatefulWidget {
  const KatalogScreen({super.key, this.mode, this.kategoriId, this.q});
  final Mode? mode;
  final int? kategoriId;
  final String? q;
  @override
  State<KatalogScreen> createState() => _KatalogScreenState();
}

class _KatalogScreenState extends State<KatalogScreen> {
  late final _cari = TextEditingController(text: widget.q);
  late Mode? _mode = widget.mode;
  List<Kartu>? _produk;
  Object? _galat;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  Future<void> _muat() async {
    setState(() {
      _produk = null;
      _galat = null;
    });
    try {
      final r = await Deps.of(context).api.get('/katalog', {
        'mode': ?_mode?.api,
        'kategoriId': ?widget.kategoriId?.toString(),
        if (_cari.text.trim().isNotEmpty) 'q': _cari.text.trim(),
      });
      _produk = [for (final x in r['produk'] as List) Kartu.fromJson(x)];
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: TextField(
          controller: _cari,
          textInputAction: TextInputAction.search,
          decoration: InputDecoration(
            hintText: 'Cari produk',
            prefixIcon: const Icon(Icons.search),
            isDense: true,
            fillColor: latar,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
          ),
          onSubmitted: (_) => _muat(),
        ),
        actions: const [SizedBox(width: 12)],
      ),
      body: Column(children: [
        SizedBox(
          height: 52,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
            children: [
              for (final m in [null, ...Mode.values])
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(m == null ? 'Semua' : labelMode(m)),
                    selected: _mode == m,
                    onSelected: (_) {
                      _mode = m;
                      if (m != null) Deps.of(context).modeAktif.value = m; // tombol + memakai mode ini
                      _muat();
                    },
                  ),
                ),
            ],
          ),
        ),
        Expanded(
          child: _galat != null
              ? PesanGalat(_galat!, _muat)
              : _produk == null
                  ? const Center(child: CircularProgressIndicator())
                  : _produk!.isEmpty
                      ? const Center(child: Text('Produk tidak ditemukan', style: TextStyle(color: abu)))
                      : RefreshIndicator(
                          onRefresh: _muat,
                          child: ListView(padding: const EdgeInsets.only(top: 8, bottom: 24), children: [GridProduk(_produk!)]),
                        ),
        ),
      ]),
    );
  }
}
