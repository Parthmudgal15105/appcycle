#!/bin/zsh
set -euo pipefail
PROJECT_DIR="${0:A:h:h}"
BUILD_DIR="$PROJECT_DIR/macos/build"
mkdir -p "$BUILD_DIR"
STAGING_DIR=$(mktemp -d "$BUILD_DIR/.appcycle-build.XXXXXX")
trap 'rm -rf "$STAGING_DIR"' EXIT
APP_DIR="$STAGING_DIR/Appcycle.app"
mkdir -p "$APP_DIR/Contents/MacOS" "$APP_DIR/Contents/Resources" "$STAGING_DIR/AppIcon.iconset"
python3 "$PROJECT_DIR/macos/prepare-assets.py" "$APP_DIR/Contents/Resources/Web"
node --check "$APP_DIR/Contents/Resources/Web/app.js"
node --check "$APP_DIR/Contents/Resources/Web/continuity-prompts.js"
node --check "$APP_DIR/Contents/Resources/Web/prompt-system.js"
node --check "$APP_DIR/Contents/Resources/Web/governance.js"
node --check "$APP_DIR/Contents/Resources/Web/chrome-master-prompts.js"
node --check "$APP_DIR/Contents/Resources/Web/desktop.js"
node --check "$APP_DIR/Contents/Resources/Web/desktop-assets.js"
node --check "$APP_DIR/Contents/Resources/Web/appearance.js"
node --check "$APP_DIR/Contents/Resources/Web/project-workspace.js"
node --check "$APP_DIR/Contents/Resources/Web/native.js"
swift "$PROJECT_DIR/macos/Design/RenderDesktopIcons.swift" "$APP_DIR/Contents/Resources/Web/symbols" "$PROJECT_DIR/macos/Design/symbols.json"
swiftc "$PROJECT_DIR/macos/Appcycle.swift" "$PROJECT_DIR/macos/WorkspaceStore.swift" "$PROJECT_DIR/macos/NativePanels.swift" -O -o "$APP_DIR/Contents/MacOS/Appcycle" -framework AppKit -framework WebKit -framework UniformTypeIdentifiers -target "$(uname -m)-apple-macosx13.0"
swift "$PROJECT_DIR/macos/Icon.swift" "$STAGING_DIR/AppIcon.iconset"
mkdir -p "$APP_DIR/Contents/Resources/Web/brand"
cp "$STAGING_DIR/AppIcon.iconset/icon_32x32@2x.png" "$APP_DIR/Contents/Resources/Web/brand/appcycle.png"
cp "$STAGING_DIR/AppIcon.iconset/icon_128x128.png" "$APP_DIR/Contents/Resources/Web/brand/appcycle@2x.png"
swift "$PROJECT_DIR/macos/Design/VerifyAssets.swift" "$APP_DIR/Contents/Resources/Web" "$STAGING_DIR/AppIcon.iconset" "$PROJECT_DIR/macos/Design/symbols.json"
iconutil -c icns "$STAGING_DIR/AppIcon.iconset" -o "$APP_DIR/Contents/Resources/AppIcon.icns"
cp "$PROJECT_DIR/macos/Help.txt" "$APP_DIR/Contents/Resources/Help.txt"
cp "$PROJECT_DIR/macos/Info.plist" "$APP_DIR/Contents/Info.plist"
codesign --force --sign - "$APP_DIR"
ditto -c -k --sequesterRsrc --keepParent "$APP_DIR" "$STAGING_DIR/Appcycle-macOS.zip"
# Publish only after the fresh bundle and archive are complete.
if [[ -e "$BUILD_DIR/Appcycle.app" ]]; then
    mv "$BUILD_DIR/Appcycle.app" "$STAGING_DIR/previous.app"
fi
mv "$APP_DIR" "$BUILD_DIR/Appcycle.app"
mv "$STAGING_DIR/Appcycle-macOS.zip" "$BUILD_DIR/Appcycle-macOS.zip"
print "$BUILD_DIR/Appcycle.app"
