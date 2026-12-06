import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../deps.dart';
import '../models.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

final _polaHp = RegExp(r'^(\+62|62|0)8\d{8,11}$');

/// Tambah/ubah alamat. [pertama]: wajib setelah daftar; sukses → router ke beranda.
class AlamatFormScreen extends StatefulWidget {
  const AlamatFormScreen({super.key, this.id, this.pertama = false});
  final int? id;
  final bool pertama;
  @override
  State<AlamatFormScreen> createState() => _AlamatFormScreenState();
}

class _AlamatFormScreenState extends State<AlamatFormScreen> {
  final _form = GlobalKey<FormState>();
  final _label = TextEditingController(text: 'Rumah');
  final _nama = TextEditingController();
  final _hp = TextEditingController();
  final _alamat = TextEditingController();
  final _patokan = TextEditingController();
  List<Kecamatan>? _kecamatan;
  int? _kecamatanId;
  bool _utama = false, _sibuk = false;
  Object? _galat;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _muat());
  }

  Future<void> _muat() async {
    final d = Deps.of(context);
    setState(() => _galat = null);
    try {
      final k = await d.api.get('/kecamatan') as List;
      _kecamatan = [for (final x in k) Kecamatan.fromJson(x)];
      if (widget.id != null) {
        final semua = await d.api.get('/alamat') as List;
        final a = Alamat.fromJson(semua.firstWhere((x) => x['id'] == widget.id));
        _label.text = a.label;
        _nama.text = a.namaPenerima;
        _hp.text = a.noHp;
        _alamat.text = a.alamatLengkap;
        _patokan.text = a.patokan ?? '';
        _kecamatanId = a.kecamatanId;
        _utama = a.isUtama;
      } else {
        _nama.text = d.sesi.pelanggan?.nama ?? '';
        _hp.text = d.sesi.pelanggan?.noHp ?? '';
      }
    } catch (e) {
      _galat = e;
    }
    if (mounted) setState(() {});
  }

  Future<void> _simpan() async {
    if (!_form.currentState!.validate()) return;
    final d = Deps.of(context);
    final body = {
      'label': _label.text.trim(),
      'namaPenerima': _nama.text.trim(),
      'noHp': _hp.text.trim(),
      'alamatLengkap': _alamat.text.trim(),
      'kecamatanId': _kecamatanId,
      'patokan': _patokan.text.trim().isEmpty ? null : _patokan.text.trim(),
      if (!widget.pertama) 'isUtama': _utama,
    };
    setState(() => _sibuk = true);
    try {
      if (widget.id == null) {
        await d.api.post('/alamat', body);
      } else {
        await d.api.patch('/alamat/${widget.id}', body);
      }
      if (widget.pertama) {
        await d.sesi.setPunyaAlamat(true); // router pindah ke beranda
      } else if (mounted) {
        context.pop(true);
      }
    } catch (e) {
      if (mounted) pesan(context, e);
    } finally {
      if (mounted) setState(() => _sibuk = false);
    }
  }

  String? _wajib(String? v, int min, String nama) => (v ?? '').trim().length < min ? '$nama minimal $min karakter' : null;

  @override
  Widget build(BuildContext context) {
    final judul = widget.pertama ? 'Atur alamat pengiriman' : (widget.id == null ? 'Tambah alamat' : 'Ubah alamat');
    return Scaffold(
      appBar: AppBar(
        title: Text(judul),
        automaticallyImplyLeading: !widget.pertama,
        actions: [if (widget.pertama) TextButton(onPressed: () => Deps.of(context).sesi.keluar(), child: const Text('Ganti nomor'))],
      ),
      body: _galat != null
          ? PesanGalat(_galat!, _muat)
          : _kecamatan == null
              ? const Center(child: CircularProgressIndicator())
              : Form(
                  key: _form,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      if (widget.pertama)
                        Container(
                          padding: const EdgeInsets.all(12),
                          margin: const EdgeInsets.only(bottom: 16),
                          decoration: BoxDecoration(color: hijauMuda, borderRadius: BorderRadius.circular(12)),
                          child: const Text('Kami perlu alamatmu untuk menampilkan stok dan jam kirim dari hub terdekat.'),
                        ),
                      Wrap(
                        spacing: 8,
                        children: [
                          for (final l in ['Rumah', 'Kantor', 'Kos'])
                            ChoiceChip(label: Text(l), selected: _label.text == l, onSelected: (_) => setState(() => _label.text = l)),
                        ],
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _label,
                        maxLength: 50,
                        decoration: const InputDecoration(labelText: 'Label alamat'),
                        onChanged: (_) => setState(() {}),
                        validator: (v) => _wajib(v, 1, 'Label'),
                      ),
                      const SizedBox(height: 8),
                      TextFormField(controller: _nama, decoration: const InputDecoration(labelText: 'Nama penerima'), validator: (v) => _wajib(v, 2, 'Nama')),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _hp,
                        keyboardType: TextInputType.phone,
                        decoration: const InputDecoration(labelText: 'Nomor HP penerima'),
                        validator: (v) => _polaHp.hasMatch((v ?? '').trim()) ? null : 'Nomor HP tidak valid',
                      ),
                      const SizedBox(height: 12),
                      DropdownButtonFormField<int>(
                        initialValue: _kecamatanId,
                        isExpanded: true,
                        decoration: const InputDecoration(labelText: 'Kecamatan'),
                        items: [for (final k in _kecamatan!) DropdownMenuItem(value: k.id, child: Text('${k.nama} · ${k.hubNama}'))],
                        onChanged: (v) => setState(() => _kecamatanId = v),
                        validator: (v) => v == null ? 'Pilih kecamatan' : null,
                      ),
                      const Padding(
                        padding: EdgeInsets.fromLTRB(4, 6, 4, 0),
                        child: Text('Hanya kecamatan yang sudah terlayani.', style: TextStyle(color: abu, fontSize: 12)),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _alamat,
                        maxLines: 3,
                        decoration: const InputDecoration(labelText: 'Alamat lengkap', hintText: 'Nama jalan, nomor rumah, RT/RW'),
                        validator: (v) => _wajib(v, 5, 'Alamat'),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(controller: _patokan, maxLength: 255, decoration: const InputDecoration(labelText: 'Patokan (opsional)')),
                      if (!widget.pertama)
                        SwitchListTile(
                          contentPadding: EdgeInsets.zero,
                          title: const Text('Jadikan alamat utama'),
                          value: _utama,
                          onChanged: (v) => setState(() => _utama = v),
                        ),
                      const SizedBox(height: 16),
                      FilledButton(onPressed: _sibuk ? null : _simpan, child: Text(_sibuk ? 'Menyimpan…' : 'Simpan alamat')),
                    ],
                  ),
                ),
    );
  }
}
