import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/deps.dart';
import 'package:groceries_mobile/realtime.dart';
import 'package:groceries_mobile/router.dart';
import 'package:stream_channel/stream_channel.dart';

import 'util.dart';

void main() {
  testWidgets('go ke detail order (mis. setelah bayar) tetap bisa kembali ke daftar order', (t) async {
    final (d, _) = await buatDeps((r) => r.path == '/order' ? json([]) : json({'message': 'x'}, 404));
    final router = buatRouter(d.sesi);
    await t.pumpWidget(Deps(
      api: d.api,
      sesi: d.sesi,
      auth: d.auth,
      keranjang: d.keranjang,
      realtime: Realtime(d.sesi, connect: (_) => Completer<StreamChannel<dynamic>>().future),
      modeAktif: d.modeAktif,
      slotDipilih: d.slotDipilih,
      child: MaterialApp.router(routerConfig: router),
    ));
    router.go('/order/ORD-1');
    for (var i = 0; i < 5; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(router.canPop(), isTrue);
    router.pop();
    for (var i = 0; i < 5; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(router.routerDelegate.currentConfiguration.uri.path, '/order');
  });
}
