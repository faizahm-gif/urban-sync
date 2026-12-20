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

abstract class Equipment
    implements _isc.SerializableModel, _isc.ProtocolSerialization {
  Equipment._({
    required this.equipmentId,
    required this.name,
    required this.kind,
    required this.state,
    required this.latitude,
    required this.longitude,
    required this.dataSource,
  });

  factory Equipment({
    required int equipmentId,
    required String name,
    required String kind,
    required String state,
    required double latitude,
    required double longitude,
    required String dataSource,
  }) = _EquipmentImpl;

  factory Equipment.fromJson(Map<String, dynamic> jsonSerialization) {
    return Equipment(
      equipmentId: jsonSerialization['equipmentId'] as int,
      name: jsonSerialization['name'] as String,
      kind: jsonSerialization['kind'] as String,
      state: jsonSerialization['state'] as String,
      latitude: (jsonSerialization['latitude'] as num).toDouble(),
      longitude: (jsonSerialization['longitude'] as num).toDouble(),
      dataSource: jsonSerialization['dataSource'] as String,
    );
  }

  int equipmentId;

  String name;

  String kind;

  String state;

  double latitude;

  double longitude;

  String dataSource;

  /// Returns a shallow copy of this [Equipment]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  Equipment copyWith({
    int? equipmentId,
    String? name,
    String? kind,
    String? state,
    double? latitude,
    double? longitude,
    String? dataSource,
  });
  @override
  Map<String, dynamic> toJson() {
    return {
      '__className__': 'Equipment',
      'equipmentId': equipmentId,
      'name': name,
      'kind': kind,
      'state': state,
      'latitude': latitude,
      'longitude': longitude,
      'dataSource': dataSource,
    };
  }

  @override
  Map<String, dynamic> toJsonForProtocol() {
    return {
      '__className__': 'Equipment',
      'equipmentId': equipmentId,
      'name': name,
      'kind': kind,
      'state': state,
      'latitude': latitude,
      'longitude': longitude,
      'dataSource': dataSource,
    };
  }

  @override
  String toString() {
    return _isc.SerializationManager.encode(this);
  }
}

class _EquipmentImpl extends Equipment {
  _EquipmentImpl({
    required int equipmentId,
    required String name,
    required String kind,
    required String state,
    required double latitude,
    required double longitude,
    required String dataSource,
  }) : super._(
         equipmentId: equipmentId,
         name: name,
         kind: kind,
         state: state,
         latitude: latitude,
         longitude: longitude,
         dataSource: dataSource,
       );

  /// Returns a shallow copy of this [Equipment]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  @override
  Equipment copyWith({
    int? equipmentId,
    String? name,
    String? kind,
    String? state,
    double? latitude,
    double? longitude,
    String? dataSource,
  }) {
    return Equipment(
      equipmentId: equipmentId ?? this.equipmentId,
      name: name ?? this.name,
      kind: kind ?? this.kind,
      state: state ?? this.state,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      dataSource: dataSource ?? this.dataSource,
    );
  }
}
