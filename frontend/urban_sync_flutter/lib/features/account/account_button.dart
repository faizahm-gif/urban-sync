import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/app_scope.dart';
import '../../core/routes.dart';

/// Top-right control: sign in, or the signed-in account menu.
class AccountButton extends StatelessWidget {
  const AccountButton({super.key});

  @override
  Widget build(BuildContext context) {
    final session = AppScope.of(context).session;
    return ListenableBuilder(
      listenable: session,
      builder: (context, _) {
        final email = session.email;
        if (email == null) {
          return OutlinedButton.icon(
            onPressed: () => context.go(Routes.signIn),
            icon: const Icon(Icons.account_circle_outlined),
            label: const Text('Sign in'),
          );
        }
        return MenuAnchor(
          menuChildren: [
            MenuItemButton(onPressed: null, child: Text(email)),
            MenuItemButton(
              leadingIcon: const Icon(Icons.logout),
              onPressed: session.signOut,
              child: const Text('Sign out'),
            ),
          ],
          builder: (context, menu, _) => IconButton.filled(
            tooltip: 'Account',
            onPressed: () => menu.isOpen ? menu.close() : menu.open(),
            icon: const Icon(Icons.person),
          ),
        );
      },
    );
  }
}
