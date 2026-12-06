import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/models.dart';
import 'package:groceries_mobile/realtime.dart';
import 'package:groceries_mobile/sesi.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:stream_channel/stream_channel.dart';

void main() {
  test('jedaSambung', () {
    expect([0, 1, 2, 3, 4, 5, 9].map((i) => jedaSambung(i).inSeconds), [1, 2, 4, 8, 16, 30, 30]);
  });

  test('pesan diteruskan; putus lalu sambung ulang memancarkan tersambung; keluar menghentikan', () async {
    SharedPreferences.setMockInitialValues({});
    final sesi = await Sesi.muat();
    await sesi.simpan(token: 'tok', pelanggan: const Pelanggan(id: 1, nama: 'B', noHp: '0812'), punyaAlamat: true);

    final server = <StreamChannelController<dynamic>>[];
    final uris = <Uri>[];
    final rt = Realtime(sesi, jeda: (_) => Duration.zero, connect: (u) async {
      uris.add(u);
      final c = StreamChannelController<dynamic>();
      server.add(c);
      return c.local;
    });
    final event = <Map<String, dynamic>>[];
    rt.event.listen(event.add);

    rt.mulai();
    await pumpEventQueue();
    expect(uris.single.queryParameters['token'], 'tok');
    server[0].foreign.sink.add('{"type":"order","orderId":"GR-1"}');
    await pumpEventQueue();
    expect(event, [
      {'type': 'order', 'orderId': 'GR-1'},
    ]);

    await server[0].foreign.sink.close(); // server putus
    await pumpEventQueue();
    expect(server.length, 2);
    expect(event.last, {'type': 'tersambung'});

    await sesi.keluar();
    await server[1].foreign.sink.close();
    await pumpEventQueue();
    expect(server.length, 2, reason: 'tidak menyambung lagi setelah keluar');
  });
}
