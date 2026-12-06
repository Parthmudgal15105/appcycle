# Good first issues

Each of these is small, self-contained and testable. Comment on the matching GitHub issue before you start so work is not duplicated.

## 1. Update the stale legacy-backup restore check

**Why.** `./tools/feature-completeness/test-macos-restore.sh` passes 26 of 27 checks. "Legacy eighteen-stage backup migrates into the native save payload" expects exactly 57 prompts after migration, but newer bundled prompt packs changed that total.
**Where.** `tools/feature-completeness/macos-restore.js`, line 86.
**Done when.** The check asserts what matters (19 macOS build stages, the Visual Assets stage present, no prompts lost) instead of a hard-coded total, and the suite passes 27 of 27.

## 2. Repair the governance WebKit suite

**Why.** `./tools/product-research/test.sh tools/prompt-system/governance-webkit.js audit/governance` throws at line 11 because it looks for an `#executionMode` element that the current editor no longer renders with that ID.
**Where.** `tools/prompt-system/governance-webkit.js`; the editor markup built in `macos/Web/app.js` (search for `executionMode`).
**Done when.** The suite runs to completion and every check passes, without changing app behaviour.

## 3. Fix the "First find action selects first match" regression check

**Why.** `./tools/audit/native-webkit.sh` reports one failure from `tools/interactions/regressions.js`. Either the find behaviour regressed or the check is out of date.
**Where.** `tools/interactions/regressions.js`; find logic in `macos/Web/app.js` (search for `find`).
**Done when.** You have determined which side is wrong, fixed it, and the suite passes in both light and reduced-motion runs.

## 4. Safe data-directory override for testing release builds

**Why.** The data folder can only be redirected in builds compiled with `APPCYCLE_TESTING`. Contributors testing a normal build risk their real workspace.
**Where.** `dataDirectory` in `macos/Appcycle.swift`.
**Done when.** Launching with `-AppcycleDataDirectory /some/path` (read through `UserDefaults`, so it also works with `defaults write`) uses that folder, the default is unchanged, and CONTRIBUTING.md documents it.

## 5. Starter text for the empty macOS build stages

**Why.** New users see 19 stages titled "Prompt 01" to "Prompt 19" with no content, which makes the app hard to understand on first launch.
**Where.** The `stages` list in `macos/Web/app.js` and the integration helpers in `macos/Web/prompt-system.js`.
**Done when.** Empty stages show a short, generic description of what belongs there (as a placeholder, not saved into the user's prompt body), and existing workspaces are not modified.

## 6. Make the WebKit CI job required

**Why.** `.github/workflows/ci.yml` runs the WebKit suites with `continue-on-error: true` because they have not yet been proven on hosted runners.
**Where.** `.github/workflows/ci.yml`.
**Done when.** The `webkit` job passes reliably on `macos-latest` over several runs, uploads `audit/` screenshots as an artifact on failure, and `continue-on-error` is removed.

## 7. Export a single prompt as a `.md` file from the library

**Why.** Export works per prompt from the governance panel and for the whole workspace, but there is no quick "Save as Markdown" from a library card.
**Where.** Library card actions in `macos/Web/app.js`; the save panel helper in `macos/NativePanels.swift`.
**Done when.** A card menu item saves the prompt title and body to a Markdown file, and cancelling the panel leaves no file behind.

## 8. Show the bundled Chrome master prompts in new workspaces

**Why.** `macos/Web/chrome-master-prompts.js` ships three long-form Chrome extension prompts (keys 16, 17, 18), but `integrate()` in `macos/Web/prompt-system.js` only merges them into existing Chrome improvement prompts. A fresh workspace never shows them.
**Where.** `macos/Web/prompt-system.js` (`integrate`), `tools/prompt-system/check.cjs`.
**Done when.** A new workspace's Chrome collections contain the three master prompts, existing workspaces and custom prompt text are untouched (the "Custom short Chrome master is never replaced" check still passes), and a new check covers the fresh-workspace case.
