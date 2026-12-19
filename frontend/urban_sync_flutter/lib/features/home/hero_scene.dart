import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../../design/tokens.dart';

/// Original illustration: a city skyline behind water and a beach.
class HeroScene extends StatelessWidget {
  const HeroScene({super.key});

  @override
  Widget build(BuildContext context) => Semantics(
    image: true,
    label: 'Illustration of a city skyline beside blue water and a sandy beach',
    child: const CustomPaint(painter: _BeachPainter()),
  );
}

class _BeachPainter extends CustomPainter {
  const _BeachPainter();

  /// Each building: left, width, height, as fractions of the canvas.
  static const _buildings = [
    (0.05, 0.08, 0.16),
    (0.14, 0.06, 0.25),
    (0.21, 0.10, 0.12),
    (0.36, 0.07, 0.21),
    (0.44, 0.09, 0.30),
    (0.54, 0.06, 0.17),
    (0.62, 0.11, 0.11),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;

    canvas.drawRect(
      Offset.zero & size,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [AppColors.sky, AppColors.skyLight],
        ).createShader(Offset.zero & size),
    );
    canvas.drawCircle(
      Offset(w * 0.82, h * 0.2),
      h * 0.1,
      Paint()..color = AppColors.sun,
    );

    final city = Paint()..color = AppColors.ocean.withValues(alpha: 0.55);
    for (final (left, width, height) in _buildings) {
      canvas.drawRect(
        Rect.fromLTWH(w * left, h * (0.55 - height), w * width, h * height),
        city,
      );
    }

    _wave(canvas, size, level: 0.52, color: AppColors.sea, phase: 0);
    _wave(canvas, size, level: 0.62, color: AppColors.ocean, phase: 2);
    _wave(canvas, size, level: 0.73, color: AppColors.skyLight, phase: 4);
    _wave(canvas, size, level: 0.76, color: AppColors.sand, phase: 4.3);
  }

  /// Fills from a wavy line at [level] down to the bottom edge.
  void _wave(
    Canvas canvas,
    Size size, {
    required double level,
    required Color color,
    required double phase,
  }) {
    final path = Path()..moveTo(0, size.height);
    const steps = 60;
    for (var i = 0; i <= steps; i++) {
      final t = i / steps;
      final y = level + 0.022 * math.sin(t * 3 * math.pi + phase);
      path.lineTo(size.width * t, size.height * y);
    }
    path
      ..lineTo(size.width, size.height)
      ..close();
    canvas.drawPath(path, Paint()..color = color);
  }

  @override
  bool shouldRepaint(_BeachPainter oldDelegate) => false;
}
