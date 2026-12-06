import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:stream_channel/stream_channel.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

import 'config.dart';
import 'sesi.dart';

/// 1, 2, 4, 8, 16, lalu 30 detik.
Duration jedaSambung(int percobaan) => Duration(seconds: min(30, 1 << min(percobaan, 5)));

Future<StreamChannel<dynamic>> _sambungWs(Uri u) async {
  final c = WebSocketChannel.connect(u);
  await c.ready;
  return c;
}

/// Event kecil dari /api/ws (`{type:'order', orderId}`); layar memuat ulang saat menerimanya.
/// Setelah putus lalu tersambung lagi, memancarkan `{type:'tersambung'}` supaya event yang terlewat tersusul.
class Realtime {
  Realtime(this.sesi, {Future<StreamChannel<dynamic>> Function(Uri)? connect, Duration Function(int)? jeda})
      : _connect = connect ?? _sambungWs,
        _jeda = jeda ?? jedaSambung {
    sesi.addListener(() {
      if (sesi.token == null) berhenti();
    });
  }

  final Sesi sesi;
  final Future<StreamChannel<dynamic>> Function(Uri) _connect;
  final Duration Function(int) _jeda;
  final _ctrl = StreamController<Map<String, dynamic>>.broadcast();

  bool _jalan = false, _pernah = false;
  int _gagal = 0;
  StreamChannel<dynamic>? _ch;
  StreamSubscription<dynamic>? _sub;
  Timer? _timer;

  Stream<Map<String, dynamic>> get event => _ctrl.stream;

  void mulai() {
    if (_jalan || sesi.token == null) return;
    _jalan = true;
    _sambung();
  }

  Future<void> _sambung() async {
    if (!_jalan || sesi.token == null) return;
    try {
      final ch = await _connect(Uri.parse(wsUrl(sesi.token!)));
      if (!_jalan) {
        ch.sink.close();
        return;
      }
      _ch = ch;
      if (_pernah) _ctrl.add({'type': 'tersambung'});
      _pernah = true;
      _gagal = 0;
      _sub = ch.stream.listen(
        (m) {
          try {
            _ctrl.add(Map<String, dynamic>.from(jsonDecode(m as String)));
          } catch (_) {}
        },
        onDone: _putus,
        onError: (_) => _putus(),
        cancelOnError: true,
      );
    } catch (_) {
      _putus();
    }
  }

  void _putus() {
    _sub?.cancel();
    _sub = null;
    _ch = null;
    if (!_jalan) return;
    _timer = Timer(_jeda(_gagal++), _sambung);
  }

  void berhenti() {
    _jalan = false;
    _pernah = false;
    _timer?.cancel();
    _sub?.cancel();
    _sub = null;
    _ch?.sink.close();
    _ch = null;
  }
}
