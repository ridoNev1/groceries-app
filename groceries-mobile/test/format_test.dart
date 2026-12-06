import 'package:flutter_test/flutter_test.dart';
import 'package:groceries_mobile/format.dart';
import 'package:groceries_mobile/models.dart';
import 'package:intl/date_symbol_data_local.dart';

void main() {
  setUpAll(() => initializeDateFormatting('id_ID'));

  test('rupiah', () {
    expect(rupiah(12500), 'Rp12.500');
    expect(rupiah(0), 'Rp0');
  });

  test('labelMode', () {
    expect(labelMode(Mode.instan, tab: true), 'Instan 30 mnt');
    expect(labelMode(Mode.instan), 'Instan');
    expect(labelMode(Mode.sameday), 'Same-day');
    expect(labelMode(Mode.jadwal), 'Jadwal');
  });

  test('Mode.dari/api', () {
    expect(Mode.dari('SAMEDAY'), Mode.sameday);
    expect(Mode.jadwal.api, 'JADWAL');
  });

  test('labelStatus', () {
    expect(labelStatus('MENUNGGU_PEMBAYARAN'), 'Menunggu pembayaran');
    expect(labelStatus('TIBA'), 'Tiba');
    expect(labelStatus('DIBATALKAN'), 'Dibatalkan');
    expect(labelStatus('LAIN'), 'LAIN');
  });

  test('hitungMundur', () {
    expect(hitungMundur(const Duration(minutes: 14, seconds: 5)), '14:05');
    expect(hitungMundur(const Duration(seconds: -3)), '00:00');
    expect(hitungMundur(const Duration(hours: 1, minutes: 2)), '1:02:00');
  });

  test('tanggalJam', () {
    expect(tanggalJam(DateTime(2026, 12, 6, 14, 30)), '6 Des 2026, 14.30');
  });
}
