import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/routes.dart';
import '../../design/tokens.dart';
import '../../design/widgets/content_card.dart';
import '../info/feature_page.dart';

/// Cards under the hero that lead to each feature area.
class FeatureLinks extends StatelessWidget {
  const FeatureLinks({super.key});

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(
      AppSpacing.lg,
      0,
      AppSpacing.lg,
      AppSpacing.xl,
    ),
    child: Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: AppSizes.contentWidth),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: AppSpacing.lg,
          children: [
            Semantics(
              header: true,
              child: Text(
                'Explore Urban Sync',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
            ),
            LayoutBuilder(
              builder: (context, constraints) {
                final columns = constraints.maxWidth >= AppSizes.wideBreakpoint
                    ? 3
                    : constraints.maxWidth >= AppSizes.tabletBreakpoint
                    ? 2
                    : 1;
                final width =
                    (constraints.maxWidth - AppSpacing.md * (columns - 1)) /
                    columns;
                return Wrap(
                  spacing: AppSpacing.md,
                  runSpacing: AppSpacing.md,
                  children: [
                    for (final feature in plannedFeatures)
                      if (feature.path != Routes.about)
                        SizedBox(
                          width: width,
                          child: _FeatureLink(feature: feature),
                        ),
                  ],
                );
              },
            ),
          ],
        ),
      ),
    ),
  );
}

class _FeatureLink extends StatelessWidget {
  const _FeatureLink({required this.feature});

  final FeatureInfo feature;

  @override
  Widget build(BuildContext context) => ContentCard(
    title: feature.title,
    onTap: () => context.go(feature.path),
    child: Text(feature.summary),
  );
}
