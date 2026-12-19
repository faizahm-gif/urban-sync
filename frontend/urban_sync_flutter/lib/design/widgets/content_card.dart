import 'package:material_ui/material_ui.dart';

import '../tokens.dart';

/// The standard padded card, with an optional heading.
class ContentCard extends StatelessWidget {
  const ContentCard({super.key, this.title, this.onTap, required this.child});

  final String? title;
  final Widget child;

  /// Makes the whole card a button.
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Card(
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: AppSpacing.md,
          children: [
            if (title case final title?)
              Semantics(
                header: true,
                child: Text(
                  title,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
              ),
            child,
          ],
        ),
      ),
    ),
  );
}
