import 'package:test/test.dart';
import 'package:urban_sync_server/src/core/incident_transitions.dart';
import 'package:urban_sync_server/src/generated/protocol.dart';

void main() {
  test('a new report can be triaged, and cannot jump straight to closed', () {
    expect(refuseTransition(IncidentStatus.submitted, IncidentStatus.triaged), isNull);
    expect(refuseTransition(IncidentStatus.submitted, IncidentStatus.closed), isNotNull);
  });

  test('a closed report cannot move anywhere', () {
    for (final to in IncidentStatus.values) {
      expect(refuseTransition(IncidentStatus.closed, to), isNotNull, reason: 'closed -> ${to.name}');
    }
  });

  test('a resolved report can be reopened to action in progress', () {
    expect(refuseTransition(IncidentStatus.resolved, IncidentStatus.actionInProgress), isNull);
  });
}
