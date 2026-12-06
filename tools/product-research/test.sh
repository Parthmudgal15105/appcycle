#!/bin/zsh
set -euo pipefail
PROJECT_DIR="${0:A:h:h:h}"
TEST_DIR=$(mktemp -d "${TMPDIR:-/tmp}/appcycle-product-tests.XXXXXX")
SUITE_PATH="${1:-$PROJECT_DIR/tools/product-research/workflows.js}"
IMAGE_DIR="${2:-$PROJECT_DIR/audit/product-research}"
trap 'rm -rf "$TEST_DIR"' EXIT
python3 "$PROJECT_DIR/macos/prepare-assets.py" "$TEST_DIR/Web"
swift "$PROJECT_DIR/macos/Design/RenderDesktopIcons.swift" "$TEST_DIR/Web/symbols" "$PROJECT_DIR/macos/Design/symbols.json" >/dev/null
mkdir -p "$TEST_DIR/Icon.iconset" "$TEST_DIR/Web/brand"
swift "$PROJECT_DIR/macos/Icon.swift" "$TEST_DIR/Icon.iconset" >/dev/null
cp "$TEST_DIR/Icon.iconset/icon_32x32@2x.png" "$TEST_DIR/Web/brand/appcycle.png"
cp "$TEST_DIR/Icon.iconset/icon_128x128.png" "$TEST_DIR/Web/brand/appcycle@2x.png"
python3 "$PROJECT_DIR/tools/interactions/prepare.py" "$TEST_DIR/Web" >/dev/null
cp "$SUITE_PATH" "$TEST_DIR/Web/product-checks.js"
mkdir -p "$IMAGE_DIR"
python3 - "$TEST_DIR/Web" <<'PY'
from pathlib import Path
import sys
root=Path(sys.argv[1])
for name in ['interactions.html','interactions-reduced.html']:
 p=root/name
 p.write_text(p.read_text().replace('</head>', '<style>#runInteractions{display:none}</style></head>').replace('</body>','<script src="product-checks.js"></script></body>'))
PY
swiftc "$PROJECT_DIR/tools/product-research/WebKitChecks.swift" -o "$TEST_DIR/checks" -framework AppKit -framework WebKit
"$TEST_DIR/checks" "$TEST_DIR/Web/interactions.html" "$IMAGE_DIR/light.png"
"$TEST_DIR/checks" "$TEST_DIR/Web/interactions-reduced.html" "$IMAGE_DIR/dark.png"
