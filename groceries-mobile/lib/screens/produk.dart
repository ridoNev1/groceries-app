import 'package:flutter/material.dart';

class ProdukScreen extends StatelessWidget {
  const ProdukScreen({super.key, required this.id});
  final int id;
  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Produk')));
}
