import 'dart:async';
import 'dart:convert';

import 'package:serverpod/serverpod.dart';

import '../core/demo_store.dart';
import '../core/incident_transitions.dart';
import '../core/report_rules.dart';
import '../generated/protocol.dart';
import 'json_route.dart';

/// The `/api` routes the React web app calls, with the JSON shapes in frontend/src/features (incident/waste-report.ts,
/// map/air-quality.ts). Served by the Serverpod web server, so the app and its data share one origin.
void registerWebApi(WebServer server) {
  server.addRoute(JsonRoute(path: '/', methods: {Method.get, Method.post}, handler: _reportsOrCreate), '/api/incidents');
  server.addRoute(JsonRoute(path: '/', methods: {Method.get}, handler: _reportDetail), '/api/incidents/:incidentId');
  server.addRoute(JsonRoute(path: '/', methods: {Method.post}, handler: _changeStatus), '/api/incidents/:incidentId/status');
  server.addRoute(JsonRoute(path: '/', methods: {Method.get}, handler: (_) => jsonOk(_airQuality())), '/api/aqi');
}

FutureOr<Result> _reportsOrCreate(Request request) {
  if (request.method == Method.post) return _createReport(request);
  return jsonOk(_reports());
}

FutureOr<Result> _createReport(Request request) async {
  final body = jsonDecode(await request.readAsString()) as Map<String, dynamic>;
  final location = body['location'] as Map<String, dynamic>? ?? const {};
  final coordinates = (location['coordinates'] as List?) ?? const [];
  if (coordinates.length != 2) return jsonError(400, 'Add a location: use your current location or pick a spot on the map.');
  final input = NewIncident(
    category: body['category'] as String? ?? '',
    description: body['description'] as String? ?? '',
    address: body['address'] as String?,
    longitude: (coordinates[0] as num).toDouble(),
    latitude: (coordinates[1] as num).toDouble(),
  );
  final problem = validateNewReport(input);
  if (problem != null) return jsonError(400, problem);
  final saved = DemoStore.instance.addReport(input, DateTime.now().toUtc());
  return jsonOk(_reportJson(saved));
}

FutureOr<Result> _reportDetail(Request request) {
  final incident = _find(request);
  if (incident == null) return jsonError(410, 'No such report. Reports reset when the server restarts.');
  return jsonOk(_detailJson(incident));
}

FutureOr<Result> _changeStatus(Request request) async {
  final incident = _find(request);
  if (incident == null) return jsonError(410, 'No such report. Reports reset when the server restarts.');
  final body = jsonDecode(await request.readAsString()) as Map<String, dynamic>;
  final target = IncidentStatus.values.where((s) => s.name == body['toStatus']).firstOrNull;
  if (target == null) return jsonError(400, 'Unknown status.');
  final error = DemoStore.instance.changeStatus(incident.incidentId, target, body['reason'] as String? ?? '', DateTime.now().toUtc());
  if (error != null) return jsonError(400, error);
  return jsonOk(_detailJson(incident));
}

const _incidentIdParam = PathParam<String>(#incidentId, _asIs);
String _asIs(String value) => value;

Incident? _find(Request request) {
  final id = int.tryParse(request.pathParameters.get(_incidentIdParam));
  return id == null ? null : DemoStore.instance.incident(id);
}

List<Map<String, dynamic>> _reports() => [for (final i in DemoStore.instance.incidents()) _reportJson(i)];

Map<String, dynamic> _reportJson(Incident i) {
  final latest = i.history.isEmpty ? null : i.history.last;
  return {
    'incidentId': '${i.incidentId}',
    'reportId': i.reportId,
    'reporterId': null,
    'category': i.category,
    'description': i.description,
    'location': {
      'coordinates': [i.longitude, i.latitude],
      'source': 'manualPin',
      'accuracyMetres': null,
    },
    'address': i.address,
    'photos': <Map<String, dynamic>>[],
    'status': i.status.name,
    'latestRemark': latest?.reason,
    'createdAt': i.reportedAt.toIso8601String(),
    'updatedAt': (latest?.changedAt ?? i.reportedAt).toIso8601String(),
  };
}

Map<String, dynamic> _detailJson(Incident i) => {
      ..._reportJson(i),
      'photos': <Map<String, dynamic>>[],
      'history': [
        for (final h in i.history)
          {'fromStatus': h.fromStatus.name, 'toStatus': h.toStatus.name, 'reason': h.reason, 'changedAt': h.changedAt.toIso8601String()},
      ],
      'allowedTransitions': [for (final s in incidentTransitions[i.status]!) s.name],
    };

/// Simulated readings grouped by station, in the shape of GET /api/aqi. Labelled as simulated: there are no sensors.
Map<String, dynamic> _airQuality() {
  final stations = <int, Map<String, dynamic>>{};
  for (final r in DemoStore.instance.readings()) {
    final station = stations.putIfAbsent(
      r.stationId,
      () => {
        'status': 'ok',
        'stationId': '${r.stationId}',
        'name': r.stationName,
        'location': {'type': 'Point', 'coordinates': DemoStore.stationCoordinates[r.stationId]},
        'aqi': null,
        'pm25': null,
        'pm10': null,
        'dominantPollutant': null,
        'observedAt': r.observedAt.toIso8601String(),
        'fetchedAt': r.observedAt.toIso8601String(),
        'stale': false,
      },
    );
    station[r.metric == Metric.pm25 ? 'pm25' : 'pm10'] = r.value;
  }
  return {
    'stations': stations.values.toList(),
    'refreshedAt': DateTime.now().toUtc().toIso8601String(),
    'dataSource': 'simulated',
    'scale': 'simulated',
    'attribution': 'Simulated demo feed. No sensors are connected.',
  };
}
