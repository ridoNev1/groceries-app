import 'package:flutter/widgets.dart';

import 'api.dart';
import 'auth.dart';
import 'keranjang_state.dart';
import 'models.dart';
import 'realtime.dart';
import 'sesi.dart';

/// Semua state bersama app; diambil dengan `Deps.of(context)`.
class Deps extends InheritedWidget {
  const Deps({
    super.key,
    required this.api,
    required this.sesi,
    required this.auth,
    required this.keranjang,
    required this.realtime,
    required this.modeAktif,
    required this.slotDipilih,
    required super.child,
  });

  final ApiClient api;
  final Sesi sesi;
  final Auth auth;
  final KeranjangState keranjang;
  final Realtime realtime;
  final ValueNotifier<Mode> modeAktif;
  final ValueNotifier<Slot?> slotDipilih;

  static Deps of(BuildContext c) => c.getInheritedWidgetOfExactType<Deps>()!;

  @override
  bool updateShouldNotify(Deps old) => false;
}

/// Keluar atau 401: buang state milik akun sebelumnya supaya tidak bocor ke akun berikutnya.
void bersihkanSaatKeluar(Sesi sesi, KeranjangState keranjang, ValueNotifier<Mode> modeAktif, ValueNotifier<Slot?> slotDipilih) {
  sesi.addListener(() {
    if (sesi.token != null) return;
    keranjang.kosongkan();
    modeAktif.value = Mode.instan;
    slotDipilih.value = null;
  });
}
