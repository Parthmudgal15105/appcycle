// Executes the generated Mac interface with a synthetic bridge and temporary WebKit storage.
import AppKit
import WebKit

final class AuditRunner: NSObject, WKNavigationDelegate {
    let view: WKWebView
    let window: NSWindow
    var reports: [Any] = []
    var stage = 0
    var polls = 0
    init(path: String) {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        view = WKWebView(frame: NSRect(x: 0, y: 0, width: 1280, height: 850), configuration: config)
        window = NSWindow(contentRect: view.frame, styleMask: [.titled, .closable], backing: .buffered, defer: false)
        super.init()
        window.title = "Appcycle — isolated audit"
        window.contentView = view
        view.navigationDelegate = self
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        let url = URL(fileURLWithPath: path)
        view.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        DispatchQueue.main.asyncAfter(deadline: .now() + 45) { self.finish(error: "WebKit fixture timed out") }
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        view.evaluateJavaScript("document.getElementById('runInteractions').click();void 0") { _, error in
            if let error { self.finish(error: error.localizedDescription) } else { self.poll() }
        }
    }
    func poll() {
        let id = stage == 0 ? "interactionReport" : stage == 1 ? "nativeBridgeReport" : "auditReport"
        view.evaluateJavaScript("document.getElementById('\(id)')?.dataset.complete==='true'?document.getElementById('\(id)').textContent:null") { result, error in
            if let error { self.finish(error: error.localizedDescription); return }
            if let text = result as? String, let data = text.data(using: .utf8), let report = try? JSONSerialization.jsonObject(with: data) {
                self.reports.append(report)
                self.stage += 1
                if self.stage == 3 { self.finish(); return }
                let selector = self.stage == 1 ? "nativeRun" : "auditRun"
                self.view.evaluateJavaScript("\(selector).click();void 0") { _, error in
                    if let error { self.finish(error: error.localizedDescription) } else { self.poll() }
                }
            } else {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { self.poll() }
            }
        }
    }
    func finish(error: String? = nil) {
        if let error { reports.append(["error": error]) }
        let failed = error != nil || reports.contains { item in
            guard let report = item as? [String: Any], let passed = report["passed"] as? Int, let total = report["total"] as? Int else { return true }
            return passed != total
        }
        if let data = try? JSONSerialization.data(withJSONObject: reports, options: [.prettyPrinted, .sortedKeys]), let text = String(data: data, encoding: .utf8) { print(text) }
        exit(failed ? 1 : 0)
    }
}
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let runner = AuditRunner(path: CommandLine.arguments[1])
withExtendedLifetime(runner) { app.run() }
