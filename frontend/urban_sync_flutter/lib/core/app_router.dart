import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../features/account/sign_in_page.dart';
import '../features/analytics/dashboard_page.dart';
import '../features/home/home_page.dart';
import '../features/incident/report_page.dart';
import '../features/info/contact_page.dart';
import '../features/info/feature_page.dart';
import '../features/info/not_found_page.dart';
import '../features/shell/app_shell.dart';
import 'routes.dart';

GoRouter createRouter() => GoRouter(
  errorBuilder: (context, state) => const AppShell(child: NotFoundPage()),
  routes: [
    ShellRoute(
      builder: (context, state, child) => AppShell(child: child),
      routes: [
        _page(Routes.home, (_) => const HomePage()),
        _page(Routes.signIn, (_) => const SignInPage()),
        _page(Routes.dashboard, (_) => const DashboardPage()),
        _page(Routes.report, (state) {
          final address =
              state.uri.queryParameters[Routes.addressParameter] ?? '';
          return ReportPage(key: ValueKey(address), initialAddress: address);
        }),
        for (final feature in plannedFeatures)
          _page(feature.path, (_) => FeaturePage(feature: feature)),
        _page(Routes.contact, (_) => const ContactPage()),
      ],
    ),
  ],
);

GoRoute _page(String path, Widget Function(GoRouterState state) build) =>
    GoRoute(
      path: path,
      pageBuilder: (context, state) =>
          NoTransitionPage(key: state.pageKey, child: build(state)),
    );
