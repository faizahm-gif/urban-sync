import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import 'core/app_router.dart';
import 'core/app_scope.dart';
import 'design/theme.dart';
import 'features/account/auth_service.dart';
import 'features/account/session_controller.dart';
import 'features/incident/incident_repository.dart';

class UrbanSyncApp extends StatefulWidget {
  const UrbanSyncApp({
    super.key,
    required this.authService,
    required this.incidents,
  });

  final AuthService authService;
  final IncidentRepository incidents;

  @override
  State<UrbanSyncApp> createState() => _UrbanSyncAppState();
}

class _UrbanSyncAppState extends State<UrbanSyncApp> {
  late final SessionController _session = SessionController(widget.authService);
  late final GoRouter _router = createRouter();

  @override
  void dispose() {
    _router.dispose();
    _session.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AppScope(
    session: _session,
    incidents: widget.incidents,
    child: MaterialApp.router(
      title: 'Urban Sync',
      theme: buildAppTheme(),
      routerConfig: _router,
      debugShowCheckedModeBanner: false,
    ),
  );
}
