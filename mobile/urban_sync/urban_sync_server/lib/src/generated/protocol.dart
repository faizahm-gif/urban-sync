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
import 'package:serverpod/protocol.dart' as _isp;
import 'package:serverpod/serverpod.dart' as _is;
import 'package:urban_sync_server/src/generated/equipment.dart' as _iu3yn1py;
import 'package:urban_sync_server/src/generated/facility.dart' as _itg7c1kr;
import 'package:urban_sync_server/src/generated/incident.dart' as _i60j9ja6;
import 'package:urban_sync_server/src/generated/reading.dart' as _i2kg0dvb;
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

class Protocol extends _is.DatabaseSerializationManager
    implements _is.DatabaseProtocolDeserializationProvider {
  Protocol._();

  factory Protocol() => _instance;

  static final Protocol _instance = Protocol._();

  @override
  _is.ProtocolDeserialization get deserializationMetadata =>
      _is.ProtocolDeserialization.cached(
        this,
        types: const [
          _is.getType<_imwg2wcc.AnalyticsSummary>,
          _is.getType<_i9irom97.Equipment>,
          _is.getType<_idy94rvk.Facility>,
          _is.getType<_iy4wsyyx.Incident>,
          _is.getType<_ikduxsi0.IncidentStatus>,
          _is.getType<_ibwyc90w.Metric>,
          _is.getType<_isbeed0s.NewIncident>,
          _is.getType<_i80zs86k.StationReading>,
          _is.getType<_ixpma787.RequestRefused>,
          _is.getType<_i1nisckr.StatusChange>,
          _is.getType<_i16agoh4.StatusCount>,
          _is.getType<_i1qhwhvs.WasteCategory>,
          _is.getType<_imwg2wcc.AnalyticsSummary?>,
          _is.getType<_i9irom97.Equipment?>,
          _is.getType<_idy94rvk.Facility?>,
          _is.getType<_iy4wsyyx.Incident?>,
          _is.getType<_ikduxsi0.IncidentStatus?>,
          _is.getType<_ibwyc90w.Metric?>,
          _is.getType<_isbeed0s.NewIncident?>,
          _is.getType<_i80zs86k.StationReading?>,
          _is.getType<_ixpma787.RequestRefused?>,
          _is.getType<_i1nisckr.StatusChange?>,
          _is.getType<_i16agoh4.StatusCount?>,
          _is.getType<_i1qhwhvs.WasteCategory?>,
          _is.getType<List<_i16agoh4.StatusCount>>,
          _is.getType<List<_i1qhwhvs.WasteCategory>>,
          _is.getType<List<_i1nisckr.StatusChange>>,
          _is.getType<List<_i60j9ja6.Incident>>,
          _is.getType<List<_itg7c1kr.Facility>>,
          _is.getType<List<_iu3yn1py.Equipment>>,
          _is.getType<List<_i2kg0dvb.StationReading>>,
        ],
        modules: const [_isp.Protocol.new],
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

  static List<_isp.TableDefinition> get targetTableDefinitions => [
    ..._ownTableDefinitions,
    ..._isp.Protocol.targetTableDefinitions,
  ];

  static List<_isp.TableDefinition> get _ownTableDefinitions => [];

  static String? getClassNameFromObjectJson(dynamic data) =>
      _is.ProtocolDeserialization.readClassName(data);

  @override
  T deserialize<T>(
    dynamic data, [
    Type? t,
  ]) {
    t ??= T;
    final rawDataClassName = _is.ProtocolDeserialization.readClassName(data);
    final dataClassName = rawDataClassName;
    if (dataClassName != null && dataClassName != getClassNameForType(t)) {
      try {
        return deserializeByClassName({
          'className': dataClassName,
          'data': data,
        });
      } on _is.DeserializationClassNameNotFoundException catch (_) {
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
    if (t == _is.getType<_imwg2wcc.AnalyticsSummary?>()) {
      return (data != null ? _imwg2wcc.AnalyticsSummary.fromJson(data) : null)
          as T;
    }
    if (t == _is.getType<_i9irom97.Equipment?>()) {
      return (data != null ? _i9irom97.Equipment.fromJson(data) : null) as T;
    }
    if (t == _is.getType<_idy94rvk.Facility?>()) {
      return (data != null ? _idy94rvk.Facility.fromJson(data) : null) as T;
    }
    if (t == _is.getType<_iy4wsyyx.Incident?>()) {
      return (data != null ? _iy4wsyyx.Incident.fromJson(data) : null) as T;
    }
    if (t == _is.getType<_ikduxsi0.IncidentStatus?>()) {
      return (data != null ? _ikduxsi0.IncidentStatus.fromJson(data) : null)
          as T;
    }
    if (t == _is.getType<_ibwyc90w.Metric?>()) {
      return (data != null ? _ibwyc90w.Metric.fromJson(data) : null) as T;
    }
    if (t == _is.getType<_isbeed0s.NewIncident?>()) {
      return (data != null ? _isbeed0s.NewIncident.fromJson(data) : null) as T;
    }
    if (t == _is.getType<_i80zs86k.StationReading?>()) {
      return (data != null ? _i80zs86k.StationReading.fromJson(data) : null)
          as T;
    }
    if (t == _is.getType<_ixpma787.RequestRefused?>()) {
      return (data != null ? _ixpma787.RequestRefused.fromJson(data) : null)
          as T;
    }
    if (t == _is.getType<_i1nisckr.StatusChange?>()) {
      return (data != null ? _i1nisckr.StatusChange.fromJson(data) : null) as T;
    }
    if (t == _is.getType<_i16agoh4.StatusCount?>()) {
      return (data != null ? _i16agoh4.StatusCount.fromJson(data) : null) as T;
    }
    if (t == _is.getType<_i1qhwhvs.WasteCategory?>()) {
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
    if (t == List<_i60j9ja6.Incident>) {
      return (data as List)
              .map((e) => deserialize<_i60j9ja6.Incident>(e))
              .toList()
          as T;
    }
    if (t == List<_itg7c1kr.Facility>) {
      return (data as List)
              .map((e) => deserialize<_itg7c1kr.Facility>(e))
              .toList()
          as T;
    }
    if (t == List<_iu3yn1py.Equipment>) {
      return (data as List)
              .map((e) => deserialize<_iu3yn1py.Equipment>(e))
              .toList()
          as T;
    }
    if (t == List<_i2kg0dvb.StationReading>) {
      return (data as List)
              .map((e) => deserialize<_i2kg0dvb.StationReading>(e))
              .toList()
          as T;
    }
    final modules = deserializationMetadata.modulesForDeserialization(
      t,
      className: rawDataClassName,
    );
    for (final module in modules) {
      try {
        return module.deserialize<T>(data, t);
      } on _is.DeserializationTypeNotFoundException catch (_) {}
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
    className = _isp.Protocol().getClassNameForObject(data);
    if (className != null) {
      return className.contains('.') ? className : 'serverpod.$className';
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
    if (dataClassName.startsWith('serverpod.')) {
      return _isp.Protocol().deserializeByClassName({
        ...data,
        'className': dataClassName.substring(10),
      });
    }
    return super.deserializeByClassName(data);
  }

  @override
  _is.Table? getTableForType(Type t) {
    {
      var table = _isp.Protocol().getTableForType(t);
      if (table != null) {
        return table;
      }
    }
    return null;
  }

  @override
  List<_isp.TableDefinition> getTargetTableDefinitions() =>
      targetTableDefinitions;

  @override
  List<_isp.TableDefinition> getOwnTableDefinitions() => _ownTableDefinitions;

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
    try {
      return _isp.Protocol().mapRecordToJson(record);
    } catch (_) {}
    throw Exception('Unsupported record type ${record.runtimeType}');
  }
}
