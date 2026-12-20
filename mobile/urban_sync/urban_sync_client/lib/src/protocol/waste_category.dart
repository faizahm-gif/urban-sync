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

enum WasteCategory implements _isc.SerializableModel {
  concreteRubble,
  brickCeramic,
  metal,
  wood,
  plastic,
  mixedCd,
  eWaste,
  unknown;

  static WasteCategory fromJson(String name) {
    switch (name) {
      case 'concreteRubble':
        return WasteCategory.concreteRubble;
      case 'brickCeramic':
        return WasteCategory.brickCeramic;
      case 'metal':
        return WasteCategory.metal;
      case 'wood':
        return WasteCategory.wood;
      case 'plastic':
        return WasteCategory.plastic;
      case 'mixedCd':
        return WasteCategory.mixedCd;
      case 'eWaste':
        return WasteCategory.eWaste;
      case 'unknown':
        return WasteCategory.unknown;
      default:
        throw ArgumentError(
          'Value "$name" cannot be converted to "WasteCategory"',
        );
    }
  }

  @override
  String toJson() => name;

  @override
  String toString() => name;
}
