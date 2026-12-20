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
import 'package:urban_sync_client/src/protocol/protocol.dart' as _it3yxowg;
import 'incident_status.dart' as _ikduxsi0;
import 'status_change.dart' as _i1nisckr;

abstract class Incident
    implements _isc.SerializableModel, _isc.ProtocolSerialization {
  Incident._({
    required this.incidentId,
    required this.reportId,
    required this.category,
    required this.description,
    this.address,
    required this.status,
    required this.latitude,
    required this.longitude,
    required this.dataSource,
    required this.reportedAt,
    required this.history,
  });

  factory Incident({
    required int incidentId,
    required String reportId,
    required String category,
    required String description,
    String? address,
    required _ikduxsi0.IncidentStatus status,
    required double latitude,
    required double longitude,
    required String dataSource,
    required DateTime reportedAt,
    required List<_i1nisckr.StatusChange> history,
  }) = _IncidentImpl;

  factory Incident.fromJson(Map<String, dynamic> jsonSerialization) {
    return Incident(
      incidentId: jsonSerialization['incidentId'] as int,
      reportId: jsonSerialization['reportId'] as String,
      category: jsonSerialization['category'] as String,
      description: jsonSerialization['description'] as String,
      address: jsonSerialization['address'] as String?,
      status: _ikduxsi0.IncidentStatus.fromJson(
        (jsonSerialization['status'] as String),
      ),
      latitude: (jsonSerialization['latitude'] as num).toDouble(),
      longitude: (jsonSerialization['longitude'] as num).toDouble(),
      dataSource: jsonSerialization['dataSource'] as String,
      reportedAt: _isc.DateTimeJsonExtension.fromJson(
        jsonSerialization['reportedAt'],
      ),
      history: _it3yxowg.Protocol().deserialize<List<_i1nisckr.StatusChange>>(
        jsonSerialization['history'],
      ),
    );
  }

  int incidentId;

  String reportId;

  String category;

  String description;

  String? address;

  _ikduxsi0.IncidentStatus status;

  double latitude;

  double longitude;

  String dataSource;

  DateTime reportedAt;

  List<_i1nisckr.StatusChange> history;

  /// Returns a shallow copy of this [Incident]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  Incident copyWith({
    int? incidentId,
    String? reportId,
    String? category,
    String? description,
    String? address,
    _ikduxsi0.IncidentStatus? status,
    double? latitude,
    double? longitude,
    String? dataSource,
    DateTime? reportedAt,
    List<_i1nisckr.StatusChange>? history,
  });
  @override
  Map<String, dynamic> toJson() {
    return {
      '__className__': 'Incident',
      'incidentId': incidentId,
      'reportId': reportId,
      'category': category,
      'description': description,
      if (address != null) 'address': address,
      'status': status.toJson(),
      'latitude': latitude,
      'longitude': longitude,
      'dataSource': dataSource,
      'reportedAt': reportedAt.toJson(),
      'history': history.toJson(valueToJson: (v) => v.toJson()),
    };
  }

  @override
  Map<String, dynamic> toJsonForProtocol() {
    return {
      '__className__': 'Incident',
      'incidentId': incidentId,
      'reportId': reportId,
      'category': category,
      'description': description,
      if (address != null) 'address': address,
      'status': status.toJson(),
      'latitude': latitude,
      'longitude': longitude,
      'dataSource': dataSource,
      'reportedAt': reportedAt.toJson(),
      'history': history.toJson(valueToJson: (v) => v.toJsonForProtocol()),
    };
  }

  @override
  String toString() {
    return _isc.SerializationManager.encode(this);
  }
}

class _Undefined {}

class _IncidentImpl extends Incident {
  _IncidentImpl({
    required int incidentId,
    required String reportId,
    required String category,
    required String description,
    String? address,
    required _ikduxsi0.IncidentStatus status,
    required double latitude,
    required double longitude,
    required String dataSource,
    required DateTime reportedAt,
    required List<_i1nisckr.StatusChange> history,
  }) : super._(
         incidentId: incidentId,
         reportId: reportId,
         category: category,
         description: description,
         address: address,
         status: status,
         latitude: latitude,
         longitude: longitude,
         dataSource: dataSource,
         reportedAt: reportedAt,
         history: history,
       );

  /// Returns a shallow copy of this [Incident]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  @override
  Incident copyWith({
    int? incidentId,
    String? reportId,
    String? category,
    String? description,
    Object? address = _Undefined,
    _ikduxsi0.IncidentStatus? status,
    double? latitude,
    double? longitude,
    String? dataSource,
    DateTime? reportedAt,
    List<_i1nisckr.StatusChange>? history,
  }) {
    return Incident(
      incidentId: incidentId ?? this.incidentId,
      reportId: reportId ?? this.reportId,
      category: category ?? this.category,
      description: description ?? this.description,
      address: address is String? ? address : this.address,
      status: status ?? this.status,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      dataSource: dataSource ?? this.dataSource,
      reportedAt: reportedAt ?? this.reportedAt,
      history: history ?? this.history.map((e0) => e0.copyWith()).toList(),
    );
  }
}
