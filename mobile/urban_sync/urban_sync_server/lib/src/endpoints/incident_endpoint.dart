import 'package:serverpod/serverpod.dart';

import '../core/demo_store.dart';
import '../core/report_rules.dart';
import '../generated/protocol.dart';

/// Waste reports. Held in memory only; anyone with the server URL can read and change them (no login in the static build).
class IncidentEndpoint extends Endpoint {
  Future<List<Incident>> list(Session session) async => DemoStore.instance.incidents();

  Future<Incident> create(Session session, NewIncident input) async {
    final problem = validateNewReport(input);
    if (problem != null) throw RequestRefused(message: problem);
    return DemoStore.instance.addReport(input, DateTime.now().toUtc());
  }

  Future<Incident?> get(Session session, int incidentId) async => DemoStore.instance.incident(incidentId);

  Future<void> changeStatus(Session session, int incidentId, IncidentStatus toStatus, String reason) async {
    final error = DemoStore.instance.changeStatus(incidentId, toStatus, reason, DateTime.now().toUtc());
    if (error != null) throw RequestRefused(message: error);
  }
}
