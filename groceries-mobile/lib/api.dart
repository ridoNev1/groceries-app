import 'dart:convert';

import 'package:http/http.dart' as http;

import 'sesi.dart';

/// Pesan aman ditampilkan ke pengguna. status 0 = gagal jaringan.
class ApiException implements Exception {
  final int status;
  final String message;
  const ApiException(this.status, this.message);
  @override
  String toString() => message;
}

class ApiClient {
  ApiClient({required this.baseUrl, required this.sesi, http.Client? client}) : _http = client ?? http.Client();
  final String baseUrl;
  final Sesi sesi;
  final http.Client _http;

  Future<dynamic> get(String path, [Map<String, String>? query]) => _kirim('GET', path, query: query);
  Future<dynamic> post(String path, [Object? body]) => _kirim('POST', path, body: body);
  Future<dynamic> patch(String path, Object body) => _kirim('PATCH', path, body: body);
  Future<dynamic> put(String path, Object body) => _kirim('PUT', path, body: body);
  Future<dynamic> delete(String path) => _kirim('DELETE', path);

  Future<dynamic> _kirim(String method, String path, {Map<String, String>? query, Object? body}) async {
    var uri = Uri.parse('$baseUrl$path');
    if (query != null && query.isNotEmpty) uri = uri.replace(queryParameters: query);
    final req = http.Request(method, uri);
    if (sesi.token != null) req.headers['Authorization'] = 'Bearer ${sesi.token}';
    if (body != null) {
      req.headers['content-type'] = 'application/json';
      req.body = jsonEncode(body);
    }
    final http.Response res;
    try {
      res = await http.Response.fromStream(await _http.send(req));
    } catch (_) {
      throw const ApiException(0, 'Tidak ada koneksi. Coba lagi.');
    }
    final isi = res.body.isEmpty ? null : jsonDecode(utf8.decode(res.bodyBytes));
    if (res.statusCode == 401) {
      await sesi.keluar();
      throw const ApiException(401, 'Sesi berakhir, silakan masuk lagi');
    }
    if (res.statusCode >= 400) {
      final pesan = isi is Map && isi['message'] is String ? isi['message'] as String : 'Terjadi kesalahan (${res.statusCode})';
      throw ApiException(res.statusCode, pesan);
    }
    return isi;
  }
}
