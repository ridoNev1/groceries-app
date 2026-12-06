const apiUrl = String.fromEnvironment('API_URL', defaultValue: 'https://grocery.finna-hub.com/api');

/// https -> wss, http -> ws.
String wsUrl(String token) => '${apiUrl.replaceFirst('http', 'ws')}/ws?token=${Uri.encodeQueryComponent(token)}';
