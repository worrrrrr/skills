#!/usr/bin/env python3
"""Generate a minimal skill directory skeleton and eval prompt template."""

import argparse
import json
from pathlib import Path


def scaffold(name: str, out_dir: Path, icon: str = "✨") -> Path:
    skill_dir = out_dir / name
    (skill_dir / "scripts").mkdir(parents=True, exist_ok=True)
    (skill_dir / "assets").mkdir(parents=True, exist_ok=True)
    (skill_dir / "agents").mkdir(parents=True, exist_ok=True)
    (skill_dir / "references").mkdir(parents=True, exist_ok=True)

    title = " ".join(part.capitalize() for part in name.split("-"))
    skill_md = f"""---
name: {name}
description: Describe what this skill does and when to trigger it.
metadata:
  icon: {icon}
---
# {title}

Summarize the core task and desired outcome in one or two sentences.

## When to Use

- Describe when this skill applies.

## Workflow

1. Step one.
2. Step two.
"""
    (skill_dir / "SKILL.md").write_text(skill_md, encoding="utf-8")

    eval_template = {
        "skill_name": name,
        "evals": [
            {
                "id": 1,
                "prompt": "Realistic user request for this skill.",
                "expected_output": "Clear description of the expected output.",
                "assertions": [],
            }
        ],
    }
    (skill_dir / "references" / "sample-evals.json").write_text(
        json.dumps(eval_template, indent=2), encoding="utf-8"
    )
    return skill_dir


def main() -> None:
    parser = argparse.ArgumentParser(description="Scaffold a skill directory.")
    parser.add_argument("name", help="Kebab-case skill name")
    parser.add_argument("--out", default=".", help="Output directory")
    parser.add_argument("--icon", default="✨", help="Emoji icon for metadata")
    args = parser.parse_args()
    created = scaffold(args.name, Path(args.out), args.icon)
    print(f"Created skill scaffold at: {created}")


if __name__ == "__main__":
    main()
