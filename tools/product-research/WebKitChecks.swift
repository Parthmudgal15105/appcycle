import AppKit
import WebKit

// Uses a disposable data store and the synthetic JavaScript bridge in the fixture.
final class ProductRunner: NSObject, WKNavigationDelegate {
    let view: WKWebView
    let window: NSWindow
    let screenshot: String?
    init(path: String, screenshot: String?) {
        self.screenshot = screenshot
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        view = WKWebView(frame: NSRect(x: 0, y: 0, width: 1280, height: 850), configuration: config)
        window = NSWindow(contentRect: view.frame, styleMask: [.titled, .closable], backing: .buffered, defer: false)
        super.init()
        window.title = "Appcycle — isolated product checks"
        window.contentView = view
        view.navigationDelegate = self
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        let url = URL(fileURLWithPath: path)
        view.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        DispatchQueue.main.asyncAfter(deadline: .now() + 45) { self.fail("WebKit checks timed out") }
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        view.evaluateJavaScript("document.getElementById('runProduct').click();void 0") { _, error in
            if let error { self.fail(error.localizedDescription) } else { self.poll() }
        }
    }
    func poll() {
        view.evaluateJavaScript("document.getElementById('productReport')?.dataset.complete==='true'?document.getElementById('productReport').textContent:null") { result, error in
            if let error { self.fail(error.localizedDescription); return }
            if let text = result as? String, let data = text.data(using: .utf8),
               let report = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
               let passed = report["passed"] as? Int, let total = report["total"] as? Int {
                print(text)
                let status: Int32 = passed == total ? 0 : 1
                guard let path = self.screenshot else { exit(status) }
                self.view.takeSnapshot(with: nil) { image, error in
                    guard error == nil, let tiff = image?.tiffRepresentation,
                          let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) else {
                        self.fail("Could not capture synthetic workspace"); return
                    }
                    do { try png.write(to: URL(fileURLWithPath: path)); exit(status) }
                    catch { self.fail(error.localizedDescription) }
                }
            } else {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { self.poll() }
            }
        }
    }
    func fail(_ message: String) { print("ERROR: \(message)"); exit(1) }
}
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let runner = ProductRunner(path: CommandLine.arguments[1], screenshot: CommandLine.arguments.count > 2 ? CommandLine.arguments[2] : nil)
withExtendedLifetime(runner) { app.run() }
