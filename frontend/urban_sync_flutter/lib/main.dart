import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'features/account/auth_service.dart';
import 'features/incident/incident_repository.dart';

// Demo implementations. Swap these for Serverpod-backed ones when the backend
// exists; no screen needs to change.
void main() => runApp(
  UrbanSyncApp(
    authService: DemoAuthService(),
    incidents: InMemoryIncidentRepository(),
  ),
);
