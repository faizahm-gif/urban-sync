import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/app_scope.dart';
import '../../core/routes.dart';
import '../../design/tokens.dart';
import '../../design/widgets/content_card.dart';
import '../../design/widgets/page_frame.dart';
import '../incident/incident.dart';

class DashboardPage extends StatefulWidget {
  const DashboardPage({super.key});

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  Future<List<Incident>>? _incidents;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _incidents ??= AppScope.of(context).incidents.list();
  }

  void _reload() => setState(() {
    _incidents = AppScope.of(context).incidents.list();
  });

  @override
  Widget build(BuildContext context) => PageFrame(
    title: 'Dashboard',
    subtitle: 'Reports are demo data and last until you reload.',
    children: [
      const ContentCard(
        title: 'Air quality',
        child: Text(
          'PM2.5 sub-index: insufficient data\n'
          'PM10 sub-index: insufficient data\n'
          'Data source: none connected',
        ),
      ),
      ContentCard(
        title: 'Reported incidents',
        child: FutureBuilder(
          future: _incidents,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const Center(
                child: CircularProgressIndicator(
                  semanticsLabel: 'Loading reports',
                ),
              );
            }
            if (snapshot.hasError) return _LoadError(onRetry: _reload);
            final incidents = snapshot.requireData;
            if (incidents.isEmpty) return const _NoReports();
            return Column(
              children: [
                for (final incident in incidents)
                  _IncidentTile(incident: incident),
              ],
            );
          },
        ),
      ),
    ],
  );
}

class _IncidentTile extends StatelessWidget {
  const _IncidentTile({required this.incident});

  final Incident incident;

  @override
  Widget build(BuildContext context) => ListTile(
    contentPadding: EdgeInsets.zero,
    title: Text(incident.address),
    subtitle: Text('${incident.incidentId} · ${incident.description}'),
    trailing: const Row(
      mainAxisSize: MainAxisSize.min,
      spacing: AppSpacing.xs,
      children: [
        Icon(Icons.schedule, color: AppColors.ocean),
        Text('Submitted'),
      ],
    ),
  );
}

class _NoReports extends StatelessWidget {
  const _NoReports();

  @override
  Widget build(BuildContext context) => Column(
    spacing: AppSpacing.md,
    children: [
      const Text('No reports yet.'),
      FilledButton(
        onPressed: () => context.go(Routes.report),
        child: const Text('Report a problem'),
      ),
    ],
  );
}

class _LoadError extends StatelessWidget {
  const _LoadError({required this.onRetry});

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Column(
    spacing: AppSpacing.md,
    children: [
      const Text('Could not load reports.'),
      OutlinedButton(onPressed: onRetry, child: const Text('Try again')),
    ],
  );
}
