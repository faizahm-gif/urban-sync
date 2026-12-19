import 'package:material_ui/material_ui.dart';

import '../tokens.dart';

/// Scrollable, centred page body with a heading.
class PageFrame extends StatelessWidget {
  const PageFrame({
    super.key,
    required this.title,
    required this.subtitle,
    required this.children,
  });

  final String title;
  final String subtitle;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return SingleChildScrollView(
      padding: const EdgeInsets.all(AppSpacing.lg),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: AppSizes.readingWidth),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: AppSpacing.md,
            children: [
              Semantics(
                header: true,
                child: Text(title, style: text.headlineMedium),
              ),
              Text(subtitle, style: text.bodyLarge),
              ...children,
            ],
          ),
        ),
      ),
    );
  }
}
