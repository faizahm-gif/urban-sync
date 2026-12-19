import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/routes.dart';
import '../../design/tokens.dart';
import '../account/account_button.dart';
import 'nav_items.dart';

/// The floating navigation bar.
class TopBar extends StatelessWidget implements PreferredSizeWidget {
  const TopBar({super.key, required this.wide});

  final bool wide;

  @override
  Size get preferredSize =>
      const Size.fromHeight(kToolbarHeight + AppSpacing.lg);

  @override
  Widget build(BuildContext context) => SafeArea(
    bottom: false,
    child: Padding(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.md,
        AppSpacing.md,
        AppSpacing.sm,
      ),
      child: AppBar(
        backgroundColor: AppColors.surface,
        elevation: 3,
        scrolledUnderElevation: 3,
        shadowColor: AppColors.ink,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(AppSizes.radius)),
        ),
        centerTitle: false,
        titleSpacing: AppSpacing.sm,
        title: Row(
          children: [
            if (wide) ...[
              const _Logo(),
              const SizedBox(width: AppSpacing.md),
              // Shrinks the links, never clips them, when space runs short.
              Expanded(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Row(
                    children: [
                      for (final section in navSections)
                        _NavButton(section: section),
                    ],
                  ),
                ),
              ),
              const SizedBox(
                height: AppSpacing.lg,
                child: VerticalDivider(width: AppSpacing.lg),
              ),
            ] else
              const Expanded(
                child: Align(alignment: Alignment.centerLeft, child: _Logo()),
              ),
            const AccountButton(),
          ],
        ),
      ),
    ),
  );
}

class _Logo extends StatelessWidget {
  const _Logo();

  @override
  Widget build(BuildContext context) => TextButton.icon(
    onPressed: () => context.go(Routes.home),
    icon: const Icon(Icons.waves, color: AppColors.sea),
    label: Text(
      'Urban Sync',
      overflow: TextOverflow.ellipsis,
      style: Theme.of(context).textTheme.titleMedium,
    ),
  );
}

class _NavButton extends StatelessWidget {
  const _NavButton({required this.section});

  final NavSection section;

  @override
  Widget build(BuildContext context) {
    if (section.links case [final link]) {
      return TextButton(
        onPressed: () => context.go(link.path),
        child: Text(section.label),
      );
    }
    return MenuAnchor(
      menuChildren: [
        for (final link in section.links)
          MenuItemButton(
            leadingIcon: Icon(link.icon),
            onPressed: () => context.go(link.path),
            child: Text(link.label),
          ),
      ],
      builder: (context, menu, _) => TextButton.icon(
        onPressed: () => menu.isOpen ? menu.close() : menu.open(),
        icon: const Icon(Icons.arrow_drop_down),
        iconAlignment: IconAlignment.end,
        label: Text(section.label),
      ),
    );
  }
}
