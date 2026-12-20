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
import 'package:urban_sync_server/src/generated/protocol.dart' as _icsjrirv;
import 'status_count.dart' as _i16agoh4;

abstract class AnalyticsSummary
    implements _is.SerializableModel, _is.ProtocolSerialization {
  AnalyticsSummary._({
    required this.totalReports,
    required this.byStatus,
    required this.isDemoData,
  });

  factory AnalyticsSummary({
    required int totalReports,
    required List<_i16agoh4.StatusCount> byStatus,
    required bool isDemoData,
  }) = _AnalyticsSummaryImpl;

  factory AnalyticsSummary.fromJson(Map<String, dynamic> jsonSerialization) {
    return AnalyticsSummary(
      totalReports: jsonSerialization['totalReports'] as int,
      byStatus: _icsjrirv.Protocol().deserialize<List<_i16agoh4.StatusCount>>(
        jsonSerialization['byStatus'],
      ),
      isDemoData: _is.BoolJsonExtension.fromJson(
        jsonSerialization['isDemoData'],
      ),
    );
  }

  int totalReports;

  List<_i16agoh4.StatusCount> byStatus;

  bool isDemoData;

  /// Returns a shallow copy of this [AnalyticsSummary]
  /// with some or all fields replaced by the given arguments.
  @_is.useResult
  AnalyticsSummary copyWith({
    int? totalReports,
    List<_i16agoh4.StatusCount>? byStatus,
    bool? isDemoData,
  });
  @override
  Map<String, dynamic> toJson() {
    return {
      '__className__': 'AnalyticsSummary',
      'totalReports': totalReports,
      'byStatus': byStatus.toJson(valueToJson: (v) => v.toJson()),
      'isDemoData': isDemoData,
    };
  }

  @override
  Map<String, dynamic> toJsonForProtocol() {
    return {
      '__className__': 'AnalyticsSummary',
      'totalReports': totalReports,
      'byStatus': byStatus.toJson(valueToJson: (v) => v.toJsonForProtocol()),
      'isDemoData': isDemoData,
    };
  }

  @override
  String toString() {
    return _is.SerializationManager.encode(this);
  }
}

class _AnalyticsSummaryImpl extends AnalyticsSummary {
  _AnalyticsSummaryImpl({
    required int totalReports,
    required List<_i16agoh4.StatusCount> byStatus,
    required bool isDemoData,
  }) : super._(
         totalReports: totalReports,
         byStatus: byStatus,
         isDemoData: isDemoData,
       );

  /// Returns a shallow copy of this [AnalyticsSummary]
  /// with some or all fields replaced by the given arguments.
  @_is.useResult
  @override
  AnalyticsSummary copyWith({
    int? totalReports,
    List<_i16agoh4.StatusCount>? byStatus,
    bool? isDemoData,
  }) {
    return AnalyticsSummary(
      totalReports: totalReports ?? this.totalReports,
      byStatus: byStatus ?? this.byStatus.map((e0) => e0.copyWith()).toList(),
      isDemoData: isDemoData ?? this.isDemoData,
    );
  }
}
