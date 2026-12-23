#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

STRICT=0
SKIP_TOOLS=0
for arg in "$@"; do
  case "$arg" in
    --strict) STRICT=1 ;;
    --skip-tools) SKIP_TOOLS=1 ;;
    *)
      echo "Usage: ./scripts/verify.sh [--strict] [--skip-tools]" >&2
      exit 1
      ;;
  esac
done

WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/kurofoam-verify.XXXXXX")"
trap 'rm -rf "$WORK_DIR"' EXIT

echo "==> Checking file line limits (<= 400 lines, <= 500 for tokens/source.json)"
OVER=0
# Written to a file first: set -e does not see a failure inside < <(...).
git ls-files -z --cached --others --exclude-standard > "$WORK_DIR/files"
while IFS= read -r -d '' file; do
  case "$file" in
    *.mjs | *.mts | *.ts | *.css | *.scss | *.swift | *.rs | *.py | *.html | *.sh) ;;
    source.json | */source.json | schema.json | */schema.json) ;;
    *) continue ;;
  esac
  [ -f "$file" ] || continue
  limit=400
  [ "$file" != "tokens/source.json" ] || limit=500
  # awk counts a last line that has no newline. wc -l does not.
  lines=$(awk 'END {print NR}' "$file")
  if [ "$lines" -gt "$limit" ]; then
    echo "FAIL: $file has $lines lines (limit $limit)"
    OVER=1
  fi
done < "$WORK_DIR/files"
[ "$OVER" -eq 0 ] || exit 1
echo "PASS: every checked file is within its line limit"

echo "==> Checking generated token/CSS/Swift/Rust/DESIGN.md drift and WCAG contrast"
node scripts/build.mjs --check

echo "==> Running Node token, runtime, hygiene, and negative validation tests"
node --test test/*.test.mjs

echo "==> Verifying bundled font binaries and source archive"
python3 scripts/verify-font.py --check

if [ "$SKIP_TOOLS" -eq 1 ]; then
  echo "==> Core verification passed (--skip-tools enabled)"
  exit 0
fi

echo "==> Verifying npm tarball consumer packaging and TypeScript strict resolution"
node scripts/verify-pack.mjs

CHROME_BIN="$(node -e "import('./scripts/lib/cdp.mjs').then(m => { const b = m.findChromeBinary(); if (b) process.stdout.write(b); })")"
if [ -n "$CHROME_BIN" ]; then
  echo "==> Running headless Chromium CDP cascade, contrast, and accessibility audit"
  CHROME_PATH="$CHROME_BIN" node scripts/verify-browser.mjs
elif [ "$STRICT" -eq 1 ]; then
  echo "FAIL: headless Chromium binary not found under --strict" >&2
  exit 1
else
  echo "SKIP: headless Chromium binary not found on this host"
fi

if command -v swift >/dev/null 2>&1; then
  echo "==> Running Swift package tests"
  swift test
elif [ "$STRICT" -eq 1 ]; then
  echo "FAIL: swift toolchain missing under --strict" >&2
  exit 1
else
  echo "SKIP: swift toolchain not available on this host"
fi

if command -v swiftlint >/dev/null 2>&1; then
  echo "==> Running SwiftLint strict check"
  swiftlint lint --strict --quiet
elif [ "$STRICT" -eq 1 ]; then
  echo "FAIL: swiftlint missing under --strict" >&2
  exit 1
else
  echo "SKIP: swiftlint not available on this host"
fi

if command -v cargo >/dev/null 2>&1; then
  echo "==> Running Rust no_std crate tests and strict Clippy"
  cargo test --manifest-path crates/kurofoam-tokens/Cargo.toml
  cargo clippy --manifest-path crates/kurofoam-tokens/Cargo.toml --all-targets -- -D warnings
elif [ "$STRICT" -eq 1 ]; then
  echo "FAIL: cargo toolchain missing under --strict" >&2
  exit 1
else
  echo "SKIP: cargo toolchain not available on this host"
fi

if command -v gitleaks >/dev/null 2>&1; then
  echo "==> Scanning workspace for secrets with gitleaks"
  GITLEAKS_STAGE="$WORK_DIR/gitleaks"
  mkdir "$GITLEAKS_STAGE"
  git ls-files -z --cached --others --exclude-standard |
    while IFS= read -r -d '' f; do [ ! -e "$f" ] || printf '%s\0' "$f"; done |
    rsync -a --from0 --files-from=- ./ "$GITLEAKS_STAGE"/
  gitleaks detect --no-git --source "$GITLEAKS_STAGE" --exit-code 1
elif [ "$STRICT" -eq 1 ]; then
  echo "FAIL: gitleaks missing under --strict" >&2
  exit 1
else
  echo "SKIP: gitleaks not available on this host"
fi

echo "==> All Kurofoam checks passed"
