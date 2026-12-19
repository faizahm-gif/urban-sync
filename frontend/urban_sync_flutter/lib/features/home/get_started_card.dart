import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/routes.dart';
import '../../core/validators.dart';
import '../../design/widgets/action_form.dart';
import '../../design/widgets/content_card.dart';

/// Takes the site address and carries it into the report form.
class GetStartedCard extends StatefulWidget {
  const GetStartedCard({super.key});

  @override
  State<GetStartedCard> createState() => _GetStartedCardState();
}

class _GetStartedCardState extends State<GetStartedCard> {
  String _address = '';

  Future<String?> _start() async {
    context.go(Routes.reportAt(_address));
    return null;
  }

  @override
  Widget build(BuildContext context) => ContentCard(
    title: 'Enter an address to report dumped debris or dust there.',
    child: ActionForm(
      submitLabel: 'Get started',
      onSubmit: _start,
      fields: [
        TextFormField(
          decoration: const InputDecoration(
            labelText: 'Address',
            prefixIcon: Icon(Icons.place_outlined),
          ),
          keyboardType: TextInputType.streetAddress,
          minLines: 2,
          maxLines: 3,
          validator: Validators.minLength('Address', 5),
          onSaved: (value) => _address = value!.trim(),
        ),
      ],
    ),
  );
}
