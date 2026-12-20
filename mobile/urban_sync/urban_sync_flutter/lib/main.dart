// The webview and image picker packages still build on package:flutter/material.dart.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

/// Address of the deployed Urban Sync web app, set at build time:
/// `flutter build apk --dart-define=APP_URL=https://urbansync.example.org`.
/// The default reaches the Vite dev server on the host machine from the Android emulator.
const appUrl = String.fromEnvironment(
  'APP_URL',
  defaultValue: 'http://10.0.2.2:5173',
);

const _background = Color(0xFF0F1419);
const _primary = Color(0xFF2DD4BF);

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const UrbanSyncApp());
}

class UrbanSyncApp extends StatelessWidget {
  const UrbanSyncApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Urban Sync',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: _primary,
          brightness: Brightness.dark,
        ),
        scaffoldBackgroundColor: _background,
      ),
      home: WebShell(url: Uri.parse(appUrl)),
    );
  }
}

/// Whether a page at [origin] may ask for the device location: only the Urban Sync app itself.
bool allowsLocationFor(Uri app, String origin) {
  final requester = Uri.tryParse(origin);
  return requester != null &&
      requester.scheme == app.scheme &&
      requester.host == app.host &&
      requester.port == app.port;
}

/// Runs the Urban Sync web app full screen, so every page (map, report form, vision model,
/// 3D twin, recycling, recovery, dashboard, sign-up) is the same code as the website.
class WebShell extends StatefulWidget {
  const WebShell({super.key, required this.url});

  final Uri url;

  @override
  State<WebShell> createState() => _WebShellState();
}

class _WebShellState extends State<WebShell> {
  late final WebViewController _controller;
  final _picker = ImagePicker();
  int _progress = 0;
  String? _error;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(_background)
      ..setNavigationDelegate(
        NavigationDelegate(
          onProgress: (progress) => setState(() => _progress = progress),
          onPageStarted: (_) => setState(() => _error = null),
          onWebResourceError: (error) {
            if (error.isForMainFrame ?? true) {
              setState(() => _error = error.description);
            }
          },
        ),
      )
      ..loadRequest(widget.url);

    // iOS's WKWebView handles file inputs and geolocation itself; Android needs the app to.
    final platform = _controller.platform;
    if (platform is AndroidWebViewController) {
      platform.setOnShowFileSelector(_choosePhotos);
      platform.setGeolocationPermissionsPromptCallbacks(
        onShowPrompt: _answerLocationRequest,
      );
    }
  }

  Future<List<String>> _choosePhotos(FileSelectorParams params) async {
    final source = params.isCaptureEnabled
        ? ImageSource.camera
        : await _askPhotoSource();
    if (source == null) return [];

    final multiple = params.mode == FileSelectorMode.openMultiple;
    final files = source == ImageSource.gallery && multiple
        ? await _picker.pickMultiImage()
        : [?await _picker.pickImage(source: source)];
    return [for (final file in files) Uri.file(file.path).toString()];
  }

  Future<ImageSource?> _askPhotoSource() {
    return showModalBottomSheet<ImageSource>(
      context: context,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.photo_camera),
              title: const Text('Take a photo'),
              onTap: () => Navigator.pop(context, ImageSource.camera),
            ),
            ListTile(
              leading: const Icon(Icons.photo_library),
              title: const Text('Choose from gallery'),
              onTap: () => Navigator.pop(context, ImageSource.gallery),
            ),
          ],
        ),
      ),
    );
  }

  Future<GeolocationPermissionsResponse> _answerLocationRequest(
    GeolocationPermissionsRequestParams request,
  ) async {
    final allowed =
        allowsLocationFor(widget.url, request.origin) &&
        (await Permission.locationWhenInUse.request()).isGranted;
    return GeolocationPermissionsResponse(allow: allowed, retain: false);
  }

  Future<void> _goBack() async {
    if (await _controller.canGoBack()) {
      await _controller.goBack();
    } else {
      await SystemNavigator.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _goBack();
      },
      child: Scaffold(
        body: SafeArea(
          child: Stack(
            children: [
              WebViewWidget(controller: _controller),
              if (_progress < 100)
                LinearProgressIndicator(
                  value: _progress / 100,
                  color: _primary,
                ),
              if (_error != null)
                _OfflineView(
                  detail: _error!,
                  onRetry: () => _controller.loadRequest(widget.url),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _OfflineView extends StatelessWidget {
  const _OfflineView({required this.detail, required this.onRetry});

  final String detail;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: _background,
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.cloud_off, size: 48, color: _primary),
              const SizedBox(height: 16),
              Text(
                "Can't reach Urban Sync",
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 8),
              Text(
                'Check your connection and try again.\n$detail',
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              FilledButton.icon(
                onPressed: onRetry,
                icon: const Icon(Icons.refresh),
                label: const Text('Try again'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
