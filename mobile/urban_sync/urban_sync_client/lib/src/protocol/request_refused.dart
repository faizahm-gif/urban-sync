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

abstract class RequestRefused
    implements
        _isc.SerializableException,
        _isc.SerializableModel,
        _isc.ProtocolSerialization {
  RequestRefused._({required this.message});

  factory RequestRefused({required String message}) = _RequestRefusedImpl;

  factory RequestRefused.fromJson(Map<String, dynamic> jsonSerialization) {
    return RequestRefused(message: jsonSerialization['message'] as String);
  }

  String message;

  /// Returns a shallow copy of this [RequestRefused]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  RequestRefused copyWith({String? message});
  @override
  Map<String, dynamic> toJson() {
    return {
      '__className__': 'RequestRefused',
      'message': message,
    };
  }

  @override
  Map<String, dynamic> toJsonForProtocol() {
    return {
      '__className__': 'RequestRefused',
      'message': message,
    };
  }

  @override
  String toString() {
    return 'RequestRefused(message: $message)';
  }
}

class _RequestRefusedImpl extends RequestRefused {
  _RequestRefusedImpl({required String message}) : super._(message: message);

  /// Returns a shallow copy of this [RequestRefused]
  /// with some or all fields replaced by the given arguments.
  @_isc.useResult
  @override
  RequestRefused copyWith({String? message}) {
    return RequestRefused(message: message ?? this.message);
  }
}
