import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import 'deps.dart';
import 'models.dart';
import 'screens/alamat_form.dart';
import 'screens/bayar.dart';
import 'screens/checkout.dart';
import 'screens/home.dart';
import 'screens/katalog.dart';
import 'screens/keranjang.dart';
import 'screens/masuk.dart';
import 'screens/order_detail.dart';
import 'screens/order_list.dart';
import 'screens/produk.dart';
import 'screens/profil.dart';
import 'screens/promo.dart';
import 'screens/ulasan.dart';
import 'screens/voucher.dart';
import 'sesi.dart';

/// Arah halaman menurut sesi: belum masuk → /masuk, belum punya alamat → alamat pertama.
/// [pertama]: sedang di form alamat pertama; begitu alamat tersimpan, pindah ke beranda.
String? arahkan(Sesi sesi, String lokasi, {bool pertama = false}) {
  if (sesi.token == null) return lokasi == '/masuk' ? null : '/masuk';
  if (!sesi.punyaAlamat) return lokasi == '/alamat/baru' ? null : '/alamat/baru?pertama=1';
  if (lokasi == '/masuk' || (lokasi == '/alamat/baru' && pertama)) return '/home';
  return null;
}

GoRouter buatRouter(Sesi sesi) {
  final root = GlobalKey<NavigatorState>();
  return GoRouter(
    navigatorKey: root,
    initialLocation: '/home',
    refreshListenable: sesi,
    redirect: (c, s) => arahkan(sesi, s.matchedLocation, pertama: s.uri.queryParameters['pertama'] == '1'),
    routes: [
      GoRoute(path: '/masuk', builder: (c, s) => const MasukScreen()),
      StatefulShellRoute.indexedStack(
        builder: (c, s, shell) => ShellTab(shell: shell),
        branches: [
          for (final (path, layar) in [
            ('/home', const HomeScreen()),
            ('/promo', const PromoScreen()),
            ('/keranjang', const KeranjangScreen()),
            ('/order', const OrderListScreen()),
            ('/profil', const ProfilScreen()),
          ])
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: path,
                  builder: (c, s) => layar,
                  // Detail order di atas daftar order: go('/order/X') dari Bayar tetap punya tombol kembali.
                  routes: [
                    if (path == '/order')
                      GoRoute(
                        path: ':id',
                        parentNavigatorKey: root,
                        builder: (c, s) => OrderDetailScreen(id: s.pathParameters['id']!),
                      ),
                  ],
                ),
              ],
            ),
        ],
      ),
      GoRoute(
        path: '/katalog',
        builder: (c, s) {
          final q = s.uri.queryParameters;
          return KatalogScreen(mode: q['mode'] == null ? null : Mode.dari(q['mode']!), kategoriId: int.tryParse(q['kategoriId'] ?? ''), q: q['q']);
        },
      ),
      GoRoute(
        path: '/produk/:id',
        builder: (c, s) => ProdukScreen(id: int.parse(s.pathParameters['id']!)),
      ),
      GoRoute(path: '/voucher', builder: (c, s) => const VoucherScreen()),
      GoRoute(path: '/checkout', builder: (c, s) => const CheckoutScreen()),
      GoRoute(
        path: '/bayar/:orderId',
        builder: (c, s) => BayarScreen(orderId: s.pathParameters['orderId']!),
      ),
      GoRoute(
        path: '/ulasan/:orderId',
        builder: (c, s) => UlasanScreen(orderId: s.pathParameters['orderId']!),
      ),
      GoRoute(path: '/alamat', builder: (c, s) => const AlamatListScreen()),
      GoRoute(
        path: '/alamat/baru',
        builder: (c, s) => AlamatFormScreen(pertama: s.uri.queryParameters['pertama'] == '1'),
      ),
      GoRoute(
        path: '/alamat/:id',
        builder: (c, s) => AlamatFormScreen(id: int.parse(s.pathParameters['id']!)),
      ),
      GoRoute(path: '/faq', builder: (c, s) => const FaqScreen()),
    ],
  );
}

/// Tab bawah: Home · Promo · Keranjang (badge) · Order · Profil.
class ShellTab extends StatefulWidget {
  const ShellTab({super.key, required this.shell});
  final StatefulNavigationShell shell;
  @override
  State<ShellTab> createState() => _ShellTabState();
}

class _ShellTabState extends State<ShellTab> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final d = Deps.of(context);
      d.realtime.mulai();
      d.keranjang.muat().catchError((_) {}); // badge; galat ditampilkan di layar keranjang
    });
  }

  @override
  Widget build(BuildContext context) {
    final keranjang = Deps.of(context).keranjang;
    return Scaffold(
      body: widget.shell,
      bottomNavigationBar: ListenableBuilder(
        listenable: keranjang,
        builder: (c, _) => NavigationBar(
          selectedIndex: widget.shell.currentIndex,
          onDestinationSelected: (i) => widget.shell.goBranch(i, initialLocation: i == widget.shell.currentIndex),
          destinations: [
            const NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Home'),
            const NavigationDestination(icon: Icon(Icons.local_offer_outlined), selectedIcon: Icon(Icons.local_offer), label: 'Promo'),
            NavigationDestination(
              icon: Badge(isLabelVisible: keranjang.jumlah > 0, label: Text('${keranjang.jumlah}'), child: const Icon(Icons.shopping_cart_outlined)),
              selectedIcon: Badge(isLabelVisible: keranjang.jumlah > 0, label: Text('${keranjang.jumlah}'), child: const Icon(Icons.shopping_cart)),
              label: 'Keranjang',
            ),
            const NavigationDestination(icon: Icon(Icons.receipt_long_outlined), selectedIcon: Icon(Icons.receipt_long), label: 'Order'),
            const NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'Profil'),
          ],
        ),
      ),
    );
  }
}
