import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:urban_sync_flutter/app.dart';
import 'package:urban_sync_flutter/design/tokens.dart';
import 'package:urban_sync_flutter/features/account/auth_service.dart';
import 'package:urban_sync_flutter/features/incident/incident.dart';
import 'package:urban_sync_flutter/features/incident/incident_repository.dart';
import 'package:urban_sync_flutter/features/shell/nav_items.dart';

const wide = Size(1280, 800);
const breakpoint = Size(1000, 700);
const tablet = Size(768, 1024);
const phone = Size(360, 740);

class FailingRepository implements IncidentRepository {
  @override
  Future<Incident> create({
    required String address,
    required String description,
  }) async => throw Exception('offline');

  @override
  Future<List<Incident>> list() async => throw Exception('offline');
}

Future<void> pumpApp(
  WidgetTester tester, {
  Size size = wide,
  IncidentRepository? incidents,
}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(
    UrbanSyncApp(
      authService: DemoAuthService(),
      incidents: incidents ?? InMemoryIncidentRepository(),
    ),
  );
  await tester.pumpAndSettle();
}

Future<void> tap(WidgetTester tester, Finder finder) async {
  await tester.ensureVisible(finder);
  await tester.tap(finder);
  await tester.pumpAndSettle();
}

Future<void> enter(WidgetTester tester, String label, String value) =>
    tester.enterText(find.widgetWithText(TextFormField, label), value);

Finder button(String label) => find.widgetWithText(FilledButton, label);

final signInButton = find.widgetWithText(OutlinedButton, 'Sign in');

String currentPath(WidgetTester tester) =>
    GoRouter.of(tester.element(find.byType(Scaffold).first)).state.uri.path;

String pageTitle(String linkLabel) =>
    linkLabel == 'Report' ? 'Report a problem' : linkLabel;

void main() {
  for (final size in [wide, breakpoint, tablet, phone]) {
    testWidgets('every nav link opens its page at ${size.width}', (
      tester,
    ) async {
      await pumpApp(tester, size: size);
      final isWide = size.width >= AppSizes.wideBreakpoint;

      for (final section in navSections) {
        for (final link in section.links) {
          if (!isWide) {
            await tap(tester, find.byTooltip('Open navigation menu'));
            await tap(tester, find.widgetWithText(ListTile, link.label));
          } else {
            await tap(tester, find.widgetWithText(TextButton, section.label));
            if (section.links.length > 1) {
              await tap(
                tester,
                find.widgetWithText(MenuItemButton, link.label),
              );
            }
          }
          expect(currentPath(tester), link.path);
          expect(find.text(pageTitle(link.label)), findsWidgets);
          expect(tester.takeException(), isNull);
        }
      }
    });
  }

  testWidgets('get started validates and carries the address to a report '
      'that reaches the dashboard', (tester) async {
    await pumpApp(tester);

    await tap(tester, button('Get started'));
    expect(find.text('Address needs at least 5 characters'), findsOneWidget);

    await enter(tester, 'Address', 'Road 1, Jeedimetla & Co');
    await tap(tester, button('Get started'));
    expect(find.text('Report a problem'), findsOneWidget);
    expect(find.text('Road 1, Jeedimetla & Co'), findsOneWidget);

    await enter(tester, 'Description', 'Pile of broken concrete');
    await tap(tester, button('Submit report'));
    expect(find.textContaining('Report DEMO-1 saved'), findsOneWidget);

    await tap(tester, find.widgetWithText(TextButton, 'Dashboard'));
    expect(find.text('Road 1, Jeedimetla & Co'), findsOneWidget);
    expect(find.text('Submitted'), findsOneWidget);
  });

  testWidgets('a failed submit and a failed load are both reported', (
    tester,
  ) async {
    await pumpApp(tester, incidents: FailingRepository());

    await tap(tester, find.widgetWithText(TextButton, 'Report'));
    await enter(tester, 'Address', 'Road 1, Jeedimetla');
    await enter(tester, 'Description', 'Pile of broken concrete');
    await tap(tester, button('Submit report'));
    expect(find.textContaining('Something went wrong'), findsOneWidget);
    expect(find.text('Road 1, Jeedimetla'), findsOneWidget);

    await tap(tester, find.widgetWithText(TextButton, 'Dashboard'));
    expect(find.text('Could not load reports.'), findsOneWidget);
  });

  for (final size in [wide, phone]) {
    testWidgets('a home card opens its feature at ${size.width}', (
      tester,
    ) async {
      await pumpApp(tester, size: size);
      await tap(tester, find.text('Recycling'));
      expect(currentPath(tester), '/recycling');
    });
  }

  testWidgets('sign up then sign out', (tester) async {
    await pumpApp(tester, size: phone);

    await tap(tester, signInButton);
    await tap(tester, find.text('New here? Create an account'));
    await enter(tester, 'Email', 'resident@example.com');
    await enter(tester, 'Password', 'long-enough');
    await tap(tester, button('Sign up'));
    expect(find.text('No reports yet.'), findsOneWidget);

    await tap(tester, find.byTooltip('Account'));
    expect(find.text('resident@example.com'), findsOneWidget);
    await tap(tester, find.text('Sign out'));
    expect(signInButton, findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('contact form says the message is not sent', (tester) async {
    await pumpApp(tester, size: phone);
    await tap(tester, find.byTooltip('Open navigation menu'));
    await tap(tester, find.widgetWithText(ListTile, 'Contact us'));

    await enter(tester, 'Email', 'bad');
    await tap(tester, button('Send message'));
    expect(find.text('Enter a valid email address'), findsOneWidget);

    await enter(tester, 'Email', 'resident@example.com');
    await enter(tester, 'Message', 'Hello from the beach');
    await tap(tester, button('Send message'));
    expect(find.textContaining('not sent'), findsOneWidget);
  });
}
