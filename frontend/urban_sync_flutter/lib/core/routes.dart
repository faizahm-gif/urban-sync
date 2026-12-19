/// Every URL in the app.
abstract final class Routes {
  static const home = '/';
  static const signIn = '/sign-in';
  static const dashboard = '/dashboard';
  static const report = '/report';
  static const map = '/map';
  static const twin = '/3d';
  static const recycling = '/recycling';
  static const recovery = '/recovery';
  static const vision = '/vision-model';
  static const about = '/about';
  static const contact = '/contact';

  static const addressParameter = 'address';

  static String reportAt(String address) => Uri(
    path: report,
    queryParameters: {addressParameter: address},
  ).toString();
}
