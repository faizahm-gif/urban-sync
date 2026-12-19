import 'package:material_ui/material_ui.dart';

import '../../design/tokens.dart';
import 'nav_drawer.dart';
import 'top_bar.dart';

/// The frame shared by every page: background, navigation and body.
class AppShell extends StatelessWidget {
  const AppShell({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final wide = MediaQuery.sizeOf(context).width >= AppSizes.wideBreakpoint;
    return DecoratedBox(
      decoration: const BoxDecoration(gradient: appBackground),
      child: Scaffold(
        backgroundColor: Colors.transparent,
        drawer: wide ? null : const NavDrawer(),
        appBar: TopBar(wide: wide),
        body: SafeArea(top: false, child: child),
      ),
    );
  }
}
