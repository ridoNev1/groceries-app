import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../deps.dart';
import '../models.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

class ProfilScreen extends StatelessWidget {
  const ProfilScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Profil')));
}

/// Daftar alamat: jadikan utama, hapus, tambah, ubah.
class AlamatListScreen extends StatefulWidget {
  const AlamatListScreen({super.key});
  @override
  State<AlamatListScreen> createState() => _AlamatListScreenState();
}

class _AlamatListScreenState extends State<AlamatListScreen> {
  List<Alamat>? _data;
  Object? _galat;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  Future<void> _muat() async {
    try {
      final r = await Deps.of(context).api.get('/alamat') as List;
      _data = [for (final x in r) Alamat.fromJson(x)];
      _galat = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  Future<void> _aksi(Future<void> Function() f) async {
    try {
      await f();
      await _muat();
      if (mounted) Deps.of(context).keranjang.muat();
    } catch (e) {
      if (mounted) pesan(context, e);
    }
  }

  Future<void> _buka(String path) async {
    final ok = await context.push<bool>(path);
    if (ok == true) _muat();
  }

  @override
  Widget build(BuildContext context) {
    final api = Deps.of(context).api;
    return Scaffold(
      appBar: AppBar(title: const Text('Alamat saya')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _buka('/alamat/baru'),
        backgroundColor: hijau,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add),
        label: const Text('Tambah alamat'),
      ),
      body: _galat != null
          ? PesanGalat(_galat!, _muat)
          : _data == null
              ? const Center(child: CircularProgressIndicator())
              : ListView.separated(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
                  itemCount: _data!.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 12),
                  itemBuilder: (c, i) {
                    final a = _data![i];
                    return Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(children: [
                              Text(a.label, style: const TextStyle(fontWeight: FontWeight.w700)),
                              if (a.isUtama) ...[
                                const SizedBox(width: 8),
                                const Chip(label: Text('Utama'), visualDensity: VisualDensity.compact, backgroundColor: hijauMuda, side: BorderSide.none),
                              ],
                            ]),
                            const SizedBox(height: 4),
                            Text('${a.namaPenerima} · ${a.noHp}'),
                            Text('${a.alamatLengkap}, ${a.kecamatanNama}', style: const TextStyle(color: abu)),
                            const SizedBox(height: 8),
                            Wrap(spacing: 8, children: [
                              OutlinedButton(onPressed: () => _buka('/alamat/${a.id}'), child: const Text('Ubah')),
                              if (!a.isUtama)
                                OutlinedButton(onPressed: () => _aksi(() => api.patch('/alamat/${a.id}', {'isUtama': true})), child: const Text('Jadikan utama')),
                              if (!a.isUtama)
                                TextButton(
                                  onPressed: () async {
                                    if (await konfirmasi(c, 'Hapus alamat?', '${a.label} akan dihapus.', ya: 'Hapus')) {
                                      _aksi(() => api.delete('/alamat/${a.id}'));
                                    }
                                  },
                                  style: TextButton.styleFrom(foregroundColor: merah),
                                  child: const Text('Hapus'),
                                ),
                            ]),
                          ],
                        ),
                      ),
                    );
                  },
                ),
    );
  }
}

class FaqScreen extends StatelessWidget {
  const FaqScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('FAQ')));
}
