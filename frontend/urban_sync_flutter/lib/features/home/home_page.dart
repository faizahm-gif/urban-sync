import 'package:material_ui/material_ui.dart';

import '../../design/tokens.dart';
import 'feature_links.dart';
import 'hero_banner.dart';

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) => const SingleChildScrollView(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.xl,
      children: [HeroBanner(), FeatureLinks()],
    ),
  );
}
