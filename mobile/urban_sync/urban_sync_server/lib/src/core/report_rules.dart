import '../generated/protocol.dart';
import 'waste_categories.dart';

/// Checks a new report. Returns the message to show, or null when the report may be saved.
String? validateNewReport(NewIncident input) {
  if (!webCategoryIds.contains(input.category)) return 'Choose a waste category.';
  if (input.description.trim().length < 10) return 'Describe the waste in at least 10 characters.';
  // Points outside India are refused: this catches latitude and longitude swapped by mistake (AGENTS.md section 16).
  if (input.latitude < 6 || input.latitude > 38 || input.longitude < 68 || input.longitude > 98) {
    return 'That location is outside India. Check the latitude and longitude.';
  }
  return null;
}
