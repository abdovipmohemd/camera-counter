import Combine
import Foundation
import UIKit

/// Persistent store: sessions + settings as JSON in Application Support,
/// item thumbnails as JPEG files. Survives app updates installed in place.
@MainActor
final class Store: ObservableObject {
    @Published var sessions: [InventorySession] = []
    @Published var settings: AppSettings = AppSettings()
    @Published var activeSessionID: UUID?

    private let fm = FileManager.default
    private var baseDir: URL {
        let dir = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("GardyMan", isDirectory: true)
        try? fm.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }
    var thumbsDir: URL {
        let dir = baseDir.appendingPathComponent("thumbs", isDirectory: true)
        try? fm.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }
    var mapsDir: URL {
        let dir = baseDir.appendingPathComponent("worldmaps", isDirectory: true)
        try? fm.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }
    private var sessionsURL: URL { baseDir.appendingPathComponent("sessions.json") }
    private var settingsURL: URL { baseDir.appendingPathComponent("settings.json") }
    private var activeURL: URL { baseDir.appendingPathComponent("active.txt") }

    init() { load() }

    var activeSession: InventorySession? {
        get { sessions.first(where: { $0.id == activeSessionID }) }
        set {
            guard let s = newValue else { return }
            if let i = sessions.firstIndex(where: { $0.id == s.id }) {
                sessions[i] = s
            } else {
                sessions.insert(s, at: 0)
            }
            saveSessions()
        }
    }

    func load() {
        let dec = JSONDecoder()
        dec.dateDecodingStrategy = .iso8601
        if let data = try? Data(contentsOf: sessionsURL),
           let decoded = try? dec.decode([InventorySession].self, from: data) {
            sessions = decoded
        }
        if let data = try? Data(contentsOf: settingsURL),
           let decoded = try? dec.decode(AppSettings.self, from: data) {
            settings = decoded
        }
        if let text = try? String(contentsOf: activeURL, encoding: .utf8) {
            activeSessionID = UUID(uuidString: text.trimmingCharacters(in: .whitespacesAndNewlines))
        }
        if activeSessionID == nil || activeSession == nil {
            activeSessionID = sessions.first(where: { !$0.isFinished })?.id
        }
    }

    private var saveWork: DispatchWorkItem?
    func saveSessions() {
        // Debounce: counting can add many items quickly.
        saveWork?.cancel()
        let snapshot = sessions
        let url = sessionsURL
        let work = DispatchWorkItem {
            let enc = JSONEncoder()
            enc.dateEncodingStrategy = .iso8601
            if let data = try? enc.encode(snapshot) {
                try? data.write(to: url, options: .atomic)
            }
        }
        saveWork = work
        DispatchQueue.global(qos: .utility).asyncAfter(deadline: .now() + 0.4, execute: work)
    }

    func saveSettings() {
        let enc = JSONEncoder()
        if let data = try? enc.encode(settings) {
            try? data.write(to: settingsURL, options: .atomic)
        }
    }

    func setActive(_ id: UUID?) {
        activeSessionID = id
        if let id {
            try? id.uuidString.write(to: activeURL, atomically: true, encoding: .utf8)
        } else {
            try? fm.removeItem(at: activeURL)
        }
    }

    @discardableResult
    func newSession(name: String? = nil) -> InventorySession {
        let fmt = DateFormatter()
        fmt.locale = Locale(identifier: "ar_EG")
        fmt.dateFormat = "d MMMM، h:mm a"
        let session = InventorySession(name: name ?? "جرد \(fmt.string(from: Date()))")
        sessions.insert(session, at: 0)
        setActive(session.id)
        saveSessions()
        return session
    }

    func ensureActiveSession() -> InventorySession {
        if let s = activeSession, !s.isFinished { return s }
        return newSession()
    }

    func finishActive() {
        guard var s = activeSession, !s.items.isEmpty else { return }
        s.finishedAt = Date()
        activeSession = s
        setActive(nil)
    }

    func deleteSession(_ session: InventorySession) {
        for item in session.items {
            if let f = item.thumbnailFile {
                try? fm.removeItem(at: thumbsDir.appendingPathComponent(f))
            }
        }
        if let m = session.worldMapFile {
            try? fm.removeItem(at: mapsDir.appendingPathComponent(m))
        }
        sessions.removeAll(where: { $0.id == session.id })
        if activeSessionID == session.id { setActive(nil) }
        saveSessions()
    }

    func renameSession(_ session: InventorySession, to name: String) {
        guard let i = sessions.firstIndex(where: { $0.id == session.id }) else { return }
        sessions[i].name = name
        saveSessions()
    }

    func saveThumbnail(_ image: UIImage, itemID: UUID) -> String? {
        let name = itemID.uuidString + ".jpg"
        guard let data = image.jpegData(compressionQuality: 0.72) else { return nil }
        do {
            try data.write(to: thumbsDir.appendingPathComponent(name), options: .atomic)
            return name
        } catch { return nil }
    }

    func thumbnail(for item: CountedItem) -> UIImage? {
        guard let f = item.thumbnailFile else { return nil }
        return UIImage(contentsOfFile: thumbsDir.appendingPathComponent(f).path)
    }

    func deleteThumbnail(_ item: CountedItem) {
        if let f = item.thumbnailFile {
            try? fm.removeItem(at: thumbsDir.appendingPathComponent(f))
        }
    }

    /// Plain-text + CSV export for share sheet.
    func exportText(for session: InventorySession) -> String {
        let fmt = DateFormatter()
        fmt.locale = Locale(identifier: "ar_EG")
        fmt.dateStyle = .medium
        fmt.timeStyle = .short
        var lines = ["Gardy Man — جردي مان",
                     session.name,
                     "التاريخ: \(fmt.string(from: session.startedAt))",
                     "العدد النهائي: \(session.total) قطعة",
                     ""]
        for item in session.items.sorted(by: { $0.number < $1.number }) {
            lines.append("\(item.number). قطعة\(item.manual ? " (يدوي)" : "") — \(fmt.string(from: item.countedAt))")
        }
        return lines.joined(separator: "\n")
    }

    func exportCSV(for session: InventorySession) -> URL? {
        var rows = ["number,manual,counted_at,world_x,world_y,world_z"]
        let iso = ISO8601DateFormatter()
        for item in session.items.sorted(by: { $0.number < $1.number }) {
            let p = item.worldPosition + [0, 0, 0]
            rows.append("\(item.number),\(item.manual ? 1 : 0),\(iso.string(from: item.countedAt)),\(p[0]),\(p[1]),\(p[2])")
        }
        let url = fm.temporaryDirectory.appendingPathComponent("gardy-man-\(session.id.uuidString.prefix(8)).csv")
        do {
            try rows.joined(separator: "\n").write(to: url, atomically: true, encoding: .utf8)
            return url
        } catch { return nil }
    }
}
