import 'package:flutter/material.dart';

class BayarScreen extends StatelessWidget {
  const BayarScreen({super.key, required this.orderId});
  final String orderId;
  @override
  Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Bayar')));
}
