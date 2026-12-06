<h1 align="center">
  <img src="docs/media/icon.png" width="96" alt="Appcycle app icon"><br>
  Appcycle
</h1>

<p align="center">An offline prompt workspace for Mac that keeps your AI coding prompts in order, from first idea to shipped app.</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green.svg" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/macOS-13%2B-black?logo=apple" alt="macOS 13+">
  <a href="https://github.com/Parthmudgal15105/appcycle/releases"><img src="https://img.shields.io/github/v/release/Parthmudgal15105/appcycle?include_prereleases" alt="Latest release"></a>
  <a href="https://github.com/Parthmudgal15105/appcycle/stargazers"><img src="https://img.shields.io/github/stars/Parthmudgal15105/appcycle?style=social" alt="GitHub stars"></a>
</p>

<p align="center">
  <img src="docs/media/hero.png" width="760" alt="Appcycle prompt library with macOS, App Store and Chrome extension collections">
</p>

## Why

If you build apps with Codex, Claude Code or similar agents, your best prompts end up in notes, chat history and text files, and you lose track of which step comes next. Appcycle gives each prompt a fixed place in an ordered workflow, tracks which projects have finished which stage, and copies a prompt together with the project's context in one click. Everything stays in one JSON file on your Mac.

## Features

- **Ordered collections.** macOS App and Chrome Web Extension collections, each with a **Building from Scratch** workflow (19 stages for macOS) and an **Improvement** workflow, plus App Store collections for new and existing Mac and iPhone apps and a macOS-to-iPhone migration track.
- **Bundled prompt packs.** A fresh workspace includes a Codex + Claude Code handoff prompt and the first stages of a macOS-to-iPhone port workflow (shared execution contract plus stages 00 to 05). The build stages start empty for your own prompts. Long-form Chrome extension master prompts are also bundled; today they are only merged into existing Chrome improvement prompts during migration, not shown in a fresh workspace.
- **Import and edit.** Import TXT or Markdown into empty stages, or paste and edit full prompts with line breaks preserved. Find inside a prompt with ⌘F, ⌘G and ⇧⌘G.
- **Review before use.** Improvement prompts are approved before they count as ready; editing an approved prompt sends it back to review.
- **Projects.** Pick a platform and workflow, describe the idea, tick stages as you finish them and jump back to the first unfinished one. Copy a prompt with the project's context attached.
- **Specialist roles and execution modes.** Each prompt has an owner role and a mode (for example research only), shown before you copy, and exportable as standalone Markdown.
- **Project intelligence.** Keep findings, decisions and handoffs per project, with evidence and revision checks, and include them when copying.
- **Backups you control.** Export and restore complete JSON backups. The previous save is always kept as a recovery copy.
- **System, Light or Dark** appearance.

## Install

**Homebrew**

```sh
brew tap parthmudgal15105/tap
brew trust parthmudgal15105/tap   # Homebrew 7+ asks once for any third-party tap
brew install --cask parthmudgal15105/tap/appcycle
```

**Download.** Get the notarized DMG from [Releases](https://github.com/Parthmudgal15105/appcycle/releases), open it and drag Appcycle to Applications.

**Build from source.** Requires macOS 13 or later, the Xcode Command Line Tools (`xcode-select --install`), Python 3 and Node.js.

```sh
git clone https://github.com/Parthmudgal15105/appcycle.git
cd appcycle
./macos/build.sh            # builds macos/build/Appcycle.app and Appcycle-macOS.zip
open macos/build/Appcycle.app
```

The build targets your Mac's architecture and is signed ad hoc (`codesign -s -`), so it runs on the Mac that built it. No Apple developer account or team ID is needed. Node and Python are only used at build time to syntax-check and package the interface; the app itself has no runtime dependencies.

## Usage

1. Expand **macOS App** or **Chrome Web Extension** in the sidebar and open **Building from Scratch**.
2. Click a stage to paste your prompt, or press ⌘I to import text or Markdown files into empty stages.
3. Press ⌘N to create a project, choose its platform and workflow, and describe the idea.
4. In the project, open the next stage, tick **Include this idea when copying**, and copy. Paste into your coding agent.
5. Mark the stage done. Appcycle resumes at the first unfinished stage next time.

| Shortcut | Action |
| --- | --- |
| ⌘N | New project |
| ⌘I | Import prompts |
| ⌘S | Save workspace now |
| ⌘E | Export backup |
| ⌘F / ⌘G / ⇧⌘G | Find, next match, previous match |
| ⌘1 / ⌘2 / ⌘3 | Library / Projects / Summary |
| ⌘0 | Show workspace |
| ⌘, | Settings |
| ⌘W | Close dialog or window |
| ⌘? | Appcycle Help |
| ⌘Q | Save and quit |

## How it works

```
macos/Appcycle.swift        AppKit app, menus, WKWebView host, native bridge
macos/WorkspaceStore.swift  atomic JSON storage, previous-save backup, recovery
macos/NativePanels.swift    open/save panels for import, export and restore
macos/Web/                  interface (HTML, CSS, JS) and bundled prompt packs
macos/Design/               Mac presentation layer, appearance, icon rendering
macos/prepare-assets.py     copies Web/ and Design/ into the app bundle
macos/build.sh              syntax checks, icon and symbol rendering, compile, ad-hoc sign, zip
tools/                      test suites (Swift, Node and in-app WebKit)
```

The interface is a local web app loaded into a `WKWebView`; only the bundled entry page may load. Swift owns all file access: the workspace is written atomically, the previous good save is kept, and if the file cannot be read Appcycle blocks saving instead of overwriting it with an empty library. Quitting waits for a confirmed save.

## Privacy

- No network requests, accounts, analytics or update checks. Links inside prompt text are just text.
- Your workspace is stored at `~/Library/Application Support/Appcycle/workspace.json`, with the previous save in `workspace.previous.json`. The appearance choice is stored in `UserDefaults`.
- Appcycle stores and copies instructions. It never runs them; your coding agent does that, with its own permissions.

## Tests

```sh
./tools/native/test.sh                          # 67 storage, recovery and quit checks (Swift)
node tools/prompt-system/check.cjs              # 20 prompt-system checks
node tools/prompt-system/governance.cjs         # 13 governance checks
node tools/audit/security.mjs
node tools/audit/quit.mjs
node tools/performance/check-derived.mjs
./tools/product-research/test.sh                # in-app WebKit workflows, light and dark
./tools/feature-completeness/test.sh
```

WebKit suites render the real interface offscreen with disposable data and write screenshots to `audit/` (ignored by git). Three older WebKit checks currently fail against the current interface; they are listed in [docs/GOOD_FIRST_ISSUES.md](docs/GOOD_FIRST_ISSUES.md).

## Roadmap

- Ship complete starter prompts for the macOS build stages, and surface the bundled Chrome master prompts in new workspaces
- Finish bundling the remaining macOS-to-iPhone port stages
- Sync a workspace folder through iCloud Drive or Git (opt-in, file based)
- Prompt version history and diff
- Windows and Linux builds of the web interface

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Contributions to the bundled prompt packs are welcome too: keep them generic, with no personal paths, names or project details.

## License

[MIT](LICENSE) © 2026 Parth Mudgal

---

<p align="center">
Part of <b><a href="https://parthmudgal.com/open">Open Workshop</a></b> — free apps by Parth Mudgal<br>
<a href="https://github.com/Parthmudgal15105/localvoice">localvoice</a> ·
<a href="https://github.com/Parthmudgal15105/loopstudio">loopstudio</a> ·
<a href="https://github.com/Parthmudgal15105/contextgatherer">contextgatherer</a> ·
<a href="https://github.com/Parthmudgal15105/localjudge">localjudge</a> ·
<a href="https://github.com/Parthmudgal15105/gym">gym</a> ·
<a href="https://github.com/Parthmudgal15105/threadmark">threadmark</a> ·
<a href="https://github.com/Parthmudgal15105/focus">focus</a> ·
<a href="https://github.com/Parthmudgal15105/closer">closer</a> ·
<a href="https://github.com/Parthmudgal15105/appcycle">appcycle</a>
</p>
