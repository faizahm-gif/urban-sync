import 'package:flutter_test/flutter_test.dart';
import 'package:urban_sync/main.dart';

void main() {
  final app = Uri.parse('https://urbansync.example.org');

  test('the Urban Sync app may ask for location', () {
    expect(allowsLocationFor(app, 'https://urbansync.example.org'), isTrue);
  });

  test('other sites and schemes may not ask for location', () {
    expect(allowsLocationFor(app, 'https://evil.example.com'), isFalse);
    expect(allowsLocationFor(app, 'http://urbansync.example.org'), isFalse);
    expect(
      allowsLocationFor(app, 'https://urbansync.example.org:8443'),
      isFalse,
    );
    expect(allowsLocationFor(app, 'not a url'), isFalse);
  });
}
