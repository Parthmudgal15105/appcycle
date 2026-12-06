#!/bin/zsh
set -euo pipefail
PROJECT_DIR="${0:A:h:h:h}"
exec "$PROJECT_DIR/tools/product-research/test.sh" "$PROJECT_DIR/tools/feature-completeness/workflows.js" "$PROJECT_DIR/audit/feature-completeness"
