#!/bin/zsh
set -euo pipefail
PROJECT_DIR="${0:A:h:h:h}"
TEST_DIR=$(mktemp -d "${TMPDIR:-/tmp}/appcycle-native-tests.XXXXXX")
trap 'rm -rf "$TEST_DIR"' EXIT
swiftc "$PROJECT_DIR/macos/WorkspaceStore.swift" "$PROJECT_DIR/tools/native/main.swift" -O -o "$TEST_DIR/checks"
"$TEST_DIR/checks"
