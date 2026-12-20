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
import 'package:urban_sync_server/src/generated/incident_status.dart'
    as _i6oztbhk;
import 'package:urban_sync_server/src/generated/new_incident.dart' as _iqhmrh5t;
import '../endpoints/incident_endpoint.dart' as _idvfe0v9;
import '../endpoints/map_endpoint.dart' as _iubf31b4;

class Endpoints extends _is.EndpointDispatch {
  @override
  void initializeEndpoints(_is.Server server) {
    initializeOwnEndpoints(server);
  }

  @override
  void initializeOwnEndpoints(_is.Server server) {
    var endpoints = <String, _is.Endpoint>{
      'incident': _idvfe0v9.IncidentEndpoint()
        ..initialize(
          server,
          'incident',
          null,
        ),
      'facility': _iubf31b4.FacilityEndpoint()
        ..initialize(
          server,
          'facility',
          null,
        ),
      'equipment': _iubf31b4.EquipmentEndpoint()
        ..initialize(
          server,
          'equipment',
          null,
        ),
      'airQuality': _iubf31b4.AirQualityEndpoint()
        ..initialize(
          server,
          'airQuality',
          null,
        ),
      'analytics': _iubf31b4.AnalyticsEndpoint()
        ..initialize(
          server,
          'analytics',
          null,
        ),
    };
    connectors['incident'] = _is.EndpointConnector(
      name: 'incident',
      endpoint: endpoints['incident']!,
      methodConnectors: {
        'list': _is.MethodConnector(
          name: 'list',
          params: {},
          call:
              (
                _is.Session session,
                Map<String, dynamic> params,
              ) async => (endpoints['incident'] as _idvfe0v9.IncidentEndpoint)
                  .list(session),
        ),
        'create': _is.MethodConnector(
          name: 'create',
          params: {
            'input': _is.ParameterDescription(
              name: 'input',
              type: _is.getType<_iqhmrh5t.NewIncident>(),
              nullable: false,
            ),
          },
          call:
              (
                _is.Session session,
                Map<String, dynamic> params,
              ) async =>
                  (endpoints['incident'] as _idvfe0v9.IncidentEndpoint).create(
                    session,
                    params['input'],
                  ),
        ),
        'get': _is.MethodConnector(
          name: 'get',
          params: {
            'incidentId': _is.ParameterDescription(
              name: 'incidentId',
              type: _is.getType<int>(),
              nullable: false,
            ),
          },
          call:
              (
                _is.Session session,
                Map<String, dynamic> params,
              ) async =>
                  (endpoints['incident'] as _idvfe0v9.IncidentEndpoint).get(
                    session,
                    params['incidentId'],
                  ),
        ),
        'changeStatus': _is.MethodConnector(
          name: 'changeStatus',
          params: {
            'incidentId': _is.ParameterDescription(
              name: 'incidentId',
              type: _is.getType<int>(),
              nullable: false,
            ),
            'toStatus': _is.ParameterDescription(
              name: 'toStatus',
              type: _is.getType<_i6oztbhk.IncidentStatus>(),
              nullable: false,
            ),
            'reason': _is.ParameterDescription(
              name: 'reason',
              type: _is.getType<String>(),
              nullable: false,
            ),
          },
          call:
              (
                _is.Session session,
                Map<String, dynamic> params,
              ) async => (endpoints['incident'] as _idvfe0v9.IncidentEndpoint)
                  .changeStatus(
                    session,
                    params['incidentId'],
                    params['toStatus'],
                    params['reason'],
                  ),
        ),
      },
    );
    connectors['facility'] = _is.EndpointConnector(
      name: 'facility',
      endpoint: endpoints['facility']!,
      methodConnectors: {
        'list': _is.MethodConnector(
          name: 'list',
          params: {},
          call:
              (
                _is.Session session,
                Map<String, dynamic> params,
              ) async => (endpoints['facility'] as _iubf31b4.FacilityEndpoint)
                  .list(session),
        ),
      },
    );
    connectors['equipment'] = _is.EndpointConnector(
      name: 'equipment',
      endpoint: endpoints['equipment']!,
      methodConnectors: {
        'list': _is.MethodConnector(
          name: 'list',
          params: {},
          call:
              (
                _is.Session session,
                Map<String, dynamic> params,
              ) async => (endpoints['equipment'] as _iubf31b4.EquipmentEndpoint)
                  .list(session),
        ),
        'setState': _is.MethodConnector(
          name: 'setState',
          params: {
            'equipmentId': _is.ParameterDescription(
              name: 'equipmentId',
              type: _is.getType<int>(),
              nullable: false,
            ),
            'state': _is.ParameterDescription(
              name: 'state',
              type: _is.getType<String>(),
              nullable: false,
            ),
          },
          call:
              (
                _is.Session session,
                Map<String, dynamic> params,
              ) async => (endpoints['equipment'] as _iubf31b4.EquipmentEndpoint)
                  .setState(
                    session,
                    params['equipmentId'],
                    params['state'],
                  ),
        ),
      },
    );
    connectors['airQuality'] = _is.EndpointConnector(
      name: 'airQuality',
      endpoint: endpoints['airQuality']!,
      methodConnectors: {
        'readings': _is.MethodConnector(
          name: 'readings',
          params: {},
          call:
              (
                _is.Session session,
                Map<String, dynamic> params,
              ) async =>
                  (endpoints['airQuality'] as _iubf31b4.AirQualityEndpoint)
                      .readings(session),
        ),
      },
    );
    connectors['analytics'] = _is.EndpointConnector(
      name: 'analytics',
      endpoint: endpoints['analytics']!,
      methodConnectors: {
        'summary': _is.MethodConnector(
          name: 'summary',
          params: {},
          call:
              (
                _is.Session session,
                Map<String, dynamic> params,
              ) async => (endpoints['analytics'] as _iubf31b4.AnalyticsEndpoint)
                  .summary(session),
        ),
      },
    );
  }
}
