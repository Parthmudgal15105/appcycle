import Foundation
import CoreFoundation

enum WorkspaceError: LocalizedError {
    case invalid, notLoaded, missingCurrent, noPrevious
    var errorDescription: String? {
        switch self {
        case .invalid: return "The workspace is not a valid Appcycle backup. The saved files were left unchanged."
        case .notLoaded: return "Saving is blocked because the saved workspace could not be opened."
        case .missingCurrent: return "The workspace file is missing, but a previous save exists. Recover it before creating a new workspace."
        case .noPrevious: return "No valid previous save is available."
        }
    }
}

// Used only on the app's main thread. The existing serialized JS write queue is retained.
final class WorkspaceStore {
    let directory: URL
    var url: URL { directory.appendingPathComponent("workspace.json") }
    var previousURL: URL { directory.appendingPathComponent("workspace.previous.json") }
    private(set) var canSave = false
    init(directory: URL) { self.directory = directory }

    static func validate(_ object: Any) throws -> [String: Any] {
        guard let value = object as? [String: Any], integer(value["version"]) == 1,
              let prompts = value["prompts"] as? [[String: Any]], (18...512).contains(prompts.count),
              let projects = value["projects"] as? [[String: Any]] else { throw WorkspaceError.invalid }
        var categoryCount = 4
        if let categories = value["categories"] {
            guard let rows = categories as? [[String]], (1...18).contains(rows.count), rows.allSatisfy({ $0.count == 3 }) else { throw WorkspaceError.invalid }
            categoryCount = rows.count
        }
        if let links = value["summaryLinks"] {
            guard links is [String: String] else { throw WorkspaceError.invalid }
        }
        var ids = Set<String>()
        var improvementCounts: [String: Int] = [:]
        for prompt in prompts {
            guard let id = prompt["id"] as? String, ids.insert(id).inserted,
                  prompt["title"] is String, prompt["description"] is String, prompt["body"] is String,
                  let phase = integer(prompt["phase"]), (0..<(prompt["platform"] as? String == "chrome" ? 3 : categoryCount)).contains(phase) else { throw WorkspaceError.invalid }
            let platform = prompt["platform"] as? String ?? "macos"
            guard prompt["platform"] == nil || prompt["platform"] is String,
                  ["macos", "chrome", "existing-mac", "new-mac", "existing-iphone", "new-iphone", "macos-to-ios"].contains(platform) else { throw WorkspaceError.invalid }
            if let kind = prompt["kind"] {
                guard kind as? String == "improve", let approval = prompt["approval"] as? String, ["pending", "approved"].contains(approval) else { throw WorkspaceError.invalid }
                if prompt["setupKey"] as? String != "persistent-codex-claude-handoff" { improvementCounts[platform, default: 0] += 1 }
            }
        }
        guard improvementCounts["macos", default: 0] <= 15, improvementCounts["chrome", default: 0] <= 19 else { throw WorkspaceError.invalid }

        var projectIDs = Set<String>()
        for project in projects {
            if let knowledge = project["intelligence"] { try validateIntelligence(knowledge) }
            let platform = project["platform"] as? String ?? "macos"
            let workflow = project["workflow"] as? String ?? "build"
            guard project["platform"] == nil || project["platform"] is String,
                  project["workflow"] == nil || project["workflow"] is String,
                  ["macos", "chrome", "existing-mac", "new-mac", "existing-iphone", "new-iphone", "macos-to-ios"].contains(platform), ["build", "improve"].contains(workflow) else { throw WorkspaceError.invalid }
            if let scope = project["improvementScope"] {
                guard let text = scope as? String, ["full", "metadata", "ui", "storage", "permissions", "feature"].contains(text) else { throw WorkspaceError.invalid }
            }
            if let rawHistory = project["completionByWorkflow"] {
                guard let history = rawHistory as? [String: [String]] else { throw WorkspaceError.invalid }
                for (key, completed) in history {
                    guard ["macos:build", "macos:improve", "chrome:build", "chrome:improve", "new-mac:build", "existing-mac:build", "new-iphone:build", "existing-iphone:build", "macos-to-ios:build"].contains(key) else { throw WorkspaceError.invalid }
                    let allowed = Set(prompts.filter {
                        let promptPlatform = $0["platform"] as? String ?? "macos"
                        let promptWorkflow = $0["kind"] as? String == "improve" ? "improve" : "build"
                        return "\(promptPlatform):\(promptWorkflow)" == key
                    }.compactMap { $0["id"] as? String })
                    guard completed.allSatisfy({ allowed.contains($0) }) else { throw WorkspaceError.invalid }
                }
            }
            let collectionIDs = Set(prompts.filter {
                ($0["platform"] as? String ?? "macos") == platform && ($0["kind"] as? String == "improve" ? "improve" : "build") == workflow
            }.compactMap { $0["id"] as? String })
            guard let id = project["id"] as? String, projectIDs.insert(id).inserted,
                  project["name"] is String, project["idea"] is String,
                  let completed = project["completed"] as? [String], completed.allSatisfy({ collectionIDs.contains($0) }) else { throw WorkspaceError.invalid }
        }
        return value
    }
    private static func validateIntelligence(_ object: Any) throws {
        guard let knowledge = object as? [String: Any], integer(knowledge["version"]) == 1,
              let records = knowledge["records"] as? [[String: Any]] else { throw WorkspaceError.invalid }
        let statuses = ["DISCOVERED", "UNDER_RESEARCH", "RESEARCHED", "VALIDATED", "PROPOSED", "APPROVED", "PLANNED", "IN_PROGRESS", "IMPLEMENTED", "VERIFIED", "RELEASED", "DEFERRED", "REJECTED", "SUPERSEDED", "BLOCKED"]
        let workStates = ["APPROVED", "PLANNED", "IN_PROGRESS", "IMPLEMENTED", "VERIFIED", "RELEASED"]
        var ids = Set<String>()
        for record in records {
            for field in ["id", "title", "description", "origin", "owner", "component", "category"] {
                guard let text = record[field] as? String, !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { throw WorkspaceError.invalid }
            }
            guard let id = record["id"] as? String, ids.insert(id).inserted,
                  let revision = integer(record["revision"]), revision > 0, record["history"] is [[String: Any]],
                  let kind = record["kind"] as? String, ["observation", "research", "hypothesis", "proposal", "task", "decision", "handoff", "validation", "context"].contains(kind),
                  let status = record["status"] as? String, statuses.contains(status),
                  let evidence = record["evidence"] as? [String], record["sources"] is [String], record["dependencies"] is [String],
                  let authorization = record["authorization"] as? String, ["UNREQUESTED", "APPROVED"].contains(authorization),
                  let verification = record["verification"] as? String, ["UNVERIFIED", "PASSED", "FAILED", "PENDING"].contains(verification) else { throw WorkspaceError.invalid }
            func hasText(_ field: String) -> Bool { !(record[field] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }
            if authorization == "APPROVED", !hasText("authorizationEvidence") { throw WorkspaceError.invalid }
            if workStates.contains(status), authorization != "APPROVED" || !hasText("authorizationEvidence") { throw WorkspaceError.invalid }
            if ["VALIDATED", "IMPLEMENTED", "VERIFIED", "RELEASED"].contains(status), evidence.isEmpty { throw WorkspaceError.invalid }
            if verification == "PASSED" || ["VERIFIED", "RELEASED"].contains(status) {
                guard verification == "PASSED", hasText("validationEvidence"), !evidence.isEmpty,
                      record["pendingGates"] == nil || (record["pendingGates"] as? [String])?.isEmpty == true else { throw WorkspaceError.invalid }
            }
            if status == "RELEASED", !hasText("releaseEvidence") { throw WorkspaceError.invalid }
            if !["proposal", "task", "hypothesis"].contains(kind), workStates.contains(status) { throw WorkspaceError.invalid }
            if kind == "hypothesis", ["VALIDATED", "IMPLEMENTED", "VERIFIED", "RELEASED"].contains(status) { throw WorkspaceError.invalid }
            if ["handoff", "decision"].contains(kind) {
                guard let findings = record["findingIds"] as? [String], !findings.isEmpty, hasText("rationale") else { throw WorkspaceError.invalid }
                if kind == "handoff", !hasText("nextAction") { throw WorkspaceError.invalid }
            }
        }
    }
    private static func integer(_ object: Any?) -> Int? {
        guard let number = object as? NSNumber, CFGetTypeID(number) != CFBooleanGetTypeID(),
              number.doubleValue.isFinite, number.doubleValue.rounded() == number.doubleValue,
              number.doubleValue >= Double(Int.min), number.doubleValue < Double(Int.max) else { return nil }
        return number.intValue
    }
    private func read(_ file: URL) throws -> [String: Any] {
        try Self.validate(JSONSerialization.jsonObject(with: Data(contentsOf: file)))
    }
    func load() throws -> [String: Any]? {
        canSave = false
        if FileManager.default.fileExists(atPath: url.path) {
            let workspace = try read(url); canSave = true; return workspace
        }
        if FileManager.default.fileExists(atPath: previousURL.path) { throw WorkspaceError.missingCurrent }
        canSave = true; return nil
    }
    func save(_ object: Any) throws {
        guard canSave else { throw WorkspaceError.notLoaded }
        let workspace = try Self.validate(object)
        let data = try JSONSerialization.data(withJSONObject: workspace, options: [.sortedKeys])
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        if FileManager.default.fileExists(atPath: url.path) {
            let current = try Data(contentsOf: url)
            // Refuse to replace a file corrupted externally while the app was open.
            _ = try Self.validate(JSONSerialization.jsonObject(with: current))
            if current == data { return }
            try current.write(to: previousURL, options: .atomic)
        }
        try data.write(to: url, options: .atomic)
    }
    var hasValidPrevious: Bool { (try? read(previousURL)) != nil }
    func replaceFromBackup(_ object: Any) throws {
        let workspace = try Self.validate(object)
        let data = try JSONSerialization.data(withJSONObject: workspace, options: [.sortedKeys])
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        if FileManager.default.fileExists(atPath: url.path) {
            let current = try Data(contentsOf: url)
            let archive = directory.appendingPathComponent("workspace-preserved-\(UUID().uuidString).json")
            try current.write(to: archive, options: .atomic)
        }
        try data.write(to: url, options: .atomic)
        canSave = true
    }
    func recoverPrevious() throws {
        guard let previous = try? read(previousURL) else { throw WorkspaceError.noPrevious }
        try replaceFromBackup(previous)
    }
}

struct QuitGate {
    private(set) var attempt: String?
    mutating func begin() -> String? {
        guard attempt == nil else { return nil }
        let id = UUID().uuidString; attempt = id; return id
    }
    // A nil result means a stale or duplicate callback, not permission to quit.
    mutating func resolve(_ id: String, saved: Bool) -> Bool? {
        guard attempt == id else { return nil }
        attempt = nil; return saved
    }
}
