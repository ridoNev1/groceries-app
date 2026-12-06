import 'package:flutter/material.dart';
import 'package:intl/date_symbol_data_local.dart';

import 'api.dart';
import 'auth.dart';
import 'config.dart';
import 'deps.dart';
import 'keranjang_state.dart';
import 'models.dart';
import 'realtime.dart';
import 'router.dart';
import 'sesi.dart';
import 'ui/theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting('id_ID');
  final sesi = await Sesi.muat();
  final api = ApiClient(baseUrl: apiUrl, sesi: sesi);
  final keranjang = KeranjangState(api);
  final modeAktif = ValueNotifier(Mode.instan);
  final slotDipilih = ValueNotifier<Slot?>(null);
  bersihkanSaatKeluar(sesi, keranjang, modeAktif, slotDipilih);
  runApp(
    Deps(
      api: api,
      sesi: sesi,
      auth: Auth(api, sesi),
      keranjang: keranjang,
      realtime: Realtime(sesi),
      modeAktif: modeAktif,
      slotDipilih: slotDipilih,
      child: GroceryApp(sesi: sesi),
    ),
  );
}

class GroceryApp extends StatefulWidget {
  const GroceryApp({super.key, required this.sesi});
  final Sesi sesi;
  @override
  State<GroceryApp> createState() => _GroceryAppState();
}

class _GroceryAppState extends State<GroceryApp> {
  late final _router = buatRouter(widget.sesi);

  @override
  Widget build(BuildContext context) => MaterialApp.router(
        title: 'Grocery',
        debugShowCheckedModeBanner: false,
        theme: temaApp(),
        routerConfig: _router,
      );
}
