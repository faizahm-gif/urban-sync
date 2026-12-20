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
import 'metric.dart' as _ibwyc90w;

abstract class StationReading
    implements _isc.SerializableModel, _isc.ProtocolSerialization {
  StationReading._({
    required this.stationId,
    required this.stationName,
    required this.metric,
    required this.value,
    required this.unit,
    required this.observedAt,
    required this.dataSource,
  });

  factory StationReading({
    required int stationId,
    required String stationName,
    required _ibwyc90w.Metric metric,
    required double value,
    required String unit,
    required DateTime observedAt,
    required String dataSource,
  }) = _StationReadingImpl;

  factory StationReading.fromJson(Map<String, dynamic> jsonSerialization) {
    return StationReading(
      stationId: jsonSerialization['stationId'] as int,
      stationName: jsonSerialization['stationName'] as String,
      metric: _ibwyc90w.Metric.fromJson(
        (jsonSerialization['metric'] as String),
      ),
      value: (jsonSerialization['value'] as num).toDouble(),
      unit: jsonSerialization['unit'] as String,
      observedAt: _isc.DateTimeJsonExtension.fromJson(
        jsonSerialization['observedAt'],
      ),
      dataSource: jsonSerialization['dataSource'] as String,
    );
  }

  int stationId;

  String stationName;

  _ibwyc90w.Metric metric;

  double value;

  String unit;

  DateTime observedAt;

  String dataSource;

  /// Returns a shallow copy of this [StationReading]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  StationReading copyWith({
    int? stationId,
    String? stationName,
    _ibwyc90w.Metric? metric,
    double? value,
    String? unit,
    DateTime? observedAt,
    String? dataSource,
  });
  @override
  Map<String, dynamic> toJson() {
    return {
      '__className__': 'StationReading',
      'stationId': stationId,
      'stationName': stationName,
      'metric': metric.toJson(),
      'value': value,
      'unit': unit,
      'observedAt': observedAt.toJson(),
      'dataSource': dataSource,
    };
  }

  @override
  Map<String, dynamic> toJsonForProtocol() {
    return {
      '__className__': 'StationReading',
      'stationId': stationId,
      'stationName': stationName,
      'metric': metric.toJson(),
      'value': value,
      'unit': unit,
      'observedAt': observedAt.toJson(),
      'dataSource': dataSource,
    };
  }

  @override
  String toString() {
    return _isc.SerializationManager.encode(this);
  }
}

class _StationReadingImpl extends StationReading {
  _StationReadingImpl({
    required int stationId,
    required String stationName,
    required _ibwyc90w.Metric metric,
    required double value,
    required String unit,
    required DateTime observedAt,
    required String dataSource,
  }) : super._(
         stationId: stationId,
         stationName: stationName,
         metric: metric,
         value: value,
         unit: unit,
         observedAt: observedAt,
         dataSource: dataSource,
       );

  /// Returns a shallow copy of this [StationReading]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  @override
  StationReading copyWith({
    int? stationId,
    String? stationName,
    _ibwyc90w.Metric? metric,
    double? value,
    String? unit,
    DateTime? observedAt,
    String? dataSource,
  }) {
    return StationReading(
      stationId: stationId ?? this.stationId,
      stationName: stationName ?? this.stationName,
      metric: metric ?? this.metric,
      value: value ?? this.value,
      unit: unit ?? this.unit,
      observedAt: observedAt ?? this.observedAt,
      dataSource: dataSource ?? this.dataSource,
    );
  }
}
