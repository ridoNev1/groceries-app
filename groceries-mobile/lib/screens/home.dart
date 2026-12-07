import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../deps.dart';
import '../format.dart';
import '../models.dart';
import '../ui/pemilih_slot.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

const _tabRekomendasi = [('untukmu', 'Untukmu'), ('beli-lagi', 'Beli lagi'), ('hemat', 'Hemat'), ('baru', 'Baru')];

/// Beranda (mockup 01–03): kirim ke, mode, cari, hero, kategori, flash sale, rail, rekomendasi.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  Beranda? _b;
  Object? _galat;
  String _tab = 'untukmu';
  List<Kartu>? _rekomendasi;
  final _hero = PageController();
  int _heroKe = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  @override
  void dispose() {
    _hero.dispose();
    super.dispose();
  }

  Future<void> _muat([Mode? mode]) async {
    final d = Deps.of(context);
    try {
      final b = Beranda.fromJson(await d.api.get('/beranda', {'mode': (mode ?? d.modeAktif.value).api}));
      d.modeAktif.value = b.mode; // API pindah ke mode yang buka bila mode diminta tutup
      setState(() {
        _b = b;
        _galat = null;
      });
      await _muatRekomendasi();
    } catch (e) {
      if (mounted) setState(() => _galat = e);
    }
  }

  Future<void> _muatRekomendasi() async {
    final d = Deps.of(context);
    try {
      final r = await d.api.get('/rekomendasi', {'tab': _tab, 'mode': d.modeAktif.value.api});
      if (mounted) setState(() => _rekomendasi = [for (final x in r['produk'] as List) Kartu.fromJson(x)]);
    } catch (e) {
      if (mounted) pesan(context, e);
    }
  }

  Future<void> _gantiAlamat() async {
    final d = Deps.of(context);
    final List<Alamat> daftar;
    try {
      daftar = [for (final x in await d.api.get('/alamat') as List) Alamat.fromJson(x)];
    } catch (e) {
      if (mounted) pesan(context, e);
      return;
    }
    if (!mounted) return;
    final pilih = await showModalBottomSheet<Object>(
      context: context,
      showDragHandle: true,
      builder: (c) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          children: [
            const Padding(
              padding: EdgeInsets.fromLTRB(16, 0, 16, 8),
              child: Text('Kirim ke', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
            ),
            for (final a in daftar)
              ListTile(
                leading: Icon(a.id == _b?.alamat.id ? Icons.radio_button_checked : Icons.radio_button_off, color: hijau),
                title: Text(a.label),
                subtitle: Text('${a.alamatLengkap}, ${a.kecamatanNama}'),
                onTap: () => Navigator.pop(c, a),
              ),
            ListTile(leading: const Icon(Icons.edit_location_alt_outlined), title: const Text('Kelola alamat'), onTap: () => Navigator.pop(c, 'kelola')),
          ],
        ),
      ),
    );
    if (!mounted) return;
    if (pilih == 'kelola') {
      await context.push('/alamat');
    } else if (pilih is Alamat && pilih.id != _b?.alamat.id) {
      try {
        await d.api.put('/keranjang/alamat', {'alamatId': pilih.id});
      } catch (e) {
        if (mounted) pesan(context, e);
      }
    } else {
      return;
    }
    if (!mounted) return;
    d.keranjang.muat().catchError((_) {});
    _muat();
  }

  Widget _header(Beranda b) {
    final mode = Deps.of(context).modeAktif.value;
    return Container(
      color: hijau,
      padding: EdgeInsets.fromLTRB(16, MediaQuery.paddingOf(context).top + 12, 16, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          InkWell(
            onTap: _gantiAlamat,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Kirim ke', style: TextStyle(color: Colors.white70, fontSize: 12)),
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        '${b.alamat.label} · ${b.alamat.kecamatan}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w800),
                      ),
                    ),
                    const Icon(Icons.keyboard_arrow_down, color: Colors.white),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(color: Colors.white24, borderRadius: BorderRadius.circular(14)),
            child: Row(
              children: [
                for (final s in b.statusMode)
                  Expanded(
                    child: GestureDetector(
                      onTap: s.buka && s.mode != mode ? () => _muat(s.mode) : null,
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        decoration: BoxDecoration(color: s.mode == mode ? Colors.white : null, borderRadius: BorderRadius.circular(10)),
                        child: Column(
                          children: [
                            Text(
                              labelMode(s.mode, tab: true),
                              style: TextStyle(
                                fontWeight: FontWeight.w800,
                                color: s.mode == mode ? const Color(0xFF00A844) : (s.buka ? Colors.white : Colors.white54),
                              ),
                            ),
                            if (!s.buka) Text(s.keterangan, style: const TextStyle(fontSize: 10, color: Colors.white70)),
                          ],
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            textInputAction: TextInputAction.search,
            decoration: InputDecoration(
              hintText: 'Cari Indomie, kecap, camilan…',
              prefixIcon: const Icon(Icons.search),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
              contentPadding: EdgeInsets.zero,
            ),
            onSubmitted: (q) {
              if (q.trim().isNotEmpty) context.push(Uri(path: '/katalog', queryParameters: {'q': q.trim(), 'mode': mode.api}).toString());
            },
          ),
        ],
      ),
    );
  }

  Widget _heroBanner() => Column(
    children: [
      SizedBox(
        height: 160,
        child: PageView(
          controller: _hero,
          onPageChanged: (i) => setState(() => _heroKe = i),
          children: [
            for (final n in ['banner-30min', 'banner-halal', 'banner-newuser'])
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(16),
                  child: Image.asset('assets/banner/$n.jpg', fit: BoxFit.cover),
                ),
              ),
          ],
        ),
      ),
      const SizedBox(height: 8),
      Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          for (var i = 0; i < 3; i++)
            AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              margin: const EdgeInsets.symmetric(horizontal: 3),
              width: i == _heroKe ? 18 : 6,
              height: 6,
              decoration: BoxDecoration(color: i == _heroKe ? hijau : const Color(0xFFD1D5DB), borderRadius: BorderRadius.circular(3)),
            ),
        ],
      ),
    ],
  );

  Widget _kategori(Beranda b, Mode mode) => GridView.count(
    crossAxisCount: 4,
    shrinkWrap: true,
    physics: const NeverScrollableScrollPhysics(),
    padding: const EdgeInsets.symmetric(horizontal: 16),
    mainAxisSpacing: 8,
    crossAxisSpacing: 8,
    childAspectRatio: 0.66,
    children: [
      for (final k in b.kategori)
        InkWell(
          onTap: () => context.push('/katalog?kategoriId=${k.id}&mode=${mode.api}'),
          child: Column(
            children: [
              AspectRatio(
                aspectRatio: 1,
                child: Container(
                  decoration: BoxDecoration(color: hijauMuda, borderRadius: BorderRadius.circular(16)),
                  child: FotoProduk(k.ikon, radius: 16),
                ),
              ),
              const SizedBox(height: 4),
              Text(
                k.nama,
                textAlign: TextAlign.center,
                maxLines: 2,
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, height: 1.15),
              ),
            ],
          ),
        ),
    ],
  );

  Widget _kartuInfo(IconData ikon, Widget isi) => Padding(
    padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
    child: Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: hijauMuda, borderRadius: BorderRadius.circular(16)),
      child: Row(
        children: [
          Icon(ikon, color: const Color(0xFF00A844)),
          const SizedBox(width: 12),
          Expanded(child: isi),
        ],
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    if (_galat != null) return Scaffold(body: SafeArea(child: PesanGalat(_galat!, _muat)));
    final b = _b;
    if (b == null) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    final mode = Deps.of(context).modeAktif.value;
    final status = b.statusMode.firstWhere((s) => s.mode == mode);
    final g = b.gratisOngkir;
    return Scaffold(
      // Mockup 02: pil hijau melayang di atas bottom bar.
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Material(
          color: hijau,
          elevation: 6,
          shadowColor: hijau.withValues(alpha: .5),
          borderRadius: BorderRadius.circular(999),
          child: InkWell(
            borderRadius: BorderRadius.circular(999),
            onTap: () => context.go('/keranjang'),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
              child: Row(
                children: [
                  const Icon(Icons.local_shipping_outlined, color: Colors.white),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      g.sisa > 0 ? 'Belanja ${rupiah(g.sisa)} lagi, gratis ongkir!' : 'Yay, kamu dapat gratis ongkir!',
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700),
                    ),
                  ),
                  const Icon(Icons.chevron_right, color: Colors.white),
                ],
              ),
            ),
          ),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: _muat,
        child: ListView(
          padding: const EdgeInsets.only(bottom: 96), // ruang untuk bar gratis ongkir
          children: [
            _header(b),
            const SizedBox(height: 16),
            _heroBanner(),
            JudulBagian(
              'Kategori',
              kanan: TextButton(onPressed: () => context.push('/katalog?mode=${mode.api}'), child: const Text('Semua')),
            ),
            _kategori(b, mode),
            _kartuInfo(
              Icons.verified_outlined,
              Text('${labelMode(mode)} di ${b.alamat.kecamatan}: ${status.keterangan}', style: const TextStyle(fontWeight: FontWeight.w600)),
            ),
            if (b.flashSale != null && b.flashSale!.produk.isNotEmpty) ...[
              JudulBagian(
                'Flash Sale',
                kanan: TimerSampai(
                  b.flashSale!.berakhir,
                  prefix: 'Berakhir ',
                  gaya: const TextStyle(color: merah, fontWeight: FontWeight.w800),
                ),
              ),
              RailProduk(b.flashSale!.produk),
            ],
            if (mode == Mode.jadwal) ...[const JudulBagian('Pilih jadwal kirim'), PemilihSlot(key: ValueKey(b.alamat.id))],
            if (b.rail.isNotEmpty) ...[JudulBagian('Pilihan ${labelMode(mode)}'), RailProduk(b.rail)],
            const JudulBagian('Rekomendasi'),
            SizedBox(
              height: 40,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                children: [
                  for (final (k, l) in _tabRekomendasi)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(l),
                        selected: _tab == k,
                        onSelected: (_) {
                          setState(() {
                            _tab = k;
                            _rekomendasi = null;
                          });
                          _muatRekomendasi();
                        },
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 10),
            if (_rekomendasi == null)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (_rekomendasi!.isEmpty)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Text(
                  'Belum ada produk di sini.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: abu),
                ),
              )
            else
              GridProduk(_rekomendasi!),
          ],
        ),
      ),
    );
  }
}
