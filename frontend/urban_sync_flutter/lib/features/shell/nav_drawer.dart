import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import 'nav_items.dart';

/// Navigation for narrow screens.
class NavDrawer extends StatelessWidget {
  const NavDrawer({super.key});

  @override
  Widget build(BuildContext context) {
    final currentPath = GoRouterState.of(context).uri.path;
    return Drawer(
      child: ListView(
        children: [
          for (final section in navSections)
            for (final link in section.links)
              ListTile(
                leading: Icon(link.icon),
                title: Text(link.label),
                selected: link.path == currentPath,
                onTap: () {
                  Scaffold.of(context).closeDrawer();
                  context.go(link.path);
                },
              ),
        ],
      ),
    );
  }
}
