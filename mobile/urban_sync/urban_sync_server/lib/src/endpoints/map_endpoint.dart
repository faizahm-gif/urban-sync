import 'package:serverpod/serverpod.dart';

import '../core/demo_store.dart';
import '../generated/protocol.dart';

/// Facilities, dust-control equipment and simulated air-quality readings.
class FacilityEndpoint extends Endpoint {
  Future<List<Facility>> list(Session session) async => DemoStore.instance.facilities();
}

class EquipmentEndpoint extends Endpoint {
  Future<List<Equipment>> list(Session session) async => DemoStore.instance.equipment();

  /// Records the state change. No command reaches real hardware: this only changes the record the 3D view reads.
  Future<Equipment> setState(Session session, int equipmentId, String state) async {
    if (!const {'off', 'on', 'outOfService'}.contains(state)) throw RequestRefused(message: 'Unknown equipment state.');
    final device = DemoStore.instance.equipmentById(equipmentId);
    if (device == null) throw RequestRefused(message: 'No such equipment.');
    if (device.state == 'outOfService') throw RequestRefused(message: 'This equipment is out of service.');
    device.state = state;
    return device;
  }
}

class AirQualityEndpoint extends Endpoint {
  /// Simulated readings. Every reading is labelled "simulated"; the static build has no sensors.
  Future<List<StationReading>> readings(Session session) async => DemoStore.instance.readings();
}

class AnalyticsEndpoint extends Endpoint {
  Future<AnalyticsSummary> summary(Session session) async {
    final counts = <IncidentStatus, int>{};
    for (final i in DemoStore.instance.incidents()) {
      counts[i.status] = (counts[i.status] ?? 0) + 1;
    }
    final incidents = DemoStore.instance.incidents();
    return AnalyticsSummary(
      totalReports: incidents.length,
      byStatus: [for (final entry in counts.entries) StatusCount(status: entry.key, count: entry.value)],
      isDemoData: incidents.every((i) => i.dataSource == 'simulated'),
    );
  }
}
