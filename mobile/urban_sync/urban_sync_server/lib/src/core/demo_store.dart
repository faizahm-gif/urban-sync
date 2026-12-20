import '../generated/protocol.dart';
import 'incident_transitions.dart';

/// All data for the static build, held in memory. Nothing is saved: a restart brings back the seed.
/// Seed values come from frontend/src/features/twin/mock/simulatedScene.ts and are labelled "simulated".
class DemoStore {
  DemoStore._() {
    _incidents.addAll([
      _seedIncident(1, 'construction', 'Pile of broken concrete dumped on the footpath.', IncidentStatus.submitted, 17.5132, 78.4561),
      _seedIncident(2, 'eWaste', 'Old monitors and cables left beside a drain.', IncidentStatus.underReview, 17.5098, 78.4612),
      _seedIncident(3, 'roadsideDumping', 'Mixed demolition debris raising dust near a site gate.', IncidentStatus.actionInProgress, 17.5175, 78.449),
    ]);
    _facilities.add(
      Facility(
        facilityId: 1,
        name: 'GHMC C&D Recycling Plant, Jeedimetla',
        type: 'cdProcessor',
        acceptedCategories: [WasteCategory.concreteRubble, WasteCategory.brickCeramic, WasteCategory.mixedCd],
        verified: false,
        latitude: 17.524,
        longitude: 78.452,
        dataSource: 'simulated',
      ),
    );
    _equipment.addAll([
      Equipment(equipmentId: 1, name: 'Sprinkler, Jeedimetla gate', kind: 'sprinkler', state: 'off', latitude: 17.5150, longitude: 78.4550, dataSource: 'simulated'),
      Equipment(equipmentId: 2, name: 'Misting cannon, Kandi road', kind: 'misting', state: 'off', latitude: 17.5110, longitude: 78.4600, dataSource: 'simulated'),
    ]);
    _readings.addAll([
      StationReading(stationId: 1, stationName: 'Simulated station A', metric: Metric.pm25, value: 74, unit: 'µg/m³', observedAt: _seedTime, dataSource: 'simulated'),
      StationReading(stationId: 1, stationName: 'Simulated station A', metric: Metric.pm10, value: 132, unit: 'µg/m³', observedAt: _seedTime, dataSource: 'simulated'),
      StationReading(stationId: 2, stationName: 'Simulated station B', metric: Metric.pm25, value: 41, unit: 'µg/m³', observedAt: _seedTime, dataSource: 'simulated'),
      StationReading(stationId: 2, stationName: 'Simulated station B', metric: Metric.pm10, value: 88, unit: 'µg/m³', observedAt: _seedTime, dataSource: 'simulated'),
    ]);
  }

  static final DemoStore instance = DemoStore._();

  /// Longitude, latitude of each simulated station.
  static const Map<int, List<double>> stationCoordinates = {
    1: [78.45, 17.52],
    2: [78.46, 17.50],
  };

  static final DateTime _seedTime = DateTime.utc(2026, 12, 20, 10);
  final List<Incident> _incidents = [];
  final List<Facility> _facilities = [];
  final List<Equipment> _equipment = [];
  final List<StationReading> _readings = [];
  int _nextIncidentId = 100;

  static Incident _seedIncident(int id, String category, String description, IncidentStatus status, double lat, double lng) => Incident(
        incidentId: id,
        reportId: 'SEED-$id',
        category: category,
        description: description,
        status: status,
        latitude: lat,
        longitude: lng,
        dataSource: 'simulated',
        reportedAt: _seedTime,
        history: [],
      );

  List<Incident> incidents() => List.unmodifiable(_incidents);
  List<Facility> facilities() => List.unmodifiable(_facilities);
  List<Equipment> equipment() => List.unmodifiable(_equipment);
  List<StationReading> readings() => List.unmodifiable(_readings);

  Incident? incident(int incidentId) {
    for (final i in _incidents) {
      if (i.incidentId == incidentId) return i;
    }
    return null;
  }

  Incident addReport(NewIncident input, DateTime now) {
    final id = _nextIncidentId++;
    final report = Incident(
      incidentId: id,
      reportId: 'WR-${id.toRadixString(16).toUpperCase().padLeft(6, '0')}',
      category: input.category,
      address: input.address,
      description: input.description,
      status: IncidentStatus.submitted,
      latitude: input.latitude,
      longitude: input.longitude,
      dataSource: 'reported',
      reportedAt: now,
      history: [],
    );
    _incidents.add(report);
    return report;
  }

  /// Applies a status move after checking the transition table. Returns an error message, or null on success.
  String? changeStatus(int incidentId, IncidentStatus to, String reason, DateTime now) {
    final report = incident(incidentId);
    if (report == null) return 'No such report.';
    final refusal = refuseTransition(report.status, to);
    if (refusal != null) return refusal;
    report.history.add(StatusChange(fromStatus: report.status, toStatus: to, reason: reason, changedAt: now));
    report.status = to;
    return null;
  }

  Equipment? equipmentById(int equipmentId) {
    for (final e in _equipment) {
      if (e.equipmentId == equipmentId) return e;
    }
    return null;
  }
}
