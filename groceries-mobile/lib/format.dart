import 'package:intl/intl.dart';

import 'models.dart';

final _rp = NumberFormat.currency(locale: 'id_ID', symbol: 'Rp', decimalDigits: 0);

String rupiah(int n) => _rp.format(n);

String labelMode(Mode m, {bool tab = false}) => switch (m) {
      Mode.instan => tab ? 'Instan 30 mnt' : 'Instan',
      Mode.sameday => 'Same-day',
      Mode.jadwal => 'Jadwal',
    };

const _status = {
  'MENUNGGU_PEMBAYARAN': 'Menunggu pembayaran',
  'DITERIMA': 'Diterima',
  'DIJADWALKAN': 'Dijadwalkan',
  'DIKEMAS': 'Dikemas',
  'DIANTAR': 'Diantar',
  'TIBA': 'Tiba',
  'DIBATALKAN': 'Dibatalkan',
  'KEDALUWARSA': 'Kedaluwarsa',
  'LUNAS': 'Lunas',
};

String labelStatus(String s) => _status[s] ?? s;

String _dua(int n) => n.toString().padLeft(2, '0');

String hitungMundur(Duration d) {
  if (d.isNegative) return '00:00';
  final h = d.inHours, m = d.inMinutes % 60, s = d.inSeconds % 60;
  return h > 0 ? '$h:${_dua(m)}:${_dua(s)}' : '${_dua(m)}:${_dua(s)}';
}

String tanggalJam(DateTime t) => DateFormat('d MMM yyyy, HH.mm', 'id_ID').format(t.toLocal());

String jam(DateTime t) => DateFormat('HH.mm', 'id_ID').format(t.toLocal());
