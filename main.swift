// Bloom Planner — native Mac shell around the web UI in Resources/web.
// Data is saved to ~/Library/Application Support/Bloom Planner/data.json (+ a daily backup).

import AppKit
import WebKit
import UniformTypeIdentifiers

extension NSColor {
    convenience init?(hex: String) {
        var s = hex.trimmingCharacters(in: .whitespaces)
        if s.hasPrefix("#") { s.removeFirst() }
        guard s.count == 6, let v = UInt32(s, radix: 16) else { return nil }
        self.init(srgbRed: CGFloat((v >> 16) & 0xff) / 255, green: CGFloat((v >> 8) & 0xff) / 255,
                  blue: CGFloat(v & 0xff) / 255, alpha: 1)
    }
}

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    var window: NSWindow!
    var web: WKWebView!

    let dataDir: URL = {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        let d = base.appendingPathComponent("Bloom Planner", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }()
    var dataURL: URL { dataDir.appendingPathComponent("data.json") }

    func applicationDidFinishLaunching(_ n: Notification) {
        buildMenu()
        backupOncePerDay()

        let saved = (try? Data(contentsOf: dataURL)).flatMap { d -> String? in
            (try? JSONSerialization.jsonObject(with: d)) != nil ? String(data: d, encoding: .utf8) : nil
        } ?? "null"
        let uc = WKUserContentController()
        uc.addUserScript(WKUserScript(source: "window.__BLOOM_DATA__ = \(saved);", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        for name in ["store", "theme", "exportData", "importData"] { uc.add(self, name: name) }
        let cfg = WKWebViewConfiguration()
        cfg.userContentController = uc

        web = WKWebView(frame: .zero, configuration: cfg)
        web.setValue(false, forKey: "drawsBackground")   // no white flash while loading
        web.allowsBackForwardNavigationGestures = false
        web.allowsMagnification = false
        web.navigationDelegate = self

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1400, height: 880),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "Bloom Planner"
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.backgroundColor = NSColor(hex: "#111e17")
        window.appearance = NSAppearance(named: .darkAqua)
        window.minSize = NSSize(width: 1120, height: 720)
        window.isReleasedWhenClosed = false
        window.contentView = web
        window.setFrameAutosaveName("BloomPlannerWindow")
        if !window.setFrameUsingName("BloomPlannerWindow") { window.center() }

        let dir = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true)
        web.loadFileURL(dir.appendingPathComponent("index.html"), allowingReadAccessTo: dir)
        window.makeKeyAndOrderFront(nil)
        NSApp.activate()
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    // Make sure the last typed note is saved before quitting.
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        guard let web else { return .terminateNow }
        web.evaluateJavaScript("window.flushAll && window.flushAll()") { _, _ in
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) { NSApp.reply(toApplicationShouldTerminate: true) }
        }
        return .terminateLater
    }

    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        switch message.name {
        case "store":
            guard let json = message.body as? String, let d = json.data(using: .utf8) else { return }
            try? d.write(to: dataURL, options: .atomic)
        case "theme":
            guard let b = message.body as? [String: Any] else { return }
            if let hex = b["bg"] as? String, let c = NSColor(hex: hex) { window.backgroundColor = c }
            let dark = (b["dark"] as? Bool) ?? true
            window.appearance = NSAppearance(named: dark ? .darkAqua : .aqua)
        case "exportData":
            guard let json = message.body as? String else { return }
            let p = NSSavePanel()
            p.allowedContentTypes = [.json]
            let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd"
            p.nameFieldStringValue = "Bloom backup \(f.string(from: Date())).json"
            p.beginSheetModal(for: window) { r in
                if r == .OK, let u = p.url { try? json.data(using: .utf8)?.write(to: u, options: .atomic) }
            }
        case "importData":
            let p = NSOpenPanel()
            p.allowedContentTypes = [.json]
            p.allowsMultipleSelection = false
            p.beginSheetModal(for: window) { [weak self] r in
                guard r == .OK, let u = p.url, let d = try? Data(contentsOf: u),
                      (try? JSONSerialization.jsonObject(with: d)) != nil, let s = String(data: d, encoding: .utf8) else { return }
                self?.web.evaluateJavaScript("window.importData(\(s))")
            }
        default: break
        }
    }

    // Links to the web open in the browser, never inside the app.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        if let u = action.request.url, u.scheme == "http" || u.scheme == "https" {
            NSWorkspace.shared.open(u); decisionHandler(.cancel); return
        }
        decisionHandler(.allow)
    }

    func backupOncePerDay() {
        let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd"
        let backups = dataDir.appendingPathComponent("Backups", isDirectory: true)
        try? FileManager.default.createDirectory(at: backups, withIntermediateDirectories: true)
        let target = backups.appendingPathComponent("data-\(f.string(from: Date())).json")
        if FileManager.default.fileExists(atPath: dataURL.path), !FileManager.default.fileExists(atPath: target.path) {
            try? FileManager.default.copyItem(at: dataURL, to: target)
        }
        // keep the newest 14 backups
        if let all = try? FileManager.default.contentsOfDirectory(at: backups, includingPropertiesForKeys: nil) {
            for old in all.filter({ $0.pathExtension == "json" }).sorted(by: { $0.lastPathComponent > $1.lastPathComponent }).dropFirst(14) {
                try? FileManager.default.removeItem(at: old)
            }
        }
    }

    func buildMenu() {
        let main = NSMenu()
        let appItem = NSMenuItem(); main.addItem(appItem)
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Hide Bloom Planner", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Quit Bloom Planner", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu

        let editItem = NSMenuItem(); main.addItem(editItem)
        let edit = NSMenu(title: "Edit")
        edit.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
        let redo = edit.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "z"); redo.keyEquivalentModifierMask = [.command, .shift]
        edit.addItem(.separator())
        edit.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = edit

        let winItem = NSMenuItem(); main.addItem(winItem)
        let win = NSMenu(title: "Window")
        win.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        let fs = win.addItem(withTitle: "Enter Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        fs.keyEquivalentModifierMask = [.control, .command]
        winItem.submenu = win
        NSApp.mainMenu = main
    }
}

MainActor.assumeIsolated {
    let app = NSApplication.shared
    let delegate = AppDelegate()
    app.delegate = delegate
    app.setActivationPolicy(.regular)
    app.run()
}
