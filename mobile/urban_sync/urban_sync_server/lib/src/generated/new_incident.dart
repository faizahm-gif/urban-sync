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
import 'package:serverpod/serverpod.dart' as _is;

abstract class NewIncident
    implements _is.SerializableModel, _is.ProtocolSerialization {
  NewIncident._({
    required this.category,
    required this.description,
    this.address,
    required this.latitude,
    required this.longitude,
  });

  factory NewIncident({
    required String category,
    required String description,
    String? address,
    required double latitude,
    required double longitude,
  }) = _NewIncidentImpl;

  factory NewIncident.fromJson(Map<String, dynamic> jsonSerialization) {
    return NewIncident(
      category: jsonSerialization['category'] as String,
      description: jsonSerialization['description'] as String,
      address: jsonSerialization['address'] as String?,
      latitude: (jsonSerialization['latitude'] as num).toDouble(),
      longitude: (jsonSerialization['longitude'] as num).toDouble(),
    );
  }

  String category;

  String description;

  String? address;

  double latitude;

  double longitude;

  /// Returns a shallow copy of this [NewIncident]
  /// with some or all fields replaced by the given arguments.
  @_is.useResult
  NewIncident copyWith({
    String? category,
    String? description,
    String? address,
    double? latitude,
    double? longitude,
  });
  @override
  Map<String, dynamic> toJson() {
    return {
      '__className__': 'NewIncident',
      'category': category,
      'description': description,
      if (address != null) 'address': address,
      'latitude': latitude,
      'longitude': longitude,
    };
  }

  @override
  Map<String, dynamic> toJsonForProtocol() {
    return {
      '__className__': 'NewIncident',
      'category': category,
      'description': description,
      if (address != null) 'address': address,
      'latitude': latitude,
      'longitude': longitude,
    };
  }

  @override
  String toString() {
    return _is.SerializationManager.encode(this);
  }
}

class _Undefined {}

class _NewIncidentImpl extends NewIncident {
  _NewIncidentImpl({
    required String category,
    required String description,
    String? address,
    required double latitude,
    required double longitude,
  }) : super._(
         category: category,
         description: description,
         address: address,
         latitude: latitude,
         longitude: longitude,
       );

  /// Returns a shallow copy of this [NewIncident]
  /// with some or all fields replaced by the given arguments.
  @_is.useResult
  @override
  NewIncident copyWith({
    String? category,
    String? description,
    Object? address = _Undefined,
    double? latitude,
    double? longitude,
  }) {
    return NewIncident(
      category: category ?? this.category,
      description: description ?? this.description,
      address: address is String? ? address : this.address,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
    );
  }
}
