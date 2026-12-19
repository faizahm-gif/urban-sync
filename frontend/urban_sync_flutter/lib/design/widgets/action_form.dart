import 'package:material_ui/material_ui.dart';

import '../tokens.dart';

/// A validated form with one submit button. Handles the loading, error and
/// success states so that each screen only supplies fields and an action.
class ActionForm extends StatefulWidget {
  const ActionForm({
    super.key,
    required this.fields,
    required this.submitLabel,
    required this.onSubmit,
  });

  final List<Widget> fields;
  final String submitLabel;

  /// Returns a success message to show, or null to show nothing. The form is
  /// reset after a success message.
  final Future<String?> Function() onSubmit;

  @override
  State<ActionForm> createState() => _ActionFormState();
}

class _ActionFormState extends State<ActionForm> {
  final _formKey = GlobalKey<FormState>();
  bool _busy = false;
  bool _failed = false;
  String? _message;

  Future<void> _submit() async {
    final form = _formKey.currentState!;
    if (_busy || !form.validate()) return;
    form.save();
    setState(() {
      _busy = true;
      _message = null;
    });
    String? message;
    var failed = false;
    try {
      message = await widget.onSubmit();
    } on Exception {
      message = 'Something went wrong. Please try again.';
      failed = true;
    }
    if (!mounted) return;
    if (!failed && message != null) form.reset();
    setState(() {
      _busy = false;
      _failed = failed;
      _message = message;
    });
  }

  @override
  Widget build(BuildContext context) => Form(
    key: _formKey,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: AppSpacing.md,
      children: [
        ...widget.fields,
        FilledButton(
          onPressed: _busy ? null : _submit,
          child: _busy
              ? const SizedBox.square(
                  dimension: AppSpacing.lg,
                  child: CircularProgressIndicator(semanticsLabel: 'Sending'),
                )
              : Text(widget.submitLabel),
        ),
        if (_message case final message?)
          Semantics(
            liveRegion: true,
            child: Row(
              spacing: AppSpacing.sm,
              children: [
                Icon(
                  _failed ? Icons.error_outline : Icons.check_circle_outline,
                  color: _failed ? AppColors.danger : AppColors.success,
                ),
                Expanded(child: Text(message)),
              ],
            ),
          ),
      ],
    ),
  );
}
