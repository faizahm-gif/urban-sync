import '../generated/protocol.dart';

/// Which status a report may move to from each status (AGENTS.md section 7). Ported from backend/src/incident/incident-transitions.ts.
const Map<IncidentStatus, Set<IncidentStatus>> incidentTransitions = {
  IncidentStatus.submitted: {IncidentStatus.triaged, IncidentStatus.rejected, IncidentStatus.duplicate},
  IncidentStatus.triaged: {IncidentStatus.underReview, IncidentStatus.rejected, IncidentStatus.duplicate},
  IncidentStatus.underReview: {IncidentStatus.assigned, IncidentStatus.rejected, IncidentStatus.duplicate},
  IncidentStatus.assigned: {IncidentStatus.actionInProgress},
  IncidentStatus.actionInProgress: {IncidentStatus.resolved, IncidentStatus.assigned},
  IncidentStatus.resolved: {IncidentStatus.closed, IncidentStatus.actionInProgress},
  IncidentStatus.rejected: {IncidentStatus.closed},
  IncidentStatus.duplicate: {IncidentStatus.closed},
  IncidentStatus.closed: {},
};

/// Returns null when the move is allowed, or the reason it is refused.
String? refuseTransition(IncidentStatus from, IncidentStatus to) {
  if (incidentTransitions[from]!.contains(to)) return null;
  return 'A report cannot move from ${from.name} to ${to.name}.';
}
