import 'package:material_ui/material_ui.dart';

import '../../core/validators.dart';
import '../../design/widgets/action_form.dart';
import '../../design/widgets/content_card.dart';
import '../../design/widgets/page_frame.dart';

class ContactPage extends StatelessWidget {
  const ContactPage({super.key});

  @override
  Widget build(BuildContext context) => PageFrame(
    title: 'Contact us',
    subtitle: 'Questions about Urban Sync? Write to the team.',
    children: [
      ContentCard(
        child: ActionForm(
          submitLabel: 'Send message',
          onSubmit: () async =>
              'Demo only: your message was checked but not sent.',
          fields: [
            TextFormField(
              decoration: const InputDecoration(labelText: 'Email'),
              keyboardType: TextInputType.emailAddress,
              validator: Validators.email,
            ),
            TextFormField(
              decoration: const InputDecoration(labelText: 'Message'),
              minLines: 3,
              maxLines: 6,
              validator: Validators.minLength('Message', 10),
            ),
          ],
        ),
      ),
    ],
  );
}
