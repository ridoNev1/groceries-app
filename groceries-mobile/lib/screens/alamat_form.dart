import 'package:flutter/material.dart';

class AlamatFormScreen extends StatelessWidget {
  const AlamatFormScreen({super.key, this.id, this.pertama = false});
  final int? id;
  final bool pertama;
  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Alamat')));
}
