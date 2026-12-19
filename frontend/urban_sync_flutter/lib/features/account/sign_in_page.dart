import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/app_scope.dart';
import '../../core/routes.dart';
import '../../core/validators.dart';
import '../../design/widgets/action_form.dart';
import '../../design/widgets/content_card.dart';
import '../../design/widgets/page_frame.dart';

class SignInPage extends StatefulWidget {
  const SignInPage({super.key});

  @override
  State<SignInPage> createState() => _SignInPageState();
}

class _SignInPageState extends State<SignInPage> {
  bool _creating = false;
  String _email = '';
  String _password = '';

  Future<String?> _submit() async {
    final session = AppScope.of(context).session;
    await (_creating
        ? session.signUp(_email, _password)
        : session.signIn(_email, _password));
    if (mounted) context.go(Routes.dashboard);
    return null;
  }

  @override
  Widget build(BuildContext context) => PageFrame(
    title: _creating ? 'Create account' : 'Sign in',
    subtitle: 'Demo only. No password is checked or stored.',
    children: [
      ContentCard(
        child: ActionForm(
          submitLabel: _creating ? 'Sign up' : 'Sign in',
          onSubmit: _submit,
          fields: [
            TextFormField(
              decoration: const InputDecoration(labelText: 'Email'),
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
              validator: Validators.email,
              onSaved: (value) => _email = value!.trim(),
            ),
            TextFormField(
              decoration: const InputDecoration(labelText: 'Password'),
              obscureText: true,
              validator: Validators.minLength('Password', 8),
              onSaved: (value) => _password = value!,
            ),
          ],
        ),
      ),
      TextButton(
        onPressed: () => setState(() => _creating = !_creating),
        child: Text(
          _creating
              ? 'I already have an account'
              : 'New here? Create an account',
        ),
      ),
    ],
  );
}
