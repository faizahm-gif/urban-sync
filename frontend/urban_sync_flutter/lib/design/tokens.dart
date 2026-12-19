import 'package:material_ui/material_ui.dart';

/// Beach and water palette. Change colours here only.
abstract final class AppColors {
  static const sky = Color(0xFF87CEEB);
  static const skyLight = Color(0xFFD6F0FB);
  static const sand = Color(0xFFF2D9A6);
  static const sandLight = Color(0xFFFBF0D9);
  static const sea = Color(0xFF2A9BC0);
  static const ocean = Color(0xFF0A5E85);
  static const ink = Color(0xFF0D2B3A);
  static const surface = Color(0xFFFFFDF8);
  static const sun = Color(0xFFFFC857);
  static const danger = Color(0xFFB3261E);
  static const success = Color(0xFF1B6E3A);
}

abstract final class AppSpacing {
  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 16.0;
  static const lg = 24.0;
  static const xl = 40.0;
}

abstract final class AppSizes {
  static const radius = 20.0;

  /// Below this width the top navigation collapses into a drawer.
  static const wideBreakpoint = 1000.0;
  static const tabletBreakpoint = 640.0;
  static const heroHeight = 520.0;
  static const contentWidth = 1200.0;
  static const readingWidth = 720.0;
  static const sideCardWidth = 360.0;
}

const appBackground = LinearGradient(
  begin: Alignment.topCenter,
  end: Alignment.bottomCenter,
  colors: [
    AppColors.sky,
    AppColors.skyLight,
    AppColors.sandLight,
    AppColors.sand,
  ],
  stops: [0, 0.35, 0.7, 1],
);
