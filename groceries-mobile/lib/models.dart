enum Mode {
  instan,
  sameday,
  jadwal;

  String get api => name.toUpperCase();
  static Mode dari(String s) => Mode.values.firstWhere((m) => m.api == s);
}
