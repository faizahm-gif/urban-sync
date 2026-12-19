import 'package:material_ui/material_ui.dart';

import '../../core/routes.dart';

class NavLink {
  const NavLink(this.label, this.path, this.icon);

  final String label;
  final String path;
  final IconData icon;
}

/// A top-level navigation button: one link, or a menu of several.
class NavSection {
  const NavSection(this.label, this.links);

  final String label;
  final List<NavLink> links;
}

/// Drives both the top bar and the drawer.
const navSections = [
  NavSection('Dashboard', [
    NavLink('Dashboard', Routes.dashboard, Icons.dashboard_outlined),
  ]),
  NavSection('Explore', [
    NavLink('Interactive map', Routes.map, Icons.map_outlined),
    NavLink('3D model visualization', Routes.twin, Icons.view_in_ar_outlined),
    NavLink('Vision model', Routes.vision, Icons.center_focus_strong_outlined),
  ]),
  NavSection('Report', [
    NavLink('Report', Routes.report, Icons.add_location_alt_outlined),
  ]),
  NavSection('Recycle', [
    NavLink('Recycling', Routes.recycling, Icons.recycling),
    NavLink('Recovery', Routes.recovery, Icons.filter_alt_outlined),
  ]),
  NavSection('Company', [
    NavLink('About us', Routes.about, Icons.info_outline),
    NavLink('Contact us', Routes.contact, Icons.mail_outline),
  ]),
];
