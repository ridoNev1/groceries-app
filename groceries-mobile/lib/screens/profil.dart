import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../deps.dart';
import '../models.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

/// Profil: ubah nama/email (nomor HP tetap), alamat, FAQ, keluar.
class ProfilScreen extends StatefulWidget {
  const ProfilScreen({super.key});
  @override
  State<ProfilScreen> createState() => _ProfilScreenState();
}

class _ProfilScreenState extends State<ProfilScreen> {
  Pelanggan? _p;
  Object? _galat;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  Future<void> _muat() async {
    try {
      _p = Pelanggan.fromJson(await Deps.of(context).api.get('/profil'));
      _galat = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  Future<void> _ubah() async {
    final nama = TextEditingController(text: _p!.nama);
    final email = TextEditingController(text: _p!.email ?? '');
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Ubah profil'),
        content: Column(mainAxisSize: MainAxisSize.min, children: [
          TextField(controller: nama, decoration: const InputDecoration(labelText: 'Nama')),
          const SizedBox(height: 12),
          TextField(controller: email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email (opsional)')),
        ]),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Batal')),
          FilledButton(onPressed: () => Navigator.pop(c, true), style: FilledButton.styleFrom(minimumSize: const Size(80, 40)), child: const Text('Simpan')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    final d = Deps.of(context);
    try {
      final p = Pelanggan.fromJson(await d.api.patch('/profil', {'nama': nama.text.trim(), 'email': email.text.trim().isEmpty ? null : email.text.trim()}));
      await d.sesi.setPelanggan(p);
      setState(() => _p = p);
      if (mounted) pesan(context, 'Profil disimpan');
    } catch (e) {
      if (mounted) pesan(context, e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final d = Deps.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Profil')),
      body: _galat != null
          ? PesanGalat(_galat!, _muat)
          : _p == null
              ? const Center(child: CircularProgressIndicator())
              : ListView(padding: const EdgeInsets.all(16), children: [
                  Card(
                    child: ListTile(
                      contentPadding: const EdgeInsets.all(14),
                      leading: CircleAvatar(
                        radius: 26,
                        backgroundColor: hijauMuda,
                        child: Text(_p!.nama.characters.first.toUpperCase(), style: const TextStyle(color: hijau, fontWeight: FontWeight.w800, fontSize: 20)),
                      ),
                      title: Text(_p!.nama, style: const TextStyle(fontWeight: FontWeight.w800)),
                      subtitle: Text('${_p!.noHp}${_p!.email == null ? '' : '\n${_p!.email}'}'),
                      trailing: TextButton(onPressed: _ubah, child: const Text('Ubah')),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Card(
                    child: Column(children: [
                      ListTile(leading: const Icon(Icons.location_on_outlined), title: const Text('Alamat saya'), trailing: const Icon(Icons.chevron_right), onTap: () => context.push('/alamat')),
                      const Divider(height: 1),
                      ListTile(leading: const Icon(Icons.help_outline), title: const Text('FAQ'), trailing: const Icon(Icons.chevron_right), onTap: () => context.push('/faq')),
                      const Divider(height: 1),
                      ListTile(
                        leading: const Icon(Icons.logout, color: merah),
                        title: const Text('Keluar', style: TextStyle(color: merah)),
                        onTap: () async {
                          if (await konfirmasi(context, 'Keluar?', 'Kamu perlu masuk lagi dengan nomor HP.', ya: 'Keluar')) d.sesi.keluar();
                        },
                      ),
                    ]),
                  ),
                ]),
    );
  }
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

class FaqScreen extends StatefulWidget {
  const FaqScreen({super.key});
  @override
  State<FaqScreen> createState() => _FaqScreenState();
}

class _FaqScreenState extends State<FaqScreen> {
  List<Faq>? _data;
  Object? _galat;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  Future<void> _muat() async {
    try {
      _data = [for (final x in await Deps.of(context).api.get('/faq') as List) Faq.fromJson(x)];
      _galat = null;
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('FAQ')),
        body: _galat != null
            ? PesanGalat(_galat!, _muat)
            : _data == null
                ? const Center(child: CircularProgressIndicator())
                : ListView(padding: const EdgeInsets.all(16), children: [
                    Card(
                      clipBehavior: Clip.antiAlias,
                      child: Column(children: [
                        for (final f in _data!)
                          ExpansionTile(
                            title: Text(f.pertanyaan, style: const TextStyle(fontWeight: FontWeight.w600)),
                            childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                            expandedCrossAxisAlignment: CrossAxisAlignment.start,
                            children: [Text(f.jawaban)],
                          ),
                      ]),
                    ),
                  ]),
      );
}
