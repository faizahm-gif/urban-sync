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
import 'dart:async' as _ida;
import 'package:http/http.dart' as _i85jenna;
import 'package:serverpod_client/serverpod_client.dart' as _isc;
import 'package:urban_sync_client/src/protocol/analytics_summary.dart'
    as _iwvu1un4;
import 'package:urban_sync_client/src/protocol/equipment.dart' as _iykxx8fp;
import 'package:urban_sync_client/src/protocol/facility.dart' as _irgf2i0u;
import 'package:urban_sync_client/src/protocol/incident.dart' as _ittweglz;
import 'package:urban_sync_client/src/protocol/incident_status.dart'
    as _i9n7eqd9;
import 'package:urban_sync_client/src/protocol/new_incident.dart' as _icjjl5r3;
import 'package:urban_sync_client/src/protocol/reading.dart' as _ig350umh;
import 'protocol.dart' as _il2as5qe;

/// Waste reports. Held in memory only; anyone with the server URL can read and change them (no login in the static build).
/// {@category Endpoint}
class EndpointIncident extends _isc.EndpointRef {
  EndpointIncident(_isc.EndpointCaller caller) : super(caller);

  @override
  String get name => 'incident';

  _ida.Future<List<_ittweglz.Incident>> list() =>
      caller.callServerEndpoint<List<_ittweglz.Incident>>(
        'incident',
        'list',
        {},
      );

  _ida.Future<_ittweglz.Incident> create(_icjjl5r3.NewIncident input) =>
      caller.callServerEndpoint<_ittweglz.Incident>(
        'incident',
        'create',
        {'input': input},
      );

  _ida.Future<_ittweglz.Incident?> get(int incidentId) =>
      caller.callServerEndpoint<_ittweglz.Incident?>(
        'incident',
        'get',
        {'incidentId': incidentId},
      );

  _ida.Future<void> changeStatus(
    int incidentId,
    _i9n7eqd9.IncidentStatus toStatus,
    String reason,
  ) => caller.callServerEndpoint<void>(
    'incident',
    'changeStatus',
    {
      'incidentId': incidentId,
      'toStatus': toStatus,
      'reason': reason,
    },
  );
}

/// Facilities, dust-control equipment and simulated air-quality readings.
/// {@category Endpoint}
class EndpointFacility extends _isc.EndpointRef {
  EndpointFacility(_isc.EndpointCaller caller) : super(caller);

  @override
  String get name => 'facility';

  _ida.Future<List<_irgf2i0u.Facility>> list() =>
      caller.callServerEndpoint<List<_irgf2i0u.Facility>>(
        'facility',
        'list',
        {},
      );
}

/// {@category Endpoint}
class EndpointEquipment extends _isc.EndpointRef {
  EndpointEquipment(_isc.EndpointCaller caller) : super(caller);

  @override
  String get name => 'equipment';

  _ida.Future<List<_iykxx8fp.Equipment>> list() =>
      caller.callServerEndpoint<List<_iykxx8fp.Equipment>>(
        'equipment',
        'list',
        {},
      );

  /// Records the state change. No command reaches real hardware: this only changes the record the 3D view reads.
  _ida.Future<_iykxx8fp.Equipment> setState(
    int equipmentId,
    String state,
  ) => caller.callServerEndpoint<_iykxx8fp.Equipment>(
    'equipment',
    'setState',
    {
      'equipmentId': equipmentId,
      'state': state,
    },
  );
}

/// {@category Endpoint}
class EndpointAirQuality extends _isc.EndpointRef {
  EndpointAirQuality(_isc.EndpointCaller caller) : super(caller);

  @override
  String get name => 'airQuality';

  /// Simulated readings. Every reading is labelled "simulated"; the static build has no sensors.
  _ida.Future<List<_ig350umh.StationReading>> readings() =>
      caller.callServerEndpoint<List<_ig350umh.StationReading>>(
        'airQuality',
        'readings',
        {},
      );
}

/// {@category Endpoint}
class EndpointAnalytics extends _isc.EndpointRef {
  EndpointAnalytics(_isc.EndpointCaller caller) : super(caller);

  @override
  String get name => 'analytics';

  _ida.Future<_iwvu1un4.AnalyticsSummary> summary() =>
      caller.callServerEndpoint<_iwvu1un4.AnalyticsSummary>(
        'analytics',
        'summary',
        {},
      );
}

class Client extends _isc.ServerpodClientShared {
  Client(
    String host, {
    dynamic securityContext,
    Duration? streamingConnectionTimeout,
    Duration? connectionTimeout,
    Function(
      _isc.MethodCallContext,
      Object,
      StackTrace,
    )?
    onFailedCall,
    Function(_isc.MethodCallContext)? onSucceededCall,
    bool? disconnectStreamsOnLostInternetConnection,
    _i85jenna.Client? httpClientOverride,
  }) : super(
         host,
         _il2as5qe.Protocol(),
         securityContext: securityContext,
         streamingConnectionTimeout: streamingConnectionTimeout,
         connectionTimeout: connectionTimeout,
         onFailedCall: onFailedCall,
         onSucceededCall: onSucceededCall,
         disconnectStreamsOnLostInternetConnection:
             disconnectStreamsOnLostInternetConnection,
         httpClientOverride: httpClientOverride,
       );

  late final EndpointIncident incident = EndpointIncident(this);

  late final EndpointFacility facility = EndpointFacility(this);

  late final EndpointEquipment equipment = EndpointEquipment(this);

  late final EndpointAirQuality airQuality = EndpointAirQuality(this);

  late final EndpointAnalytics analytics = EndpointAnalytics(this);

  @override
  Map<String, _isc.EndpointRef> get endpointRefLookup => {
    'incident': incident,
    'facility': facility,
    'equipment': equipment,
    'airQuality': airQuality,
    'analytics': analytics,
  };

  @override
  Map<String, _isc.ModuleEndpointCaller> get moduleLookup => {};
}
