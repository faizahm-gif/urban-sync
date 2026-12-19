/// A reported debris or dust problem.
class Incident {
  const Incident({
    required this.incidentId,
    required this.address,
    required this.description,
  });

  final String incidentId;
  final String address;
  final String description;
}
