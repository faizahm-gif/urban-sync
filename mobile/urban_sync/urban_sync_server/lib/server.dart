import 'dart:io';


import 'src/generated/serverpod.dart';
import 'src/web/web_api.dart';

/// Urban Sync server: no database, no cloud storage. It serves the built React web app (web/site) and the /api routes it calls.
void run(List<String> args) async {
  final pod = Serverpod(args);
  registerWebApi(pod.webServer);
  pod.webServer.addRoute(SpaRoute(Directory('web/site'), fallback: File('web/site/index.html')), '/');
  await pod.start();
}
