import Foundation

var checks = 0
func check(_ name: String, _ condition: @autoclosure () throws -> Bool) throws {
    guard try condition() else { fatalError("FAILED: \(name)") }; checks += 1; print("PASS: \(name)")
}
func rejects(_ action: () throws -> Void) -> Bool { do { try action(); return false } catch { return true } }
func fixture(_ name: String = "Fixture") -> [String: Any] {
    ["version": 1, "categories": [["Discover", "Research", "*"]], "prompts": (0..<19).map { ["id": "p\($0)", "title": "Prompt \($0)", "description": "Test", "body": "Unicode café العربية 日本語\nLine two", "phase": 0] as [String: Any] }, "projects": [["id": "project", "name": name, "idea": "Temporary fixture", "completed": ["p0"]]]]
}
for scope in ["full", "metadata", "ui", "storage", "permissions", "feature"] {
    var scoped = fixture(); var projects = scoped["projects"] as! [[String: Any]]; projects[0]["improvementScope"] = scope; scoped["projects"] = projects
    try check("adaptive scope roundtrip: \(scope)", (try WorkspaceStore.validate(scoped)["projects"] as? [[String: Any]])?[0]["improvementScope"] as? String == scope)
}
for scope: Any in ["invalid", true, 7, NSNull()] {
    var scoped = fixture(); var projects = scoped["projects"] as! [[String: Any]]; projects[0]["improvementScope"] = scope; scoped["projects"] = projects
    try check("malformed adaptive scope rejected: \(scope)", rejects { _ = try WorkspaceStore.validate(scoped) })
}
let root = FileManager.default.temporaryDirectory.appendingPathComponent("AppcycleNativeTests-\(UUID().uuidString)", isDirectory: true)
try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
defer { try? FileManager.default.removeItem(at: root) }
let store = WorkspaceStore(directory: root.appendingPathComponent("normal"))
var intelligenceFixture = fixture()
var intelligenceProjects = intelligenceFixture["projects"] as! [[String: Any]]
let finding: [String: Any] = ["id": "research-search", "title": "Search", "description": "Competitor evidence", "origin": "research", "owner": "features", "component": "search", "category": "opportunities", "kind": "research", "status": "RESEARCHED", "authorization": "UNREQUESTED", "verification": "UNVERIFIED", "sources": ["report.md"], "evidence": ["report.md:12"], "dependencies": [String](), "revision": 1, "history": [[String: Any]]()]
intelligenceProjects[0]["intelligence"] = ["version": 1, "records": [finding]]
intelligenceFixture["projects"] = intelligenceProjects
let intelligenceStore = WorkspaceStore(directory: root.appendingPathComponent("intelligence"))
_ = try intelligenceStore.load(); try intelligenceStore.save(intelligenceFixture)
let restartedStore = WorkspaceStore(directory: intelligenceStore.directory)
let restoredKnowledge = (try restartedStore.load()?["projects"] as? [[String: Any]])?[0]["intelligence"] as? [String: Any]
try check("project intelligence survives native store restart", (restoredKnowledge?["records"] as? [[String: Any]])?[0]["id"] as? String == "research-search")
for mutation in ["duplicate", "revision", "verification", "status", "authorization", "history"] {
    var malformed = finding
    if mutation == "revision" { malformed["revision"] = true }
    if mutation == "verification" { malformed["verification"] = "PASSED" }
    if mutation == "status" { malformed["status"] = "IMPLEMENTED" }
    if mutation == "authorization" { malformed["authorization"] = "APPROVED" }
    if mutation == "history" { malformed["history"] = "lost provenance" }
    intelligenceProjects[0]["intelligence"] = ["version": 1, "records": mutation == "duplicate" ? [finding, finding] : [malformed]]
    intelligenceFixture["projects"] = intelligenceProjects
    try check("invalid knowledge rejected natively: \(mutation)", rejects { try intelligenceStore.save(intelligenceFixture) })
}
try check("saving is blocked before loading", rejects { try store.save(fixture()) })
try check("missing workspace starts empty", try store.load() == nil)
try store.save(fixture()); let first = try Data(contentsOf: store.url)
try check("Unicode roundtrip", (try store.load()?["prompts"] as? [[String: Any]])?[0]["body"] as? String == "Unicode café العربية 日本語\nLine two")
try store.save(fixture("Updated")); let second = try Data(contentsOf: store.url)
try check("previous valid save retained", try Data(contentsOf: store.previousURL) == first)
try store.save(fixture("Updated"))
try check("unchanged save does not rotate backup", try Data(contentsOf: store.previousURL) == first)
var invalid = fixture(); invalid["version"] = true
try check("boolean version rejected", rejects { _ = try WorkspaceStore.validate(invalid) })
var linked = fixture(); linked["summaryLinks"] = ["0": "p0"]
try check("string summary links accepted", (try WorkspaceStore.validate(linked)["summaryLinks"] as? [String: String])?["0"] == "p0")
for malformed: Any in ["invalid", 7, true, NSNull(), ["p0"], ["0": 7], ["0": NSNull()]] {
    linked["summaryLinks"] = malformed
    try check("malformed summary links rejected: \(malformed)", rejects { _ = try WorkspaceStore.validate(linked) })
}
invalid = fixture(); var prompts = invalid["prompts"] as! [[String: Any]]; prompts[1]["id"] = "p0"; invalid["prompts"] = prompts
try check("duplicate prompt ID rejected", rejects { try store.save(invalid) })
invalid = fixture(); prompts = invalid["prompts"] as! [[String: Any]]; prompts[0]["phase"] = 0.5; invalid["prompts"] = prompts
try check("fractional phase rejected", rejects { _ = try WorkspaceStore.validate(invalid) })
prompts[0]["phase"] = true; invalid["prompts"] = prompts
try check("boolean phase rejected", rejects { _ = try WorkspaceStore.validate(invalid) })
invalid = fixture(); invalid["projects"] = [["id": "bad", "name": "Test", "idea": "", "completed": ["missing"]]]
try check("unknown completion ID rejected", rejects { try store.save(invalid) })
try check("invalid input leaves current file intact", try Data(contentsOf: store.url) == second)
let damaged = Data("damaged-json".utf8); try damaged.write(to: store.url)
try check("externally corrupted file not overwritten", rejects { try store.save(fixture()) })
try check("load corruption fails", rejects { _ = try store.load() })
try check("failed load blocks default saves", !store.canSave && rejects { try store.save(fixture()) })
try check("valid previous save discoverable", store.hasValidPrevious)
try store.recoverPrevious()
try check("previous save recovered", try Data(contentsOf: store.url) == first)
let archives = try FileManager.default.contentsOfDirectory(at: store.directory, includingPropertiesForKeys: nil).filter { $0.lastPathComponent.hasPrefix("workspace-preserved-") }
try check("corrupted original archived byte-for-byte", archives.count == 1 && (try Data(contentsOf: archives[0])) == damaged)
try FileManager.default.removeItem(at: store.url)
try check("missing current with previous is not initialized empty", rejects { _ = try store.load() })
try check("missing-current state blocks saving", !store.canSave)
try store.replaceFromBackup(fixture("Explicit restore")); try check("explicit backup restore recovers a failed load", store.canSave && (try store.load()?["projects"] as? [[String: Any]])?[0]["name"] as? String == "Explicit restore")
let beforeInvalidRestore = try Data(contentsOf: store.url)
try check("invalid restore rejected", rejects { try store.replaceFromBackup(["version": 42]) })
try check("invalid restore does not alter workspace", try Data(contentsOf: store.url) == beforeInvalidRestore)
let blocked = WorkspaceStore(directory: root.appendingPathComponent("blocked")); _ = try blocked.load(); try blocked.save(fixture())
let unchanged = try Data(contentsOf: blocked.url)
try FileManager.default.createDirectory(at: blocked.previousURL, withIntermediateDirectories: false)
try check("backup write failure propagates", rejects { try blocked.save(fixture("Changed")) })
try check("backup write failure preserves current workspace", try Data(contentsOf: blocked.url) == unchanged)
let directoryFile = root.appendingPathComponent("not-a-directory"); try Data("file".utf8).write(to: directoryFile)
let unwritable = WorkspaceStore(directory: directoryFile); _ = try unwritable.load()
try check("directory creation failure propagates", rejects { try unwritable.save(fixture()) })
var legacy = fixture(); legacy.removeValue(forKey: "categories"); legacy["prompts"] = Array((legacy["prompts"] as! [[String: Any]]).prefix(18))
try check("legacy 18-stage backup remains valid", (try WorkspaceStore.validate(legacy)["prompts"] as? [Any])?.count == 18)
var twoCollections = fixture()
var collectionPrompts = twoCollections["prompts"] as! [[String: Any]]
for index in 1...15 {
    collectionPrompts.append(["id": "improvement-\(index)", "title": "Improvement \(index)", "description": "Review this prompt", "body": String(repeating: "Inspect and verify.\n", count: 1000) + "END", "phase": 0, "kind": "improve", "approval": "pending"])
}
twoCollections["prompts"] = collectionPrompts
let improvementStore = WorkspaceStore(directory: root.appendingPathComponent("improvement")); _ = try improvementStore.load(); try improvementStore.save(twoCollections)
let savedImprovement = try improvementStore.load()?["prompts"] as? [[String: Any]]
try check("15 improvement prompts and full text survive save", savedImprovement?.count == 34 && savedImprovement?[33]["body"] as? String == collectionPrompts[33]["body"] as? String)
try check("approval state survives save", savedImprovement?[33]["approval"] as? String == "pending")
var tooMany = twoCollections; var excessive = collectionPrompts; excessive.append(["id": "improvement-16", "title": "Extra", "description": "", "body": "", "phase": 0, "kind": "improve", "approval": "pending"]); tooMany["prompts"] = excessive
try check("16th improvement prompt rejected", rejects { _ = try WorkspaceStore.validate(tooMany) })
var invalidCompletion = twoCollections; invalidCompletion["projects"] = [["id": "project", "name": "Fixture", "idea": "", "completed": ["improvement-1"]]]
try check("improvement prompt excluded from build project stages", rejects { _ = try WorkspaceStore.validate(invalidCompletion) })
var platforms = twoCollections
var platformPrompts = platforms["prompts"] as! [[String: Any]]
for mode in ["build", "improve"] {
    for index in 0..<19 {
        var prompt: [String: Any] = ["id": "chrome-\(mode)-\(index)", "platform": "chrome", "title": "Chrome", "description": "Chrome stage", "body": "Manifest V3", "phase": 2]
        if mode == "improve" { prompt["kind"] = "improve"; prompt["approval"] = "pending" }
        platformPrompts.append(prompt)
    }
}
platforms["prompts"] = platformPrompts
platforms["projects"] = [["id": "extension", "name": "Published extension", "idea": "Improve", "platform": "chrome", "workflow": "improve", "completed": ["chrome-improve-0"]]]
try check("four collections and Chrome improvement completion validate", (try WorkspaceStore.validate(platforms)["prompts"] as? [Any])?.count == 72)
try store.save(platforms)
try check("Chrome platform and workflow survive disk roundtrip", (try store.load()?["projects"] as? [[String: Any]])?[0]["workflow"] as? String == "improve")
var historyWorkspace = platforms
var historyProjects = historyWorkspace["projects"] as! [[String: Any]]
historyProjects[0]["completionByWorkflow"] = ["macos:build": ["p0"], "chrome:build": ["chrome-build-0"], "chrome:improve": ["chrome-improve-0"]]
historyWorkspace["projects"] = historyProjects
try store.save(historyWorkspace)
try check("per-workflow progress survives disk roundtrip", (try store.load()?["projects"] as? [[String: Any]])?[0]["completionByWorkflow"] as? [String: [String]] == ["macos:build": ["p0"], "chrome:build": ["chrome-build-0"], "chrome:improve": ["chrome-improve-0"]])
historyProjects[0]["completionByWorkflow"] = ["chrome:improve": ["p0"]]; historyWorkspace["projects"] = historyProjects
try check("cross-platform progress history rejected", rejects { _ = try WorkspaceStore.validate(historyWorkspace) })
var crossPlatform = platforms
crossPlatform["projects"] = [["id": "bad", "name": "Bad", "idea": "", "platform": "chrome", "workflow": "improve", "completed": ["p0"]]]
try check("cross-platform project completion rejected", rejects { _ = try WorkspaceStore.validate(crossPlatform) })
platformPrompts[0]["platform"] = "unknown"; platforms["prompts"] = platformPrompts
try check("unknown platform rejected", rejects { _ = try WorkspaceStore.validate(platforms) })
var gate = QuitGate(); let attempt = gate.begin()!
try check("duplicate quit suppressed", gate.begin() == nil)
try check("wrong attempt cannot authorize quit", gate.resolve("old", saved: true) == nil)
try check("save failure cancels quit", gate.resolve(attempt, saved: false) == false)
let retry = gate.begin()!
try check("stale success cannot finish retry", gate.resolve(attempt, saved: true) == nil && gate.attempt == retry)
try check("save success allows matching quit", gate.resolve(retry, saved: true) == true)
try check("repeated reply ignored", gate.resolve(retry, saved: true) == nil)
print("Passed \(checks) native persistence and quit checks; all files were temporary.")
