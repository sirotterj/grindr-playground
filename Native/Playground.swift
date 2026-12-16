import Foundation
import WebKit
import SQLite3
#if os(macOS)
import AppKit
#else
import UIKit
#endif

final class LocalStore {
    private var db: OpaquePointer?
    init(source: URL) throws {
        let fm = FileManager.default
        let support = try fm.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        let folder = support.appendingPathComponent("GrindrPlayground", isDirectory: true)
        try fm.createDirectory(at: folder, withIntermediateDirectories: true)
        let dest = folder.appendingPathComponent("session-v1.sqlite")
        if !fm.fileExists(atPath: dest.path) {
            try fm.copyItem(at: source, to: dest)
            try fm.setAttributes([.posixPermissions: 0o600], ofItemAtPath: dest.path)
        }
        guard sqlite3_open_v2(dest.path, &db, SQLITE_OPEN_READWRITE | SQLITE_OPEN_FULLMUTEX, nil)==SQLITE_OK else { throw CocoaError(.fileReadUnknown) }
        sqlite3_busy_timeout(db, 2000)
    }
    deinit { sqlite3_close(db) }
    func read() -> String? {
        var st: OpaquePointer?
        defer { sqlite3_finalize(st) }
        guard sqlite3_prepare_v2(db,"SELECT body FROM sessions WHERE id=1",-1,&st,nil)==SQLITE_OK,
              sqlite3_step(st)==SQLITE_ROW,let value=sqlite3_column_text(st,0) else { return nil }
        return String(cString:value)
    }
    func write(_ value: String) -> Bool {
        var st: OpaquePointer?
        defer { sqlite3_finalize(st) }
        let sql = "UPDATE sessions SET body=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=1"
        guard sqlite3_prepare_v2(db,sql,-1,&st,nil)==SQLITE_OK else { return false }
        return value.withCString { string in
            sqlite3_bind_text(st,1,string,-1,nil)==SQLITE_OK && sqlite3_step(st)==SQLITE_DONE
        }
    }
}

@MainActor final class Playground: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    var web: WKWebView!
    private var store: LocalStore!
    func start() {
        let folder = Bundle.main.resourceURL!.appendingPathComponent("Web",isDirectory:true)
        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        #if os(iOS)
        config.allowsInlineMediaPlayback = true
        let mobile = true
        #else
        let mobile = false
        #endif
        do { store = try LocalStore(source:folder.appendingPathComponent("demo.sqlite")) }
        catch { fatalError("Cannot open the bundled playground database. \(error)") }
        let payload = Data((store.read() ?? "null").utf8).base64EncodedString()
        let hook = "window.PLAYGROUND_IOS=\(mobile);window.PLAYGROUND_STATE=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('\(payload)'),c=>c.charCodeAt(0))));"
        config.userContentController.addUserScript(WKUserScript(source:hook,injectionTime:.atDocumentStart,forMainFrameOnly:true))
        config.userContentController.add(self,name:"persist")
        web = WKWebView(frame:.zero,configuration:config)
        web.navigationDelegate = self
        web.underPageBackgroundColor = .black
        #if os(iOS)
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        #endif
        web.loadFileURL(folder.appendingPathComponent("index.html"),allowingReadAccessTo:folder)
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.name=="persist", let body=message.body as? String else { return }
        if !store.write(body) { web.evaluateJavaScript("toast('Save failed. Session is in memory.')") }
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { startAgain() }
    private func startAgain() {
        let controller = web.configuration.userContentController
        let payload = Data((store.read() ?? "null").utf8).base64EncodedString()
        controller.addUserScript(WKUserScript(source:"window.PLAYGROUND_STATE=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('\(payload)'),c=>c.charCodeAt(0))));",injectionTime:.atDocumentStart,forMainFrameOnly:true))
        web.reload()
    }
}
#if os(macOS)
@main @MainActor final class Desktop: NSObject, NSApplicationDelegate {
    let app = Playground()
    var window: NSWindow!
    static func main() {
        let desktop=Desktop()
        let application=NSApplication.shared
        application.setActivationPolicy(.regular)
        application.delegate=desktop
        withExtendedLifetime(desktop){ application.run() }
    }
    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu=NSMenu()
        let file=menu.addItem(withTitle:"Playground",action:nil,keyEquivalent:"")
        let sub=NSMenu()
        sub.addItem(withTitle:"Demo controls…",action:#selector(lab),keyEquivalent:",").target=self
        sub.addItem(withTitle:"Back",action:#selector(back),keyEquivalent:"[").target=self
        sub.addItem(.separator())
        sub.addItem(withTitle:"Quit Grindr Playground",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        file.submenu=sub
        let edit=menu.addItem(withTitle:"Edit",action:nil,keyEquivalent:"")
        let actions=NSMenu(title:"Edit")
        for (label,key) in [("Cut","x"),("Copy","c"),("Paste","v"),("Select All","a")] {
            actions.addItem(withTitle:label,action:NSSelectorFromString(label=="Select All" ? "selectAll:" : label.lowercased()+":"),keyEquivalent:key)
        }
        edit.submenu=actions
        NSApp.mainMenu=menu
        let scale=min(1.05,((NSScreen.main?.visibleFrame.height ?? 950)-55)/956)
        let size=NSSize(width:round(440*scale),height:round(956*scale))
        window=NSWindow(contentRect:NSRect(origin:.zero,size:size),styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.title="Grindr Playground · Offline"
        window.appearance=NSAppearance(named:.darkAqua)
        window.backgroundColor = .black
        window.contentAspectRatio=NSSize(width:440,height:956)
        window.contentMinSize=NSSize(width:280,height:608)
        app.start()
        window.contentView=app.web
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
    }
    @objc func lab(){app.web.evaluateJavaScript("showLab()")}
    @objc func back(){app.web.evaluateJavaScript("backOut()")}
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{true}
}
#else
@main @MainActor final class Mobile: UIResponder, UIApplicationDelegate {
    let app = Playground()
    var window:UIWindow?
    func application(_ application:UIApplication,didFinishLaunchingWithOptions launchOptions:[UIApplication.LaunchOptionsKey:Any]?=nil)->Bool {
        let host=UIViewController()
        app.start()
        host.view=app.web
        let window=UIWindow(frame:UIScreen.main.bounds)
        self.window=window
        window.overrideUserInterfaceStyle = .dark
        window.rootViewController=host
        window.makeKeyAndVisible()
        return true
    }
}
#endif

