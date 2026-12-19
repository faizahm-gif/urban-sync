import 'package:material_ui/material_ui.dart';

import '../../design/tokens.dart';
import 'get_started_card.dart';
import 'hero_scene.dart';

/// Full-width picture with the headline on the left and the address card on
/// the right. They stack on narrow screens.
class HeroBanner extends StatelessWidget {
  const HeroBanner({super.key});

  @override
  Widget build(BuildContext context) {
    final wide = MediaQuery.sizeOf(context).width >= AppSizes.wideBreakpoint;
    final text = Theme.of(context).textTheme;
    final headlineStyle = (wide ? text.displayMedium : text.headlineLarge)!
        .copyWith(color: Colors.white, fontWeight: FontWeight.bold);

    final headline = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: AppSpacing.md,
      children: [
        Semantics(
          header: true,
          child: Text.rich(
            const TextSpan(
              text: 'Cleaner streets in\n',
              children: [
                TextSpan(
                  text: 'Hyderabad',
                  style: TextStyle(color: AppColors.sun),
                ),
              ],
            ),
            style: headlineStyle,
          ),
        ),
        Text(
          'Report dumped debris, cut dust and send useful material back into '
          'use.',
          style: text.titleMedium!.copyWith(color: Colors.white),
        ),
      ],
    );

    return Stack(
      children: [
        const Positioned.fill(child: HeroScene()),
        Positioned.fill(
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  AppColors.ink.withValues(alpha: 0.65),
                  AppColors.ink.withValues(alpha: wide ? 0 : 0.5),
                ],
              ),
            ),
          ),
        ),
        ConstrainedBox(
          constraints: BoxConstraints(
            minHeight: wide ? AppSizes.heroHeight : 0,
          ),
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.lg),
            child: Center(
              heightFactor: 1,
              child: ConstrainedBox(
                constraints: const BoxConstraints(
                  maxWidth: AppSizes.contentWidth,
                ),
                child: wide
                    ? Padding(
                        padding: const EdgeInsets.symmetric(
                          vertical: AppSpacing.xl * 2,
                        ),
                        child: Row(
                          spacing: AppSpacing.xl,
                          children: [
                            Expanded(child: headline),
                            const SizedBox(
                              width: AppSizes.sideCardWidth,
                              child: GetStartedCard(),
                            ),
                          ],
                        ),
                      )
                    : Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        spacing: AppSpacing.lg,
                        children: [headline, const GetStartedCard()],
                      ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
