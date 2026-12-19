import 'package:material_ui/material_ui.dart';

import '../../core/app_scope.dart';
import '../../core/validators.dart';
import '../../design/widgets/action_form.dart';
import '../../design/widgets/content_card.dart';
import '../../design/widgets/page_frame.dart';

class ReportPage extends StatefulWidget {
  const ReportPage({super.key, this.initialAddress = ''});

  final String initialAddress;

  @override
  State<ReportPage> createState() => _ReportPageState();
}

class _ReportPageState extends State<ReportPage> {
  String _address = '';
  String _description = '';

  Future<String?> _submit() async {
    final incident = await AppScope.of(context).incidents
        .create(address: _address, description: _description);
    return 'Report ${incident.incidentId} saved. See it on the dashboard.';
  }

  @override
  Widget build(BuildContext context) => PageFrame(
    title: 'Report a problem',
    subtitle:
        'Tell us about dumped debris or dust. Photo and map pin come next.',
    children: [
      ContentCard(
        child: ActionForm(
          submitLabel: 'Submit report',
          onSubmit: _submit,
          fields: [
            TextFormField(
              initialValue: widget.initialAddress,
              decoration: const InputDecoration(labelText: 'Address'),
              validator: Validators.minLength('Address', 5),
              onSaved: (value) => _address = value!.trim(),
            ),
            TextFormField(
              decoration: const InputDecoration(labelText: 'Description'),
              minLines: 3,
              maxLines: 6,
              validator: Validators.minLength('Description', 10),
              onSaved: (value) => _description = value!.trim(),
            ),
          ],
        ),
      ),
    ],
  );
}
