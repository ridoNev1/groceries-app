import 'package:flutter/material.dart';

class UlasanScreen extends StatelessWidget {
  const UlasanScreen({super.key, required this.orderId});
  final String orderId;
  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Ulasan')));
}
