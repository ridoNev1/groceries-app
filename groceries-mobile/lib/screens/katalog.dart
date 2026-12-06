import 'package:flutter/material.dart';
import '../models.dart';

class KatalogScreen extends StatelessWidget {
  const KatalogScreen({super.key, this.mode, this.kategoriId, this.q});
  final Mode? mode;
  final int? kategoriId;
  final String? q;
  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Katalog')));
}
