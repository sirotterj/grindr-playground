import UIKit
import WebKit

/// The test target has a different bundle ID, a nonpersistent WebKit store and
/// no user database. Its only inputs are the release bundle and the test script.
@main @MainActor
final class SimulatorCheck: UIResponder, UIApplicationDelegate, WKScriptMessageHandler {
  var window: UIWindow?
  var web: WKWebView!
  let reports = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let folder = Bundle.main.resourceURL!.appendingPathComponent("Web", isDirectory: true)
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .nonPersistent()
    config.allowsInlineMediaPlayback = true
    config.mediaTypesRequiringUserActionForPlayback = []
    config.setURLSchemeHandler(
      PortraitScheme(folder: folder.appendingPathComponent("media")), forURLScheme: "portrait")
    let controller = config.userContentController
    controller.add(self, name: "results")
    controller.addUserScript(
      WKUserScript(
        source: "window.PLAYGROUND_IOS=true;window.PORTRAIT_RENDERER=true;",
        injectionTime: .atDocumentStart, forMainFrameOnly: true))
    let script = try! String(
      contentsOf: Bundle.main.url(forResource: "rendering", withExtension: "js")!, encoding: .utf8)
    controller.addUserScript(
      WKUserScript(source: script, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
    let host = UIViewController()
    web = WKWebView(frame: .zero, configuration: config)
    web.scrollView.contentInsetAdjustmentBehavior = .never
    web.scrollView.bounces = false
    host.view = web
    let frame = UIWindow(frame: UIScreen.main.bounds)
    window = frame
    frame.rootViewController = host
    frame.overrideUserInterfaceStyle = .dark
    frame.makeKeyAndVisible()
    web.loadFileURL(folder.appendingPathComponent("index.html"), allowingReadAccessTo: folder)
    return true
  }
  func userContentController(
    _ controller: WKUserContentController, didReceive message: WKScriptMessage
  ) {
    guard let body = message.body as? String else { return }
    let path = reports.appendingPathComponent("checks.txt")
    if body.hasPrefix("snapshot "), let name = body.split(separator: " ").last {
      let cfg = WKSnapshotConfiguration()
      cfg.snapshotWidth = 176
      web.takeSnapshot(with: cfg) { [self] image, error in
        if let png = image?.pngData() {
          try? png.write(to: reports.appendingPathComponent(String(name) + ".png"))
        }
        web.evaluateJavaScript("window.renderedTestFrame?.()")
      }
    } else {
      try? body.write(to: path, atomically: true, encoding: .utf8)
    }
  }
}
