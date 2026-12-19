/// Sign-in boundary. The Serverpod implementation will replace the demo one.
abstract interface class AuthService {
  Future<String> signIn({required String email, required String password});
  Future<String> signUp({required String email, required String password});
}

/// Accepts any well-formed input. It checks and stores no credentials.
class DemoAuthService implements AuthService {
  @override
  Future<String> signIn({
    required String email,
    required String password,
  }) async => email;

  @override
  Future<String> signUp({
    required String email,
    required String password,
  }) async => email;
}
