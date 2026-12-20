/* AUTOMATICALLY GENERATED CODE DO NOT MODIFY */
/*   To generate run: "serverpod generate"    */

// ignore_for_file: implementation_imports
// ignore_for_file: library_private_types_in_public_api
// ignore_for_file: non_constant_identifier_names
// ignore_for_file: public_member_api_docs
// ignore_for_file: type_literal_in_constant_pattern
// ignore_for_file: use_super_parameters
// ignore_for_file: invalid_use_of_internal_member
// ignore_for_file: dead_code, unnecessary_type_check

// ignore_for_file: no_leading_underscores_for_library_prefixes
import 'package:serverpod_client/serverpod_client.dart' as _isc;
import 'package:urban_sync_client/src/protocol/equipment.dart' as _iykxx8fp;
import 'package:urban_sync_client/src/protocol/facility.dart' as _irgf2i0u;
import 'package:urban_sync_client/src/protocol/incident.dart' as _ittweglz;
import 'package:urban_sync_client/src/protocol/reading.dart' as _ig350umh;
import 'analytics_summary.dart' as _imwg2wcc;
import 'equipment.dart' as _i9irom97;
import 'facility.dart' as _idy94rvk;
import 'incident.dart' as _iy4wsyyx;
import 'incident_status.dart' as _ikduxsi0;
import 'metric.dart' as _ibwyc90w;
import 'new_incident.dart' as _isbeed0s;
import 'reading.dart' as _i80zs86k;
import 'request_refused.dart' as _ixpma787;
import 'status_change.dart' as _i1nisckr;
import 'status_count.dart' as _i16agoh4;
import 'waste_category.dart' as _i1qhwhvs;
export 'analytics_summary.dart';
export 'equipment.dart';
export 'facility.dart';
export 'incident.dart';
export 'incident_status.dart';
export 'metric.dart';
export 'new_incident.dart';
export 'reading.dart';
export 'request_refused.dart';
export 'status_change.dart';
export 'status_count.dart';
export 'waste_category.dart';
export 'client.dart';

class Protocol extends _isc.SerializationManager
    implements _isc.ProtocolDeserializationProvider {
  Protocol._();

  factory Protocol() => _instance;

  static final Protocol _instance = Protocol._();

  @override
  _isc.ProtocolDeserialization get deserializationMetadata =>
      _isc.ProtocolDeserialization.cached(
        this,
        types: const [
          _isc.getType<_imwg2wcc.AnalyticsSummary>,
          _isc.getType<_i9irom97.Equipment>,
          _isc.getType<_idy94rvk.Facility>,
          _isc.getType<_iy4wsyyx.Incident>,
          _isc.getType<_ikduxsi0.IncidentStatus>,
          _isc.getType<_ibwyc90w.Metric>,
          _isc.getType<_isbeed0s.NewIncident>,
          _isc.getType<_i80zs86k.StationReading>,
          _isc.getType<_ixpma787.RequestRefused>,
          _isc.getType<_i1nisckr.StatusChange>,
          _isc.getType<_i16agoh4.StatusCount>,
          _isc.getType<_i1qhwhvs.WasteCategory>,
          _isc.getType<_imwg2wcc.AnalyticsSummary?>,
          _isc.getType<_i9irom97.Equipment?>,
          _isc.getType<_idy94rvk.Facility?>,
          _isc.getType<_iy4wsyyx.Incident?>,
          _isc.getType<_ikduxsi0.IncidentStatus?>,
          _isc.getType<_ibwyc90w.Metric?>,
          _isc.getType<_isbeed0s.NewIncident?>,
          _isc.getType<_i80zs86k.StationReading?>,
          _isc.getType<_ixpma787.RequestRefused?>,
          _isc.getType<_i1nisckr.StatusChange?>,
          _isc.getType<_i16agoh4.StatusCount?>,
          _isc.getType<_i1qhwhvs.WasteCategory?>,
          _isc.getType<List<_i16agoh4.StatusCount>>,
          _isc.getType<List<_i1qhwhvs.WasteCategory>>,
          _isc.getType<List<_i1nisckr.StatusChange>>,
          _isc.getType<List<_ittweglz.Incident>>,
          _isc.getType<List<_irgf2i0u.Facility>>,
          _isc.getType<List<_iykxx8fp.Equipment>>,
          _isc.getType<List<_ig350umh.StationReading>>,
        ],
        modules: const [],
        classNames: const [
          'AnalyticsSummary',
          'Equipment',
          'Facility',
          'Incident',
          'IncidentStatus',
          'Metric',
          'NewIncident',
          'StationReading',
          'RequestRefused',
          'StatusChange',
          'StatusCount',
          'WasteCategory',
        ],
      );

  static String? getClassNameFromObjectJson(dynamic data) =>
      _isc.ProtocolDeserialization.readClassName(data);

  @override
  T deserialize<T>(
    dynamic data, [
    Type? t,
  ]) {
    t ??= T;
    final rawDataClassName = _isc.ProtocolDeserialization.readClassName(data);
    final dataClassName = rawDataClassName;
    if (dataClassName != null && dataClassName != getClassNameForType(t)) {
      try {
        return deserializeByClassName({
          'className': dataClassName,
          'data': data,
        });
      } on _isc.DeserializationClassNameNotFoundException catch (_) {
        // If the className is not recognized (e.g., older client receiving
        // data with a new subtype), fall back to deserializing without the
        // className, using the expected type T.
      }
    }

    if (t == _imwg2wcc.AnalyticsSummary) {
      return _imwg2wcc.AnalyticsSummary.fromJson(data) as T;
    }
    if (t == _i9irom97.Equipment) {
      return _i9irom97.Equipment.fromJson(data) as T;
    }
    if (t == _idy94rvk.Facility) {
      return _idy94rvk.Facility.fromJson(data) as T;
    }
    if (t == _iy4wsyyx.Incident) {
      return _iy4wsyyx.Incident.fromJson(data) as T;
    }
    if (t == _ikduxsi0.IncidentStatus) {
      return _ikduxsi0.IncidentStatus.fromJson(data) as T;
    }
    if (t == _ibwyc90w.Metric) {
      return _ibwyc90w.Metric.fromJson(data) as T;
    }
    if (t == _isbeed0s.NewIncident) {
      return _isbeed0s.NewIncident.fromJson(data) as T;
    }
    if (t == _i80zs86k.StationReading) {
      return _i80zs86k.StationReading.fromJson(data) as T;
    }
    if (t == _ixpma787.RequestRefused) {
      return _ixpma787.RequestRefused.fromJson(data) as T;
    }
    if (t == _i1nisckr.StatusChange) {
      return _i1nisckr.StatusChange.fromJson(data) as T;
    }
    if (t == _i16agoh4.StatusCount) {
      return _i16agoh4.StatusCount.fromJson(data) as T;
    }
    if (t == _i1qhwhvs.WasteCategory) {
      return _i1qhwhvs.WasteCategory.fromJson(data) as T;
    }
    if (t == _isc.getType<_imwg2wcc.AnalyticsSummary?>()) {
      return (data != null ? _imwg2wcc.AnalyticsSummary.fromJson(data) : null)
          as T;
    }
    if (t == _isc.getType<_i9irom97.Equipment?>()) {
      return (data != null ? _i9irom97.Equipment.fromJson(data) : null) as T;
    }
    if (t == _isc.getType<_idy94rvk.Facility?>()) {
      return (data != null ? _idy94rvk.Facility.fromJson(data) : null) as T;
    }
    if (t == _isc.getType<_iy4wsyyx.Incident?>()) {
      return (data != null ? _iy4wsyyx.Incident.fromJson(data) : null) as T;
    }
    if (t == _isc.getType<_ikduxsi0.IncidentStatus?>()) {
      return (data != null ? _ikduxsi0.IncidentStatus.fromJson(data) : null)
          as T;
    }
    if (t == _isc.getType<_ibwyc90w.Metric?>()) {
      return (data != null ? _ibwyc90w.Metric.fromJson(data) : null) as T;
    }
    if (t == _isc.getType<_isbeed0s.NewIncident?>()) {
      return (data != null ? _isbeed0s.NewIncident.fromJson(data) : null) as T;
    }
    if (t == _isc.getType<_i80zs86k.StationReading?>()) {
      return (data != null ? _i80zs86k.StationReading.fromJson(data) : null)
          as T;
    }
    if (t == _isc.getType<_ixpma787.RequestRefused?>()) {
      return (data != null ? _ixpma787.RequestRefused.fromJson(data) : null)
          as T;
    }
    if (t == _isc.getType<_i1nisckr.StatusChange?>()) {
      return (data != null ? _i1nisckr.StatusChange.fromJson(data) : null) as T;
    }
    if (t == _isc.getType<_i16agoh4.StatusCount?>()) {
      return (data != null ? _i16agoh4.StatusCount.fromJson(data) : null) as T;
    }
    if (t == _isc.getType<_i1qhwhvs.WasteCategory?>()) {
      return (data != null ? _i1qhwhvs.WasteCategory.fromJson(data) : null)
          as T;
    }
    if (t == List<_i16agoh4.StatusCount>) {
      return (data as List)
              .map((e) => deserialize<_i16agoh4.StatusCount>(e))
              .toList()
          as T;
    }
    if (t == List<_i1qhwhvs.WasteCategory>) {
      return (data as List)
              .map((e) => deserialize<_i1qhwhvs.WasteCategory>(e))
              .toList()
          as T;
    }
    if (t == List<_i1nisckr.StatusChange>) {
      return (data as List)
              .map((e) => deserialize<_i1nisckr.StatusChange>(e))
              .toList()
          as T;
    }
    if (t == List<_ittweglz.Incident>) {
      return (data as List)
              .map((e) => deserialize<_ittweglz.Incident>(e))
              .toList()
          as T;
    }
    if (t == List<_irgf2i0u.Facility>) {
      return (data as List)
              .map((e) => deserialize<_irgf2i0u.Facility>(e))
              .toList()
          as T;
    }
    if (t == List<_iykxx8fp.Equipment>) {
      return (data as List)
              .map((e) => deserialize<_iykxx8fp.Equipment>(e))
              .toList()
          as T;
    }
    if (t == List<_ig350umh.StationReading>) {
      return (data as List)
              .map((e) => deserialize<_ig350umh.StationReading>(e))
              .toList()
          as T;
    }
    return super.deserialize<T>(data, t);
  }

  static String? getClassNameForType(Type type) {
    return switch (type) {
      _imwg2wcc.AnalyticsSummary => 'AnalyticsSummary',
      _i9irom97.Equipment => 'Equipment',
      _idy94rvk.Facility => 'Facility',
      _iy4wsyyx.Incident => 'Incident',
      _ikduxsi0.IncidentStatus => 'IncidentStatus',
      _ibwyc90w.Metric => 'Metric',
      _isbeed0s.NewIncident => 'NewIncident',
      _i80zs86k.StationReading => 'StationReading',
      _ixpma787.RequestRefused => 'RequestRefused',
      _i1nisckr.StatusChange => 'StatusChange',
      _i16agoh4.StatusCount => 'StatusCount',
      _i1qhwhvs.WasteCategory => 'WasteCategory',
      _ => null,
    };
  }

  @override
  String? getClassNameForObject(Object? data) {
    String? className = super.getClassNameForObject(data);
    if (className != null) return className;

    if (data is Map<String, dynamic> && data['__className__'] is String) {
      return (data['__className__'] as String).replaceFirst('urban_sync.', '');
    }

    switch (data) {
      case _imwg2wcc.AnalyticsSummary():
        return 'AnalyticsSummary';
      case _i9irom97.Equipment():
        return 'Equipment';
      case _idy94rvk.Facility():
        return 'Facility';
      case _iy4wsyyx.Incident():
        return 'Incident';
      case _ikduxsi0.IncidentStatus():
        return 'IncidentStatus';
      case _ibwyc90w.Metric():
        return 'Metric';
      case _isbeed0s.NewIncident():
        return 'NewIncident';
      case _i80zs86k.StationReading():
        return 'StationReading';
      case _ixpma787.RequestRefused():
        return 'RequestRefused';
      case _i1nisckr.StatusChange():
        return 'StatusChange';
      case _i16agoh4.StatusCount():
        return 'StatusCount';
      case _i1qhwhvs.WasteCategory():
        return 'WasteCategory';
    }
    return null;
  }

  @override
  dynamic deserializeByClassName(Map<String, dynamic> data) {
    var dataClassName = data['className'];
    if (dataClassName is! String) {
      return super.deserializeByClassName(data);
    }
    if (dataClassName == 'AnalyticsSummary') {
      return deserialize<_imwg2wcc.AnalyticsSummary>(data['data']);
    }
    if (dataClassName == 'Equipment') {
      return deserialize<_i9irom97.Equipment>(data['data']);
    }
    if (dataClassName == 'Facility') {
      return deserialize<_idy94rvk.Facility>(data['data']);
    }
    if (dataClassName == 'Incident') {
      return deserialize<_iy4wsyyx.Incident>(data['data']);
    }
    if (dataClassName == 'IncidentStatus') {
      return deserialize<_ikduxsi0.IncidentStatus>(data['data']);
    }
    if (dataClassName == 'Metric') {
      return deserialize<_ibwyc90w.Metric>(data['data']);
    }
    if (dataClassName == 'NewIncident') {
      return deserialize<_isbeed0s.NewIncident>(data['data']);
    }
    if (dataClassName == 'StationReading') {
      return deserialize<_i80zs86k.StationReading>(data['data']);
    }
    if (dataClassName == 'RequestRefused') {
      return deserialize<_ixpma787.RequestRefused>(data['data']);
    }
    if (dataClassName == 'StatusChange') {
      return deserialize<_i1nisckr.StatusChange>(data['data']);
    }
    if (dataClassName == 'StatusCount') {
      return deserialize<_i16agoh4.StatusCount>(data['data']);
    }
    if (dataClassName == 'WasteCategory') {
      return deserialize<_i1qhwhvs.WasteCategory>(data['data']);
    }
    return super.deserializeByClassName(data);
  }

  @override
  String getModuleName() => 'urban_sync';

  /// Maps any `Record`s known to this [Protocol] to their JSON representation
  ///
  /// Throws in case the record type is not known.
  ///
  /// This method will return `null` (only) for `null` inputs.
  Map<String, dynamic>? mapRecordToJson(Record? record) {
    if (record == null) {
      return null;
    }
    throw Exception('Unsupported record type ${record.runtimeType}');
  }
}
