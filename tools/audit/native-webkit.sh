#!/bin/zsh
set -euo pipefail
PROJECT_DIR="${0:A:h:h:h}"
TEST_DIR=$(mktemp -d "${TMPDIR:-/tmp}/appcycle-webkit-audit.XXXXXX")
trap 'rm -rf "$TEST_DIR"' EXIT
python3 "$PROJECT_DIR/macos/prepare-assets.py" "$TEST_DIR/Web"
python3 "$PROJECT_DIR/tools/interactions/prepare.py" "$TEST_DIR/Web" >/dev/null
cp "$PROJECT_DIR/tools/native/browser-checks.js" "$TEST_DIR/Web/native-checks.js"
cp "$PROJECT_DIR/tools/audit/native-workflows.js" "$TEST_DIR/Web/audit-checks.js"
python3 - "$TEST_DIR/Web" <<'PY'
from pathlib import Path
import sys
root=Path(sys.argv[1])
for name in ['interactions.html','interactions-reduced.html']:
 p=root/name
 p.write_text(p.read_text().replace('</body>','<script src="native-checks.js"></script><script src="audit-checks.js"></script></body>'))
PY
swiftc "$PROJECT_DIR/tools/audit/WebKitChecks.swift" -o "$TEST_DIR/webkit-checks" -framework AppKit -framework WebKit
"$TEST_DIR/webkit-checks" "$TEST_DIR/Web/interactions.html"
"$TEST_DIR/webkit-checks" "$TEST_DIR/Web/interactions-reduced.html"
