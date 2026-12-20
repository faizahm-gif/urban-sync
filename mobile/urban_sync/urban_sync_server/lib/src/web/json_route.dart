import 'dart:convert';
import 'dart:async';

import 'package:serverpod/serverpod.dart';

/// A plain HTTP route on the web server. Its handler gets the request and returns the response.
class JsonRoute extends Route {
  JsonRoute({required this.handler, required super.path, super.methods});

  final FutureOr<Result> Function(Request request) handler;

  @override
  FutureOr<Result> handleCall(Session session, Request request) => handler(request);
}

/// A JSON response with status 200.
Response jsonOk(Object? data) => Response.ok(body: Body.fromString(jsonEncode(data), mimeType: MimeType.json));

/// A JSON error with the given status and a readable message, as the web app expects (`{message}`).
Response jsonError(int status, String message) =>
    Response(status, body: Body.fromString(jsonEncode({'message': message}), mimeType: MimeType.json));
