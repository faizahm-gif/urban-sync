import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/routes.dart';
import '../../design/widgets/page_frame.dart';

class NotFoundPage extends StatelessWidget {
  const NotFoundPage({super.key});

  @override
  Widget build(BuildContext context) => PageFrame(
    title: 'Page not found',
    subtitle: 'That address does not match any page.',
    children: [
      FilledButton(
        onPressed: () => context.go(Routes.home),
        child: const Text('Go home'),
      ),
    ],
  );
}
