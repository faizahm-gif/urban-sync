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
import 'waste_category.dart' as _i1qhwhvs;

abstract class Facility
    implements _isc.SerializableModel, _isc.ProtocolSerialization {
  Facility._({
    required this.facilityId,
    required this.name,
    required this.type,
    required this.acceptedCategories,
    required this.verified,
    required this.latitude,
    required this.longitude,
    required this.dataSource,
  });

  factory Facility({
    required int facilityId,
    required String name,
    required String type,
    required List<_i1qhwhvs.WasteCategory> acceptedCategories,
    required bool verified,
    required double latitude,
    required double longitude,
    required String dataSource,
  }) = _FacilityImpl;

  factory Facility.fromJson(Map<String, dynamic> jsonSerialization) {
    return Facility(
      facilityId: jsonSerialization['facilityId'] as int,
      name: jsonSerialization['name'] as String,
      type: jsonSerialization['type'] as String,
      acceptedCategories: _it3yxowg.Protocol()
          .deserialize<List<_i1qhwhvs.WasteCategory>>(
            jsonSerialization['acceptedCategories'],
          ),
      verified: _isc.BoolJsonExtension.fromJson(jsonSerialization['verified']),
      latitude: (jsonSerialization['latitude'] as num).toDouble(),
      longitude: (jsonSerialization['longitude'] as num).toDouble(),
      dataSource: jsonSerialization['dataSource'] as String,
    );
  }

  int facilityId;

  String name;

  String type;

  List<_i1qhwhvs.WasteCategory> acceptedCategories;

  bool verified;

  double latitude;

  double longitude;

  String dataSource;

  /// Returns a shallow copy of this [Facility]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  Facility copyWith({
    int? facilityId,
    String? name,
    String? type,
    List<_i1qhwhvs.WasteCategory>? acceptedCategories,
    bool? verified,
    double? latitude,
    double? longitude,
    String? dataSource,
  });
  @override
  Map<String, dynamic> toJson() {
    return {
      '__className__': 'Facility',
      'facilityId': facilityId,
      'name': name,
      'type': type,
      'acceptedCategories': acceptedCategories.toJson(
        valueToJson: (v) => v.toJson(),
      ),
      'verified': verified,
      'latitude': latitude,
      'longitude': longitude,
      'dataSource': dataSource,
    };
  }

  @override
  Map<String, dynamic> toJsonForProtocol() {
    return {
      '__className__': 'Facility',
      'facilityId': facilityId,
      'name': name,
      'type': type,
      'acceptedCategories': acceptedCategories.toJson(
        valueToJson: (v) => v.toJson(),
      ),
      'verified': verified,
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

class _FacilityImpl extends Facility {
  _FacilityImpl({
    required int facilityId,
    required String name,
    required String type,
    required List<_i1qhwhvs.WasteCategory> acceptedCategories,
    required bool verified,
    required double latitude,
    required double longitude,
    required String dataSource,
  }) : super._(
         facilityId: facilityId,
         name: name,
         type: type,
         acceptedCategories: acceptedCategories,
         verified: verified,
         latitude: latitude,
         longitude: longitude,
         dataSource: dataSource,
       );

  /// Returns a shallow copy of this [Facility]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  @override
  Facility copyWith({
    int? facilityId,
    String? name,
    String? type,
    List<_i1qhwhvs.WasteCategory>? acceptedCategories,
    bool? verified,
    double? latitude,
    double? longitude,
    String? dataSource,
  }) {
    return Facility(
      facilityId: facilityId ?? this.facilityId,
      name: name ?? this.name,
      type: type ?? this.type,
      acceptedCategories:
          acceptedCategories ??
          this.acceptedCategories.map((e0) => e0).toList(),
      verified: verified ?? this.verified,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      dataSource: dataSource ?? this.dataSource,
    );
  }
}
