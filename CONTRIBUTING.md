# Contributing to Appcycle

Thanks for helping. Appcycle is an offline, single-user prompt workspace. Contributions should keep it local, dependency free and careful with people's data.

## Set up

You need macOS 13 or later, the Xcode Command Line Tools, Python 3 and Node.js 18 or later.

```sh
git clone https://github.com/Parthmudgal15105/appcycle.git
cd appcycle
./macos/build.sh
open macos/build/Appcycle.app
```

Running the built app uses your real workspace in `~/Library/Application Support/Appcycle/`. Export a backup (⌘E) before testing risky changes.

## Checks

Fast checks (run on every pull request, also in CI):

```sh
./macos/build.sh
./tools/native/test.sh
node tools/prompt-system/check.cjs
node tools/prompt-system/governance.cjs
node tools/audit/security.mjs
node tools/audit/quit.mjs
node tools/performance/check-derived.mjs
```

In-app WebKit suites (render the real interface offscreen with disposable data; screenshots go to `audit/`, which git ignores):

```sh
./tools/product-research/test.sh
./tools/feature-completeness/test.sh
./tools/feature-completeness/test-macos-restore.sh   # 1 known failure, see docs/GOOD_FIRST_ISSUES.md
./tools/audit/native-webkit.sh                       # 1 known failure
./tools/product-research/test.sh tools/prompt-system/governance-webkit.js audit/governance   # known failure
```

Read-only check of a saved workspace against the current migration rules:

```sh
node tools/prompt-system/check-workspace.cjs "/absolute/path/to/workspace.json"
```

## Where things live

| Path | What |
| --- | --- |
| `macos/Appcycle.swift` | App delegate, menus, settings, web view host, bridge |
| `macos/WorkspaceStore.swift` | Atomic storage, previous-save backup, recovery |
| `macos/NativePanels.swift` | Import, export and restore panels |
| `macos/Web/app.js` | Interface logic and workspace model |
| `macos/Web/prompt-system.js` | Collections, improvement workflow order, migrations |
| `macos/Web/governance.js` | Specialist roles, execution modes, project intelligence |
| `macos/Web/*-prompts.js` | Bundled prompt packs |
| `macos/Design/` | Mac presentation layer (CSS, appearance, icons) |
| `tools/` | Swift, Node and WebKit test suites |

## Guidelines

- No network calls, analytics or third-party runtime dependencies.
- Never lose user data: keep migrations idempotent, preserve original prompt bodies and IDs, and add a check in `tools/prompt-system/check.cjs` for any migration change.
- Keep the workspace format backward compatible and the bundle identifier `com.parthmudgal.appcycle` unchanged.
- Prompt pack changes: keep them generic. No personal names, file paths, project names or private URLs.
- Screenshots in pull requests must use demo data, not your own workspace.
- One topic per pull request.

By contributing you agree that your work is released under the [MIT License](LICENSE) and that you will follow the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: see [SECURITY.md](SECURITY.md).
