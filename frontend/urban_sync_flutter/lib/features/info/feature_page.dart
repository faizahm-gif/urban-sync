import 'package:material_ui/material_ui.dart';

import '../../core/routes.dart';
import '../../design/tokens.dart';
import '../../design/widgets/content_card.dart';
import '../../design/widgets/page_frame.dart';

class FeatureInfo {
  const FeatureInfo({
    required this.path,
    required this.title,
    required this.summary,
    required this.points,
    this.pointsTitle = 'Coming next',
  });

  final String path;
  final String title;
  final String summary;
  final String pointsTitle;
  final List<String> points;
}

/// Pages that are still an outline. Give one its own screen when it is built.
const plannedFeatures = [
  FeatureInfo(
    path: Routes.map,
    title: 'Interactive map',
    summary: 'Where debris is dumped and where dust is worst.',
    points: [
      'Incident pins',
      'Dumping and dust heatmap',
      'Nearby recovery facilities',
    ],
  ),
  FeatureInfo(
    path: Routes.twin,
    title: '3D model visualization',
    summary: 'The 3D view is not available yet. The dashboard lists reports.',
    points: [
      'Study area with buildings and roads',
      'Virtual sprinklers that react to air quality',
    ],
  ),
  FeatureInfo(
    path: Routes.vision,
    title: 'Vision model',
    summary: 'A photo gets a suggested waste category that a person verifies.',
    points: ['Photo upload', 'Category and confidence', 'Human review'],
  ),
  FeatureInfo(
    path: Routes.recycling,
    title: 'Recycling',
    summary: 'Send construction waste to the right recycling centre.',
    points: ['Facility directory', 'Ranked matches with reasons'],
  ),
  FeatureInfo(
    path: Routes.recovery,
    title: 'Recovery',
    summary: 'Track material from collection to reuse.',
    points: ['Material passport', 'Screening and magnetic separation steps'],
  ),
  FeatureInfo(
    path: Routes.about,
    title: 'About us',
    summary:
        'Urban Sync reduces dust and pollution in Hyderabad through better '
        'waste recovery.',
    pointsTitle: 'How it works',
    points: [
      'Residents and GHMC staff report debris',
      'AI suggests a category and a person verifies it',
      'Material is matched to a recovery facility',
      'Cleanup is tracked to completion',
    ],
  ),
];

class FeaturePage extends StatelessWidget {
  const FeaturePage({super.key, required this.feature});

  final FeatureInfo feature;

  @override
  Widget build(BuildContext context) => PageFrame(
    title: feature.title,
    subtitle: feature.summary,
    children: [
      ContentCard(
        title: feature.pointsTitle,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: AppSpacing.sm,
          children: [for (final point in feature.points) Text('• $point')],
        ),
      ),
    ],
  );
}
