// Serverpod's Flutter packages still build on package:flutter/material.dart.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:urban_sync_client/urban_sync_client.dart';

import 'client.dart';

/// Form for a new waste report. Location is typed in for now (defaults to Jeedimetla); GPS comes later.
/// Returns true when the report was saved.
Future<bool> showNewReportDialog(BuildContext context) async {
  final saved = await showDialog<bool>(context: context, builder: (_) => const _NewReportDialog());
  return saved ?? false;
}

class _NewReportDialog extends StatefulWidget {
  const _NewReportDialog();

  @override
  State<_NewReportDialog> createState() => _NewReportDialogState();
}

class _NewReportDialogState extends State<_NewReportDialog> {
  final _description = TextEditingController();
  final _latitude = TextEditingController(text: '17.52');
  final _longitude = TextEditingController(text: '78.45');
  WasteCategory _category = WasteCategory.unknown;
  String? _error;
  bool _sending = false;

  @override
  void dispose() {
    _description.dispose();
    _latitude.dispose();
    _longitude.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final latitude = double.tryParse(_latitude.text.trim());
    final longitude = double.tryParse(_longitude.text.trim());
    if (latitude == null || longitude == null) {
      setState(() => _error = 'Enter the latitude and longitude as numbers.');
      return;
    }
    setState(() {
      _sending = true;
      _error = null;
    });
    try {
      await client.incident.create(
        NewIncident(category: _category, description: _description.text, latitude: latitude, longitude: longitude),
      );
      if (mounted) Navigator.of(context).pop(true);
    } on RequestRefused catch (refusal) {
      setState(() => _error = refusal.message);
    } catch (_) {
      setState(() => _error = "Can't reach the server. Check your connection and try again.");
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('New waste report'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            DropdownButtonFormField<WasteCategory>(
              initialValue: _category,
              decoration: const InputDecoration(labelText: 'Category'),
              items: [for (final c in WasteCategory.values) DropdownMenuItem(value: c, child: Text(c.name))],
              onChanged: (value) => setState(() => _category = value ?? WasteCategory.unknown),
            ),
            TextField(controller: _description, decoration: const InputDecoration(labelText: 'Describe the debris'), maxLines: 3),
            TextField(controller: _latitude, decoration: const InputDecoration(labelText: 'Latitude'), keyboardType: const TextInputType.numberWithOptions(decimal: true, signed: true)),
            TextField(controller: _longitude, decoration: const InputDecoration(labelText: 'Longitude'), keyboardType: const TextInputType.numberWithOptions(decimal: true, signed: true)),
            if (_error != null) Padding(padding: const EdgeInsets.only(top: 12), child: Text(_error!, style: const TextStyle(color: Colors.red))),
          ],
        ),
      ),
      actions: [
        TextButton(onPressed: _sending ? null : () => Navigator.of(context).pop(false), child: const Text('Cancel')),
        FilledButton(onPressed: _sending ? null : _submit, child: const Text('Save report')),
      ],
    );
  }
}
