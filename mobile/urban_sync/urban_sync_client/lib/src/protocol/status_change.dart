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
import 'incident_status.dart' as _ikduxsi0;

abstract class StatusChange
    implements _isc.SerializableModel, _isc.ProtocolSerialization {
  StatusChange._({
    required this.fromStatus,
    required this.toStatus,
    required this.reason,
    required this.changedAt,
  });

  factory StatusChange({
    required _ikduxsi0.IncidentStatus fromStatus,
    required _ikduxsi0.IncidentStatus toStatus,
    required String reason,
    required DateTime changedAt,
  }) = _StatusChangeImpl;

  factory StatusChange.fromJson(Map<String, dynamic> jsonSerialization) {
    return StatusChange(
      fromStatus: _ikduxsi0.IncidentStatus.fromJson(
        (jsonSerialization['fromStatus'] as String),
      ),
      toStatus: _ikduxsi0.IncidentStatus.fromJson(
        (jsonSerialization['toStatus'] as String),
      ),
      reason: jsonSerialization['reason'] as String,
      changedAt: _isc.DateTimeJsonExtension.fromJson(
        jsonSerialization['changedAt'],
      ),
    );
  }

  _ikduxsi0.IncidentStatus fromStatus;

  _ikduxsi0.IncidentStatus toStatus;

  String reason;

  DateTime changedAt;

  /// Returns a shallow copy of this [StatusChange]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  StatusChange copyWith({
    _ikduxsi0.IncidentStatus? fromStatus,
    _ikduxsi0.IncidentStatus? toStatus,
    String? reason,
    DateTime? changedAt,
  });
  @override
  Map<String, dynamic> toJson() {
    return {
      '__className__': 'StatusChange',
      'fromStatus': fromStatus.toJson(),
      'toStatus': toStatus.toJson(),
      'reason': reason,
      'changedAt': changedAt.toJson(),
    };
  }

  @override
  Map<String, dynamic> toJsonForProtocol() {
    return {
      '__className__': 'StatusChange',
      'fromStatus': fromStatus.toJson(),
      'toStatus': toStatus.toJson(),
      'reason': reason,
      'changedAt': changedAt.toJson(),
    };
  }

  @override
  String toString() {
    return _isc.SerializationManager.encode(this);
  }
}

class _StatusChangeImpl extends StatusChange {
  _StatusChangeImpl({
    required _ikduxsi0.IncidentStatus fromStatus,
    required _ikduxsi0.IncidentStatus toStatus,
    required String reason,
    required DateTime changedAt,
  }) : super._(
         fromStatus: fromStatus,
         toStatus: toStatus,
         reason: reason,
         changedAt: changedAt,
       );

  /// Returns a shallow copy of this [StatusChange]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  @override
  StatusChange copyWith({
    _ikduxsi0.IncidentStatus? fromStatus,
    _ikduxsi0.IncidentStatus? toStatus,
    String? reason,
    DateTime? changedAt,
  }) {
    return StatusChange(
      fromStatus: fromStatus ?? this.fromStatus,
      toStatus: toStatus ?? this.toStatus,
      reason: reason ?? this.reason,
      changedAt: changedAt ?? this.changedAt,
    );
  }
}
