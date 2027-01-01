#!/usr/bin/env bash
# Runs every test suite. Needs the dev server up (default http://localhost:8765).
set -u
cd "$(dirname "$0")/.."
BASE="${BASE:-http://localhost:8765}"

if ! curl -sf -o /dev/null "$BASE/index.html"; then
  echo "No dev server at $BASE - start one with: python3 -m http.server 8765"
  exit 2
fi

strays() { ps aux | grep '[C]hrome' | grep 'user-data-dir=.*cdp-' | awk '{print $2}' | xargs kill -9 2>/dev/null; }

fail=0
for suite in tests/critters-apps.test.mjs tests/pcos-app-suite.test.mjs tests/cabinet-games.test.mjs tests/lounge-games.test.mjs tests/lounge.test.mjs tests/clearance.test.mjs tests/attractions.test.mjs tests/site-integration.test.mjs tests/article-editor.test.mjs; do
  echo "=== $suite ==="
  BASE="$BASE" node "$suite" || fail=1
  # a browser still shutting down slows the next suite's boot enough to time
  # it out, and the two 3D suites each need a quiet machine to boot the room
  strays; sleep 10
done

# never leave debug browsers behind, whatever happened above
strays

exit $fail
