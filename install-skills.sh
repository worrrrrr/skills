#!/usr/bin/env bash
set -euo pipefail

DEST="${SKILLS_DIR:-$HOME/.config/opencode/skills}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILLS=(atomic-plan anti-slop-ui real-wiring-tdd browser-dom-qa show-me-your-work sharpen-and-spec wstack-conductor)

mkdir -p "$DEST"

for skill in "${SKILLS[@]}"; do
  src="$ROOT/$skill"
  if [ ! -f "$src/SKILL.md" ]; then
    echo "Missing skill folder or SKILL.md: $src" >&2
    exit 1
  fi
  rm -rf "$DEST/$skill"
  cp -r "$src" "$DEST/$skill"
  echo "Installed $skill -> $DEST/$skill"
done

echo ""
echo "Done. Restart or reload OpenCode if the new skills are not listed yet."
