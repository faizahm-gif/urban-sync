/// Form validators. Each returns an error message, or null when valid.
abstract final class Validators {
  static String? Function(String?) minLength(String label, int length) =>
      (value) => (value?.trim().length ?? 0) < length
      ? '$label needs at least $length characters'
      : null;

  static String? email(String? value) =>
      RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(value?.trim() ?? '')
      ? null
      : 'Enter a valid email address';
}
