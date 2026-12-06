import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../models.dart';

const hijau = Color(0xFF00C853);
const hijauMuda = Color(0xFFE8F8EE);
const biru = Color(0xFF2563EB);
const abu = Color(0xFF6B7280);
const latar = Color(0xFFF5F6F8);
const merah = Color(0xFFDC2626);

Color warnaMode(Mode m) => switch (m) {
      Mode.instan => hijau,
      Mode.sameday => biru,
      Mode.jadwal => abu,
    };

/// [fontJaringan] false untuk test: google_fonts mengambil font dari internet.
ThemeData temaApp({bool fontJaringan = true}) {
  final base = ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(seedColor: hijau, primary: const Color(0xFF00A844), surface: Colors.white),
    scaffoldBackgroundColor: latar,
    appBarTheme: const AppBarTheme(backgroundColor: Colors.white, surfaceTintColor: Colors.white, centerTitle: false),
    cardTheme: CardThemeData(
      color: Colors.white,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: hijau,
        minimumSize: const Size.fromHeight(48),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
    ),
  );
  return fontJaringan ? base.copyWith(textTheme: GoogleFonts.plusJakartaSansTextTheme(base.textTheme)) : base;
}
