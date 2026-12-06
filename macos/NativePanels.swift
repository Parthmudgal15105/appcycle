import AppKit

extension AppDelegate {
    func accessibilityJSON() -> String {
        let options = ["reduceTransparency": NSWorkspace.shared.accessibilityDisplayShouldReduceTransparency, "increaseContrast": NSWorkspace.shared.accessibilityDisplayShouldIncreaseContrast]
        return String(data: try! JSONSerialization.data(withJSONObject: options), encoding: .utf8)!
    }
    @objc func accessibilityDisplayChanged() {
        run("window.appcycleAccessibility=\(accessibilityJSON());window.dispatchEvent(new Event('appcycle-accessibility-changed'))")
    }
    func presentError(_ title: String, _ detail: String) {
        guard window.attachedSheet == nil else { return }
        let alert = NSAlert(); alert.alertStyle = .warning; alert.messageText = title; alert.informativeText = detail
        alert.addButton(withTitle: "OK"); alert.beginSheetModal(for: window)
    }
    @objc func revealDataFolder() {
        let file = FileManager.default.fileExists(atPath: workspaceURL.path) ? workspaceURL : dataDirectory.deletingLastPathComponent()
        NSWorkspace.shared.activateFileViewerSelecting([file])
    }
    func confirmRecovery(_ requestID: String) {
        guard !workspaceReady, store.hasValidPrevious, window.attachedSheet == nil else { reply(requestID, error: "No recoverable previous save is available, or another dialog is open."); return }
        let alert = NSAlert(); alert.alertStyle = .warning; alert.messageText = "Use the previous saved workspace?"
        alert.informativeText = "The previous save may not contain your latest changes. The current file will be preserved separately before recovery."
        alert.addButton(withTitle: "Cancel"); alert.addButton(withTitle: "Use Previous Save")
        alert.beginSheetModal(for: window) { [weak self] response in
            guard let self else { return }
            guard response == .alertSecondButtonReturn else { self.reply(requestID, result: false); return }
            do { try self.store.recoverPrevious(); self.reply(requestID, result: true); self.uiReady = false; self.webView.reload() }
            catch { self.reply(requestID, error: error.localizedDescription) }
        }
    }
    @objc func appearanceChanged(_ sender: NSPopUpButton) {
        let preference = ["system", "light", "dark"][sender.indexOfSelectedItem]
        UserDefaults.standard.set(preference, forKey: "AppcycleAppearance"); applyAppearance(preference)
        let literal = String(data: try! JSONSerialization.data(withJSONObject: [preference]), encoding: .utf8)!
        run("window.dispatchEvent(new CustomEvent('appcycle-appearance-changed',{detail:\(literal)[0]}))")
    }
    @objc func backupFromSettings() { guard workspaceReady else { return }; showWorkspace(); exportBackup() }
    @objc func showSettings() {
        if let settingsWindow { settingsBackupButton?.isEnabled = workspaceReady; settingsWindow.makeKeyAndOrderFront(nil); return }
        let panel = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 500, height: 310), styleMask: [.titled, .closable], backing: .buffered, defer: false)
        panel.title = "Appcycle Settings"; panel.isReleasedWhenClosed = false
        let content = NSView(); panel.contentView = content
        let heading = NSTextField(labelWithString: "Appearance")
        heading.font = .systemFont(ofSize: 13, weight: .semibold)
        let picker = NSPopUpButton(frame: .zero, pullsDown: false); picker.addItems(withTitles: ["System", "Light", "Dark"])
        picker.target = self; picker.action = #selector(appearanceChanged(_:)); picker.setAccessibilityLabel("Appearance")
        picker.selectItem(withTitle: (UserDefaults.standard.string(forKey: "AppcycleAppearance") ?? "system").capitalized)
        appearancePicker = picker
        let appearanceRow = NSStackView(views: [heading, picker]); appearanceRow.orientation = .horizontal; appearanceRow.spacing = 20; appearanceRow.distribution = .fill
        let description = NSTextField(wrappingLabelWithString: "System follows your Mac’s appearance. Your choice applies to Appcycle’s windows and workspace.")
        description.textColor = .secondaryLabelColor
        let storage = NSTextField(labelWithString: "Local workspace"); storage.font = .systemFont(ofSize: 13, weight: .semibold)
        let storageDescription = NSTextField(wrappingLabelWithString: "Your prompts and projects are stored on this Mac. Export a backup to move them to another device or keep a separate copy.")
        storageDescription.textColor = .secondaryLabelColor
        let reveal = NSButton(title: "Show Data in Finder", target: self, action: #selector(revealDataFolder)); reveal.bezelStyle = .rounded
        let backup = NSButton(title: "Export Backup…", target: self, action: #selector(backupFromSettings)); backup.bezelStyle = .rounded
        backup.isEnabled = workspaceReady; settingsBackupButton = backup
        let actions = NSStackView(views: [reveal, backup]); actions.orientation = .horizontal; actions.spacing = 8
        let stack = NSStackView(views: [appearanceRow, description, NSBox(), storage, storageDescription, actions])
        (stack.views[2] as? NSBox)?.boxType = .separator
        stack.orientation = .vertical; stack.alignment = .leading; stack.spacing = 14; stack.translatesAutoresizingMaskIntoConstraints = false
        content.addSubview(stack)
        NSLayoutConstraint.activate([stack.leadingAnchor.constraint(equalTo: content.leadingAnchor, constant: 28), stack.trailingAnchor.constraint(equalTo: content.trailingAnchor, constant: -28), stack.topAnchor.constraint(equalTo: content.topAnchor, constant: 26), stack.bottomAnchor.constraint(lessThanOrEqualTo: content.bottomAnchor, constant: -24), picker.widthAnchor.constraint(equalToConstant: 150)])
        panel.center(); settingsWindow = panel; panel.makeKeyAndOrderFront(nil)
    }
    @objc func showHelp() {
        if let helpWindow { helpWindow.makeKeyAndOrderFront(nil); return }
        let panel = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 600, height: 520), styleMask: [.titled, .closable, .resizable], backing: .buffered, defer: false)
        panel.title = "Appcycle Help"; panel.isReleasedWhenClosed = false; panel.minSize = NSSize(width: 420, height: 350)
        let scroll = NSScrollView(); scroll.hasVerticalScroller = true; scroll.autohidesScrollers = true
        let text = NSTextView(frame: NSRect(x: 0, y: 0, width: 600, height: 520)); text.isEditable = false; text.isSelectable = true; text.font = .systemFont(ofSize: 14)
        text.textColor = .labelColor; text.backgroundColor = .textBackgroundColor; text.textContainerInset = NSSize(width: 24, height: 24)
        text.isVerticallyResizable = true; text.isHorizontallyResizable = false; text.autoresizingMask = [.width]; text.textContainer?.widthTracksTextView = true
        if let url = Bundle.main.resourceURL?.appendingPathComponent("Help.txt"), let contents = try? String(contentsOf: url, encoding: .utf8) { text.string = contents }
        scroll.documentView = text; panel.contentView = scroll; panel.center(); helpWindow = panel; panel.makeKeyAndOrderFront(nil)
    }
}
