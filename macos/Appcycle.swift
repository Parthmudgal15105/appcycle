import AppKit
import WebKit
import UniformTypeIdentifiers

final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKUIDelegate, WKNavigationDelegate, NSMenuItemValidation {
    var window: NSWindow!
    var webView: WKWebView!
    var quitGate = QuitGate()
    var quitDeadline: DispatchWorkItem?
    var forceQuit = false
    var workspaceReady = false
    var activeSession: String?
    var uiReady = false
    var modalOpen = false
    var editorOpen = false
    var searchAvailable = false
    var matchesAvailable = false
    var settingsWindow: NSWindow?
    var helpWindow: NSWindow?
    var appearancePicker: NSPopUpButton?
    var settingsBackupButton: NSButton?
    var terminating: Bool { quitGate.attempt != nil }
    lazy var store = WorkspaceStore(directory: dataDirectory)
    var webRoot: URL { Bundle.main.resourceURL!.appendingPathComponent("Web", isDirectory: true) }
    var entryURL: URL { webRoot.appendingPathComponent("index.html") }
    var dataDirectory: URL {
#if APPCYCLE_TESTING
        if let path = Bundle.main.object(forInfoDictionaryKey: "AppcycleTestDataDirectory") as? String { return URL(fileURLWithPath: path, isDirectory: true) }
#endif
        return FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Appcycle", isDirectory: true)
    }
    var workspaceURL: URL { dataDirectory.appendingPathComponent("workspace.json") }

    func applyAppearance(_ preference: String) {
        appearancePicker?.selectItem(withTitle: preference.capitalized)
        NSApplication.shared.appearance = preference == "dark" ? NSAppearance(named: .darkAqua) : preference == "light" ? NSAppearance(named: .aqua) : nil
    }
    func applicationDidFinishLaunching(_ notification: Notification) {
        let savedAppearance = UserDefaults.standard.string(forKey: "AppcycleAppearance") ?? "system"
        let preference = ["system", "light", "dark"].contains(savedAppearance) ? savedAppearance : "system"
        applyAppearance(preference)
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        let bridge = """
        (() => {
          window.appcycleAppearancePreference = "\(preference)";
          window.appcycleAccessibility = \(accessibilityJSON());
          const session = String(Date.now()) + '-' + Math.random().toString(36);
          let serial = 0;
          const pending = new Map();
          window.appcycleDesktop = {
            request(method, data = null) {
              return new Promise((resolve, reject) => {
                const id = String(++serial);
                pending.set(id, {resolve, reject});
                window.webkit.messageHandlers.appcycle.postMessage({id, method, data, session});
              });
            },
            reply(id, result, error, responseSession) {
              if (responseSession !== session) return;
              const task = pending.get(id); if (!task) return;
              pending.delete(id);
              if (error) task.reject(new Error(error)); else task.resolve(result);
            }
          };
          if (!crypto.randomUUID) crypto.randomUUID = () => '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (Number(c) ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> Number(c) / 4).toString(16));
        })();
        """
        config.userContentController.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController.add(self, name: "appcycle")
        webView = WKWebView(frame: .zero, configuration: config)
        webView.uiDelegate = self
        webView.navigationDelegate = self
        webView.allowsBackForwardNavigationGestures = false
        webView.underPageBackgroundColor = .windowBackgroundColor
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 850), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Appcycle"
        window.minSize = NSSize(width: 760, height: 580)
        window.contentView = webView
        window.delegate = self
        window.isReleasedWhenClosed = false
        window.setFrameAutosaveName("AppcycleMainWindow")
        if !window.setFrameUsingName("AppcycleMainWindow") { window.center() }
        if !NSScreen.screens.contains(where: { $0.visibleFrame.intersects(window.frame) }) { window.center() }
        NSWorkspace.shared.notificationCenter.addObserver(self, selector: #selector(accessibilityDisplayChanged), name: NSWorkspace.accessibilityDisplayOptionsDidChangeNotification, object: nil)
        setupMenu()
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("Web", isDirectory: true) else { return }
        webView.loadFileURL(root.appendingPathComponent("index.html"), allowingReadAccessTo: root)
        window.makeKeyAndOrderFront(nil)
        NSApplication.shared.activate(ignoringOtherApps: true)
    }

    @discardableResult
    func command(_ menu: NSMenu, _ title: String, _ action: Selector, _ key: String = "", modifiers: NSEvent.ModifierFlags = .command) -> NSMenuItem {
        let item = menu.addItem(withTitle: title, action: action, keyEquivalent: key)
        item.target = self; item.keyEquivalentModifierMask = modifiers; return item
    }
    func setupMenu() {
        let menu = NSMenu()
        func submenu(_ title: String) -> NSMenu { let item = NSMenuItem(); let result = NSMenu(title: title); item.submenu = result; menu.addItem(item); return result }
        let appMenu = submenu("Appcycle")
        command(appMenu, "About Appcycle", #selector(about))
        appMenu.addItem(.separator()); command(appMenu, "Settings…", #selector(showSettings), ",")
        appMenu.addItem(.separator())
        let services = NSMenu(title: "Services"); let servicesItem = NSMenuItem(title: "Services", action: nil, keyEquivalent: ""); servicesItem.submenu = services; appMenu.addItem(servicesItem); NSApp.servicesMenu = services
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Hide Appcycle", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        let hideOthers = appMenu.addItem(withTitle: "Hide Others", action: #selector(NSApplication.hideOtherApplications(_:)), keyEquivalent: "h"); hideOthers.keyEquivalentModifierMask = [.command, .option]
        appMenu.addItem(withTitle: "Show All", action: #selector(NSApplication.unhideAllApplications(_:)), keyEquivalent: "")
        appMenu.addItem(.separator()); appMenu.addItem(withTitle: "Quit Appcycle", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let file = submenu("File")
        command(file, "New Project", #selector(newProject), "n")
        command(file, "Import Prompts…", #selector(importPrompts), "i")
        file.addItem(.separator()); file.addItem(withTitle: "Close Window", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        command(file, "Save Workspace", #selector(saveWorkspace), "s")
        file.addItem(.separator()); command(file, "Export Backup…", #selector(exportBackup), "e"); command(file, "Restore Backup…", #selector(restoreBackup))
        let edit = submenu("Edit")
        edit.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
        let redo = edit.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "z"); redo.keyEquivalentModifierMask = [.command, .shift]
        edit.addItem(.separator())
        for (title, selector, key) in [("Cut", #selector(NSText.cut(_:)), "x"), ("Copy", #selector(NSText.copy(_:)), "c"), ("Paste", #selector(NSText.paste(_:)), "v"), ("Select All", #selector(NSText.selectAll(_:)), "a")] { edit.addItem(withTitle: title, action: selector, keyEquivalent: key) }
        edit.addItem(.separator()); command(edit, "Find…", #selector(findInPrompt), "f"); command(edit, "Find Next", #selector(findNext), "g"); command(edit, "Find Previous", #selector(findPrevious), "g", modifiers: [.command, .shift])
        let view = submenu("View")
        command(view, "Prompt Library", #selector(library), "1"); command(view, "My Projects", #selector(projects), "2"); command(view, "Prompt Summary", #selector(summary), "3")
        let windows = submenu("Window")
        command(windows, "Show Workspace", #selector(showWorkspace), "0")
        windows.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        windows.addItem(withTitle: "Zoom", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
        NSApp.windowsMenu = windows
        let help = submenu("Help"); command(help, "Appcycle Help", #selector(showHelp), "?"); NSApp.helpMenu = help
        NSApp.mainMenu = menu
    }
    func validateMenuItem(_ item: NSMenuItem) -> Bool {
        let available = workspaceReady && uiReady && !terminating && window.attachedSheet == nil
        let workspaceKey = NSApp.keyWindow == nil || NSApp.keyWindow === window
        switch item.action {
        case #selector(newProject), #selector(importPrompts), #selector(library), #selector(summary), #selector(projects): return available && workspaceKey && !modalOpen
        case #selector(restoreBackup): return uiReady && !terminating && workspaceKey && !modalOpen && window.attachedSheet == nil
        case #selector(exportBackup), #selector(saveWorkspace): return available && workspaceKey && (!modalOpen || editorOpen)
        case #selector(findInPrompt): return available && workspaceKey && (!modalOpen || editorOpen) && (editorOpen || searchAvailable)
        case #selector(findNext), #selector(findPrevious): return available && workspaceKey && editorOpen && matchesAvailable
        case #selector(showSettings), #selector(showWorkspace): return !terminating && window.attachedSheet == nil
        default: return true
        }
    }
    @objc func about() {
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.0.0"
        NSApp.orderFrontStandardAboutPanel(options: [.applicationName: "Appcycle", .applicationVersion: version, .credits: NSAttributedString(string: "Your idea-to-product prompt workspace.\n19 stages. Works offline. Your data stays on this Mac.")])
    }
    @objc func showWorkspace() { window.deminiaturize(nil); window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true) }
    @objc func saveWorkspace() {
        run("""
        (()=>{clearTimeout(saveTimer);const revision=editorRevision,id=editing;
        save().then(ok=>{if(ok&&editorRevision===revision&&editing===id){
          if(document.getElementById('editor').open)document.getElementById('saveState').textContent='Saved on this device';
          else toast('Workspace saved on this device.');
        }});})()
        """)
    }
    @objc func findNext() { run("if(document.getElementById('editor').open)moveMatch(1)") }
    @objc func findPrevious() { run("if(document.getElementById('editor').open)moveMatch(-1)") }
    @objc func newProject() { showWorkspace(); run("if(!document.querySelector('dialog[open]'))newProject()") }
    @objc func importPrompts() { run("if(!document.querySelector('dialog[open]'))document.getElementById('fileInput').click()") }
    @objc func restoreBackup() { run("if(!document.querySelector('dialog[open]'))document.getElementById('backupInput').click()") }
    @objc func exportBackup() { run("exportWorkspace(document.getElementById('exportBtn'))") }
    @objc func findInPrompt() { run("if(document.getElementById('editor').open)focusPromptFind();else document.querySelector('#search,#summarySearch,#improvementSearch')?.focus()") }
    @objc func library() { run("if(!document.querySelector('dialog[open]'))document.getElementById('libraryNav').click()") }
    @objc func summary() { run("if(!document.querySelector('dialog[open]'))document.getElementById('summaryNav').click()") }
    @objc func projects() { run("if(!document.querySelector('dialog[open]'))document.getElementById('projectsNav').click()") }
    func run(_ script: String) { webView.evaluateJavaScript(script, completionHandler: nil) }

    func reply(_ id: String, result: Any = NSNull(), error: String? = nil) {
        guard let data = try? JSONSerialization.data(withJSONObject: [id, result, error as Any? ?? NSNull(), activeSession as Any? ?? NSNull()], options: [.fragmentsAllowed]), let json = String(data: data, encoding: .utf8) else { return }
        run("window.appcycleDesktop.reply(...\(json))")
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let url = message.frameInfo.request.url, trustedEntry(url),
              let body = message.body as? [String: Any], let id = body["id"] as? String, let method = body["method"] as? String, let session = body["session"] as? String else { return }
        if method == "load" { activeSession = session; uiReady = false }
        else if session != activeSession { return }
        do {
            switch method {
            case "appearance":
                guard let preference = body["data"] as? String, ["system", "light", "dark"].contains(preference) else {
                    reply(id, error: "Invalid appearance"); return
                }
                UserDefaults.standard.set(preference, forKey: "AppcycleAppearance")
                applyAppearance(preference)
                reply(id, result: true)
            case "load":
                workspaceReady = false
                let saved = try store.load(); workspaceReady = true
                reply(id, result: saved as Any? ?? NSNull())
            case "save":
                guard workspaceReady else { throw WorkspaceError.notLoaded }
                try store.save(body["data"] as Any)
                reply(id, result: true)
            case "restoreWorkspace":
                try store.replaceFromBackup(body["data"] as Any); workspaceReady = true; reply(id, result: true)
            case "uiState":
                guard let value = body["data"] as? [String: Bool] else { throw WorkspaceError.invalid }
                settingsBackupButton?.isEnabled = workspaceReady
                uiReady = value["ready"] == true; modalOpen = value["modal"] == true; editorOpen = value["editor"] == true; searchAvailable = value["search"] == true; matchesAvailable = value["matches"] == true
                reply(id, result: true)
            case "revealData": revealDataFolder(); reply(id, result: true)
            case "reloadWorkspace": uiReady = false; reply(id, result: true); webView.reload()
            case "recoverPrevious": confirmRecovery(id)
            case "copy":
                guard let text = body["data"] as? String else { throw WorkspaceError.invalid }
                NSPasteboard.general.clearContents(); guard NSPasteboard.general.setString(text, forType: .string) else { throw NSError(domain: "Appcycle", code: 2, userInfo: [NSLocalizedDescriptionKey: "The clipboard is unavailable."]) }
                reply(id, result: true)
            case "export":
                guard let value = body["data"] as? [String: Any], let content = value["content"] as? String, let name = value["name"] as? String else { throw WorkspaceError.invalid }
                guard window.attachedSheet == nil else { reply(id, error: "Finish the current file dialog first."); return }
                let markdown = (name as NSString).pathExtension.lowercased() == "md"
                let panel = NSSavePanel(); panel.title = markdown ? "Export Specialist Prompt" : "Export Appcycle Backup"; panel.allowedContentTypes = markdown ? [UTType(filenameExtension: "md") ?? .plainText] : [.json]; panel.canCreateDirectories = true; panel.isExtensionHidden = false; panel.nameFieldStringValue = name
                panel.beginSheetModal(for: window) { response in
                    guard self.activeSession == session else { return }
                    do {
                        if response == .OK, let url = panel.url { try content.write(to: url, atomically: true, encoding: .utf8); self.reply(id, result: true) }
                        else { self.reply(id, result: false) }
                    } catch { self.reply(id, error: error.localizedDescription) }
                }
            case "finishQuit":
                guard let value = body["data"] as? [String: Any], let attempt = value["attempt"] as? String, let saved = value["saved"] as? Bool else { throw WorkspaceError.invalid }
                reply(id, result: true); finishQuit(attempt, saved: saved)
            default: reply(id, error: "Unknown operation")
            }
        } catch {
            reply(id, error: error.localizedDescription)
            if method == "save", !window.isVisible, !terminating { showWorkspace(); presentError("Your workspace could not be saved", error.localizedDescription + " Your changes are still in the open app. Export a backup before quitting.") }
        }
    }
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        guard window.attachedSheet == nil else { completionHandler(nil); return }
        let panel = NSOpenPanel(); panel.canChooseDirectories = false; panel.canChooseFiles = true; panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.allowedContentTypes = [.plainText, .json, UTType(filenameExtension: "md") ?? .text]
        panel.beginSheetModal(for: window) { response in completionHandler(response == .OK ? panel.urls : nil) }
    }
    func trustedEntry(_ url: URL) -> Bool { url.isFileURL && url.standardizedFileURL.path == entryURL.standardizedFileURL.path }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(navigationAction.targetFrame?.isMainFrame == true && navigationAction.request.url.map(trustedEntry) == true ? .allow : .cancel)
    }
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool { showWorkspace(); return true }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { false }
    func windowShouldClose(_ sender: NSWindow) -> Bool {
        guard sender === window else { return true }
        if terminating { return false }
        if modalOpen { run("window.appcycleNative.closeDialog()"); return false }
        if workspaceReady { run("clearTimeout(saveTimer);save()") }
        return true
    }
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        if forceQuit { return .terminateNow }
        if window.attachedSheet != nil { return .terminateCancel }
        if !workspaceReady { return .terminateNow }
        guard let attempt = quitGate.begin() else { return .terminateCancel }
        let timeout = DispatchWorkItem { [weak self] in self?.finishQuit(attempt, saved: false) }
        quitDeadline = timeout; DispatchQueue.main.asyncAfter(deadline: .now() + 20, execute: timeout)
        let argument = String(data: try! JSONSerialization.data(withJSONObject: [attempt]), encoding: .utf8)!
        webView.evaluateJavaScript("window.appcycleNative.prepareToQuit(...\(argument));void 0") { [weak self] _, error in
            if error != nil { self?.finishQuit(attempt, saved: false) }
        }
        return .terminateLater
    }
    func finishQuit(_ attempt: String, saved: Bool) {
        guard let allowed = quitGate.resolve(attempt, saved: saved) else { return }
        quitDeadline?.cancel(); quitDeadline = nil
        NSApp.reply(toApplicationShouldTerminate: allowed)
        guard !allowed else { return }
        let argument = String(data: try! JSONSerialization.data(withJSONObject: [attempt]), encoding: .utf8)!
        run("window.appcycleNative.cancelQuit(...\(argument))")
        showWorkspace()
        let alert = NSAlert(); alert.alertStyle = .warning
        alert.messageText = "Your workspace has not been saved"
        alert.informativeText = "Appcycle stayed open to protect your changes. Try Save Workspace again, or export a backup before quitting."
        alert.addButton(withTitle: "Keep Appcycle Open"); alert.addButton(withTitle: "Export Backup…"); alert.addButton(withTitle: "Quit Without Saving")
        alert.beginSheetModal(for: window) { [weak self] response in
            guard let self else { return }
            if response == .alertSecondButtonReturn { self.exportBackup() }
            else if response == .alertThirdButtonReturn { self.forceQuit = true; NSApp.terminate(nil) }
        }
    }
}

@main
struct AppcycleMain {
    static func main() {
        let application = NSApplication.shared
        let delegate = AppDelegate(); application.delegate = delegate
        application.setActivationPolicy(.regular)
        withExtendedLifetime(delegate) { application.run() }
    }
}
