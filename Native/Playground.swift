import Foundation
import WebKit

#if os(macOS)
  import AppKit
#else
  import UIKit
#endif

@MainActor final class Playground: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
  var web: WKWebView!
  private let folder = Bundle.main.resourceURL!.appendingPathComponent("Web", isDirectory: true)
  private var writer: SessionWriter?
  private var retryOpen: Task<Void, Never>?
  func flushPending() { writer?.flush() }

  func start() {
    let config = WKWebViewConfiguration()
    config.mediaTypesRequiringUserActionForPlayback = []
    config.setURLSchemeHandler(
      PortraitScheme(folder: folder.appendingPathComponent("media")), forURLScheme: "portrait")
    #if os(iOS)
      config.allowsInlineMediaPlayback = true
    #endif
    config.userContentController.add(self, name: "persist")
    web = WKWebView(frame: .zero, configuration: config)
    web.navigationDelegate = self
    web.underPageBackgroundColor = .black
    #if os(iOS)
      web.scrollView.contentInsetAdjustmentBehavior = .never
      web.scrollView.bounces = false
    #endif
    restore()
  }

  // A locked session must never be mistaken for a first launch. The static
  // retry screen contains no app scripts and cannot replace the existing save.
  private func restore() {
    retryOpen?.cancel()
    let controller = web.configuration.userContentController
    controller.removeAllUserScripts()
    do {
      let body: String
      if let pending = writer?.pending {
        body = pending
      } else {
        let store = try LocalStore(source: folder.appendingPathComponent("data/demo.sqlite"))
        body = try store.sessionBody()
        startWriter(store)
      }
      installState(body, on: controller)
      web.loadFileURL(folder.appendingPathComponent("index.html"), allowingReadAccessTo: folder)
    } catch {
      if web.url?.lastPathComponent != "recovery.html" {
        web.loadFileURL(
          folder.appendingPathComponent("recovery.html"), allowingReadAccessTo: folder)
      }
      retryOpen = Task { [weak self] in
        try? await Task.sleep(nanoseconds: 2_000_000_000)
        guard !Task.isCancelled else { return }
        self?.restore()
      }
    }
  }

  private func startWriter(_ store: LocalStore) {
    writer = SessionWriter(write: store.write) { [weak self] status in
      let notice: String
      switch status {
      case .saved: notice = "Changes saved"
      case .storageFull: notice = "Storage full. Free up space. Retrying automatically."
      case .unavailable: notice = "Save delayed. Keep the demo open while it retries."
      }
      self?.web.callAsyncJavaScript(
        "window.toast?.(notice)", arguments: ["notice": notice], in: nil, in: .page,
        completionHandler: nil)
    }
  }

  func userContentController(
    _ userContentController: WKUserContentController, didReceive message: WKScriptMessage
  ) {
    guard message.frameInfo.isMainFrame, message.name == "persist",
      let body = message.body as? String
    else { return }
    writer?.submit(body)
  }
  func webView(
    _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
  }
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    restore()
  }
  private func installState(_ body: String, on controller: WKUserContentController) {
    #if os(iOS)
      let mobile = true
    #else
      let mobile = false
    #endif
    let payload = Data(body.utf8).base64EncodedString()
    let hook =
      "window.PORTRAIT_RENDERER=true;window.PLAYGROUND_IOS=\(mobile);window.PLAYGROUND_STATE=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('\(payload)'),c=>c.charCodeAt(0))));"
    controller.addUserScript(
      WKUserScript(source: hook, injectionTime: .atDocumentStart, forMainFrameOnly: true))
  }
}
#if os(macOS)
  @main @MainActor final class Desktop: NSObject, NSApplicationDelegate {
    let app = Playground()
    var window: NSWindow!
    static func main() {
      let desktop = Desktop()
      let application = NSApplication.shared
      application.setActivationPolicy(.regular)
      application.delegate = desktop
      withExtendedLifetime(desktop) { application.run() }
    }
    func applicationDidFinishLaunching(_ notification: Notification) {
      let menu = NSMenu()
      let file = menu.addItem(withTitle: "Playground", action: nil, keyEquivalent: "")
      let sub = NSMenu()
      sub.addItem(withTitle: "Demo controls…", action: #selector(lab), keyEquivalent: ",").target =
        self
      sub.addItem(withTitle: "Back", action: #selector(back), keyEquivalent: "[").target = self
      sub.addItem(.separator())
      sub.addItem(
        withTitle: "Quit Grindr Playground", action: #selector(NSApplication.terminate(_:)),
        keyEquivalent: "q")
      file.submenu = sub
      let edit = menu.addItem(withTitle: "Edit", action: nil, keyEquivalent: "")
      let actions = NSMenu(title: "Edit")
      for (label, key) in [("Cut", "x"), ("Copy", "c"), ("Paste", "v"), ("Select All", "a")] {
        actions.addItem(
          withTitle: label,
          action: NSSelectorFromString(
            label == "Select All" ? "selectAll:" : label.lowercased() + ":"), keyEquivalent: key)
      }
      edit.submenu = actions
      NSApp.mainMenu = menu
      let scale = min(1.05, ((NSScreen.main?.visibleFrame.height ?? 950) - 55) / 956)
      let size = NSSize(width: round(440 * scale), height: round(956 * scale))
      window = NSWindow(
        contentRect: NSRect(origin: .zero, size: size),
        styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered,
        defer: false)
      window.title = "Grindr Playground · Offline"
      window.appearance = NSAppearance(named: .darkAqua)
      window.backgroundColor = .black
      window.contentAspectRatio = NSSize(width: 440, height: 956)
      window.contentMinSize = NSSize(width: 280, height: 608)
      app.start()
      window.contentView = app.web
      window.center()
      window.makeKeyAndOrderFront(nil)
      NSApp.activate(ignoringOtherApps: true)
    }
    func applicationDidBecomeActive(_ notification: Notification) { app.flushPending() }
    func applicationWillTerminate(_ notification: Notification) { app.flushPending() }
    @objc func lab() { app.web.evaluateJavaScript("showLab()") }
    @objc func back() { app.web.evaluateJavaScript("backOut()") }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
  }
#else
  @main @MainActor final class Mobile: UIResponder, UIApplicationDelegate {
    let app = Playground()
    var window: UIWindow?
    func applicationDidBecomeActive(_ application: UIApplication) { app.flushPending() }
    func applicationDidEnterBackground(_ application: UIApplication) { app.flushPending() }
    func application(
      _ application: UIApplication,
      didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
      let host = UIViewController()
      app.start()
      host.view = app.web
      let window = UIWindow(frame: UIScreen.main.bounds)
      self.window = window
      window.overrideUserInterfaceStyle = .dark
      window.rootViewController = host
      window.makeKeyAndVisible()
      return true
    }
  }
#endif
