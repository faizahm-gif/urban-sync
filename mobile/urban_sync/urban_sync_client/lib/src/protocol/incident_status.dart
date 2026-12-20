/* AUTOMATICALLY GENERATED CODE DO NOT MODIFY */
/*   To generate run: "serverpod generate"    */

// ignore_for_file: implementation_imports
// ignore_for_file: library_private_types_in_public_api
// ignore_for_file: non_constant_identifier_names
// ignore_for_file: public_member_api_docs
// ignore_for_file: type_literal_in_constant_pattern
// ignore_for_file: use_super_parameters
// ignore_for_file: invalid_use_of_internal_member

// ignore_for_file: no_leading_underscores_for_library_prefixes
import 'package:serverpod_client/serverpod_client.dart' as _isc;

enum IncidentStatus implements _isc.SerializableModel {
  submitted,
  triaged,
  underReview,
  assigned,
  actionInProgress,
  resolved,
  rejected,
  duplicate,
  closed;

  static IncidentStatus fromJson(String name) {
    switch (name) {
      case 'submitted':
        return IncidentStatus.submitted;
      case 'triaged':
        return IncidentStatus.triaged;
      case 'underReview':
        return IncidentStatus.underReview;
      case 'assigned':
        return IncidentStatus.assigned;
      case 'actionInProgress':
        return IncidentStatus.actionInProgress;
      case 'resolved':
        return IncidentStatus.resolved;
      case 'rejected':
        return IncidentStatus.rejected;
      case 'duplicate':
        return IncidentStatus.duplicate;
      case 'closed':
        return IncidentStatus.closed;
      default:
        throw ArgumentError(
          'Value "$name" cannot be converted to "IncidentStatus"',
        );
    }
  }

  @override
  String toJson() => name;

  @override
  String toString() => name;
}
