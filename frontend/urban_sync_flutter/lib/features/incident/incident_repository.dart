import 'incident.dart';

/// Data boundary for reports. A Serverpod implementation will replace the
/// in-memory one.
abstract interface class IncidentRepository {
  Future<Incident> create({
    required String address,
    required String description,
  });

  /// Newest first.
  Future<List<Incident>> list();
}

/// Keeps reports until the app is closed or reloaded.
class InMemoryIncidentRepository implements IncidentRepository {
  final _incidents = <Incident>[];

  @override
  Future<Incident> create({
    required String address,
    required String description,
  }) async {
    final incident = Incident(
      incidentId: 'DEMO-${_incidents.length + 1}',
      address: address,
      description: description,
    );
    _incidents.insert(0, incident);
    return incident;
  }

  @override
  Future<List<Incident>> list() async => List.unmodifiable(_incidents);
}
