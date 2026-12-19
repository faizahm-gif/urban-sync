import 'package:material_ui/material_ui.dart';

import 'auth_service.dart';

/// Who is signed in.
class SessionController extends ChangeNotifier {
  SessionController(this._auth);

  final AuthService _auth;
  String? _email;

  String? get email => _email;

  Future<void> signIn(String email, String password) async =>
      _setEmail(await _auth.signIn(email: email, password: password));

  Future<void> signUp(String email, String password) async =>
      _setEmail(await _auth.signUp(email: email, password: password));

  void signOut() => _setEmail(null);

  void _setEmail(String? email) {
    _email = email;
    notifyListeners();
  }
}
