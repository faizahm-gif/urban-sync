import 'package:material_ui/material_ui.dart';

import '../features/account/session_controller.dart';
import '../features/incident/incident_repository.dart';

/// Gives any widget access to app-wide services without passing them down.
class AppScope extends InheritedWidget {
  const AppScope({
    super.key,
    required this.session,
    required this.incidents,
    required super.child,
  });

  final SessionController session;
  final IncidentRepository incidents;

  static AppScope of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<AppScope>()!;

  @override
  bool updateShouldNotify(AppScope oldWidget) =>
      session != oldWidget.session || incidents != oldWidget.incidents;
}
