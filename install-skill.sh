#!/usr/bin/env bash
set -euo pipefail

# Compatibility wrapper: install sharpen-and-spec from the repository root.
# The old embedded copy is gone; the canonical skill lives in sharpen-and-spec/.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="${SKILLS_DIR:-$HOME/.config/opencode/skills}"

if [ ! -f "$ROOT/sharpen-and-spec/SKILL.md" ]; then
  echo "Missing $ROOT/sharpen-and-spec/SKILL.md" >&2
  exit 1
fi

mkdir -p "$DEST"
rm -rf "$DEST/sharpen-and-spec"
cp -r "$ROOT/sharpen-and-spec" "$DEST/sharpen-and-spec"
echo "✅ ติดตั้ง sharpen-and-spec -> $DEST/sharpen-and-spec"
