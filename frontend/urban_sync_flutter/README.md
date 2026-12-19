# Urban Sync app

Skeleton of the web and mobile app.

    flutter pub get
    flutter run -d chrome
    flutter test

Layout: `lib/core` (routes, scope, validators), `lib/design` (colours, theme,
shared widgets), `lib/features/<feature>`.

Sign-in, reports and the contact form are demos. No backend is connected. The
real services plug in at `lib/main.dart`.
